/**
 * BioProfileKit API Client
 * TypeScript client for the REST API
 */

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

// ============================================================================
// API Functions
// ============================================================================

/**
 * Submit a new job
 * Note: Since the API expects a server-side path, in a real app you would
 * upload the file to a staging area first. Here we pass the filename.
 */
export async function submitJob(payload: BioProfileKitRequest): Promise<BioProfileKitResponse> {
    const response = await fetch(`${API_BASE}/jobs`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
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
    const response = await fetch(`${API_BASE}/jobs/${jobId}`);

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