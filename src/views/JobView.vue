<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, h, defineComponent, type VNode } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getJob, downloadJobResults, fetchReportHtml, fetchWithAuth, REPORT_FILES } from '../api/jobs'
import type { BioProfileKitResponse } from '../api/jobs'
import { track, durationBucket } from '../analytics'
import type { ReportTab } from '../analytics'

const route  = useRoute()
const router = useRouter()

const job     = ref<BioProfileKitResponse | null>(null)
const loading = ref(true)
const error   = ref('')

const downloading  = ref(false)
const downloadError = ref('')

const jobId = route.params.id as string

// ── Tab state ────────────────────────────────────────────────────────────────
type Tab = 'details' | 'overview' | 'columns' | 'multivariate' | 'log'
const VALID_TABS: Tab[] = ['details', 'overview', 'columns', 'multivariate', 'log']

const activeTab = computed<Tab>(() => {
  const t = route.params.tab as string
  return (VALID_TABS.includes(t as Tab) ? t : 'details') as Tab
})

const navigateTo = (tab: Tab) => {
  router.push({ name: 'job', params: { id: jobId, tab } })
}

// ── Report iframe cache ───────────────────────────────────────────────────────
//
// Firefox fixes applied in patchReportHtml:
//
// 1. cbPill: remove both the #cbPill element and the inline <script> that
//    calls pill.addEventListener() — Firefox throws "pill is null" when the
//    element is gone but the script still runs. Chrome/Safari swallow it.
//
// 2. scripts.js: fetchReportHtml() rewrites the src to an absolute URL, but
//    Firefox won't send auth headers for sub-resource requests from
//    about:srcdoc. We pre-fetch the file with auth and inline it instead.
//
// 3. FOUC: CDN stylesheet <link> tags block layout in Firefox while loading.
//    We switch them to async loading (media trick) and hide <body> until all
//    sheets have fired their load event to prevent flash of unstyled content.
//
const reportCache   = ref<Record<string, string | null>>({})
const reportLoading = ref(false)
const reportError   = ref(false)

/**
 * Post-process a raw report HTML string before injecting it into the iframe:
 *
 * 1. Remove the colorblind toggle pill (#cbPill) — styling is handled by the
 *    BPK frontend theme and the floating button is redundant inside an iframe.
 *
 * 2. Rewrite internal report links (numeric_data.html, columns.html,
 *    general_statistics.html) so they open in the parent window via
 *    postMessage instead of navigating the srcdoc iframe, which would try to
 *    render the BPK frontend shell inside the tab.
 */
const REPORT_LINK_MAP: Record<string, string> = {
  'numeric_data.html':       'overview',
  'columns.html':            'columns',
  'general_statistics.html': 'multivariate',
}

function patchReportHtml(html: string, scriptsJsContent: string | null): string {
  const parser = new DOMParser()
  const doc    = parser.parseFromString(html, 'text/html')

  // 1. Remove #cbPill + #cbLabel elements and the inline <script> that
  //    references them — pill.addEventListener() throws "pill is null" in
  //    Firefox when the element has already been removed.
  doc.getElementById('cbPill')?.remove()
  doc.getElementById('cbLabel')?.remove()
  doc.querySelectorAll('script:not([src])').forEach(el => {
    if (el.textContent?.includes('cbPill')) el.remove()
  })

  // 2. Replace <script src=".../scripts.js"> with an inline block so Firefox
  //    doesn't need to make an authenticated sub-resource request from
  //    about:srcdoc (which it refuses, returning 401).
  doc.querySelectorAll('script[src]').forEach(el => {
    if ((el.getAttribute('src') ?? '').includes('scripts.js')) {
      const inline = doc.createElement('script')
      inline.textContent = scriptsJsContent ?? ''
      el.replaceWith(inline)
    }
  })

  // 3. Switch CDN stylesheet <link> tags to async (non-blocking) loading.
  //    Firefox reports FOUC when layout is forced before external stylesheets
  //    finish loading inside srcdoc iframes. Pattern: media="print" now,
  //    switch to "all" on load. Body is hidden until all sheets are ready.
  let pendingSheets = 0
  doc.querySelectorAll('link[rel="stylesheet"]').forEach(el => {
    const href = el.getAttribute('href') ?? ''
    if (!href.startsWith('http')) return
    pendingSheets++
    el.setAttribute('media', 'print')
    el.setAttribute('onload', "this.media='all'")
  })

  if (pendingSheets > 0) {
    doc.body.style.visibility = 'hidden'
    const unhideScript = doc.createElement('script')
    unhideScript.textContent = `
(function () {
  var total  = ${pendingSheets};
  var loaded = 0;
  function onSheet() { if (++loaded >= total) document.body.style.visibility = ''; }
  document.querySelectorAll('link[rel="stylesheet"][media="print"]').forEach(function (el) {
    if (el.sheet) { onSheet(); }
    else          { el.addEventListener('load', onSheet, { once: true }); }
  });
  setTimeout(function () { document.body.style.visibility = ''; }, 3000);
})();
`
    doc.head.appendChild(unhideScript)
  }

  // 4. Inject link-intercept script (postMessage → parent tab navigation)
  const tabMap = JSON.stringify(REPORT_LINK_MAP)
  const navScript = doc.createElement('script')
  navScript.textContent = `
(function () {
  var tabMap = ${tabMap};
  document.addEventListener('click', function (e) {
    var anchor = e.target.closest('a[href]');
    if (!anchor) return;
    var tab = tabMap[anchor.getAttribute('href')];
    if (tab) {
      e.preventDefault();
      window.parent.postMessage({ type: 'bpk-navigate', tab: tab }, '*');
    }
  });
})();
`
  doc.body.appendChild(navScript)

  return '<!DOCTYPE html>' + doc.documentElement.outerHTML
}

