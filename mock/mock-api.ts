/**
 * In-memory mock of the BioProfileKit FastAPI backend for local frontend work.
 *
 * Mounted by the bpk-mock Vite plugin in front of Vite's own middlewares, so
 * every request to /api/* is answered here and never reaches the dev proxy.
 * Uses Node built-ins only.
 *
 * Endpoints (see BioProfileKit_Backend-openapi.json):
 *   GET  /api/health, /api/ready
 *   GET  /api/docs                         (simple HTML page, no auth)
 *   POST /api/jobs                         (multipart/form-data)
 *   GET  /api/jobs/{id}
 *   GET  /api/jobs/{id}/logs
 *   GET  /api/jobs/{id}/files
 *   GET  /api/jobs/{id}/view/{file_path}
 *   GET  /api/jobs/{id}/download           (real ZIP, stored entries)
 *
 * Every /api/jobs* request requires an `Authorization: Bearer …` header
 * (any value), like the real backend requires a Keycloak token.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

// ============================================================================
// Types & options
// ============================================================================

type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed'
type Outcome = 'succeeded' | 'failed'

export interface MockApiOptions {
    /** Artificial latency per request in ms (default 250). */
    delayMs?: number
    /** Time a new job stays queued, in ms (default 2000). */
    queuedMs?: number
    /** Time a new job stays running, in ms (default 6000). */
    runningMs?: number
    /**
     * Optional path to a real BPK CLI output directory. If set, succeeded jobs
     * list and serve files from there instead of the generated mock reports.
     */
    reportDir?: string
}

interface MockJob {
    id: string
    inputName: string
    cmd: string[]
    createdAt: number
    queuedMs: number
    runningMs: number
    outcome: Outcome
    /** Freeze the job in this state (fixture for queued UI). */
    holdStatus?: JobStatus
}

type Next = (err?: unknown) => void

// ============================================================================
// Fixtures
// ============================================================================

export const FIXTURE_JOB_IDS = {
    succeeded: '11111111-aaaa-4aaa-8aaa-000000000001',
    failed:    '22222222-bbbb-4bbb-8bbb-000000000002',
    running:   '33333333-cccc-4ccc-8ccc-000000000003',
    queued:    '44444444-dddd-4ddd-8ddd-000000000004',
} as const

const JOB_ROOT = '/data/jobs'
const MINUTE = 60_000

function buildCmd(id: string, inputName: string, opts: {
    tax?: boolean; func?: string | null; uniprot?: string | null
    targetColumn?: string | null; kmer?: number; topN?: number
} = {}): string[] {
    const cmd = ['bioprofilekit', '-i', `${JOB_ROOT}/${id}/${inputName}`, '-o', `${JOB_ROOT}/${id}`]
    if (opts.tax) cmd.push('--tax')
    if (opts.func) cmd.push('-f', opts.func)
    if (opts.uniprot) cmd.push('-u', opts.uniprot)
    if (opts.targetColumn) cmd.push('-tc', opts.targetColumn)
    cmd.push('-k', String(opts.kmer ?? 3), '-n', String(opts.topN ?? 10))
    return cmd
}

function createFixtures(now: number): MockJob[] {
    const { succeeded, failed, running, queued } = FIXTURE_JOB_IDS
    return [
        {
            id: succeeded, inputName: 'iedb_test.tsv',
            cmd: buildCmd(succeeded, 'iedb_test.tsv', { tax: true, targetColumn: 'binding_class', kmer: 3, topN: 10 }),
            createdAt: now - 30 * MINUTE, queuedMs: 4_000, runningMs: 47_300, outcome: 'succeeded',
        },
        {
            id: failed, inputName: 'broken_upload.csv',
            cmd: buildCmd(failed, 'broken_upload.csv', { func: 'go', uniprot: 'swissprot' }),
            createdAt: now - 12 * MINUTE, queuedMs: 2_000, runningMs: 3_100, outcome: 'failed',
        },
        {
            // Turns into "succeeded" ~30 s after the dev server started,
            // so live polling and the status transition can be watched.
            id: running, inputName: 'bakrep_sagalactiae.tsv',
            cmd: buildCmd(running, 'bakrep_sagalactiae.tsv', { func: 'cog', kmer: 4, topN: 20 }),
            createdAt: now - 5_000, queuedMs: 1_000, runningMs: 34_000, outcome: 'succeeded',
        },
        {
            id: queued, inputName: 'waiting_in_line.csv',
            cmd: buildCmd(queued, 'waiting_in_line.csv'),
            createdAt: now - 2 * MINUTE, queuedMs: Infinity, runningMs: 0, outcome: 'succeeded',
            holdStatus: 'queued',
        },
    ]
}

