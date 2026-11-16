<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import auth from '../auth'
import { track } from '../analytics'

const emit = defineEmits<{ close: [] }>()

const token = ref<string | null>(null)
const loading = ref(true)
const copied = ref(false)
const payloadOpen = ref(false)

// ── Fetch token (with silent refresh) ────────────────────────────────────────
onMounted(async () => {
  token.value = await auth.getToken()
  loading.value = false
})

// ── Close on Escape ───────────────────────────────────────────────────────────
const onKeydown = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('close') }
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))

// ── Copy with feedback ────────────────────────────────────────────────────────
const copyToken = async () => {
  if (!token.value) return
  await navigator.clipboard.writeText(token.value)
  track('API Token Copied')
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}

// ── Decode JWT payload (no verification — display only) ───────────────────────
const decodedPayload = computed(() => {
  if (!token.value || token.value === 'dev-token') return null
  try {
    const base64 = token.value.split('.')[1]
    const json = atob(base64.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json)
  } catch {
    return null
  }
})

const expiresAt = computed(() => {
  const exp = decodedPayload.value?.exp
  if (!exp) return null
  return new Date(exp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
})

const roles = computed<string[]>(() =>
    decodedPayload.value?.realm_access?.roles?.filter((r: string) => !r.startsWith('default-roles') && !r.startsWith('uma_')) ?? []
)
</script>

<template>
  <Teleport to="body">
    <!-- Backdrop -->
    <div class="modal-backdrop" @click.self="emit('close')">
      <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="token-modal-title">

        <!-- Header -->
        <div class="modal-header">
          <div class="modal-title-row">
            <span class="modal-icon">🔑</span>
            <h2 id="token-modal-title">Auth Token</h2>
            <span class="dev-badge">Dev / API use only</span>
          </div>
          <button class="close-btn" @click="emit('close')" aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Body -->
        <div class="modal-body">

          <!-- Loading -->
          <div v-if="loading" class="token-loading">
            <span class="spinner" />
            Refreshing token…
          </div>

          <template v-else-if="token">
            <!-- Expiry info -->
            <div v-if="expiresAt" class="expiry-row">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                   fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              Valid until <strong>{{ expiresAt }}</strong> (local time)
            </div>

            <!-- Token textarea + copy -->
            <div class="token-area-wrapper">
              <textarea
                  class="token-textarea"
                  readonly
                  spellcheck="false"
                  :value="token"
              />
              <button class="copy-btn" :class="{ copied }" @click="copyToken">
                <template v-if="copied">
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Copied!
                </template>
                <template v-else>
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Copy
                </template>
              </button>
            </div>

            <!-- Decoded payload accordion -->
            <div v-if="decodedPayload" class="accordion">
              <button class="accordion-toggle" @click="payloadOpen = !payloadOpen">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                     fill="none" stroke="currentColor" stroke-width="2"
                     :style="{ transform: payloadOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
                Decoded Payload
              </button>
              <div v-if="payloadOpen" class="accordion-body">
                <table class="payload-table">
                  <tbody>
                  <tr v-if="decodedPayload.preferred_username">
                    <td class="payload-key">Username</td>
                    <td class="payload-val">{{ decodedPayload.preferred_username }}</td>
                  </tr>
                  <tr v-if="decodedPayload.email">
                    <td class="payload-key">Email</td>
                    <td class="payload-val">{{ decodedPayload.email }}</td>
                  </tr>
                  <tr v-if="decodedPayload.sub">
                    <td class="payload-key">Subject (sub)</td>
                    <td class="payload-val mono">{{ decodedPayload.sub }}</td>
                  </tr>
                  <tr v-if="roles.length">
                    <td class="payload-key">Roles</td>
                    <td class="payload-val">
                      <span v-for="role in roles" :key="role" class="role-badge">{{ role }}</span>
                    </td>
                  </tr>
                  <tr v-if="expiresAt">
                    <td class="payload-key">Expires (exp)</td>
                    <td class="payload-val">{{ expiresAt }}</td>
                  </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>

          <div v-else class="token-error">
            Could not retrieve token. Please log in again.
          </div>
        </div>

        <!-- Footer hint -->
        <div class="modal-footer">
          Use this token as a Bearer token in API requests:
          <code>Authorization: Bearer &lt;token&gt;</code>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* ── Backdrop ── */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

/* ── Box ── */
.modal-box {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
}

/* ── Header ── */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.1rem 1.4rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.modal-title-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.modal-icon {
  font-size: 1.1rem;
}

.modal-header h2 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0;
}

