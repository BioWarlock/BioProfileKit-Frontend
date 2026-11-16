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

export interface SubmitJobForm {
  file: File;
  tax: boolean;
  func: 'cog' | 'go' | null;
  uniprot: 'swissprot' | 'trembl' | null;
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

/** Error thrown for non-2xx API responses; carries the HTTP status. */
export class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export interface ApiError {
  detail: string | { loc: (string | number)[]; msg: string; type: string }[];
}

// Report tabs: maps tab name → filename in renders/
export const REPORT_FILES: Record<string, string> = {
  overview:     'numeric_data.html',
  columns:      'columns.html',
  multivariate: 'general_statistics.html',
}

// ============================================================================
// Fetch Helper (with Auth)
// ============================================================================

export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await auth.getToken();

  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(url, { ...options, headers });
}

// ============================================================================
// Local Storage Helpers
// ============================================================================

const LOCAL_STORAGE_KEY = 'bpk_job_history';

function saveJobIdLocally(jobId: string) {
  const current = getLocalJobIds();
  if (!current.includes(jobId)) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([jobId, ...current]));
  }
}

export function getLocalJobIds(): string[] {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

// ============================================================================
// Report CSS Injection
// ============================================================================

/**
 * CSS injected into every report iframe.
 *
 * Goals:
 * - Load Bootstrap 5 from CDN for layout and component structure
 * - Override Bootstrap's default --bs-primary / semantic colors with the
 *   WebService color palette (BPK-Pink #932263, BPK-Dark-Grey #3D4756)
 * - Carry over the BPK-specific utility classes from colorscheme.css
 *   (btn-cb-outline-primary, cb-pink-link, navbar-cb-dark, badge colors)
 * - Remove the iframe's own background so it blends with the Vue app
 * - Hide any residual navbar/footer that slipped through stripping
 *
 * What we intentionally do NOT do:
 * - Load the BioProfileKit bootstrap.css / cb.css from disk — we replace them
 * - Apply Vue app fonts or base.css body rules — the iframe is self-contained
 */
const REPORT_IFRAME_CSS = `
/* ── Bootstrap 5 (layout, components, utilities) ─────────────────────────── */
@import url('https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css');

/* ── WebService color palette ─────────────────────────────────────────────── */
:root {
  /* BioProfileKit brand colors */
  --bpk-pink:        #932263;
  --bpk-pink-hover:  #A83665;
  --bpk-pink-border: #D27897;
  --bpk-dark:        #3D4756;   /* used for bg-dark, navbar */
  --bpk-grey:        #A1ACBD;

  /* Override Bootstrap semantic tokens */
  --bs-primary:      #932263;
  --bs-primary-rgb:  147, 34, 99;
  --bs-dark:         #3D4756;
  --bs-dark-rgb:     61, 71, 86;
  --bs-secondary:    #3D4756;
  --bs-secondary-rgb: 61, 71, 86;
}

/* ── Bootstrap utility overrides ──────────────────────────────────────────── */

/* bg-primary → BPK Pink */
.bg-primary   { background-color: var(--bpk-pink) !important; }
/* bg-dark / bg-secondary → BPK Dark Grey */
.bg-dark      { background-color: var(--bpk-dark) !important; }
.bg-secondary { background-color: var(--bpk-dark) !important; }

/* Progress bars */
.progress-bar.bg-primary { background-color: var(--bpk-pink) !important; }

/* Badges */
.badge.bg-primary { background-color: var(--bpk-pink) !important; }

/* Links */
a { color: var(--bpk-pink); }
a:hover { color: var(--bpk-pink-hover); }

/* Buttons — Bootstrap default primary */
.btn-primary {
  --bs-btn-bg:             var(--bpk-pink);
  --bs-btn-border-color:   var(--bpk-pink);
  --bs-btn-hover-bg:       var(--bpk-pink-hover);
  --bs-btn-hover-border-color: var(--bpk-pink-border);
  --bs-btn-active-bg:      var(--bpk-pink-hover);
  color: #fff;
}
.btn-outline-primary {
  --bs-btn-color:          var(--bpk-pink);
  --bs-btn-border-color:   var(--bpk-pink);
  --bs-btn-hover-bg:       var(--bpk-pink-hover);
  --bs-btn-hover-color:    #fff;
  --bs-btn-active-bg:      var(--bpk-pink-hover);
}

/* ── BPK-specific classes (from colorscheme.css) ──────────────────────────── */

/* btn-cb-outline-primary (used in column filter buttons) */
.btn-cb-outline-primary {
  --bs-btn-color:          var(--bpk-pink);
  --bs-btn-border-color:   var(--bpk-pink);
  --bs-btn-hover-color:    #fff;
  --bs-btn-hover-bg:       var(--bpk-pink-hover);
  --bs-btn-hover-border-color: var(--bpk-pink-border);
  --bs-btn-active-color:   #fff;
  --bs-btn-active-bg:      var(--bpk-pink-hover);
  --bs-btn-active-border-color: var(--bpk-pink-border);
  --bs-btn-disabled-color: var(--bpk-pink);
  --bs-btn-disabled-bg:    transparent;
  --bs-btn-disabled-border-color: var(--bpk-pink);
}

/* cb-pink-link */
.cb-pink-link       { color: var(--bpk-pink) !important; text-decoration: none; }
.cb-pink-link:hover { color: var(--bpk-pink-hover) !important; text-decoration: underline; }

/* navbar-cb-dark */
.navbar-cb-dark,
.navbar[data-cb-theme=internal] {
  --bs-navbar-color:              rgba(255,255,255,0.55);
  --bs-navbar-hover-color:        rgba(255,255,255,0.75);
  --bs-navbar-active-color:       #fff;
  --bs-navbar-brand-color:        #fff;
  --bs-navbar-brand-hover-color:  #fff;
  background-color:               var(--bpk-dark) !important;
}

/* Pagination */
ul.pagination li.page-item .page-link {
  color:  var(--bpk-pink);
  border: 1px solid var(--bpk-pink);
}
ul.pagination li.page-item .page-link:hover,
ul.pagination li.page-item.active .page-link {
  background-color: var(--bpk-pink-hover);
  border-color:     var(--bpk-pink-hover);
  color: #fff;
}

/* Nav tabs */
.nav-tabs .nav-link        { color: var(--bpk-pink); }
.nav-tabs .nav-link.active { color: var(--bpk-pink); }

/* Search inputs */
input.form-control[type="search"] {
  color:      var(--bpk-pink);
  border:     1px solid var(--bpk-pink);
  box-shadow: inset 0 3px 5px rgba(0,0,0,0.125);
}

/* DataTables first-column bold (dup_table) */
#dup_table tbody td:first-child { font-weight: bold; }

/* ── Layout fixes ─────────────────────────────────────────────────────────── */

/* Transparent background — blends with Vue app */
html, body { background: transparent !important; }

/* Navbar/footer safety net (in case stripping missed something) */
nav.navbar { display: none !important; }
footer     { display: none !important; }

/* Hide the heading row (h1 + description paragraph) that each report
   renders at the top. The comment in the HTML is <!-- Heading Row-->;
   the element is always the first .row inside the first .container.
   We target it via the h1 with class font-weight-light and hide its
   parent row, which is always the direct first .row child. */
h1.font-weight-light { display: none !important; }
h1.font-weight-light + p { display: none !important; }
/* Also collapse the row wrapper itself so its my-5 / mt-5 margin doesn't
   leave a blank gap at the top */
.row:has(h1.font-weight-light) { display: none !important; }

/* Remove top margin/padding that was sized to sit below a fixed navbar */
#content-wrap { padding-top: 1.5rem; }

.column-item {
  content-visibility: visible !important;
  contain-intrinsic-block-size: auto !important;
}
`.trim();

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
  if (form.func) formData.append('func', form.func);
  if (form.uniprot) formData.append('uniprot', form.uniprot);
  if (form.target_column) formData.append('target_column', form.target_column);
  formData.append('kmer', String(form.kmer));
  formData.append('top_n', String(form.top_n));

  const response = await fetchWithAuth(`${API_BASE}/jobs`, { method: 'POST', body: formData });

  if (!response.ok) {
    if (response.status === 401) throw new HttpError('Session expired or unauthorized.', 401);
    const errorText = await response.text();
    try {
      throw new HttpError(JSON.stringify(JSON.parse(errorText)), response.status);
    } catch {
      throw new HttpError(errorText || 'Unknown error from server', response.status);
    }
  }

  const data: BioProfileKitResponse = await response.json();

  // safe job-id locally
  saveJobIdLocally(data.job_id);

  return data;
}

