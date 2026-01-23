/**
 * BioProfileKit API Client
 * TypeScript client for the REST API
 */

import auth from '../auth';

const API_BASE = '/api';

// ============================================================================
// Types
// ============================================================================

export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed';

// Payload, das vom Submit-Formular kommt (Option B)
export interface SubmitJobForm {
  file: File;
  tax: boolean;
  func: 'cog' | 'go' | null;
  target_column?: string | null;
  kmer: number;
  top_n: number;
}

export interface BioProfileKitResponse {
  job_id: string;
  status: JobStatus;
  started_at?: string | null;
  finished_at?: string | null;
  output_dir?: string | null;
  files: string[];
  cmd: string[];
  exit_code?: number | null;
  error?: string | null;
}

export interface ApiError {
  detail: string | { loc: (string | number)[]; msg: string; type: string }[];
}

// ============================================================================
// Fetch Helper (mit Auth)
// ============================================================================

async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await auth.getToken();

  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // WICHTIG: Bei FormData KEIN Content-Type setzen, Browser macht das selbst.
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const config: RequestInit = {
    ...options,
    headers
  };

  return fetch(url, config);
}

// ============================================================================
// Local Storage Helpers (Simulating List Endpoint)
// ============================================================================

const LOCAL_STORAGE_KEY = 'bpk_job_history';

function saveJobIdLocally(jobId: string) {
  const current = getLocalJobIds();
  if (!current.includes(jobId)) {
    const updated = [jobId, ...current];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  }
}

export function getLocalJobIds(): string[] {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Submit a new job via multipart/form-data
 */
export async function submitJob(form: SubmitJobForm): Promise<BioProfileKitResponse> {
  const formData = new FormData();

  formData.append('file', form.file);
  formData.append('tax', String(form.tax));

  if (form.func) {
    formData.append('func', form.func);
  }

  if (form.target_column) {
    formData.append('target_column', form.target_column);
  }

  formData.append('kmer', String(form.kmer));
  formData.append('top_n', String(form.top_n));

  const response = await fetchWithAuth(`${API_BASE}/jobs`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Session expired or unauthorized.');
    }
    const errorText = await response.text();
    try {
      const errorData = JSON.parse(errorText);
      throw new Error(JSON.stringify(errorData));
    } catch {
      throw new Error(errorText || 'Unknown error from server');
    }
  }

  const data: BioProfileKitResponse = await response.json();

  // 🔹 Hier der Fix: Job-ID lokal speichern, damit der Helper nicht ungenutzt ist
  saveJobIdLocally(data.job_id);

  return data;
}

/**
 * Get details for a specific job
 */
export async function getJob(jobId: string): Promise<BioProfileKitResponse> {
  const response = await fetchWithAuth(`${API_BASE}/jobs/${jobId}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch job ${jobId}`);
  }

  return response.json();
}

/**
 * Download job results
 */
export function getJobDownloadUrl(jobId: string): string {
  return `${API_BASE}/jobs/${jobId}/download`;
}

export async function downloadJobResults(jobId: string) {
  const response = await fetchWithAuth(`${API_BASE}/jobs/${jobId}/download`);
  if (!response.ok) throw new Error('Download failed');

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `job_${jobId}_results.zip`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}