// ============================================================================
// Job state
// ============================================================================

function statusOf(job: MockJob, now = Date.now()): JobStatus {
    if (job.holdStatus) return job.holdStatus
    const elapsed = now - job.createdAt
    if (elapsed < job.queuedMs) return 'queued'
    if (elapsed < job.queuedMs + job.runningMs) return 'running'
    return job.outcome
}

function stemOf(fileName: string): string {
    return fileName.replace(/\.[^.]+$/, '')
}

function renderDirOf(job: MockJob): string {
    return `${stemOf(job.inputName)}_renders`
}

const REPORT_PAGES = ['numeric_data.html', 'columns.html', 'general_statistics.html', 'index.html'] as const
const STATIC_ASSETS = ['scripts.js', 'bpk_plot.js'] as const

function filesOf(job: MockJob, status: JobStatus, reportDir?: string): string[] {
    if (status === 'queued') return []
    if (status === 'running') return [job.inputName, 'job.log']
    if (status === 'failed') return [job.inputName, 'job.log']

    if (reportDir) return listDir(reportDir)

    const dir = renderDirOf(job)
    return [
        job.inputName,
        'job.log',
        ...REPORT_PAGES.map(p => `${dir}/${p}`),
        `${dir}/results.json`,
        ...STATIC_ASSETS.map(a => `${dir}/static/${a}`),
    ]
}

function toResponse(job: MockJob, reportDir?: string) {
    const status = statusOf(job)
    const startedAt = job.createdAt + job.queuedMs
    const finishedAt = startedAt + job.runningMs
    const done = status === 'succeeded' || status === 'failed'

    return {
        job_id: job.id,
        status,
        started_at: status === 'queued' ? null : new Date(startedAt).toISOString(),
        finished_at: done ? new Date(finishedAt).toISOString() : null,
        output_dir: `${JOB_ROOT}/${job.id}`,
        files: filesOf(job, status, reportDir),
        cmd: job.cmd,
        exit_code: status === 'succeeded' ? 0 : status === 'failed' ? 1 : null,
        error: status === 'failed'
            ? 'bioprofilekit exited with code 1: could not parse input file (inconsistent number of columns in line 42)'
            : null,
    }
}

// ============================================================================
// Logs
// ============================================================================

function logTimestamp(ms: number): string {
    return new Date(ms).toISOString()
}

function successLog(job: MockJob, partial: boolean): string {
    const t0 = job.createdAt + job.queuedMs
    const lines = [
        `time=${logTimestamp(t0)} level=INFO msg="job started" job_id=${job.id}`,
        '==================================================',
        ' BioProfileKit 1.0.0 — mock run',
        '==================================================',
        `▶ Loading input file ${job.inputName}`,
        '✓ Loaded 2,000 rows × 14 columns',
        '▶ Detecting column types',
        '  protein      : peptide_sequence',
        '  dna          : —',
        '  lab measure  : ic50_nm, half_life_h',
        '✓ Column types detected',
        '▶ Numeric analysis',
    ]
    if (partial) return lines.join('\n') + '\n'

    lines.push(
        '✓ Numeric analysis done',
        '▶ Sequence profiling (k=3)',
        '✓ Sequence profiling done',
        '▶ Rendering HTML reports',
        '✓ Reports written',
        '--------------------------------------------------',
        'QUALITY ASSESSMENT',
        '--------------------------------------------------',
        '[PASS] Missing values below threshold (0.8 %)',
        '[PASS] No invalid sequence characters',
        '[WARN] 3 duplicate rows found',
        "[FAIL] Column 'assay_type' has a constant value",
        'Overall: MINOR issues',
        `Done in ${(job.runningMs / 1000).toFixed(1)}s`,
        `time=${logTimestamp(t0 + job.runningMs)} level=INFO msg="job finished" exit_code=0`,
    )
    return lines.join('\n') + '\n'
}

