<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { CircleHelp, FlaskConical } from 'lucide-vue-next'
import { submitJob, HttpError } from '../api/jobs'
import type { SubmitJobForm } from '../api/jobs'
import { track, sizeBucket, fileFormat } from '../analytics'
import type { Events, HelpTopic } from '../analytics'
import { EXAMPLES, findExample } from '../examples'
import type { ExampleDataset } from '../examples'

const router = useRouter()
const route  = useRoute()

// Template ref (typed)
const fileInput = ref<HTMLInputElement | null>(null)

// Form State
const file = ref<File | null>(null)
const isDragging = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')

// Column detection
const detectedColumns    = ref<string[]>([])
const columnsLoading     = ref(false)
const noHeaderDetected   = ref(false)  // first row looks like data, not a header
const generatedHeader    = ref(false)  // header exists but looks auto-generated (e.g. gene_0, gene_1)

const form = reactive({
  tax: false,
  func: null as 'go' | 'cog' | null,
  uniprot: null as 'swissprot' | 'trembl' | null,
  targetColumn: '',
  kmer: 3,
  topN: 20
})

const openFileDialog = () => {
  fileInput.value?.click()
}

const clearFile = () => {
  file.value             = null
  loadedExample.value    = null
  detectedColumns.value  = []
  noHeaderDetected.value = false
  generatedHeader.value  = false
  form.targetColumn      = ''
  errorMessage.value     = ''
}

// ── Column header detection ───────────────────────────────────────────────────
/**
 * Heuristic: decide whether a list of parsed tokens looks like column headers
 * or like a data row. Returns a confidence score 0–1 (>= 0.5 = likely header).
 *
 * Signals FOR header:   unique values, non-numeric, no empty fields,
 *                       reasonable identifier length, no typical data patterns.
 * Signals AGAINST header: all/mostly numeric, empty fields, duplicates,
 *                         looks like DNA/protein sequence data.
 */
type HeaderDetectionResult = 'valid' | 'generated' | 'none'

function looksLikeHeader(tokens: string[]): HeaderDetectionResult {
  if (tokens.length === 0) return 'none'

  // JSON keys are always real headers — caller handles this separately
  let score = 0
  const n   = tokens.length

  // 1. Uniqueness — duplicates are a strong sign of data, not headers
  const unique = new Set(tokens).size
  if (unique === n)          score += 2
  else if (unique < n * 0.8) score -= 3

  // 2. Empty fields — headers should not have blanks.
  //    An empty *first* token specifically indicates a pandas-style index
  //    column with no header name (e.g. ",gene_0,gene_1,...").
  const empty = tokens.filter(t => t === '').length
  if (empty === 0)    score += 1
  if (tokens[0] === '') score -= 4   // pandas index — very strong signal against
  else if (empty > 0) score -= 2 * empty

  // 3. Numeric ratio — data rows tend to be mostly numbers
  const isNumeric = (s: string) => s !== '' && !isNaN(Number(s))
  const numericCount = tokens.filter(isNumeric).length
  const numericRatio = numericCount / n
  if (numericRatio === 0)        score += 2
  else if (numericRatio < 0.25)  score += 1
  else if (numericRatio > 0.75)  score -= 3
  else                           score -= 1

  // 4. Reasonable identifier length (2–60 chars), not too short or too long
  const reasonable = tokens.filter(t => t.length >= 2 && t.length <= 60).length
  score += (reasonable / n) * 2

  // 5. Sequence-like values (all caps A/C/G/T/U or amino acid single-letter)
  const seqPattern = /^[ACGTURYSWKMBDHVN]+$/i
  const aaPattern  = /^[ACDEFGHIKLMNPQRSTVWY]+$/i
  const seqLike = tokens.filter(t => t.length > 4 && (seqPattern.test(t) || aaPattern.test(t))).length
  if (seqLike / n > 0.5) score -= 2

  // 6. Contains at least some tokens with word characters (letters + underscores)
  const wordLike = tokens.filter(t => /[a-zA-Z_]/.test(t)).length
  score += (wordLike / n) * 2

  // 7. Auto-enumeration pattern — e.g. gene_0, gene_1, gene_2 or col0, col1, col2.
  //    Real headers are rarely auto-numbered; this is almost always generated data.
  //    Sample up to 50 tokens spread evenly across the row for wide files.
  //    Note: with very wide files the sample won't have *consecutive* indices, so
  //    we check monotonic order (always ascending) instead of gap-of-1.
  const sample = n > 50
      ? Array.from({ length: 50 }, (_, i) => tokens[Math.round(i * (n - 1) / 49)])
      : tokens
  const enumPattern = /^(.+?)(\d+)$/
  const enumGroups = new Map<string, number[]>()
  for (const t of sample) {
    const m = t.match(enumPattern)
    if (m) {
      const prefix = m[1]
      const num    = parseInt(m[2], 10)
      if (!enumGroups.has(prefix)) enumGroups.set(prefix, [])
      enumGroups.get(prefix)!.push(num)
    }
  }
  for (const [, nums] of enumGroups) {
    // Need at least 10 % of the sample — or 3 tokens minimum — to avoid false positives
    if (nums.length < Math.max(3, sample.length * 0.1)) continue
    // Check monotonic ascending order (works even when sample skips indices)
    let monotonic = 0
    for (let i = 1; i < nums.length; i++) {
      if (nums[i] > nums[i - 1]) monotonic++
    }
    if (monotonic >= (nums.length - 1) * 0.8) {
      // Pattern matches — treat as auto-generated if score would otherwise pass
      if (score >= 2) return 'generated'
      score -= 4
      break
    }
  }

  if (score >= 2) return 'valid'
  return 'none'
}

