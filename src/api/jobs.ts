/**
 * BioProfileKit API Client
 * TypeScript client for the REST API
 */

// TODO: Pfad anpassen
const API_BASE = '/api';

// ============================================================================
// Types
// ============================================================================

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

// TODO whatever types we need

export interface JobResponse {
    // TODO
}

export interface JobCreateResponse {
    // TODO
}

export interface ApiError {
    detail: string;
}

// ============================================================================
// API Functions
// ============================================================================

// TODO