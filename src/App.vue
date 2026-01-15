<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'

const route = useRoute()
const mobileMenuOpen = ref(false)

const closeMobileMenu = () => {
  mobileMenuOpen.value = false
}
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
        <!-- TODO: Links -->
        <nav class="nav-desktop">
          <RouterLink to="/" :class="{ active: route.name === 'home' }">Home</RouterLink>
          <RouterLink to="/submit" :class="{ active: route.name === 'submit' }">Submit Job</RouterLink>
          <RouterLink to="/jobs" :class="{ active: route.name === 'jobs' }">Jobs</RouterLink>
          <a href="/api/docs" target="_blank" rel="noopener">API Docs</a>
        </nav>

        <div class="header-actions">
          <!-- Mobile Menu Button -->
          <button @click="mobileMenuOpen = !mobileMenuOpen" class="mobile-menu-btn">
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
      <!-- TODO: Links -->
      <nav v-if="mobileMenuOpen" class="nav-mobile">
        <RouterLink to="/" @click="closeMobileMenu" :class="{ active: route.name === 'home' }">Home</RouterLink>
        <RouterLink to="/submit" @click="closeMobileMenu" :class="{ active: route.name === 'submit' }">Submit Job</RouterLink>
        <RouterLink to="/jobs" @click="closeMobileMenu" :class="{ active: route.name === 'jobs' }">Jobs</RouterLink>
        <a href="/api/docs" target="_blank" rel="noopener" @click="closeMobileMenu">API Docs</a>
      </nav>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <RouterView />
    </main>

    <!-- Footer -->
    <footer class="global-footer">
      <p>&copy; 2026 BioProfileKit (Justus Liebig University Giessen). Built for the bioinformatics research community.</p>
    </footer>
  </div>
</template>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Global Header */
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

/* Desktop Navigation */
.nav-desktop {
  display: flex;
  gap: 0.5rem;
}

.nav-desktop a {
  padding: 0.5rem 1rem;
  text-decoration: none;
  color: var(--color-text);
  border-radius: 6px;
  transition: all 0.2s;
  font-size: 0.95rem;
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

/* Header Actions */
.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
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

/* Mobile Navigation */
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
.nav-mobile a.active {
  background: var(--color-background-soft);
  color: var(--color-primary);
}

/* Main Content */
.main-content {
  flex: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  width: 100%;
  box-sizing: border-box;
}

/* Footer */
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
</style>