/**
 * Reads in 64 KB chunks until the first newline is found (max 1 MB),
 * parses the header row, and validates it with looksLikeHeader().
 * Returns an empty array if no valid header is detected.
 * JSON keys are always treated as headers.
 */
async function detectColumns(f: File): Promise<{ cols: string[]; result: HeaderDetectionResult }> {
  const ext = f.name.split('.').pop()?.toLowerCase()

  if (ext === 'json') {
    try {
      const text   = await f.text()
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object')
        return { cols: Object.keys(parsed[0]), result: 'valid' }
      if (typeof parsed === 'object' && !Array.isArray(parsed))
        return { cols: Object.keys(parsed), result: 'valid' }
    } catch { /* fall through */ }
    return { cols: [], result: 'none' }
  }

  // CSV / TSV / TXT — read in 64 KB chunks until a newline is found, max 1 MB
  const MAX_BYTES = 1024 * 1024  // 1 MB safety net
  const CHUNK     = 65536         // 64 KB per step

  let offset    = 0
  let firstLine = ''

  while (offset < Math.min(f.size, MAX_BYTES)) {
    const chunk = await f.slice(offset, offset + CHUNK).text()
    const nl    = chunk.indexOf('\n')
    if (nl !== -1) {
      firstLine += chunk.slice(0, nl)
      break
    }
    firstLine += chunk
    offset    += CHUNK
  }

  firstLine = firstLine.trim()
  if (!firstLine) return { cols: [], result: 'none' }

  // Detect delimiter: tab wins if present, otherwise comma
  const delimiter = firstLine.includes('\t') ? '\t' : ','
  const tokens    = firstLine.split(delimiter).map(h => h.trim().replace(/^["']|["']$/g, ''))

  const result = looksLikeHeader(tokens)
  return { cols: result === 'valid' ? tokens : [], result }
}

// File Handling
const handleDrop = (e: DragEvent) => {
  isDragging.value = false
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    validateAndSetFile(files[0])
  }
}

const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    validateAndSetFile(target.files[0])
    // Reset so the same file can be re-selected
    target.value = ''
  }
}

const validateAndSetFile = async (selectedFile: File, opts: { silent?: boolean } = {}) => {
  loadedExample.value = null
  if (!selectedFile.name.match(/\.(csv|tsv|txt|json)$/i)) {
    errorMessage.value = 'Invalid file format. Please upload .csv, .tsv, .txt, or .json.'
    track('File Rejected', { reason: 'format' })
    return
  }

  file.value = selectedFile
  errorMessage.value    = ''
  form.targetColumn     = ''
  detectedColumns.value  = []
  noHeaderDetected.value = false
  generatedHeader.value  = false

  columnsLoading.value = true
  try {
    const { cols, result } = await detectColumns(selectedFile)
    detectedColumns.value  = cols
    if (!opts.silent) track('File Selected', {
      format: fileFormat(selectedFile.name),
      size:   sizeBucket(selectedFile.size),
      header: result,
    })
    // Only flag states for delimited formats where we could read the file.
    // JSON always has valid keys.
    const ext = selectedFile.name.split('.').pop()?.toLowerCase()
    if (ext !== 'json') {
      if (result === 'none')      noHeaderDetected.value = true
      if (result === 'generated') generatedHeader.value  = true
    }
  } finally {
    columnsLoading.value = false
  }
}