/**
 * Get details for a specific job
 */
export async function getJob(jobId: string): Promise<BioProfileKitResponse> {
  const response = await fetchWithAuth(`${API_BASE}/jobs/${jobId}`);
  if (!response.ok) throw new Error(`Failed to fetch job ${jobId}`);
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

/**
 * Fetch a report HTML file, inject the WebService CSS, strip navbar/footer.
 *
 * The injected CSS (REPORT_IFRAME_CSS):
 *   1. Loads Bootstrap 5 from CDN
 *   2. Remaps Bootstrap semantic tokens to BPK colors (#932263 pink, #3D4756 dark)
 *   3. Carries over BPK-specific utility classes (btn-cb-outline-primary etc.)
 *
 * This replaces the original bootstrap.css + cb.css from the CLI tool with
 * a stylesheet consistent with the Vue WebService's color palette.
 */
export async function fetchReportHtml(jobId: string, filename: string): Promise<string | null> {
  const url = `${API_BASE}/jobs/${jobId}/view/renders/${filename}`;
  const response = await fetchWithAuth(url);
  if (!response.ok) return null;

  let html = await response.text();

  // Rewrite relative static asset references to absolute API paths
  const assetBase = `${API_BASE}/jobs/${jobId}/view/`;
  html = html.replace(/(?:href|src)="(static\/[^"]+)"/g, (match, path) => {
    const attr = match.startsWith('href') ? 'href' : 'src';
    return `${attr}="${assetBase}${path}"`;
  });
  html = html.replace(/src="\.\.\/static\//g, `src="${assetBase}static/`);

  // Strip original CSS links (bootstrap.css, cb.css) — we replace them
  html = html.replace(/<link[^>]+(?:bootstrap\.css|cb\.css)[^>]*>/gi, '');

  // Strip navbar and footer
  html = html.replace(/<nav\b[^>]*class="[^"]*navbar[^"]*"[\s\S]*?<\/nav>/i, '');
  html = html.replace(/<footer[\s\S]*?<\/footer>/i, '');

  // Inject WebService CSS into <head>
  const styleTag = `<style>\n${REPORT_IFRAME_CSS}\n</style>`;
  html = html.replace('</head>', `${styleTag}\n</head>`);

  return html;
}