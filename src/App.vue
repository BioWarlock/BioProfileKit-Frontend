<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import auth from './auth'
import TokenModal from './components/TokenModal.vue'
import { track, trackLoginStarted } from './analytics'
import cbioIcon from './assets/cbio-logo-icon.svg'

const route = useRoute()
const mobileMenuOpen = ref(false)
const userMenuOpen = ref(false)
const tokenModalOpen = ref(false)

const closeMobileMenu = () => { mobileMenuOpen.value = false }

const toggleUserMenu = () => { userMenuOpen.value = !userMenuOpen.value }
const closeUserMenu = () => { userMenuOpen.value = false }

const openTokenModal = () => {
  userMenuOpen.value = false
  tokenModalOpen.value = true
  track('API Token Opened')
}

// Auth Actions
const handleLogin = () => { trackLoginStarted('navbar'); auth.login() }
const handleLogout = () => { closeUserMenu(); auth.logout() }
</script>

<template>
  <div class="app-container">
    <!-- Global Header -->
    <header class="global-header">
      <div class="header-content">
        <RouterLink to="/" class="logo" @click="closeMobileMenu">
          <div class="logo-image">
            <img src="./assets/logo.png" alt="BioProfileKit Logo" class="logo-img" />
          </div>
          <div class="logo-text">
            <h1>BioProfileKit</h1>
            <span class="tagline">Domain-Specific Automated Data Profiling For Bioinformatics Tabular Data</span>
          </div>
        </RouterLink>

        <!-- Desktop Navigation -->
        <nav class="nav-desktop">
          <RouterLink to="/" :class="{ active: route.name === 'home' }">Home</RouterLink>
          <RouterLink to="/guide" :class="{ active: route.name === 'guide' }">Guide</RouterLink>
          <RouterLink to="/methods" :class="{ active: route.name === 'methods' }">Methods</RouterLink>

          <template v-if="auth.state.isAuthenticated">
            <RouterLink to="/submit" :class="{ active: route.name === 'submit' }">Submit Job</RouterLink>
            <RouterLink to="/jobs" :class="{ active: route.name === 'jobs' }">Jobs</RouterLink>
          </template>

          <a href="/api/docs" target="_blank">API Docs</a>
        </nav>

        <div class="header-actions">
          <!-- Authenticated: user dropdown -->
          <div v-if="auth.state.isAuthenticated" class="user-menu" v-click-outside="closeUserMenu">
            <button class="user-trigger" @click="toggleUserMenu" :aria-expanded="userMenuOpen">
              <span class="user-avatar">{{ (auth.state.user?.firstName || auth.state.user?.username || 'U')[0].toUpperCase() }}</span>
              <span class="username">{{ auth.state.user?.firstName || auth.state.user?.username || 'User' }}</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                   fill="none" stroke="currentColor" stroke-width="2.5"
                   :style="{ transform: userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            <div v-if="userMenuOpen" class="user-dropdown">
              <button class="dropdown-item token-item" @click="openTokenModal">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"
                     fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                Show Auth Token
              </button>
              <div class="dropdown-divider" />
              <button class="dropdown-item logout-item" @click="handleLogout">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"
                     fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Logout
              </button>
            </div>
          </div>

          <!-- Not authenticated -->
          <div v-else>
            <button @click="handleLogin" class="btn btn-sm btn-primary">Login</button>
          </div>

          <!-- Mobile Menu Button -->
          <button @click="mobileMenuOpen = !mobileMenuOpen" class="mobile-menu-btn" aria-label="Toggle navigation">
            <svg v-if="!mobileMenuOpen" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Navigation -->
      <nav v-if="mobileMenuOpen" class="nav-mobile">
        <RouterLink to="/" @click="closeMobileMenu">Home</RouterLink>
        <RouterLink to="/guide" @click="closeMobileMenu">Guide</RouterLink>
        <RouterLink to="/methods" @click="closeMobileMenu">Methods</RouterLink>
        <template v-if="auth.state.isAuthenticated">
          <RouterLink to="/submit" @click="closeMobileMenu">Submit Job</RouterLink>
          <RouterLink to="/jobs" @click="closeMobileMenu">Jobs</RouterLink>
        </template>
        <a href="/api/docs" target="_blank">API Docs</a>

        <div class="mobile-auth">
          <template v-if="auth.state.isAuthenticated">
            <button @click="() => { closeMobileMenu(); openTokenModal() }" class="btn btn-sm btn-outline full-width">
              Show Auth Token
            </button>
            <button @click="handleLogout" class="btn btn-sm btn-outline full-width" style="margin-top: 0.5rem">Logout</button>
          </template>
          <button v-else @click="handleLogin" class="btn btn-sm btn-primary full-width">Login</button>
        </div>
      </nav>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <RouterView />
    </main>

    <footer class="global-footer">
      <p>&copy; {{ new Date().getFullYear() }} BioProfileKit. Built for the bioinformatics research community.<br>
        Developed by
        <a
            href="https://computational.bio.uni-giessen.de"
            target="_blank"
            rel="noopener noreferrer"
            class="footer-group"
        >
          <img :src="cbioIcon" alt="" class="footer-group-icon" />computational.bio
        </a>
        at the
        <a href="https://www.uni-giessen.de" target="_blank" rel="noopener noreferrer">
          Justus Liebig University Giessen (JLU)</a>,
        hosted on
        <a href="https://www.denbi.de" target="_blank" rel="noopener noreferrer">
          de.NBI
        </a>
        (German Network for Bioinformatics Infrastructure).
      </p>
      <nav class="footer-links" aria-label="Legal">
        <RouterLink to="/contact">Contact</RouterLink>
        <span class="footer-sep" aria-hidden="true">|</span>
        <RouterLink to="/imprint">Imprint</RouterLink>
        <span class="footer-sep" aria-hidden="true">|</span>
        <RouterLink to="/terms">Terms of Service</RouterLink>
      </nav>
    </footer>

    <!-- Token Modal -->
    <TokenModal v-if="tokenModalOpen" @close="tokenModalOpen = false" />
  </div>
