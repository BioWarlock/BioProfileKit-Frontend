/**
 * Vite plugin for local frontend development without Keycloak and backend.
 *
 * Enabled only by `vite --mode mock` (npm run dev:mock), only for the dev
 * server. It
 *   1. redirects imports of src/auth.ts to mock/auth.mock.ts,
 *   2. answers /api/* from the in-memory mock API (mock/mock-api.ts),
 *   3. seeds the fixture job IDs into the local job history and shows a
 *      small "MOCK" badge so mock sessions are recognizable.
 *
 * Environment variables (all optional):
 *   BPK_MOCK_DELAY       latency per API request in ms       (default 250)
 *   BPK_MOCK_QUEUED_MS   how long new jobs stay queued        (default 2000)
 *   BPK_MOCK_RUNNING_MS  how long new jobs stay running       (default 6000)
 *   BPK_MOCK_REPORT_DIR  real CLI output dir to serve reports from
 */
import type { Plugin } from 'vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMockApi, FIXTURE_JOB_IDS } from './mock-api.ts'

const HISTORY_KEY = 'bpk_job_history'

function envNumber(name: string): number | undefined {
    const raw = process.env[name]
    if (raw === undefined || raw === '') return undefined
    const value = Number(raw)
    return Number.isFinite(value) ? value : undefined
}

export function bpkMock(): Plugin {
    const realAuth = path.normalize(fileURLToPath(new URL('../src/auth.ts', import.meta.url)))
    const mockAuth = fileURLToPath(new URL('./auth.mock.ts', import.meta.url))

    return {
        name: 'bpk-mock',
        apply: 'serve',
        enforce: 'pre',

        async resolveId(source, importer, options) {
            if (!importer || !/(^|[/\\])auth(\.ts)?$/.test(source)) return null
            const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
            if (resolved && path.normalize(resolved.id.split('?')[0]) === realAuth) return mockAuth
            return null
        },

        configureServer(server) {
            const reportDir = process.env.BPK_MOCK_REPORT_DIR
                ? path.resolve(process.env.BPK_MOCK_REPORT_DIR)
                : undefined

            // Added directly (not in a returned post hook), so it runs before
            // Vite's internal middlewares, including the /api dev proxy.
            server.middlewares.use(createMockApi({
                delayMs: envNumber('BPK_MOCK_DELAY'),
                queuedMs: envNumber('BPK_MOCK_QUEUED_MS'),
                runningMs: envNumber('BPK_MOCK_RUNNING_MS'),
                reportDir,
            }))

            server.config.logger.info(
                '\n  [bpk-mock] Mock mode: Keycloak and backend are replaced by mock/auth.mock.ts and mock/mock-api.ts'
                + (reportDir ? `\n  [bpk-mock] Serving reports from ${reportDir}` : '')
                + '\n',
            )
        },

        transformIndexHtml() {
            const ids = JSON.stringify(Object.values(FIXTURE_JOB_IDS))
            return [
                {
                    // Runs before the app: make the fixture jobs show up in "All Jobs".
                    tag: 'script',
                    injectTo: 'head-prepend',
                    children: `try{var k='${HISTORY_KEY}',h=JSON.parse(localStorage.getItem(k)||'[]');`
                        + `${ids}.forEach(function(id){if(h.indexOf(id)<0)h.push(id)});`
                        + `localStorage.setItem(k,JSON.stringify(h))}catch(e){}`,
                },
                {
                    tag: 'div',
                    injectTo: 'body',
                    attrs: {
                        id: 'bpk-mock-badge',
                        title: 'Mock mode: no Keycloak, no backend (see mock/README.md)',
                        style: 'position:fixed;left:8px;bottom:8px;z-index:99999;padding:2px 8px;'
                            + 'border-radius:999px;background:#932263;color:#fff;font:600 11px/18px system-ui,sans-serif;'
                            + 'letter-spacing:.05em;opacity:.85;pointer-events:none',
                    },
                    children: 'MOCK',
                },
            ]
        },
    }
}
