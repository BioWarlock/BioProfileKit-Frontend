/**
 * Plausible analytics wrapper.
 *
 * - Uses the bundled @plausible-analytics/tracker (no external script tag).
 * - Typed event catalogue: every custom event and its props is declared in
 *   `Events` below, so typos in event names / props fail type-checking.
 * - Events tracked before `initAnalytics()` (e.g. during Keycloak init) are
 *   queued and flushed once the tracker is ready.
 * - Writes nothing to cookies/localStorage/sessionStorage for analytics, so
 *   no consent banner is required (TDDDG § 25).
 * - Never sends personal data: no file names, column names, user IDs, job IDs
 *   or raw error messages. Job IDs are stripped from URLs in transformRequest.
 *
 * Every event name below must exist as a custom event goal in Plausible, and
 * every prop key must be added under Site Settings → Custom Properties.
 */
import { init, track as plausibleTrack } from '@plausible-analytics/tracker'
import type { PlausibleRequestPayload } from '@plausible-analytics/tracker'
import auth from './auth'

// ── Configuration ─────────────────────────────────────────────────────────────

const PLAUSIBLE_DOMAIN =
    import.meta.env.VITE_PLAUSIBLE_DOMAIN ?? 'bioprofilekit.computational.bio'

const PLAUSIBLE_ENDPOINT =
    import.meta.env.VITE_PLAUSIBLE_ENDPOINT ??
    'https://plausible.computational.bio.uni-giessen.de/api/event'

// Referrers from the login round-trip are not real traffic sources.
const AUTH_REFERRER_HOSTS = [
    'kc.bioprofilekit.computational.bio',
    'login.aai.lifescience-ri.eu',
    'proxy.aai.lifescience-ri.eu',
]

// ── Event catalogue ───────────────────────────────────────────────────────────

export type SizeBucket = '<1MB' | '1-10MB' | '10-100MB' | '100MB-1GB' | '>1GB'
export type DurationBucket = '<30s' | '30s-2min' | '2-10min' | '10-30min' | '>30min' | 'unknown'
export type FileFormat = 'csv' | 'tsv' | 'txt' | 'json' | 'other'
export type ReportTab = 'overview' | 'columns' | 'multivariate'
export type HelpTopic = 'input' | 'tax' | 'func' | 'uniprot' | 'target' | 'kmer' | 'topn' | 'example'

type NoProps = Record<string, never>

export interface Events {
    // Auth
    'Login Started':      { source: 'navbar' | 'guard' }
    'Login Completed':    NoProps

    // Submission
    'File Selected':      { format: FileFormat; size: SizeBucket; header: 'valid' | 'generated' | 'none' }
    'File Rejected':      { reason: 'format' }
    'Example Loaded':     { dataset: string }
    'Job Submitted': {
        example: boolean
        format: FileFormat
        size: SizeBucket
        tax: boolean
        func: 'cog' | 'go' | 'none'
        uniprot: 'swissprot' | 'trembl' | 'none'
        target_column: boolean
        kmer: number
        top_n: number
    }
    'Job Submit Failed':  { reason: 'unauthorized' | 'validation' | 'server' | 'network' }

    // Job outcome (fired once per job per browser)
    'Job Completed':      { duration: DurationBucket }
    'Job Failed':         { exit_code: string }

    // Results
    'Report Viewed':      { tab: ReportTab }
    'Report Load Failed': { tab: ReportTab }
    'Results Downloaded': NoProps
    'Download Failed':    NoProps

    // API usage
    'API Token Opened':   NoProps
    'API Token Copied':   NoProps
    'API Docs Opened':    NoProps

    // Help & guide
    'Help Opened':        { topic: HelpTopic }
    'Citation Copied':    NoProps

    // Feedback
    'Survey Opened':      NoProps
}

// Events that are system outcomes rather than user actions — they must not
// turn a bounce into a non-bounce.
const NON_INTERACTIVE = new Set<keyof Events>([
    'Login Completed',
    'Job Completed',
    'Job Failed',
    'Report Load Failed',
])