</template>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* ── Global Header ── */
.global-header {
  border-bottom: 1px solid var(--color-border);
  background: var(--color-background);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 2rem;
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
  color: inherit;
  flex-shrink: 0;
}

.logo-img {
  width: 80px;
  object-fit: contain;
  border-radius: 6px;
}

.logo:hover {
  background-color: transparent !important;
  color: inherit !important;
}

.logo-text {
  display: flex;
  flex-direction: column;
}

.logo h1 {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0;
  color: var(--color-heading);
  line-height: 1.2;
}

.tagline {
  font-size: 0.75rem;
  color: var(--color-text);
  opacity: 0.7;
}

/* ── Desktop Navigation ── */
.nav-desktop {
  display: flex;
  gap: 0.25rem;
  flex-wrap: nowrap;
}

.nav-desktop a {
  padding: 0.5rem 0.9rem;
  text-decoration: none;
  color: var(--color-text);
  border-radius: 6px;
  transition: all 0.2s;
  font-size: 0.93rem;
  white-space: nowrap;
}

.nav-desktop a:hover {
  background: var(--color-background-soft);
  color: var(--color-heading);
}

.nav-desktop a.active {
  background: rgba(147, 34, 99, 0.1);
  color: var(--color-primary);
  font-weight: 600;
}

/* ── Header Actions ── */
.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

/* ── User Menu / Dropdown ── */
.user-menu {
  position: relative;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 0.7rem 0.35rem 0.4rem;
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  color: var(--color-heading);
  font-size: 0.88rem;
  font-weight: 500;
  transition: background 0.15s, border-color 0.15s;
}

.user-trigger:hover {
  background: var(--color-background-mute, #eee);
  border-color: var(--color-primary);
}

.user-avatar {
  width: 26px;
  height: 26px;
  background: var(--color-primary);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  flex-shrink: 0;
}

.username {
  font-weight: 500;
  color: var(--color-heading);
  font-size: 0.9rem;
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  min-width: 185px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  z-index: 200;
  overflow: hidden;
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.65rem 1rem;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 0.86rem;
  color: var(--color-text);
  text-align: left;
  transition: background 0.15s;
}

.dropdown-item:hover {
  background: var(--color-background-soft);
}

.token-item:hover {
  color: var(--color-primary);
}

.logout-item:hover {
  color: #dc2626;
}

.dropdown-divider {
  height: 1px;
  background: var(--color-border);
  margin: 0;
}

.mobile-menu-btn {
  display: none;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-background-soft);
  color: var(--color-primary);
  cursor: pointer;
  align-items: center;
  justify-content: center;
}

/* ── Mobile Navigation ── */
.nav-mobile {
  display: none;
  flex-direction: column;
  padding: 0.5rem 2rem 1rem;
  border-top: 1px solid var(--color-border);
}

.nav-mobile a {
  padding: 0.75rem 1rem;
  text-decoration: none;
  color: var(--color-text);
  border-radius: 6px;
  transition: all 0.2s;
}

.nav-mobile a:hover,
.nav-mobile a.router-link-active {
  background: var(--color-background-soft);
  color: var(--color-primary);
}

.mobile-auth {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px dashed var(--color-border);
}

/* ── Main Content ── */
.main-content {
  flex: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  width: 100%;
  box-sizing: border-box;
}

/* ── Footer ── */
.global-footer {
  border-top: 1px solid var(--color-border);
  padding: 2rem;
  text-align: center;
  color: var(--color-text);
  opacity: 0.7;
  font-size: 0.9rem;
}

.footer-group {
  white-space: nowrap;
}

.footer-group-icon {
  height: 1.2em;
  width: auto;
  margin-right: 0.3em;
  vertical-align: -0.25em;
}

.global-footer p {
  margin: 0 0 0.75rem 0;
}

.footer-links {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  font-size: 0.85rem;
}

.footer-links a {
  color: var(--color-text);
  text-decoration: none;
  opacity: 0.7;
  transition: opacity 0.15s;
}

.footer-links a:hover {
  opacity: 1;
  color: var(--color-primary);
}

.footer-sep {
  opacity: 0.35;
  color: var(--color-text);
}

/* Responsive */
@media (max-width: 768px) {
  .header-content {
    padding: 0.75rem 1rem;
  }

  .nav-desktop {
    display: none;
  }

  .mobile-menu-btn {
    display: flex;
  }

  .nav-mobile {
    display: flex;
  }

  .main-content {
    padding: 1rem;
  }

  .logo h1 {
    font-size: 1.1rem;
  }

  .tagline {
    display: none;
  }

  .logo-img {
    width: 40px;
    height: 40px;
  }

  .username {
    display: none;
  }
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

.btn-outline {
  background: transparent;
  border: 1px solid var(--color-primary);
  color: var(--color-primary);
}

.btn-outline:hover {
  background: var(--color-background-soft);
}

.auth-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 50vh;
  color: var(--color-text);
  font-size: 1.2rem;
}

.full-width {
  width: 100%;
}
</style>
