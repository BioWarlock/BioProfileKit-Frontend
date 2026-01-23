<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { getJob, downloadJobResults } from '../api/jobs'
import type { BioProfileKitResponse } from '../api/jobs'

const route = useRoute()
const job = ref<BioProfileKitResponse | null>(null)
const loading = ref(true)
const error = ref('')

const downloading = ref(false)
const downloadError = ref('')

const jobId = route.params.id as string

let pollInterval: number | undefined

const fetchJob = async () => {
  try {
    const data = await getJob(jobId)
    job.value = data
    error.value = ''
  } catch (e) {
    error.value = 'Could not load job details.'
    console.error(e)
    if (pollInterval !== undefined) {
      clearInterval(pollInterval)
      pollInterval = undefined
    }
  } finally {
    loading.value = false
  }
}

// Initial laden + Polling starten
onMounted(async () => {
  await fetchJob()

  // Nur pollen, wenn Job noch nicht final ist
  if (job.value && (job.value.status === 'queued' || job.value.status === 'running')) {
    pollInterval = window.setInterval(async () => {
      if (!job.value) return

      if (job.value.status === 'succeeded' || job.value.status === 'failed') {
        if (pollInterval !== undefined) {
          clearInterval(pollInterval)
          pollInterval = undefined
        }
        return
      }

      await fetchJob()
    }, 5000) // alle 5 Sekunden
  }
})

onUnmounted(() => {
  if (pollInterval !== undefined) {
    clearInterval(pollInterval)
  }
})

// Download-Handler für den Button
const handleDownload = async () => {
  if (!job.value) return

  downloading.value = true
  downloadError.value = ''

  try {
    await downloadJobResults(job.value.job_id)
  } catch (e) {
    console.error(e)
    downloadError.value = 'Download failed. Please try again.'
  } finally {
    downloading.value = false
  }
}

// Helper to extract parameters purely for display
const displayParams = computed(() => {
  if (!job.value?.cmd) return []

  const params: { label: string; value: string }[] = []
  const cmd = job.value.cmd

  // Extract Input
  const inputIdx = cmd.indexOf('-i') > -1 ? cmd.indexOf('-i') : cmd.indexOf('--input')
  if (inputIdx > -1) params.push({ label: 'Input File', value: cmd[inputIdx + 1] })

  // Extract Func
  const funcIdx = cmd.indexOf('--func')
  if (funcIdx > -1) params.push({ label: 'Functional Analysis', value: cmd[funcIdx + 1].toUpperCase() })

  // Extract Tax
  if (cmd.includes('--tax') || cmd.includes('-t')) {
    params.push({ label: 'Taxonomy', value: 'Enabled' })
  }

  // Extract Extra Args (K-mer, TopN)
  const kmerIdx = cmd.indexOf('--kmer')
  if (kmerIdx > -1) params.push({ label: 'K-mer Size', value: cmd[kmerIdx + 1] })

  const topIdx = cmd.indexOf('--top_n')
  if (topIdx > -1) params.push({ label: 'Top N', value: cmd[topIdx + 1] })

  return params
})

const duration = computed(() => {
  if (!job.value?.started_at || !job.value?.finished_at) return '-'
  const start = new Date(job.value.started_at).getTime()
  const end = new Date(job.value.finished_at).getTime()
  const seconds = (end - start) / 1000
  return `${seconds.toFixed(1)}s`
})
</script>

