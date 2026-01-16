<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { submitJob } from '../api/jobs'
import type { BioProfileKitRequest } from '../api/jobs'

const router = useRouter()

// Template ref (typed)
const fileInput = ref<HTMLInputElement | null>(null)

// Form State
const file = ref<File | null>(null)
const isDragging = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')

const form = reactive({
  tax: false,
  func: 'go' as 'go' | 'cog',
  targetColumn: '',
  kmer: 3,
  topN: 20
})

const openFileDialog = () => {
  fileInput.value?.click()
}

const clearFile = () => {
  file.value = null
  errorMessage.value = ''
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
    // optional: input reset, damit gleiche Datei erneut ausgewählt werden kann
    target.value = ''
  }
}

const validateAndSetFile = (selectedFile: File) => {
  if (selectedFile.name.match(/\.(csv|tsv|txt|json)$/i)) {
    file.value = selectedFile
    errorMessage.value = ''
  } else {
    errorMessage.value = 'Invalid file format. Please upload .csv, .tsv, .txt, or .json.'
  }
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
    const extraArgs: string[] = []
    if (form.kmer !== 3) extraArgs.push('--kmer', form.kmer.toString())
    if (form.topN !== 20) extraArgs.push('--top_n', form.topN.toString())

    const payload: BioProfileKitRequest = {
      input_path: `/data/uploads/${file.value.name}`,
      tax: form.tax,
      func: form.func,
      target_column: form.targetColumn || null,
      extra_args: extraArgs
    }

    const response = await submitJob(payload)
    router.push(`/jobs/${response.job_id}`)
  } catch (e: any) {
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
          <p>Supported formats: .tsv, .csv, .json</p>
        </div>

        <div v-else class="file-info">
          <div class="icon">✅</div>
          <h3>{{ file.name }}</h3>
          <p>{{ (file.size / 1024).toFixed(2) }} KB</p>
          <button @click.stop="clearFile" class="remove-btn">Remove</button>
        </div>
      </div>

      <div class="params-grid">
        <div class="form-group checkbox-group">
          <label class="switch">
            <input type="checkbox" v-model="form.tax">
            <span class="slider round"></span>
          </label>
          <div class="label-text">
            <span class="label-title">Taxonomy Analysis</span>
            <span class="label-desc">Enable taxonomic classification of sequences.</span>
          </div>
        </div>

        <div class="form-group">
          <label>Functional Analysis</label>
          <select v-model="form.func" class="form-control">
            <option value="go">Gene Ontology (GO)</option>
            <option value="cog">Clusters of Orthologous Groups (COG)</option>
          </select>
        </div>

        <div class="form-group">
          <label>Target Column <span class="optional">(Optional)</span></label>
          <input
              type="text"
              v-model="form.targetColumn"
              class="form-control"
              placeholder="e.g. 'peptide_seq'"
          />
          <small>Name of the column containing sequences.</small>
        </div>

        <div class="form-group">
          <label>K-mer Size</label>
          <input
              type="number"
              v-model="form.kmer"
              class="form-control"
              min="1"
              max="10"
          />
        </div>

        <div class="form-group">
          <label>Top N Entries</label>
          <input
              type="number"
              v-model="form.topN"
              class="form-control"
              min="1"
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

.upload-zone:hover, .upload-zone.dragging {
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
  transition: .4s;
}

.slider:before {
  position: absolute;
  content: "";
  height: 20px;
  width: 20px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .4s;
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
</style>