// ── Example datasets ──────────────────────────────────────────────────────────
// Loads a bundled example file through the normal upload flow and presets the
// options, so users can see a full report without preparing their own data.
const loadedExample  = ref<ExampleDataset | null>(null)
const exampleLoading = ref(false)

const loadExample = async (ex: ExampleDataset) => {
  exampleLoading.value = true
  errorMessage.value   = ''
  try {
    const resp = await fetch(ex.file)
    // A missing file would come back as the SPA's index.html (history fallback)
    if (!resp.ok || (resp.headers.get('content-type') ?? '').includes('text/html')) {
      throw new Error(`Example file not available: ${ex.file}`)
    }
    const blob = await resp.blob()
    const name = ex.file.split('/').pop() ?? `${ex.id}.tsv`
    await validateAndSetFile(new File([blob], name, { type: blob.type || 'text/plain' }), { silent: true })

    form.tax     = ex.preset.tax
    form.func    = ex.preset.func
    form.uniprot = ex.preset.uniprot
    form.kmer    = ex.preset.kmer
    form.topN    = ex.preset.topN
    // Only preselect the target if the file really has that column
    form.targetColumn = detectedColumns.value.includes(ex.preset.targetColumn) ? ex.preset.targetColumn : ''

    loadedExample.value = ex
    track('Example Loaded', { dataset: ex.id })
  } catch (e) {
    console.error('Could not load example', e)
    errorMessage.value = 'The example dataset could not be loaded. Please try again later.'
  } finally {
    exampleLoading.value = false
  }
}

// /submit?example=<id> (linked from the guide) loads that example directly
onMounted(() => {
  const ex = findExample(route.query.example)
  if (ex) loadExample(ex)
})

// ── Help links to the guide ───────────────────────────────────────────────────
// Open in a new tab so the form (and a selected file) is not lost.
const HELP_ANCHORS: Record<HelpTopic, string> = {
  input:   'param-input',
  tax:     'param-tax',
  func:    'param-func',
  uniprot: 'param-uniprot',
  target:  'param-target',
  kmer:    'param-kmer',
  topn:    'param-topn',
  example: 'example',
}
const helpHref = (topic: HelpTopic) => `/guide#${HELP_ANCHORS[topic]}`
const onHelp   = (topic: HelpTopic) => track('Help Opened', { topic })

// Map a submit error to a coarse analytics category (never the raw message)
function submitFailureReason(e: unknown): Events['Job Submit Failed']['reason'] {
  if (e instanceof HttpError) {
    if (e.status === 401 || e.status === 403) return 'unauthorized'
    if (e.status >= 400 && e.status < 500)     return 'validation'
    return 'server'
  }
  return e instanceof TypeError ? 'network' : 'server'
}