function failedLog(job: MockJob): string {
    const t0 = job.createdAt + job.queuedMs
    return [
        `time=${logTimestamp(t0)} level=INFO msg="job started" job_id=${job.id}`,
        `▶ Loading input file ${job.inputName}`,
        'ERROR: Could not parse input file — inconsistent number of columns in line 42',
        `time=${logTimestamp(t0 + job.runningMs)} level=ERROR msg="job failed" exit_code=1`,
    ].join('\n') + '\n'
}

/**
 * Encode text the way Python's str(bytes) does (b'…\xe2\x80\x94…'). The
 * failed fixture uses this so JobView's decodeBytesRepr() path stays covered.
 */
function toPythonBytesRepr(text: string): string {
    let out = "b'"
    for (const byte of Buffer.from(text, 'utf-8')) {
        if (byte === 0x5c) out += '\\\\'
        else if (byte === 0x27) out += "\\'"
        else if (byte === 0x0a) out += '\\n'
        else if (byte === 0x09) out += '\\t'
        else if (byte === 0x0d) out += '\\r'
        else if (byte >= 0x20 && byte < 0x7f) out += String.fromCharCode(byte)
        else out += '\\x' + byte.toString(16).padStart(2, '0')
    }
    return out + "'"
}

function logOf(job: MockJob): string | null {
    const status = statusOf(job)
    if (status === 'queued') return null
    if (status === 'running') return successLog(job, true)
    if (status === 'failed') {
        return job.id === FIXTURE_JOB_IDS.failed ? toPythonBytesRepr(failedLog(job)) : failedLog(job)
    }
    return successLog(job, false)
}

// ============================================================================
// Generated reports
// ============================================================================

function escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

const REPORT_TITLES: Record<string, string> = {
    'numeric_data.html': 'Analysis Overview',
    'columns.html': 'Column Analysis',
    'general_statistics.html': 'Multivariate Statistics',
    'index.html': 'Report Index',
}

/**
 * Mimics the structure of the CLI's Jinja2 reports closely enough to exercise
 * fetchReportHtml() and patchReportHtml(): navbar + footer (stripped), heading
 * row (hidden via CSS), bootstrap.css/cb.css links (removed), #cbPill and its
 * inline script (removed), relative static/ scripts (inlined with auth) and
 * links between reports (routed to tabs via postMessage).
 */