// Shared cache for inlined scripts.js — fetched once, reused across all tabs.
// 'failed' sentinel prevents retrying a known-bad fetch on every tab switch.
const scriptsJsCache = ref<string | null | 'failed'>(null)

const fetchScriptsJs = async (): Promise<string | null> => {
  if (scriptsJsCache.value === 'failed') return null
  if (scriptsJsCache.value !== null) return scriptsJsCache.value as string
  try {
    const resp = await fetchWithAuth(`/api/jobs/${jobId}/view/static/js/scripts.js`)
    if (!resp.ok) { scriptsJsCache.value = 'failed'; return null }
    scriptsJsCache.value = await resp.text()
    return scriptsJsCache.value
  } catch {
    scriptsJsCache.value = 'failed'
    return null
  }
}

const loadReport = async (tab: Tab) => {
  if (tab === 'details' || tab === 'log') return
  if (tab in reportCache.value) return

  const filename = REPORT_FILES[tab]
  if (!filename) return

  reportLoading.value = true
  reportError.value   = false

  try {
    const [html, scriptsJs] = await Promise.all([
      fetchReportHtml(jobId, filename),
      fetchScriptsJs(),
    ])
    reportCache.value[tab] = html !== null ? patchReportHtml(html, scriptsJs) : null
    if (html === null) reportError.value = true
    track(html !== null ? 'Report Viewed' : 'Report Load Failed', { tab: tab as ReportTab })
  } finally {
    reportLoading.value = false
  }
}

// ── Log ───────────────────────────────────────────────────────────────────────
const logContent = ref<string | null>(null)
const logLoading = ref(false)
const logError   = ref(false)

/**
 * Decode a Python bytes-repr string back to readable Unicode text.
 * Handles b'...\xe2\x80\x94...' output written by the runner when
 * subprocess stdout is converted via str() instead of .decode().
 */
function decodeBytesRepr(raw: string): string {
  const s = raw.trim()
  const isBytesRepr =
      (s.startsWith("b'") && s.endsWith("'")) ||
      (s.startsWith('b"') && s.endsWith('"'))
  if (!isBytesRepr) return raw

  let inner = s.slice(2, -1)

  // Decode contiguous \xNN sequences as UTF-8 byte arrays
  inner = inner.replace(/((?:\\x[0-9a-fA-F]{2})+)/g, (match) => {
    const bytes = match.match(/\\x([0-9a-fA-F]{2})/g)!
        .map(h => parseInt(h.slice(2), 16))
    try {
      return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes))
    } catch { return match }
  })

  return inner
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\r/g, '\r')
      .replace(/\\\\/g, '\\')
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
}

const loadLog = async () => {
  if (logContent.value !== null) return
  logLoading.value = true
  logError.value   = false
  try {
    const resp = await fetchWithAuth(`/api/jobs/${jobId}/logs`)
    if (!resp.ok) { logError.value = true; return }
    logContent.value = decodeBytesRepr(await resp.text())
  } catch {
    logError.value = true
  } finally {
    logLoading.value = false
  }
}