// Submission
const handleSubmit = async () => {
  if (!file.value) {
    errorMessage.value = 'Please select a file.'
    return
  }

  isSubmitting.value = true
  errorMessage.value = ''

  try {
    const payload: SubmitJobForm = {
      file: file.value,
      tax: form.tax,
      func: form.func,
      uniprot: form.uniprot,
      target_column: form.targetColumn || null,
      kmer: form.kmer,
      top_n: form.topN
    }

    const response = await submitJob(payload)
    track('Job Submitted', {
      example:       loadedExample.value !== null,
      format:        fileFormat(payload.file.name),
      size:          sizeBucket(payload.file.size),
      tax:           payload.tax,
      func:          payload.func ?? 'none',
      uniprot:       payload.uniprot ?? 'none',
      target_column: !!payload.target_column,
      kmer:          payload.kmer,
      top_n:         payload.top_n,
    })
    // Detailed route is /job/:id (router.name = 'job')
    router.push({ name: 'job', params: { id: response.job_id } })
  } catch (e: any) {
    track('Job Submit Failed', { reason: submitFailureReason(e) })
    errorMessage.value = 'Submission failed: ' + (e.message || 'Unknown error')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="submit-container">
    <div class="header-section">
      <h2>Submit New Job</h2>
      <p>Configure your analysis parameters and upload your dataset.</p>
    </div>

    <div class="form-card">
      <!-- Example datasets -->
      <div v-if="!file" class="example-banner">
        <FlaskConical :size="20" class="example-banner-icon" aria-hidden="true" />
        <div class="example-banner-text">
          <strong>New to BioProfileKit?</strong>
          Try it with an example dataset — every option can still be changed before you submit.
          <a :href="helpHref('example')" target="_blank" rel="noopener" @click="onHelp('example')">About the example</a>
        </div>
        <button
            v-for="ex in EXAMPLES"
            :key="ex.id"
            type="button"
            class="btn-example"
            :disabled="exampleLoading"
            :title="ex.title"
            @click="loadExample(ex)"
        >
          {{ exampleLoading ? 'Loading…' : 'Load example' }}
        </button>
      </div>

      <div
          class="upload-zone"
          :class="{ dragging: isDragging, 'has-file': file }"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleDrop"
          @click="openFileDialog"
      >
        <input
            type="file"
            ref="fileInput"
            class="hidden-input"
            accept=".csv,.tsv,.json,.txt"
            @change="handleFileSelect"
        />

        <div v-if="!file" class="upload-placeholder">
          <div class="icon">📄</div>
          <h3>Click or Drag & Drop to Upload</h3>
          <p>
            Supported formats: .tsv, .csv, .json ·
            <a :href="helpHref('input')" target="_blank" rel="noopener" @click.stop="onHelp('input')">File requirements</a>
          </p>
        </div>

        <div v-else class="file-info">
          <div class="icon">✅</div>
          <h3>{{ file.name }}</h3>
          <p>{{ (file.size / 1024).toFixed(2) }} KB</p>
          <button @click.stop="clearFile" class="remove-btn">Remove</button>
        </div>
      </div>

      <!-- Shown after an example was loaded -->
      <div v-if="loadedExample" class="example-info">
        <p>
          <strong>Example loaded: {{ loadedExample.title }}.</strong>
          {{ loadedExample.description }}
          Source: <a :href="loadedExample.source.url" target="_blank" rel="noopener">{{ loadedExample.source.name }}</a>.
        </p>
        <p>The options below are preset. Submit as is, or try changing them and compare the reports:</p>
        <ul>
          <li v-for="tip in loadedExample.tryThis" :key="tip">{{ tip }}</li>
        </ul>
      </div>

      <div class="params-grid">
        <div class="form-group checkbox-group">
          <label class="switch">
            <input type="checkbox" v-model="form.tax">
            <span class="slider round"></span>
          </label>
          <div class="label-text">
            <span class="label-title">Taxonomy Analysis <a class="help-link" :href="helpHref('tax')" target="_blank" rel="noopener" aria-label="Help: Taxonomy Analysis" title="What does this do?" @click="onHelp('tax')"><CircleHelp :size="15" aria-hidden="true" /></a></span>
            <span class="label-desc">Validate organism names and taxonomy IDs against NCBI Taxonomy.</span>
          </div>
        </div>

        <div class="form-group">
          <label>Functional Analysis <a class="help-link" :href="helpHref('func')" target="_blank" rel="noopener" aria-label="Help: Functional Analysis" title="What does this do?" @click="onHelp('func')"><CircleHelp :size="15" aria-hidden="true" /></a></label>
          <select v-model="form.func" class="form-control">
            <option :value="null">None</option>
            <option value="go">Gene Ontology (GO)</option>
            <option value="cog">Clusters of Orthologous Groups (COG)</option>
          </select>
        </div>

        <div class="form-group">
          <label>UniProt Validation <a class="help-link" :href="helpHref('uniprot')" target="_blank" rel="noopener" aria-label="Help: UniProt Validation" title="What does this do?" @click="onHelp('uniprot')"><CircleHelp :size="15" aria-hidden="true" /></a></label>
          <select v-model="form.uniprot" class="form-control">
            <option :value="null">None</option>
            <option value="swissprot">Swiss-Prot (reviewed only)</option>
            <option value="trembl">TrEMBL (unreviewed)</option>
          </select>
          <small>
            Swiss-Prot is manually curated and much smaller — faster and more precise.
            TrEMBL is automatically annotated and far larger, so it takes longer but covers more entries.
          </small>
        </div>

        <div class="form-group">
          <label>Target Column <span class="optional">(Optional)</span> <a class="help-link" :href="helpHref('target')" target="_blank" rel="noopener" aria-label="Help: Target Column" title="What does this do?" @click="onHelp('target')"><CircleHelp :size="15" aria-hidden="true" /></a></label>

          <!-- Spinner while parsing -->
          <div v-if="columnsLoading" class="columns-loading">
            <span class="spinner-xs" /> Detecting columns…
          </div>

          <!-- Columns detected: native select for ≤50 cols, datalist autocomplete for more -->
          <template v-else-if="detectedColumns.length > 0">
            <select
                v-if="detectedColumns.length <= 50"
                v-model="form.targetColumn"
                class="form-control"
            >
              <option value="">— None —</option>
              <option v-for="col in detectedColumns" :key="col" :value="col">{{ col }}</option>
            </select>
            <template v-else>
              <input
                  type="text"
                  v-model="form.targetColumn"
                  list="bpk-col-list"
                  class="form-control"
                  placeholder="Type to filter columns…"
                  autocomplete="off"
              />
              <datalist id="bpk-col-list">
                <option v-for="col in detectedColumns" :key="col" :value="col" />
              </datalist>
              <small class="col-count-hint">{{ detectedColumns.length }} columns detected — type to filter</small>
            </template>
          </template>

          <!-- Generated / auto-numbered header hint -->
          <div v-else-if="generatedHeader" class="generated-header-hint">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            Column names appear to be auto-generated (e.g. <code>gene_0</code>, <code>gene_1</code>…).
            The dropdown was skipped — too many columns to select usefully.
            Enter the target column name manually if needed.
            <input
                type="text"
                v-model="form.targetColumn"
                class="form-control"
                style="margin-top: 0.5rem"
                placeholder="Enter column name manually"
            />
          </div>

          <!-- No-header hint -->
          <div v-else-if="noHeaderDetected" class="no-header-hint">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            No column headers detected. The first row appears to be data, not a header.
            Enter the target column name manually if needed.
            <input
                type="text"
                v-model="form.targetColumn"
                class="form-control"
                style="margin-top: 0.5rem"
                placeholder="Enter column name manually"
            />
          </div>

          <!-- Fallback free-text input (no file yet, or unreadable format) -->
          <input
              v-else
              type="text"
              v-model="form.targetColumn"
              class="form-control"
              :placeholder="file ? 'Could not detect columns — enter manually' : 'Upload a file to detect columns'"
          />

          <small>Column to use as target for multivariate analysis.</small>
        </div>

        <div class="form-group">
          <label>K-mer Size <a class="help-link" :href="helpHref('kmer')" target="_blank" rel="noopener" aria-label="Help: K-mer Size" title="What does this do?" @click="onHelp('kmer')"><CircleHelp :size="15" aria-hidden="true" /></a></label>
          <input
              type="number"
              v-model.number="form.kmer"
              class="form-control"
              min="1"
              max="10"
          />
        </div>

        <div class="form-group">
          <label>Top N Entries <a class="help-link" :href="helpHref('topn')" target="_blank" rel="noopener" aria-label="Help: Top N Entries" title="What does this do?" @click="onHelp('topn')"><CircleHelp :size="15" aria-hidden="true" /></a></label>
          <input
              type="number"
              v-model.number="form.topN"
              class="form-control"
              min="1"
              max="20"
          />
        </div>
      </div>

      <div class="form-actions">
        <div v-if="errorMessage" class="error-msg">{{ errorMessage }}</div>
        <button
            @click="handleSubmit"
            class="btn btn-primary submit-btn"
            :disabled="isSubmitting || !file"
        >
          {{ isSubmitting ? 'Submitting...' : 'Start Analysis' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.submit-container {
  max-width: 800px;
  margin: 0 auto;
}

.header-section {
  text-align: center;
  margin-bottom: 2rem;
}

.header-section h2 {
  color: var(--color-heading);
  margin-bottom: 0.5rem;
}

.form-card {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

/* Example banner + info */
.example-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  margin-bottom: 1.25rem;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-primary);
  border-radius: 8px;
  background: var(--color-background-soft);
  font-size: 0.9rem;
}

.example-banner-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.example-banner-text {
  flex: 1;
  line-height: 1.5;
}

.example-banner-text a,
.example-info a,
.upload-placeholder a {
  color: var(--color-primary);
}

.btn-example {
  flex-shrink: 0;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--color-primary);
  border-radius: 6px;
  background: white;
  color: var(--color-primary);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-example:hover:not(:disabled) {
  background: var(--color-primary);
  color: white;
}

.btn-example:disabled {
  opacity: 0.6;
  cursor: wait;
}

.example-info {
  margin: -1rem 0 2rem;
  padding: 0.85rem 1rem;
  border-radius: 8px;
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  font-size: 0.88rem;
  line-height: 1.55;
}

.example-info p {
  margin: 0 0 0.4rem;
}

.example-info ul {
  margin: 0;
  padding-left: 1.2rem;
}

@media (max-width: 640px) {
  .example-banner {
    flex-direction: column;
    align-items: flex-start;
  }
}

/* Help links next to labels */
.help-link {
  display: inline-flex;
  vertical-align: middle;
  margin-left: 0.25rem;
  color: var(--color-text);
  opacity: 0.55;
  transition: opacity 0.15s, color 0.15s;
}

.help-link:hover,
.help-link:focus-visible {
  opacity: 1;
  color: var(--color-primary);
}

/* Upload Zone */
.upload-zone {
  border: 2px dashed var(--color-border);
  border-radius: 8px;
  padding: 3rem 1rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--color-background-soft);
  margin-bottom: 2rem;
}

.upload-zone:hover,
.upload-zone.dragging {
  border-color: var(--color-primary);
  background: rgba(147, 34, 99, 0.05);
}

.upload-zone.has-file {
  border-style: solid;
  background: #f0fdf4;
  border-color: #86efac;
}

.hidden-input {
  display: none;
}

.icon {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.remove-btn {
  margin-top: 1rem;
  padding: 0.25rem 0.75rem;
  border: 1px solid #ef4444;
  color: #ef4444;
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

/* Parameters Grid */
.params-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

@media (max-width: 640px) {
  .params-grid {
    grid-template-columns: 1fr;
  }
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-weight: 500;
  font-size: 0.9rem;
  color: var(--color-heading);
}

.optional {
  font-weight: 400;
  color: var(--color-text);
  opacity: 0.6;
}

.form-control {
  padding: 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 1rem;
  background: white;
}

.form-control:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px rgba(147, 34, 99, 0.1);
}

/* Checkbox Toggle */
.checkbox-group {
  grid-column: 1 / -1;
  flex-direction: row;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: var(--color-background-soft);
  border-radius: 6px;
}

.switch {
  position: relative;
  display: inline-block;
  width: 50px;
  height: 26px;
  flex-shrink: 0;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: 0.4s;
}

.slider:before {
  position: absolute;
  content: '';
  height: 20px;
  width: 20px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.4s;
}

input:checked + .slider {
  background-color: var(--color-primary);
}

input:checked + .slider:before {
  transform: translateX(24px);
}

.slider.round {
  border-radius: 34px;
}

.slider.round:before {
  border-radius: 50%;
}

.label-text {
  display: flex;
  flex-direction: column;
}

.label-title {
  font-weight: 600;
  color: var(--color-heading);
}

.label-desc {
  font-size: 0.85rem;
  opacity: 0.8;
}

/* Actions */
.form-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.submit-btn {
  width: 100%;
  padding: 1rem;
  font-size: 1.1rem;
}

.error-msg {
  color: #ef4444;
  font-size: 0.9rem;
  background: #fef2f2;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  width: 100%;
  text-align: center;
}

.columns-loading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: var(--color-text);
  opacity: 0.7;
  padding: 0.6rem 0;
}

.generated-header-hint {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.82rem;
  color: #9a3412;
  background: #fff7ed;
  border: 1px solid #fdba74;
  border-radius: 6px;
  padding: 0.6rem 0.75rem;
  line-height: 1.5;
}

.generated-header-hint svg {
  flex-shrink: 0;
  align-self: flex-start;
  margin-top: 0.15rem;
  color: #ea580c;
  display: inline;
  margin-right: 0.25rem;
}

.generated-header-hint code {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 0.8rem;
  background: rgba(234, 88, 12, 0.1);
  padding: 0.05rem 0.3rem;
  border-radius: 3px;
}

.no-header-hint {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.82rem;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 6px;
  padding: 0.6rem 0.75rem;
  line-height: 1.5;
}

.no-header-hint svg {
  flex-shrink: 0;
  align-self: flex-start;
  margin-top: 0.15rem;
  color: #d97706;
  display: inline;
  margin-right: 0.25rem;
}

.col-count-hint {
  font-size: 0.78rem;
  color: var(--color-text);
  opacity: 0.6;
}

.spinner-xs {
  display: inline-block;
  width: 13px;
  height: 13px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}

@keyframes spin { to { transform: rotate(360deg); } }
</style>