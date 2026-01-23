<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getJob, getLocalJobIds } from '../api/jobs'
import type { BioProfileKitResponse } from '../api/jobs'

const router = useRouter()
const jobs = ref<BioProfileKitResponse[]>([])
const loading = ref(true)

// Pagination
const currentPage = ref(1)
const pageSize = 10

const totalPages = computed(() => Math.ceil(jobs.value.length / pageSize))
const paginatedJobs = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return jobs.value.slice(start, end)
})

// Fetch Data
// Note: Since backend has no List endpoint, we fetch individual jobs from local ID history
onMounted(async () => {
  const localIds = getLocalJobIds()

  if (localIds.length === 0) {
    loading.value = false
    return
  }

  const promises = localIds.map(id =>
      getJob(id).catch(() => null) // Ignore failed fetches for deleted jobs
  )

  const results = await Promise.all(promises)
  // Filter out nulls and sort by start time (newest first)
  jobs.value = results.filter((j): j is BioProfileKitResponse => j !== null)
      .sort((a, b) => {
        const dateA = a.started_at ? new Date(a.started_at).getTime() : 0
        const dateB = b.started_at ? new Date(b.started_at).getTime() : 0
        return dateB - dateA
      })

  loading.value = false
})

const navigateToJob = (id: string) => {
  router.push({ name: 'job', params: { id } })
}

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}
</script>

<template>
  <div class="jobs-list-container">
    <div class="header-section">
      <h2>Job History</h2>
      <p>Overview of your submitted analysis jobs.</p>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading jobs...</p>
    </div>

    <div v-else-if="jobs.length === 0" class="empty-state">
      <p>No jobs found.</p>
      <RouterLink to="/submit" class="btn btn-primary">Submit your first Job</RouterLink>
    </div>

    <div v-else class="table-card">
      <table class="jobs-table">
        <thead>
        <tr>
          <th>Status</th>
          <th>Job ID</th>
          <th>Submitted At</th>
          <th>Output Files</th>
        </tr>
        </thead>
        <tbody>
        <tr
            v-for="job in paginatedJobs"
            :key="job.job_id"
            @click="navigateToJob(job.job_id)"
            class="job-row"
        >
          <td>
              <span class="status-badge" :class="job.status">
                {{ job.status }}
              </span>
          </td>
          <td class="mono">{{ job.job_id.substring(0, 8) }}...</td>
          <td>{{ formatDate(job.started_at) }}</td>
          <td>{{ job.files.length }} files</td>
        </tr>
        </tbody>
      </table>

      <div class="pagination" v-if="totalPages > 1">
        <button
            :disabled="currentPage === 1"
            @click="currentPage--"
            class="page-btn"
        >
          Previous
        </button>
        <span class="page-info">Page {{ currentPage }} of {{ totalPages }}</span>
        <button
            :disabled="currentPage === totalPages"
            @click="currentPage++"
            class="page-btn"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.jobs-list-container {
  max-width: 1000px;
  margin: 0 auto;
}

.header-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.header-section h2 {
  margin: 0;
  color: var(--color-heading);
}

.table-card {
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.jobs-table {
  width: 100%;
  border-collapse: collapse;
}

.jobs-table th {
  background: var(--color-background-soft);
  text-align: left;
  padding: 1rem;
  font-weight: 600;
  color: var(--color-heading);
  border-bottom: 1px solid var(--color-border);
}

.jobs-table td {
  padding: 1rem;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
}

.job-row {
  cursor: pointer;
  transition: background 0.1s;
}

.job-row:hover {
  background: #f9fafb;
}

.mono {
  font-family: monospace;
  color: var(--color-heading);
}

/* Status Badges */
.status-badge {
  padding: 0.25rem 0.6rem;
  border-radius: 99px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.status-badge.succeeded {
  background: #dcfce7;
  color: #166534;
}

.status-badge.failed {
  background: #fee2e2;
  color: #991b1b;
}

.status-badge.running {
  background: #dbeafe;
  color: #1e40af;
}

.status-badge.queued {
  background: #f3f4f6;
  color: #374151;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: var(--color-background-soft);
}

.page-btn {
  padding: 0.4rem 0.8rem;
  border: 1px solid var(--color-border);
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty-state, .loading-state {
  text-align: center;
  padding: 4rem;
  background: var(--color-background-soft);
  border-radius: 8px;
}

.spinner {
  border: 3px solid rgba(0,0,0,0.1);
  border-left-color: var(--color-primary);
  border-radius: 50%;
  width: 30px;
  height: 30px;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>