// Watch tab changes
watch(activeTab, (tab) => {
  if (tab === 'log') loadLog()
  else loadReport(tab)
}, { immediate: true })

// ── Job polling ───────────────────────────────────────────────────────────────
let pollInterval: number | undefined

const fetchJob = async () => {
  try {
    const data = await getJob(jobId)
    const prevStatus = job.value?.status
    job.value  = data
    error.value = ''
    trackJobOutcome(prevStatus, data)
  } catch (e) {
    error.value = 'Could not load job details.'
    console.error(e)
    clearInterval(pollInterval)
    pollInterval = undefined
  } finally {
    loading.value = false
  }
}

// Report a job outcome to analytics only when the transition queued/running →
// succeeded/failed is observed live while polling. Revisiting a finished job
// does not count again, and nothing needs to be stored on the device.
// Jobs whose user leaves before completion are not counted here — the backend
// is the authoritative source for job totals.
function trackJobOutcome(prev: BioProfileKitResponse['status'] | undefined, data: BioProfileKitResponse) {
  if (prev !== 'queued' && prev !== 'running') return
  if (data.status !== 'succeeded' && data.status !== 'failed') return

  if (data.status === 'succeeded') {
    const ms = data.started_at && data.finished_at
        ? new Date(data.finished_at).getTime() - new Date(data.started_at).getTime()
        : NaN
    track('Job Completed', { duration: Number.isFinite(ms) ? durationBucket(ms) : 'unknown' })
  } else {
    track('Job Failed', { exit_code: String(data.exit_code ?? 'unknown') })
  }
}

// initial loading of job details
onMounted(async () => {
  await fetchJob()

  // poll only if job is queued or running
  if (job.value && (job.value.status === 'queued' || job.value.status === 'running')) {
    pollInterval = window.setInterval(async () => {
      if (!job.value) return

      if (job.value.status === 'succeeded' || job.value.status === 'failed') {
        clearInterval(pollInterval); pollInterval = undefined; return
      }
      await fetchJob()
    }, 5000)
  }

  if (activeTab.value === 'log') loadLog()
  else loadReport(activeTab.value)

  window.addEventListener('message', onIframeMessage)
})

onUnmounted(() => {
  if (pollInterval !== undefined) clearInterval(pollInterval)
  window.removeEventListener('message', onIframeMessage)
})

function onIframeMessage(event: MessageEvent) {
  if (event.data?.type === 'bpk-navigate') {
    const tab = event.data.tab as Tab
    if (VALID_TABS.includes(tab)) navigateTo(tab)
  }
}

