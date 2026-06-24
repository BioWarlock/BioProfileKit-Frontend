<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import auth from './auth'

const route = useRoute()
const mobileMenuOpen = ref(false)

const closeMobileMenu = () => {
  mobileMenuOpen.value = false
}

// Auth Actions
const handleLogin = () => auth.login()
const handleLogout = () => auth.logout()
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
          <RouterLink to="/contact" :class="{ active: route.name === 'contact' }">Contact</RouterLink>

          <template v-if="auth.state.isAuthenticated">
            <RouterLink to="/submit" :class="{ active: route.name === 'submit' }">Submit Job</RouterLink>
            <RouterLink to="/jobs" :class="{ active: route.name === 'jobs' }">Jobs</RouterLink>
          </template>

          <a href="/api/docs" target="_blank">API Docs</a>
        </nav>

        <div class="header-actions">
          <div v-if="auth.state.isAuthenticated" class="user-menu">
            <span class="username">
              👤 {{ auth.state.user?.firstName || auth.state.user?.username || 'User' }}
            </span>
            <button @click="handleLogout" class="btn btn-sm btn-outline">Logout</button>
          </div>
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
        <RouterLink to="/contact" @click="closeMobileMenu">Contact</RouterLink>
        <template v-if="auth.state.isAuthenticated">
          <RouterLink to="/submit" @click="closeMobileMenu">Submit Job</RouterLink>
          <RouterLink to="/jobs" @click="closeMobileMenu">Jobs</RouterLink>
        </template>
        <a href="/api/docs" target="_blank">API Docs</a>

        <div class="mobile-auth">
          <button v-if="auth.state.isAuthenticated" @click="handleLogout" class="btn btn-sm btn-outline full-width">Logout</button>
          <button v-else @click="handleLogin" class="btn btn-sm btn-primary full-width">Login</button>
        </div>
      </nav>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <RouterView />
    </main>

    <!-- Footer -->
    <footer class="global-footer">
      <p>&copy; {{ new Date().getFullYear() }} BioProfileKit. Built for the bioinformatics research community.<br>
        Developed at the
        <a href="https://www.uni-giessen.de" target="_blank" rel="noopener noreferrer">
          Justus Liebig University Giessen (JLU)
        </a>,
        hosted on
        <a href="https://www.denbi.de" target="_blank" rel="noopener noreferrer">
          de.NBI
        </a>
        (German Network for Bioinformatics Infrastructure).
      </p>
    </footer>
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

.user-menu {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.username {
  font-weight: 500;
  color: var(--color-heading);
  font-size: 0.9rem;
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

.global-footer p {
  margin: 0;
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
}

.user-menu {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.username {
  font-weight: 500;
  color: var(--color-heading);
  font-size: 0.9rem;
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

.btn-primary {
  background: var(--bpk-pink-primary);
  color: white;
}

.btn-primary:hover {
  background: var(--bpk-pink-hover);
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

.mobile-auth {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px dashed var(--color-border);
}

.full-width {
  width: 100%;
}
</style>