function reportPage(job: MockJob, page: string): string {
    const title = REPORT_TITLES[page] ?? page
    const nav = Object.entries(REPORT_TITLES)
        .filter(([p]) => p !== 'index.html')
        .map(([p, t]) => `<li class="nav-item"><a class="nav-link${p === page ? ' active' : ''}" href="${p}">${t}</a></li>`)
        .join('')

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>BioProfileKit — ${title}</title>
  <link rel="stylesheet" href="static/bootstrap.css">
  <link rel="stylesheet" href="static/cb.css">
</head>
<body>
<nav class="navbar navbar-expand-lg navbar-cb-dark">
  <div class="container"><a class="navbar-brand" href="index.html">BioProfileKit</a><ul class="navbar-nav">${nav}</ul></div>
</nav>
<div id="content-wrap">
  <div class="container">
    <!-- Heading Row-->
    <div class="row my-5">
      <div class="col"><h1 class="font-weight-light">${title}</h1><p>Report for ${escapeHtml(job.inputName)}</p></div>
    </div>
    <div class="alert alert-warning" role="alert">
      <strong>Mock report.</strong> Generated by the frontend mock (mock/mock-api.ts), not by the BioProfileKit CLI.
    </div>
    ${reportBody(page)}
    <p class="mt-4 text-muted small" id="scripts-status">static/scripts.js not loaded</p>
  </div>
</div>
<button id="cbPill" type="button">Colorblind mode</button><span id="cbLabel">off</span>
<script>
  var pill = document.getElementById('cbPill');
  pill.addEventListener('click', function () { document.body.classList.toggle('cb'); });
</script>
<script src="static/scripts.js"></script>
<script src="static/bpk_plot.js"></script>
<script>
  document.querySelectorAll('[data-bpk-plot]').forEach(function (el) {
    window.bpkPlot(el, JSON.parse(el.getAttribute('data-bpk-plot')));
  });
</script>
<footer class="py-4 bg-dark text-white"><div class="container">BioProfileKit mock footer</div></footer>
</body>
</html>`
}

function reportBody(page: string): string {
    const plot = (id: string, values: Record<string, number>) =>
        `<div class="plotly-graph-div" id="${id}" data-bpk-plot='${JSON.stringify(values)}'></div>`

    switch (page) {
        case 'numeric_data.html':
            return `
    <div class="row g-3">
      <div class="col-md-4"><div class="card"><div class="card-body"><h5>Rows</h5><p class="display-6">2,000</p></div></div></div>
      <div class="col-md-4"><div class="card"><div class="card-body"><h5>Columns</h5><p class="display-6">14</p></div></div></div>
      <div class="col-md-4"><div class="card"><div class="card-body"><h5>Quality</h5><span class="badge bg-warning text-dark">MINOR</span> <span class="badge bg-primary">3 warnings</span></div></div></div>
    </div>
    <h4 class="mt-4">Missing values per column</h4>
    ${plot('plot-missing', { peptide_sequence: 0, ic50_nm: 12, half_life_h: 31, host: 4, assay_type: 0 })}
    <p class="mt-3">Continue with the <a href="columns.html">column analysis</a> or the <a href="general_statistics.html">multivariate statistics</a>.</p>`

        case 'columns.html':
            return `
    <input class="form-control mb-3" type="search" placeholder="Filter columns…">
    <div class="btn-group mb-3"><button class="btn btn-cb-outline-primary active">All</button><button class="btn btn-cb-outline-primary">Numeric</button><button class="btn btn-cb-outline-primary">Sequence</button></div>
    <div class="column-item card mb-3"><div class="card-body">
      <h5>peptide_sequence <span class="badge bg-secondary">protein</span></h5>
      <p>Invalid sequences: <code>2</code> — ambiguous residues X/B/Z detected.</p>
      ${plot('plot-kmer', { AAA: 41, LLG: 37, GLL: 33, KLV: 29, VLL: 25 })}
    </div></div>
    <div class="column-item card mb-3"><div class="card-body">
      <h5>ic50_nm <span class="badge bg-secondary">lab measure</span></h5>
      <table class="table table-sm" id="dup_table"><thead><tr><th>Value</th><th>Count</th></tr></thead>
      <tbody><tr><td>500.0</td><td>14</td></tr><tr><td>50.0</td><td>9</td></tr><tr><td>5000.0</td><td>6</td></tr></tbody></table>
    </div></div>
    <ul class="pagination"><li class="page-item active"><a class="page-link" href="#">1</a></li><li class="page-item"><a class="page-link" href="#">2</a></li></ul>
    <p>Back to the <a href="numeric_data.html">overview</a>.</p>`

        case 'general_statistics.html':
            return `
    <h4>Correlation with target column</h4>
    ${plot('plot-corr', { ic50_nm: 0.62, half_life_h: 0.21, length: -0.18, gravy: 0.44 })}
    <table class="table table-striped mt-3"><thead><tr><th>Pair</th><th>Pearson r</th></tr></thead>
    <tbody><tr><td>ic50_nm × gravy</td><td>0.44</td></tr><tr><td>length × half_life_h</td><td>-0.18</td></tr></tbody></table>
    <p>See also the <a href="columns.html">column analysis</a>.</p>`

        default:
            return `<ul>
      <li><a href="numeric_data.html">Analysis Overview</a></li>
      <li><a href="columns.html">Column Analysis</a></li>
      <li><a href="general_statistics.html">Multivariate Statistics</a></li>
    </ul>`
    }
}

const STATIC_JS: Record<string, string> = {
    'scripts.js': `/* mock static/scripts.js */
(function () {
  var el = document.getElementById('scripts-status');
  if (el) el.textContent = 'static/scripts.js loaded (inlined with auth)';
})();
`,
    'bpk_plot.js': `/* mock static/bpk_plot.js — tiny SVG bar chart instead of Plotly */
window.bpkPlot = function (el, values) {
  var keys = Object.keys(values), w = 560, rowH = 26, labelW = 140;
  var max = Math.max.apply(null, keys.map(function (k) { return Math.abs(values[k]); })) || 1;
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ' + w + ' ' + (keys.length * rowH) + '">';
  keys.forEach(function (k, i) {
    var v = values[k], bw = Math.abs(v) / max * (w - labelW - 60), y = i * rowH;
    svg += '<text x="0" y="' + (y + 17) + '" font-size="12">' + k + '</text>';
    svg += '<rect x="' + labelW + '" y="' + (y + 4) + '" width="' + bw + '" height="' + (rowH - 8) + '" fill="#932263" rx="3"></rect>';
    svg += '<text x="' + (labelW + bw + 6) + '" y="' + (y + 17) + '" font-size="12">' + v + '</text>';
  });
  el.innerHTML = svg + '</svg>';
};
`,
}

function resultsJson(job: MockJob): string {
    return JSON.stringify({
        mock: true,
        input: job.inputName,
        rows: 2000,
        columns: 14,
        quality: { overall: 'MINOR', pass: 2, warn: 1, fail: 1 },
    }, null, 2)
}

// ============================================================================
// File serving (generated or from a real report directory)
// ============================================================================

const RENDER_DIR_RE = /^(?:[^/]+_)?renders$/

function listDir(root: string): string[] {
    const out: string[] = []
    const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name)
            if (entry.isDirectory()) walk(full)
            else out.push(path.relative(root, full).split(path.sep).join('/'))
        }
    }
    try { walk(root) } catch (e) { console.warn('[bpk-mock] cannot read BPK_MOCK_REPORT_DIR', e) }
    return out.sort()
}

/**
 * Candidate paths for a requested file. The frontend asks for the legacy
 * `renders/<file>` and for `static/` or `renders/static/`, while newer CLI
 * output uses `<stem>_renders/`. Try all spellings.
 */
function candidatePaths(filePath: string, renderDir: string): string[] {
    const parts = filePath.split('/')
    const candidates = [filePath]
    if (parts.length > 1 && RENDER_DIR_RE.test(parts[0])) {
        const rest = parts.slice(1).join('/')
        candidates.push(`renders/${rest}`, `${renderDir}/${rest}`)
        if (rest.startsWith('static/')) candidates.push(rest)
    }
    if (parts[0] === 'static') candidates.push(`renders/${filePath}`, `${renderDir}/${filePath}`)
    return [...new Set(candidates)]
}

/** Top-level report directories (`renders/`, `<stem>_renders/`) in a real CLI output dir. */
function renderDirsIn(root: string): string[] {
    try {
        const dirs = fs.readdirSync(root, { withFileTypes: true })
            .filter(e => e.isDirectory() && RENDER_DIR_RE.test(e.name))
            .map(e => e.name)
        return dirs.length > 0 ? dirs : ['renders']
    } catch {
        return ['renders']
    }
}

function readFromReportDir(root: string, candidates: string[]): Buffer | null {
    const base = path.resolve(root)
    for (const rel of candidates) {
        const full = path.resolve(base, rel)
        if (full !== base && !full.startsWith(base + path.sep)) continue // no traversal
        try {
            if (fs.statSync(full).isFile()) return fs.readFileSync(full)
        } catch { /* try next */ }
    }
    return null
}

function generatedFile(job: MockJob, filePath: string): string | null {
    if (filePath === 'job.log') return logOf(job)
    if (filePath === job.inputName) return 'col_a\tcol_b\n1\tACGT\n2\tTTGA\n'

    const parts = filePath.split('/')
    let rest = filePath
    if (parts.length > 1 && RENDER_DIR_RE.test(parts[0])) rest = parts.slice(1).join('/')

    if (rest.startsWith('static/')) {
        const asset = rest.slice('static/'.length)
        return STATIC_JS[asset] ?? (asset.endsWith('.css') ? '/* mock stylesheet */' : null)
    }
    if (rest === 'results.json') return resultsJson(job)
    if ((REPORT_PAGES as readonly string[]).includes(rest)) return reportPage(job, rest)
    return null
}

const CONTENT_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.log': 'text/plain; charset=utf-8',
    '.tsv': 'text/tab-separated-values; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
}

// ============================================================================
// ZIP (stored, no compression — enough for the download button)
// ============================================================================

const CRC_TABLE = (() => {
    const table = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
        let c = n
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
        table[n] = c >>> 0
    }
    return table
})()

function crc32(buf: Buffer): number {
    let c = 0xffffffff
    for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
}

function buildZip(entries: { name: string; data: Buffer }[]): Buffer {
    const locals: Buffer[] = []
    const centrals: Buffer[] = []
    let offset = 0

    for (const { name, data } of entries) {
        const nameBuf = Buffer.from(name, 'utf-8')
        const crc = crc32(data)

        const local = Buffer.alloc(30)
        local.writeUInt32LE(0x04034b50, 0)
        local.writeUInt16LE(20, 4)          // version needed
        local.writeUInt16LE(0x0800, 6)      // UTF-8 names
        local.writeUInt16LE(0, 8)           // stored
        local.writeUInt32LE(0, 10)          // time/date
        local.writeUInt32LE(crc, 14)
        local.writeUInt32LE(data.length, 18)
        local.writeUInt32LE(data.length, 22)
        local.writeUInt16LE(nameBuf.length, 26)
        local.writeUInt16LE(0, 28)
        locals.push(local, nameBuf, data)

        const central = Buffer.alloc(46)
        central.writeUInt32LE(0x02014b50, 0)
        central.writeUInt16LE(20, 4)
        central.writeUInt16LE(20, 6)
        central.writeUInt16LE(0x0800, 8)
        central.writeUInt16LE(0, 10)
        central.writeUInt32LE(0, 12)
        central.writeUInt32LE(crc, 16)
        central.writeUInt32LE(data.length, 20)
        central.writeUInt32LE(data.length, 24)
        central.writeUInt16LE(nameBuf.length, 28)
        central.writeUInt32LE(offset, 42)
        centrals.push(central, nameBuf)

        offset += 30 + nameBuf.length + data.length
    }

    const centralBuf = Buffer.concat(centrals)
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0)
    end.writeUInt16LE(entries.length, 8)
    end.writeUInt16LE(entries.length, 10)
    end.writeUInt32LE(centralBuf.length, 12)
    end.writeUInt32LE(offset, 16)

    return Buffer.concat([...locals, centralBuf, end])
}

// ============================================================================
// Multipart parsing (just enough for POST /jobs)
// ============================================================================

interface ParsedForm {
    fields: Record<string, string>
    fileName: string | null
}

function parseMultipart(body: Buffer, contentType: string): ParsedForm {
    const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType)
    const result: ParsedForm = { fields: {}, fileName: null }
    if (!match) return result

    const boundary = '--' + (match[1] ?? match[2])
    // latin1 keeps a 1:1 byte mapping, so binary file content cannot break parsing.
    for (const part of body.toString('latin1').split(boundary)) {
        const sep = part.indexOf('\r\n\r\n')
        if (sep === -1) continue
        const headers = part.slice(0, sep)
        const name = /name="([^"]*)"/i.exec(headers)?.[1]
        if (!name) continue
        const fileName = /filename="([^"]*)"/i.exec(headers)?.[1]
        if (fileName !== undefined) {
            result.fileName = Buffer.from(fileName, 'latin1').toString('utf-8') || null
            continue
        }
        const value = part.slice(sep + 4).replace(/\r\n$/, '')
        result.fields[name] = Buffer.from(value, 'latin1').toString('utf-8')
    }
    return result
}

function readBody(req: IncomingMessage): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => chunks.push(c))
        req.on('end', () => resolve(Buffer.concat(chunks)))
        req.on('error', reject)
    })
}

// ============================================================================
// HTTP helpers
// ============================================================================

function send(res: ServerResponse, status: number, body: string | Buffer, contentType: string) {
    res.statusCode = status
    res.setHeader('Content-Type', contentType)
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-BPK-Mock', '1')
    res.end(body)
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
    send(res, status, JSON.stringify(data), 'application/json')
}

function validationError(loc: (string | number)[], msg: string, type: string) {
    return { detail: [{ loc, msg, type }] }
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

const DOCS_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>BPK Mock API</title>
<style>body{font-family:system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem;color:#3D4756}code{background:#f3f4f6;padding:.1rem .3rem;border-radius:4px}h1{color:#932263}</style>
</head><body><h1>BioProfileKit mock API</h1>
<p>This page replaces the FastAPI Swagger UI while running <code>npm run dev:mock</code>. See <code>mock/README.md</code>.</p>
<ul>
<li><code>POST /api/jobs</code> — multipart form (file, tax, func, uniprot, target_column, kmer, top_n)</li>
<li><code>GET /api/jobs/{id}</code>, <code>/logs</code>, <code>/files</code>, <code>/view/{path}</code>, <code>/download</code></li>
<li><code>GET /api/health</code>, <code>/api/ready</code></li>
</ul>
<h2>Scenarios (by uploaded file name)</h2>
<ul>
<li><code>…mock-401…</code> → 401 on submit</li>
<li><code>…mock-422…</code> → 422 validation error</li>
<li><code>…mock-500…</code> → 500 server error</li>
<li><code>…fail…</code> → job is accepted and ends as <em>failed</em></li>
<li>anything else → queued → running → succeeded</li>
</ul></body></html>`

// ============================================================================
// Middleware
// ============================================================================

export function createMockApi(options: MockApiOptions = {}) {
    const delayMs = options.delayMs ?? 250
    const queuedMs = options.queuedMs ?? 2_000
    const runningMs = options.runningMs ?? 6_000
    const reportDir = options.reportDir

    const jobs = new Map<string, MockJob>()
    for (const job of createFixtures(Date.now())) jobs.set(job.id, job)

    async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
        const url = new URL(req.url ?? '/', 'http://mock.local')
        const route = url.pathname.replace(/^\/api/, '') || '/'
        const method = req.method ?? 'GET'

        if (delayMs > 0) await sleep(delayMs)

        // ── Public endpoints ────────────────────────────────────────────────
        if (method === 'GET' && route === '/health') return sendJson(res, 200, { status: 'ok' })
        if (method === 'GET' && route === '/ready') return sendJson(res, 200, { status: 'ready' })
        if (method === 'GET' && (route === '/docs' || route === '/docs/')) {
            return send(res, 200, DOCS_HTML, 'text/html; charset=utf-8')
        }

        if (!route.startsWith('/jobs')) return sendJson(res, 404, { detail: 'Not Found' })

        // ── Auth ────────────────────────────────────────────────────────────
        if (!/^Bearer\s+\S+/i.test(req.headers.authorization ?? '')) {
            return sendJson(res, 401, { detail: 'Not authenticated' })
        }

        // ── POST /jobs ──────────────────────────────────────────────────────
        if (route === '/jobs' || route === '/jobs/') {
            if (method !== 'POST') return sendJson(res, 405, { detail: 'Method Not Allowed' })

            const form = parseMultipart(await readBody(req), req.headers['content-type'] ?? '')
            const fileName = form.fileName
            if (!fileName) return sendJson(res, 422, validationError(['body', 'file'], 'Field required', 'missing'))

            if (/mock-401/i.test(fileName)) return sendJson(res, 401, { detail: 'Token expired' })
            if (/mock-422/i.test(fileName)) {
                return sendJson(res, 422, validationError(['body', 'kmer'], 'Input should be less than or equal to 10', 'less_than_equal'))
            }
            if (/mock-500/i.test(fileName)) return send(res, 500, 'Internal Server Error', 'text/plain')

            const kmer = Number(form.fields.kmer ?? 3)
            const topN = Number(form.fields.top_n ?? 10)
            if (!Number.isInteger(kmer)) return sendJson(res, 422, validationError(['body', 'kmer'], 'Input should be a valid integer', 'int_parsing'))
            if (!Number.isInteger(topN)) return sendJson(res, 422, validationError(['body', 'top_n'], 'Input should be a valid integer', 'int_parsing'))

            const id = randomUUID()
            const job: MockJob = {
                id,
                inputName: path.basename(fileName),
                cmd: buildCmd(id, path.basename(fileName), {
                    tax: form.fields.tax === 'true',
                    func: form.fields.func ?? null,
                    uniprot: form.fields.uniprot ?? null,
                    targetColumn: form.fields.target_column ?? null,
                    kmer,
                    topN,
                }),
                createdAt: Date.now(),
                queuedMs,
                runningMs,
                outcome: /fail/i.test(fileName) ? 'failed' : 'succeeded',
            }
            jobs.set(id, job)
            console.info(`[bpk-mock] job ${id} created (${job.inputName} → ${job.outcome})`)
            return sendJson(res, 201, toResponse(job, reportDir))
        }

        // ── /jobs/{id}[/…] ──────────────────────────────────────────────────
        const m = /^\/jobs\/([^/]+)(?:\/(logs|files|download|view)(?:\/(.*))?)?\/?$/.exec(route)
        if (!m) return sendJson(res, 404, { detail: 'Not Found' })
        if (method !== 'GET') return sendJson(res, 405, { detail: 'Method Not Allowed' })

        const [, id, sub, rest] = m
        const job = jobs.get(id)
        if (!job) return sendJson(res, 404, { detail: `Job ${id} not found` })
        const status = statusOf(job)

        if (!sub) return sendJson(res, 200, toResponse(job, reportDir))

        if (sub === 'files') return sendJson(res, 200, filesOf(job, status, reportDir))

        if (sub === 'logs') {
            const log = logOf(job)
            if (log === null) return sendJson(res, 404, { detail: 'Log not available yet' })
            return send(res, 200, log, 'text/plain; charset=utf-8')
        }

        if (sub === 'download') {
            if (status !== 'succeeded') return sendJson(res, 409, { detail: 'Job has not succeeded' })
            const entries = filesOf(job, status, reportDir).flatMap(name => {
                const data = reportDir
                    ? readFromReportDir(reportDir, [name])
                    : (() => { const s = generatedFile(job, name); return s === null ? null : Buffer.from(s, 'utf-8') })()
                return data ? [{ name, data }] : []
            })
            res.setHeader('Content-Disposition', `attachment; filename="job_${id}_results.zip"`)
            return send(res, 200, buildZip(entries), 'application/zip')
        }

        // sub === 'view'
        const filePath = decodeURIComponent(rest ?? '')
        if (!filePath || filePath.split('/').includes('..')) {
            return sendJson(res, 400, { detail: 'Invalid file path' })
        }
        const contentType = CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream'

        if (filePath === 'job.log') {
            const log = logOf(job)
            return log === null ? sendJson(res, 404, { detail: 'File not found' }) : send(res, 200, log, contentType)
        }
        if (status !== 'succeeded') return sendJson(res, 404, { detail: 'File not found' })

        if (reportDir) {
            const candidates = renderDirsIn(reportDir).flatMap(dir => candidatePaths(filePath, dir))
            const data = readFromReportDir(reportDir, [...new Set(candidates)])
            if (data) return send(res, 200, data, contentType)
        }
        const generated = generatedFile(job, filePath)
        if (generated !== null) return send(res, 200, generated, contentType)
        return sendJson(res, 404, { detail: 'File not found' })
    }

    return function bpkMockApi(req: IncomingMessage, res: ServerResponse, next: Next) {
        const pathname = (req.url ?? '').split('?')[0]
        if (pathname !== '/api' && !pathname.startsWith('/api/')) return next()
        handle(req, res).catch(err => {
            console.error('[bpk-mock] handler error', err)
            if (!res.headersSent) sendJson(res, 500, { detail: 'Mock handler error' })
            else res.end()
        })
    }
}
