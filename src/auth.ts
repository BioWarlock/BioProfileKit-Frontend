import Keycloak from 'keycloak-js';
import { reactive, readonly } from 'vue';

const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const keycloakConfig = {
    url: isLocalhost ? 'http://kc.localhost:8081' : 'https://kc.bioprofilekit.computational.bio',
    realm: 'BioProfileKit',
    clientId: 'frontend'
};

const keycloak = new Keycloak(keycloakConfig);

const state = reactive({
    isAuthenticated: false,
    user: null as any,
    loading: true,
    token: null as string | null
});

const initAuth = async () => {
    try {
        const authenticated = await keycloak.init({
            onLoad: 'check-sso',
            silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
            pkceMethod: 'S256',
            checkLoginIframe: false,
        });

        state.isAuthenticated = authenticated;
        state.token = keycloak.token || null;

        if (authenticated) {
            const profile = await keycloak.loadUserProfile();
            state.user = profile;
        }
    } catch (error) {
        console.error('Keycloak Init Error:', error);
    } finally {
        state.loading = false;
    }
};

const getToken = async (): Promise<string | null> => {
    if (!state.isAuthenticated) return null;

    try {
        await keycloak.updateToken(70);
        state.token = keycloak.token || null;
        return state.token;
    } catch (e) {
        console.error('Failed to refresh token', e);
        login();
        return null;
    }
};

// Explicit redirectUri to origin + pathname prevents Keycloak from using the
// full URL (including hash/query) as redirect_uri, which causes redirect loops.
const login = () => keycloak.login({
    redirectUri: window.location.origin + window.location.pathname
});

const logout = () => keycloak.logout({ redirectUri: window.location.origin });
const register = () => keycloak.register();

export default {
    state: readonly(state),
    initAuth,
    login,
    logout,
    register,
    getToken,
    hasRole: (role: string) => keycloak.hasRealmRole(role)
};