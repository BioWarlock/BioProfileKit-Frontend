/**
 * BioProfileKit API Client
 * TypeScript client for the REST API
 */

import auth from '../auth';

const API_BASE = '/api'; // Adjust if your proxy is different

// ============================================================================
// Types
// ============================================================================

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface BioProfileKitRequest {
    input_path: string;
    tax?: boolean;
    func?: 'cog' | 'go' | null;
    target_column?: string | null;
    extra_args?: string[];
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

async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
    const token = await auth.getToken();

    const headers = new Headers(options.headers);
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    // Ensure Content-Type is set if not provided (and body exists)
    if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
    }

    const config = {
        ...options,
        headers
    };

    return fetch(url, config);
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Submit a new job
 * Note: Since the API expects a server-side path, in a real app you would
 * upload the file to a staging area first. Here we pass the filename.
 */
export async function submitJob(payload: BioProfileKitRequest): Promise<BioProfileKitResponse> {
    const response = await fetchWithAuth(`${API_BASE}/jobs`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        // Handle 401 Unauthorized
        if (response.status === 401) {
            throw new Error("Session expired. Please login again.");
        }
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
    }

    const data = await response.json();

    // Save ID to local storage to simulate a "List" endpoint since the API lacks one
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
 * Returns the URL for the download action
 */
export function getJobDownloadUrl(jobId: string): string {
    return `${API_BASE}/jobs/${jobId}/download`;
}

/**
 *
 * @param jobId
 */
export async function downloadJobResults(jobId: string) {
    const response = await fetchWithAuth(`${API_BASE}/jobs/${jobId}/download`);
    if (!response.ok) throw new Error("Download failed");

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

// ============================================================================
// Local Storage Helpers (Simulating List Endpoint)
// ============================================================================

const LOCAL_STORAGE_KEY = 'bpk_job_history';

function saveJobIdLocally(jobId: string) {
    const current = getLocalJobIds();
    // Prepend new ID
    if (!current.includes(jobId)) {
        const updated = [jobId, ...current];
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
}

export function getLocalJobIds(): string[] {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
}