<template>
  <div class="job-detail-container">
    <div v-if="loading" class="loading-container">
      <div class="spinner"></div>
    </div>

    <div v-else-if="error" class="error-container">
      <h3>Error</h3>
      <p>{{ error }}</p>
      <RouterLink to="/jobs">Back to Jobs</RouterLink>
    </div>

    <div v-else-if="job" class="job-content">
      <div class="job-header">
        <div class="title-group">
          <h1>Job Details</h1>
          <span class="job-id">ID: {{ job.job_id }}</span>
        </div>
        <div class="status-group">
          <span class="status-badge" :class="job.status">{{ job.status }}</span>
        </div>
      </div>

      <div class="details-grid">
        <section class="card metadata">
          <h3>Metadata</h3>
          <div class="meta-row">
            <span class="meta-label">Started:</span>
            <span class="meta-value">{{ job.started_at ? new Date(job.started_at).toLocaleString() : '-' }}</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Finished:</span>
            <span class="meta-value">{{ job.finished_at ? new Date(job.finished_at).toLocaleString() : '-' }}</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Duration:</span>
            <span class="meta-value">{{ duration }}</span>
          </div>
          <div v-if="job.exit_code !== null" class="meta-row">
            <span class="meta-label">Exit Code:</span>
            <span class="meta-value">{{ job.exit_code }}</span>
          </div>
        </section>

        <section class="card params">
          <h3>Configuration</h3>
          <div v-if="displayParams.length > 0" class="params-list">
            <div v-for="(p, i) in displayParams" :key="i" class="param-item">
              <span class="param-label">{{ p.label }}</span>
              <span class="param-value">{{ p.value }}</span>
            </div>
          </div>
          <div v-else class="raw-cmd">
            <code>{{ job.cmd.join(' ') }}</code>
          </div>
        </section>

        <section class="card results full-width">
          <div class="results-header">
            <h3>Results</h3>
            <button
              v-if="job.status === 'succeeded'"
              @click="handleDownload"
              class="btn btn-primary download-btn"
              :disabled="downloading"
            >
              {{ downloading ? 'Downloading…' : 'Download Results (ZIP)' }}
            </button>
          </div>

          <p v-if="downloadError" class="download-error">
            {{ downloadError }}
          </p>

          <div v-if="job.error" class="error-box">
            <h4>Execution Failed</h4>
            <pre>{{ job.error }}</pre>
          </div>

          <div class="file-list" v-else>
            <h4>Generated Files:</h4>
            <ul>
              <li v-for="file in job.files" :key="file">{{ file }}</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.job-detail-container {
  max-width: 1000px;
  margin: 0 auto;
}

.job-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 1rem;
}

.job-header h1 {
  margin: 0 0 0.5rem 0;
  color: var(--color-heading);
}

.job-id {
  font-family: monospace;
  color: var(--color-text);
  opacity: 0.7;
}

.status-badge {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-weight: 600;
  text-transform: uppercase;
  font-size: 0.9rem;
}

.status-badge.succeeded { background: #dcfce7; color: #166534; }
.status-badge.failed { background: #fee2e2; color: #991b1b; }
.status-badge.running { background: #dbeafe; color: #1e40af; }
.status-badge.queued { background: #f3f4f6; color: #374151; }

/* Grid Layout */
.details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.card {
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}

.card h3 {
  margin-top: 0;
  margin-bottom: 1.25rem;
  font-size: 1.1rem;
  color: var(--color-heading);
  border-bottom: 2px solid var(--color-background-soft);
  padding-bottom: 0.5rem;
  display: inline-block;
}

.full-width {
  grid-column: 1 / -1;
}

/* Metadata Rows */
.meta-row {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px dashed var(--color-border);
}

.meta-row:last-child { border-bottom: none; }

.meta-label { font-weight: 500; color: var(--color-text); }
.meta-value { color: var(--color-heading); }

/* Params */
.param-item {
  display: flex;
  flex-direction: column;
  margin-bottom: 0.75rem;
}

.param-label {
  font-size: 0.85rem;
  text-transform: uppercase;
  color: var(--color-text);
  opacity: 0.7;
  letter-spacing: 0.05em;
}

.param-value {
  font-weight: 500;
  color: var(--color-heading);
}

/* Results */
.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.download-btn {
  text-decoration: none;
  font-size: 0.9rem;
}

.download-error {
  color: #b91c1c;
  margin: 0 0 1rem 0;
  font-size: 0.9rem;
}

.file-list ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.5rem;
}

.file-list li {
  background: var(--color-background-soft);
  padding: 0.5rem;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.9rem;
}

.error-box {
  background: #fee2e2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 1rem;
  border-radius: 6px;
}

.error-box pre {
  white-space: pre-wrap;
  margin: 0.5rem 0 0 0;
}

/* Loaders */
.loading-container {
  display: flex;
  justify-content: center;
  padding: 4rem;
}

.spinner {
  border: 3px solid rgba(0,0,0,0.1);
  border-left-color: var(--color-primary);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 768px) {
  .details-grid { grid-template-columns: 1fr; }
  .job-header { flex-direction: column; gap: 1rem; }
}
</style>