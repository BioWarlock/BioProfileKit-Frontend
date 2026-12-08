/**
 * Drop-in replacement for src/auth.ts in mock mode (`npm run dev:mock`).
 *
 * The bpk-mock Vite plugin redirects every import of src/auth.ts to this file,
 * so no component or route needs to know about mocking. The exported object
 * has the same shape as the real Keycloak wrapper.
 *
 * Behavior:
 * - Logged in by default with a fixed mock user.
 * - logout() sets a localStorage flag and reloads, so the logged-out UI and
 *   the router guard (requiresAuth → login()) can be tested.
 * - login()/register() clear the flag and reload the current path, which
 *   mimics the Keycloak redirect round-trip.
 * - getToken() returns an unsigned JWT-shaped token, so TokenModal can decode
 *   and display the payload. The mock API only checks for a Bearer header.
 */
import { reactive, readonly } from 'vue'

const LOGGED_OUT_KEY = 'bpk_mock_logged_out'
const TOKEN_LIFETIME_S = 300

const MOCK_USER = {
    id: 'mock-user-0001',
    username: 'mock.user',
    firstName: 'Mock',
    lastName: 'User',
    email: 'mock.user@example.org',
    emailVerified: true,
}

const MOCK_REALM_ROLES = ['user']

const state = reactive({
    isAuthenticated: false,
    user: null as any,
    loading: true,
    token: null as string | null,
})

let tokenExpiresAt = 0

function isLoggedOut(): boolean {
    try {
        return localStorage.getItem(LOGGED_OUT_KEY) === '1'
    } catch {
        return false
    }
}

function setLoggedOut(value: boolean) {
    try {
        if (value) localStorage.setItem(LOGGED_OUT_KEY, '1')
        else localStorage.removeItem(LOGGED_OUT_KEY)
    } catch { /* storage unavailable — state resets on reload */ }
}

function base64Url(value: unknown): string {
    return btoa(JSON.stringify(value))
        .replace(/=+$/, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
}

function createMockToken(): string {
    const now = Math.floor(Date.now() / 1000)
    tokenExpiresAt = now + TOKEN_LIFETIME_S
    const header = { alg: 'none', typ: 'JWT', kid: 'mock' }
    const payload = {
        iss: 'http://mock.localhost/realms/BioProfileKit',
        aud: 'account',
        azp: 'frontend',
        sub: MOCK_USER.id,
        iat: now,
        exp: tokenExpiresAt,
        preferred_username: MOCK_USER.username,
        given_name: MOCK_USER.firstName,
        family_name: MOCK_USER.lastName,
        email: MOCK_USER.email,
        email_verified: MOCK_USER.emailVerified,
        realm_access: { roles: MOCK_REALM_ROLES },
        mock: true,
    }
    return `${base64Url(header)}.${base64Url(payload)}.mock-signature`
}

const initAuth = async () => {
    // Small delay so the router guard's "wait for auth" path is exercised.
    await new Promise(resolve => setTimeout(resolve, 150))

    const authenticated = !isLoggedOut()
    state.isAuthenticated = authenticated
    state.user = authenticated ? { ...MOCK_USER } : null
    state.token = authenticated ? createMockToken() : null
    state.loading = false

    console.info(`[bpk-mock] auth initialised — ${authenticated ? `logged in as ${MOCK_USER.username}` : 'logged out'}`)
}

const getToken = async (): Promise<string | null> => {
    if (!state.isAuthenticated) return null
    // Same refresh window as the real wrapper (updateToken(70)).
    if (Date.now() / 1000 > tokenExpiresAt - 70) state.token = createMockToken()
    return state.token
}

const login = () => {
    setLoggedOut(false)
    window.location.assign(window.location.origin + window.location.pathname)
}

const logout = () => {
    setLoggedOut(true)
    window.location.assign(window.location.origin)
}

const register = () => login()

export default {
    state: readonly(state),
    initAuth,
    login,
    logout,
    register,
    getToken,
    hasRole: (role: string) => state.isAuthenticated && MOCK_REALM_ROLES.includes(role),
}