.dev-badge {
  font-size: 0.7rem;
  font-weight: 600;
  background: rgba(147, 34, 99, 0.1);
  color: var(--color-primary);
  border: 1px solid rgba(147, 34, 99, 0.25);
  border-radius: 4px;
  padding: 0.15rem 0.45rem;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-text);
  opacity: 0.6;
  padding: 0.25rem;
  border-radius: 6px;
  display: flex;
  align-items: center;
  transition: opacity 0.15s, background 0.15s;
}

.close-btn:hover {
  opacity: 1;
  background: var(--color-background-soft);
}

/* ── Body ── */
.modal-body {
  padding: 1.25rem 1.4rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* ── Expiry ── */
.expiry-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.82rem;
  color: var(--color-text);
  opacity: 0.8;
}

/* ── Token area ── */
.token-area-wrapper {
  position: relative;
}

.token-textarea {
  width: 100%;
  height: 110px;
  font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
  font-size: 0.72rem;
  line-height: 1.5;
  padding: 0.75rem 0.9rem;
  padding-right: 6rem;
  background: var(--color-background-mute, #f4f4f4);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  color: var(--color-text);
  resize: none;
  box-sizing: border-box;
  word-break: break-all;
  overflow-y: auto;
  outline: none;
}

.copy-btn {
  position: absolute;
  top: 0.55rem;
  right: 0.55rem;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.7rem;
  font-size: 0.78rem;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid var(--color-primary);
  background: transparent;
  color: var(--color-primary);
}

.copy-btn:hover {
  background: rgba(147, 34, 99, 0.08);
}

.copy-btn.copied {
  border-color: #16a34a;
  color: #16a34a;
  background: rgba(22, 163, 74, 0.08);
}

/* ── Accordion ── */
.accordion {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
}

.accordion-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 0.9rem;
  background: var(--color-background-soft);
  border: none;
  cursor: pointer;
  font-size: 0.83rem;
  font-weight: 500;
  color: var(--color-text);
  text-align: left;
}

.accordion-toggle:hover {
  background: var(--color-background-mute, #eee);
}

.accordion-body {
  padding: 0.75rem 0.9rem;
  border-top: 1px solid var(--color-border);
}

/* ── Payload table ── */
.payload-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}

.payload-table tr + tr td {
  padding-top: 0.45rem;
}

.payload-key {
  color: var(--color-text);
  opacity: 0.65;
  font-weight: 500;
  white-space: nowrap;
  padding-right: 1.25rem;
  vertical-align: top;
  width: 140px;
}

.payload-val {
  color: var(--color-heading);
  word-break: break-all;
}

.payload-val.mono {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 0.75rem;
}

.role-badge {
  display: inline-block;
  font-size: 0.72rem;
  background: rgba(147, 34, 99, 0.08);
  color: var(--color-primary);
  border: 1px solid rgba(147, 34, 99, 0.2);
  border-radius: 4px;
  padding: 0.1rem 0.4rem;
  margin-right: 0.35rem;
  margin-bottom: 0.2rem;
}

/* ── Footer hint ── */
.modal-footer {
  padding: 0.8rem 1.4rem;
  border-top: 1px solid var(--color-border);
  font-size: 0.78rem;
  color: var(--color-text);
  opacity: 0.65;
  background: var(--color-background-soft);
  flex-shrink: 0;
}

.modal-footer code {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 0.75rem;
  background: var(--color-background-mute, #e8e8e8);
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
}

/* ── Loading / Error ── */
.token-loading {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.88rem;
  color: var(--color-text);
  opacity: 0.7;
  padding: 0.5rem 0;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}

@keyframes spin { to { transform: rotate(360deg); } }

.token-error {
  font-size: 0.88rem;
  color: #dc2626;
  padding: 0.5rem 0;
}
</style>