// ── Tracker ───────────────────────────────────────────────────────────────────

let ready = false
const queue: Array<() => void> = []

/** Strip job IDs from URLs and drop auth round-trip referrers. */
export function sanitizePayload(payload: PlausibleRequestPayload): PlausibleRequestPayload {
    payload.u = payload.u.replace(/(\/jobs\/)[^/?#]+/, '$1:id')

    if (payload.r) {
        try {
            if (AUTH_REFERRER_HOSTS.includes(new URL(payload.r).hostname)) payload.r = null
        } catch { /* malformed referrer — leave as is */ }
    }
    return payload
}

/**
 * Initialise Plausible. Call once, after auth.initAuth() has resolved, so the
 * initial pageview already carries the correct `logged_in` property.
 * Pageviews (incl. vue-router navigation via History API) are captured
 * automatically — do not track them manually.
 */
export function initAnalytics() {
    if (ready) return
    try {
        init({
            domain: PLAUSIBLE_DOMAIN,
            endpoint: PLAUSIBLE_ENDPOINT,
            autoCapturePageviews: true,
            outboundLinks: true,
            captureOnLocalhost: false,
            logging: import.meta.env.DEV,
            customProperties: () => ({
                logged_in: auth.state.isAuthenticated,
            }),
            transformRequest: sanitizePayload,
        })
        ready = true
        queue.splice(0).forEach(fn => fn())
    } catch (e) {
        // Analytics must never break the app.
        console.warn('Plausible init failed', e)
    }
}

/** Track a typed custom event. Safe to call before initAnalytics(). */
export function track<E extends keyof Events>(
    name: E,
    ...args: Events[E] extends NoProps ? [] : [props: Events[E]]
) {
    const props = args[0] as Record<string, string | number | boolean> | undefined
    const send = () => {
        try {
            plausibleTrack(name, { props, interactive: !NON_INTERACTIVE.has(name) })
        } catch { /* never break the UI */ }
    }
    if (ready) send()
    else queue.push(send)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const MB = 1024 * 1024

export function sizeBucket(bytes: number): SizeBucket {
    if (bytes < MB)        return '<1MB'
    if (bytes < 10 * MB)   return '1-10MB'
    if (bytes < 100 * MB)  return '10-100MB'
    if (bytes < 1024 * MB) return '100MB-1GB'
    return '>1GB'
}

export function durationBucket(ms: number): DurationBucket {
    const s = ms / 1000
    if (s < 30)   return '<30s'
    if (s < 120)  return '30s-2min'
    if (s < 600)  return '2-10min'
    if (s < 1800) return '10-30min'
    return '>30min'
}

export function fileFormat(fileName: string): FileFormat {
    const ext = fileName.split('.').pop()?.toLowerCase()
    return ext === 'csv' || ext === 'tsv' || ext === 'txt' || ext === 'json' ? ext : 'other'
}

// ── Login funnel ──────────────────────────────────────────────────────────────
// Keycloak login is a full-page redirect, so "started" and "completed" happen
// in different page loads. To avoid writing anything to the device for
// analytics (TDDDG § 25), completion is detected from the OIDC callback
// fragment (#state=…&code=…) that Keycloak appends on return. This module is
// evaluated before keycloak.init() strips the fragment from the URL.

const RETURNED_FROM_LOGIN = /[#&]state=/.test(window.location.hash)
    && /[#&]code=/.test(window.location.hash)

export function trackLoginStarted(source: Events['Login Started']['source']) {
    // The route guard can fire this right after auth init, before main.ts has
    // called initAnalytics(). Init here so the event is sent (fetch keepalive)
    // before the Keycloak redirect unloads the page. init is idempotent.
    initAnalytics()
    track('Login Started', { source })
}

/** Call once after auth.initAuth() resolved. */
export function trackLoginCompletion() {
    if (RETURNED_FROM_LOGIN && auth.state.isAuthenticated) track('Login Completed')
}
