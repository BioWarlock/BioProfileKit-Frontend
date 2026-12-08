# Local development without Keycloak and backend (mock mode)

Mock mode runs the frontend against an in-memory fake of the FastAPI backend and a
fake Keycloak login. It needs neither Keycloak nor the backend nor the BioProfileKit CLI.

```bash
npm install
npm run dev:mock
```

Open <http://localhost:8080>. A small **MOCK** badge in the bottom-left corner shows that
mock mode is active.

Mock mode only affects the Vite dev server (`vite --mode mock`). `npm run dev`,
`npm run build` and the Docker image behave exactly as before.

## How it works

| File | Role |
|---|---|
| `mock/vite-plugin-bpk-mock.ts` | Vite plugin, enabled only in `--mode mock` |
| `mock/auth.mock.ts` | Replaces `src/auth.ts` (same exported interface) |
| `mock/mock-api.ts` | Answers every `/api/*` request in memory |

The plugin redirects every import of `src/auth.ts` to `mock/auth.mock.ts`, so components
and the router guard run unchanged. Its middleware runs before Vite's `/api` proxy, so no
request leaves the dev server.

## Authentication

- You are logged in as **Mock User** (`mock.user`) by default.
- **Logout** sets a flag in `localStorage` and reloads the page. You can then test the
  logged-out navbar and the `requiresAuth` guard: opening `/submit` or `/jobs` calls
  `login()`, which logs you back in and reloads the current path (like the Keycloak
  redirect round-trip).
- **Show Auth Token** shows an unsigned, JWT-shaped token whose payload can be decoded.
  It is not valid for the real backend.
- The mock API returns `401` for every `/api/jobs*` request without an
  `Authorization: Bearer …` header, so a missing header is noticed.

## Jobs

Four fixture jobs are added to the local job history, so they show up under **All Jobs**:

| Job ID | State | What to test |
|---|---|---|
| `11111111-aaaa-…-000000000001` | succeeded | Details, file tree, report tabs, log, ZIP download |
| `22222222-bbbb-…-000000000002` | failed | Error box, exit code, log in Python bytes-repr format (`b'…\xe2\x80\x94…'`) |
| `33333333-cccc-…-000000000003` | running → succeeded | Live polling; switches to *succeeded* about 30 s after the dev server starts |
| `44444444-dddd-…-000000000004` | queued (stays queued) | Queued state |

The jobs exist in memory only. Restarting the dev server resets them: jobs you submitted
are gone after a restart and no longer appear under **All Jobs**.

### Submitting jobs

Every submitted job goes through *queued* (2 s) → *running* (6 s) → *succeeded*. The
uploaded file name selects other scenarios:

| File name contains | Result |
|---|---|
| `mock-401` | `401` on submit (session expired) |
| `mock-422` | `422` with a FastAPI-style validation error |
| `mock-500` | `500` with a plain-text body |
| `fail` | Job is accepted and ends as *failed* |

The example dataset (`/submit?example=iedb`) works as well.

## Reports

Succeeded jobs serve generated HTML pages for the three report tabs. They are not real
CLI output, but they have the same structure that `fetchReportHtml()` and
`patchReportHtml()` process:

- navbar and footer (stripped), heading row (hidden by the injected CSS)
- `static/bootstrap.css` / `static/cb.css` links (removed)
- `#cbPill` with its inline script (removed)
- relative `static/scripts.js` and `static/bpk_plot.js` (fetched with auth and inlined)
- links between reports (routed to the parent's tabs via `postMessage`)

The charts are small SVG bar charts, not Plotly.

### Using a real report

To check real report output (Plotly, DataTables, styling), point mock mode at a CLI
output directory, i.e. the directory that contains `<stem>_renders/` or `renders/`:

```bash
BPK_MOCK_REPORT_DIR=/path/to/cli-output npm run dev:mock
```

The succeeded fixture and every new succeeded job then list and serve files from that
directory. Files missing there fall back to the generated mock pages. You need an
existing report for this, e.g. downloaded as ZIP from the production WebService and
unpacked.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `BPK_MOCK_DELAY` | `250` | Latency per API request in ms |
| `BPK_MOCK_QUEUED_MS` | `2000` | How long new jobs stay *queued* |
| `BPK_MOCK_RUNNING_MS` | `6000` | How long new jobs stay *running* |
| `BPK_MOCK_REPORT_DIR` | – | Serve reports from a real CLI output directory |

Example: `BPK_MOCK_DELAY=1500 npm run dev:mock` to test loading states.

## Limits

- `/api/docs` is a short help page instead of the Swagger UI.
- Analytics stay off: the Plausible tracker does not send from `localhost`.
- The mock follows `BioProfileKit_Backend-openapi.json`. If the backend API changes,
  update `mock/mock-api.ts` as well.