// ── Download ──────────────────────────────────────────────────────────────────
const handleDownload = async () => {
  if (!job.value) return
  downloading.value  = true
  downloadError.value = ''

  try {
    await downloadJobResults(job.value.job_id)
    track('Results Downloaded')
  } catch (e) {
    console.error(e)
    track('Download Failed')
    downloadError.value = 'Download failed. Please try again.'
  } finally {
    downloading.value = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const displayParams = computed(() => {
  if (!job.value?.cmd) return []

  const params: { label: string; value: string }[] = []
  const cmd = job.value.cmd

  const inputIdx = cmd.indexOf('-i') > -1 ? cmd.indexOf('-i') : cmd.indexOf('--input')
  if (inputIdx > -1) params.push({ label: 'Input File', value: cmd[inputIdx + 1] })

  const funcIdx = cmd.indexOf('-f') > -1 ? cmd.indexOf('-f') : cmd.indexOf('--func')
  if (funcIdx > -1) params.push({ label: 'Functional Analysis', value: cmd[funcIdx + 1].toUpperCase() })

  const uniprotIdx = cmd.indexOf('-u') > -1 ? cmd.indexOf('-u') : cmd.indexOf('--uniprot')
  if (uniprotIdx > -1) {
    const value = cmd[uniprotIdx + 1]
    params.push({ label: 'UniProt Validation', value: value === 'swissprot' ? 'Swiss-Prot' : 'TrEMBL' })
  }

  if (cmd.includes('--tax') || cmd.includes('-t'))
    params.push({ label: 'Taxonomy', value: 'Enabled' })

  const tcIdx = cmd.indexOf('-tc') > -1 ? cmd.indexOf('-tc') : cmd.indexOf('--target_column')
  if (tcIdx > -1) params.push({ label: 'Target Column', value: cmd[tcIdx + 1] })

  const kmerIdx = cmd.indexOf('-k') > -1 ? cmd.indexOf('-k') : cmd.indexOf('--kmer')
  if (kmerIdx > -1) params.push({ label: 'K-mer Size', value: cmd[kmerIdx + 1] })

  const topIdx = cmd.indexOf('-n') > -1 ? cmd.indexOf('-n') : cmd.indexOf('--top_n')
  if (topIdx > -1) params.push({ label: 'Top N', value: cmd[topIdx + 1] })

  return params
})

const duration = computed(() => {
  if (!job.value?.started_at || !job.value?.finished_at) return '-'
  const start = new Date(job.value.started_at).getTime()
  const end   = new Date(job.value.finished_at).getTime()
  return `${((end - start) / 1000).toFixed(1)}s`
})

const reportTabs = computed(() => {
  if (job.value?.status !== 'succeeded') return []
  return [
    { key: 'overview'     as Tab, label: 'Analysis Overview'      },
    { key: 'columns'      as Tab, label: 'Column Analysis'         },
    { key: 'multivariate' as Tab, label: 'Multivariate Statistics' },
  ]
})

// ── File tree ─────────────────────────────────────────────────────────────────

// Report directory: legacy `renders/` or `<input_stem>_renders/`
const RENDER_DIR_RE = /^(?:[^/]+_)?renders$/

// Report files (directly inside the report directory) that link to a tab
const REPORT_TAB_BY_NAME: Record<string, Tab> = {
  'numeric_data.html':       'overview',
  'columns.html':            'columns',
  'general_statistics.html': 'multivariate',
}

// Resolve which viewer tab (if any) a file in the results tree links to
function tabLinkFor(filePath: string): Tab | undefined {
  if (filePath === 'job.log') return 'log'
  const parts = filePath.split('/')
  if (parts.length === 2 && RENDER_DIR_RE.test(parts[0])) return REPORT_TAB_BY_NAME[parts[1]]
  return undefined
}


interface TreeNode {
  name:     string
  fullPath: string
  isDir:    boolean
  children: TreeNode[]
  tabLink?: Tab
}

// Recursive renderer for a single tree node (and, transitively, its
// children). Defined inline via h()/defineComponent instead of a separate
// SFC so the recursion stays self-contained in this file — Vue allows a
// component to reference itself in its own render function.
const TreeNodeItem = defineComponent({
  name: 'TreeNodeItem',
  props: {
    node: { type: Object as () => TreeNode, required: true },
  },
  emits: ['open-tab'],
  setup(props, { emit }) {
    return (): VNode | VNode[] => {
      const node = props.node

      const icon = node.isDir
          ? h('svg', { class: 'tree-svg-icon folder', xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor' }, [
            h('path', { d: 'M2 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6z' }),
          ])
          : h('svg', { class: 'tree-svg-icon file', xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor' }, [
            h('path', {
              'fill-rule': 'evenodd',
              d: 'M4 4a2 2 0 0 1 2-2h4.586A2 2 0 0 1 12 2.586L15.414 6A2 2 0 0 1 16 7.414V16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4z',
              'clip-rule': 'evenodd',
            }),
          ])

      const label = node.isDir
          ? h('span', { class: 'tree-name' }, `${node.name}/`)
          : node.tabLink
              ? h('button', { class: 'tree-link', onClick: () => emit('open-tab', node.tabLink) }, [
                node.name,
                h('span', { class: 'tree-badge' }, 'Open in viewer'),
              ])
              : h('span', { class: 'tree-name' }, node.name)

      const li: VNode = h(
          'li',
          { class: ['tree-item', { 'tree-dir': node.isDir, 'tree-linked': !!node.tabLink }] },
          [icon, label],
      )

      if (!node.isDir || node.children.length === 0) return li

      const childList: VNode = h(
          'ul',
          { class: 'tree-list tree-nested' },
          node.children.map(child =>
              h(TreeNodeItem, {
                key: child.fullPath,
                node: child,
                onOpenTab: (tab: string) => emit('open-tab', tab),
              }),
          ),
      )

      // Fragment: <li> and its children <ul> as siblings, not nested inside
      // the <li> — matches the .tree-nested indentation/border styling.
      return [li, childList]
    }
  },
})

// The results tree only surfaces the reports, results.json and the log
// (allowlist). Everything else — input file, static assets, package
// leftovers — is still served to the report iframe and included in the ZIP
// download, it just isn't shown here.
const VISIBLE_REPORT_FILES = new Set([
  'columns.html',
  'general_statistics.html',
  'index.html',
  'numeric_data.html',
  'results.json',
])

function isVisibleResultFile(filePath: string): boolean {
  if (filePath === 'job.log') return true
  const parts = filePath.split('/')
  return parts.length === 2
      && RENDER_DIR_RE.test(parts[0])
      && VISIBLE_REPORT_FILES.has(parts[1])
}

const fileTree = computed((): TreeNode[] => {
  if (!job.value?.files) return []

  const root: TreeNode[] = []
  const dirs: Record<string, TreeNode> = {}

  const getOrCreateDir = (dirPath: string): TreeNode => {
    if (dirs[dirPath]) return dirs[dirPath]
    const parts    = dirPath.split('/')
    const name     = parts[parts.length - 1]
    const parentPath = parts.slice(0, -1).join('/')
    const node: TreeNode = { name, fullPath: dirPath, isDir: true, children: [] }
    dirs[dirPath] = node
    if (parentPath) {
      getOrCreateDir(parentPath).children.push(node)
    } else {
      root.push(node)
    }
    return node
  }

  for (const filePath of job.value.files.filter(isVisibleResultFile)) {
    const parts    = filePath.split('/')
    const name     = parts[parts.length - 1]
    const dirPath  = parts.slice(0, -1).join('/')
    const fileNode: TreeNode = {
      name,
      fullPath: filePath,
      isDir:    false,
      children: [],
      tabLink:  tabLinkFor(filePath),
    }
    if (dirPath) {
      getOrCreateDir(dirPath).children.push(fileNode)
    } else {
      root.push(fileNode)
    }
  }

  return root
})

// ── Log highlighting ──────────────────────────────────────────────────────────
//
// BioProfileKit uses visual markers, not INFO/WARN keywords:
//   ▶  step starting   ✓  step done   [FAIL]/[WARN]/[PASS]  quality checks
//   Overall: MAJOR/MINOR/PASS  banner    Done in Xs  success
//   ====/----  separator   time=  runner meta   ERROR/CRITICAL  hard errors
//
const logLines = computed(() => {
  if (!logContent.value) return []
  return logContent.value.split('\n').map(line => {
    let level = 'default'
    if (/\b(ERROR|CRITICAL|FATAL)\b/i.test(line))             level = 'error'
    else if (/\[FAIL\]/.test(line))                            level = 'fail'
    else if (/Overall:.*MAJOR/i.test(line))                     level = 'fail'
    else if (/\[WARN\]/.test(line))                            level = 'warn'
    else if (/Overall:.*MINOR/i.test(line))                     level = 'warn'
    else if (/Done in/i.test(line))                             level = 'success'
    else if (/Overall:.*PASS/i.test(line))                      level = 'pass'
    else if (/\[PASS\]/.test(line))                            level = 'pass'
    else if (/✓/.test(line))                                    level = 'step-done'
    else if (/▶/.test(line))                                    level = 'step-start'
    else if (/QUALITY ASSESSMENT/.test(line))                   level = 'section'
    else if (/^={3,}|^-{3,}/.test(line.trim()))                level = 'separator'
    else if (/^\s+(protein|dna|rna|lab measure)/i.test(line))  level = 'detail'
    else if (/time=.*level=/.test(line))                        level = 'meta'
    return { text: line, level }
  })
})
</script>

<template>
  <div class="job-detail-container">

    <!-- Loading -->
    <div v-if="loading" class="loading-container">
      <div class="spinner"></div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="error-container">
      <h3>Error</h3>
      <p>{{ error }}</p>
      <RouterLink to="/jobs">Back to Jobs</RouterLink>
    </div>

    <!-- Content -->
    <div v-else-if="job" class="job-content">

      <!-- Header -->
      <div class="job-header">
        <div class="title-group">
          <h1>Job Details</h1>
          <span class="job-id">ID: {{ job.job_id }}</span>
        </div>
        <span class="status-badge" :class="job.status">{{ job.status }}</span>
      </div>

      <!-- Tab Navigation -->
      <nav class="tab-nav" role="tablist">
        <button role="tab"
                :aria-selected="activeTab === 'details'"
                :class="['tab-btn', { active: activeTab === 'details' }]"
                @click="navigateTo('details')">
          Job Details
        </button>
        <button v-for="t in reportTabs" :key="t.key"
                role="tab"
                :aria-selected="activeTab === t.key"
                :class="['tab-btn', { active: activeTab === t.key }]"
                @click="navigateTo(t.key)">
          {{ t.label }}
        </button>
        <button v-if="job.status === 'succeeded' || job.status === 'failed'"
                role="tab"
                :aria-selected="activeTab === 'log'"
                :class="['tab-btn', { active: activeTab === 'log' }]"
                @click="navigateTo('log')">
          Log
        </button>
      </nav>

      <!-- ── Tab: Details ──────────────────────────────────────────────────── -->
      <div v-if="activeTab === 'details'" class="tab-panel">
        <div class="details-grid">

          <!-- Metadata -->
          <section class="card metadata">
            <h3>Metadata</h3>
            <div class="meta-row">
              <span class="meta-label">Started</span>
              <span class="meta-value">{{ job.started_at ? new Date(job.started_at).toLocaleString() : '-' }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Finished</span>
              <span class="meta-value">{{ job.finished_at ? new Date(job.finished_at).toLocaleString() : '-' }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Duration</span>
              <span class="meta-value">{{ duration }}</span>
            </div>
            <div v-if="job.exit_code !== null" class="meta-row">
              <span class="meta-label">Exit Code</span>
              <span class="meta-value">{{ job.exit_code }}</span>
            </div>
          </section>

          <!-- Configuration -->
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

          <!-- Results / File Tree -->
          <section class="card results full-width">
            <div class="results-header">
              <h3>Results</h3>
              <button
                  v-if="job.status === 'succeeded'"
                  @click="handleDownload"
                  class="btn-download"
                  :disabled="downloading"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"
                     fill="none" stroke="currentColor" stroke-width="2.5"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                {{ downloading ? 'Downloading…' : 'Download ZIP' }}
              </button>
            </div>

            <p v-if="downloadError" class="download-error">{{ downloadError }}</p>

            <!-- Error state -->
            <div v-if="job.error" class="error-box">
              <h4>Execution Failed</h4>
              <pre>{{ job.error }}</pre>
            </div>

            <!-- File tree -->
            <div v-else-if="job.status === 'succeeded'" class="file-tree">
              <div class="tree-root-label">
                <svg class="tree-svg-icon folder" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M2 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6z"/></svg>
                <span class="tree-folder-name">{{ job.job_id.slice(0, 8) }}_renders</span>
              </div>
              <ul class="tree-list">
                <TreeNodeItem
                    v-for="node in fileTree"
                    :key="node.fullPath"
                    :node="node"
                    @open-tab="(tab) => navigateTo(tab as Tab)"
                />
              </ul>
            </div>

            <!-- Pending -->
            <div v-else class="pending-notice">
              <div class="spinner spinner-sm"></div>
              <span>Job is {{ job.status }}…</span>
            </div>
          </section>

        </div>
      </div>

      <!-- ── Tab: Report iframe ────────────────────────────────────────────── -->
      <div v-else-if="activeTab !== 'log'" class="tab-panel report-panel">
        <div v-if="reportLoading" class="loading-container">
          <div class="spinner"></div>
        </div>
        <div v-else-if="reportError" class="error-container">
          <p>Could not load report. The file may not exist for this job.</p>
        </div>
        <iframe
            v-else-if="reportCache[activeTab]"
            class="report-iframe"
            sandbox="allow-scripts"
            :srcdoc="reportCache[activeTab]!"
            title="BioProfileKit Report"
        ></iframe>
      </div>

      <!-- ── Tab: Log ──────────────────────────────────────────────────────── -->
      <div v-else class="tab-panel log-panel">
        <div v-if="logLoading" class="loading-container">
          <div class="spinner"></div>
        </div>
        <div v-else-if="logError" class="error-container">
          <p>Could not load log file.</p>
        </div>
        <div v-else-if="logContent !== null" class="log-viewer">
          <div class="log-toolbar">
            <span class="log-lines-count">{{ logLines.length }} lines</span>
          </div>
          <div class="log-body">
            <div v-for="(line, i) in logLines" :key="i"
                 :class="['log-line', `log-${line.level}`]">
              <span class="log-lineno">{{ String(i + 1).padStart(4, ' ') }}</span>
              <span class="log-text">{{ line.text }}</span>
            </div>
          </div>
        </div>
        <div v-else class="error-container">
          <p>No log output available yet.</p>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.job-detail-container {
  max-width: 1200px;
  margin: 0 auto;
}

/* On report/log tabs the panel should fill the full available width */
.report-panel,
.log-panel {
  margin-left: 0;
  margin-right: 0;
}

/* ── Header ── */
.job-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.5rem;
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
  font-size: 0.9rem;
}

.status-badge {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-weight: 600;
  text-transform: uppercase;
  font-size: 0.85rem;
  white-space: nowrap;
  align-self: center;
}

.status-badge.succeeded { background: #dcfce7; color: #166534; }
.status-badge.failed    { background: #fee2e2; color: #991b1b; }
.status-badge.running   { background: #dbeafe; color: #1e40af; }
.status-badge.queued    { background: #f3f4f6; color: #374151; }

/* ── Tab Navigation ── */
.tab-nav {
  display: flex;
  gap: 0.25rem;
  border-bottom: 2px solid var(--color-border);
  margin-bottom: 1.5rem;
  overflow-x: auto;
  overflow-y: hidden;
}

.tab-btn {
  padding: 0.6rem 1.25rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  cursor: pointer;
  font-size: 0.95rem;
  color: var(--color-text);
  white-space: nowrap;
  border-radius: 6px 6px 0 0;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}

.tab-btn:hover {
  color: var(--color-heading);
  background: var(--color-background-soft);
}

.tab-btn.active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 600;
  background: transparent;
}

/* ── Details Grid ── */
.details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.card {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
}

.card h3 {
  margin: 0 0 1.25rem 0;
  font-size: 1.1rem;
  color: var(--color-heading);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--color-border);
}

.full-width { grid-column: 1 / -1; }

.meta-row {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px dashed var(--color-border);
}
.meta-row:last-child { border-bottom: none; }
.meta-label { font-weight: 500; color: var(--color-text); }
.meta-value { color: var(--color-heading); font-family: monospace; font-size: 0.9rem; }

.param-item { display: flex; flex-direction: column; margin-bottom: 0.75rem; }
.param-label {
  font-size: 0.78rem;
  text-transform: uppercase;
  color: var(--color-text);
  opacity: 0.6;
  letter-spacing: 0.05em;
}
.param-value { font-weight: 600; color: var(--color-heading); }

/* ── Results header with download button ── */
.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.results-header h3 { margin: 0; border-bottom: none; padding-bottom: 0; }

.btn-download {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 1.1rem;
  background: var(--bpk-pink-primary, #932263);
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
  white-space: nowrap;
}

.btn-download:hover:not(:disabled) {
  background: var(--bpk-pink-hover, #A83665);
}

.btn-download:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.download-error {
  color: #b91c1c;
  font-size: 0.88rem;
  margin: 0 0 1rem 0;
}

/* ── File Tree ── */
.file-tree {
  font-size: 0.9rem;
}

.tree-root-label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-weight: 600;
  color: var(--color-heading);
  margin-bottom: 0.25rem;
}

.tree-folder-name { font-family: monospace; }

/*
 * The nodes below (.tree-item, .tree-svg-icon, .tree-name, .tree-link, ...)
 * are rendered by TreeNodeItem via h()/defineComponent, not compiled from
 * this file's own <template>. Vue's scoped-CSS attribute is only applied to
 * elements the SFC compiler sees directly, so a bare ".tree-svg-icon" rule
 * never matches them and icon sizing/colors silently fall back to browser
 * defaults. :deep() reaches into that child-rendered markup while staying
 * scoped to .file-tree.
 */
.file-tree :deep(.tree-svg-icon) {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
}

.file-tree :deep(.tree-svg-icon.folder) { color: var(--bpk-blue-mid, #0F65A0); }
.file-tree :deep(.tree-svg-icon.file)   { color: var(--color-text); opacity: 0.5; }

.file-tree :deep(.tree-list) {
  list-style: none;
  padding: 0;
  margin: 0 0 0 1rem;
  border-left: 1px dashed var(--color-border);
}

.file-tree :deep(.tree-nested) {
  margin-left: 1.5rem;
}

.file-tree :deep(.tree-item) {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.5rem;
  border-radius: 4px;
}

.file-tree :deep(.tree-item::before) {
  content: '─';
  color: var(--color-border);
  margin-left: -0.6rem;
  font-size: 0.75rem;
  flex-shrink: 0;
}

.file-tree :deep(.tree-item:hover) { background: var(--color-background-soft); }

.file-tree :deep(.tree-name) {
  font-family: monospace;
  color: var(--color-text);
}

.file-tree :deep(.tree-dir > .tree-name) {
  font-weight: 600;
  color: var(--color-heading);
}

/* Clickable file links */
.file-tree :deep(.tree-link) {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: monospace;
  font-size: 0.9rem;
  color: var(--color-primary);
  font-weight: 600;
  text-decoration: none;
  transition: color 0.15s;
}

.file-tree :deep(.tree-link:hover) { color: var(--bpk-pink-hover, #A83665); }

.file-tree :deep(.tree-badge) {
  font-family: sans-serif;
  font-size: 0.7rem;
  font-weight: 500;
  background: rgba(147, 34, 99, 0.1);
  color: var(--color-primary);
  padding: 0.1rem 0.4rem;
  border-radius: 3px;
  white-space: nowrap;
}

/* ── Error / Pending ── */
.error-box {
  background: #fee2e2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 1rem;
  border-radius: 6px;
}
.error-box pre { white-space: pre-wrap; margin: 0.5rem 0 0 0; }

.pending-notice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--color-text);
  padding: 1rem 0;
}

/* ── Report iframe ── */
.report-panel {
  min-height: calc(100vh - 220px);
  display: flex;
  flex-direction: column;
}

.report-iframe {
  flex: 1;
  width: 100%;
  min-height: calc(100vh - 220px);
  border: none;
  border-radius: 0;
  background: transparent;
}

/* ── Log Viewer ── */
.log-panel {
  min-height: calc(100vh - 220px);
  display: flex;
  flex-direction: column;
}

.log-viewer {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  font-family: 'Monaco', 'Consolas', 'Menlo', monospace;
  font-size: 0.82rem;
}

.log-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0.4rem 0.75rem;
  background: #1e1e2e;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}

.log-lines-count {
  font-size: 0.75rem;
  color: rgba(255,255,255,0.35);
  font-family: monospace;
}

.log-body {
  flex: 1;
  overflow-x: auto;
  overflow-y: auto;
  background: #1e1e2e;
  max-height: calc(100vh - 300px);
  min-height: 400px;
}

.log-line {
  display: flex;
  gap: 0;
  line-height: 1.6;
  min-width: max-content;
}

.log-line:hover { background: rgba(255,255,255,0.04); }

.log-lineno {
  flex-shrink: 0;
  width: 3.5rem;
  padding: 0 0.75rem;
  text-align: right;
  color: rgba(255,255,255,0.2);
  user-select: none;
  border-right: 1px solid rgba(255,255,255,0.08);
  position: sticky;
  left: 0;
  background: #1e1e2e;
}

.log-text {
  flex: 1;
  padding: 0 1rem;
  white-space: pre;
  color: #cdd6f4;
}

/* Log level colors */
.log-error      .log-text { color: #f38ba8; font-weight: 600; }
.log-fail       .log-text { color: #f38ba8; }
.log-warn       .log-text { color: #fab387; }
.log-pass       .log-text { color: #a6e3a1; }
.log-success    .log-text { color: #a6e3a1; font-weight: 700; }
.log-step-done  .log-text { color: #cba6f7; }
.log-step-start .log-text { color: #89dceb; font-weight: 600; }
.log-section    .log-text { color: #f9e2af; font-weight: 600; letter-spacing: 0.04em; }
.log-separator  .log-text { color: rgba(205,214,244,0.3); }
.log-detail     .log-text { color: rgba(205,214,244,0.55); font-style: italic; }
.log-meta       .log-text { color: rgba(205,214,244,0.3); font-size: 0.78rem; }
.log-default    .log-text { color: #cdd6f4; }

/* ── Loaders ── */
.loading-container {
  display: flex;
  justify-content: center;
  padding: 4rem;
}

.error-container {
  text-align: center;
  padding: 3rem;
  color: var(--color-text);
}

.spinner {
  border: 3px solid rgba(0, 0, 0, 0.1);
  border-left-color: var(--color-primary);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
}

.spinner-sm { width: 18px; height: 18px; border-width: 2px; }

@keyframes spin { to { transform: rotate(360deg); } }

/* ── Responsive ── */
@media (max-width: 768px) {
  .details-grid { grid-template-columns: 1fr; }
  .job-header { flex-direction: column; gap: 1rem; }
  .report-iframe { min-height: calc(100vh - 180px); }
  .log-body { min-height: 300px; }
}
</style>