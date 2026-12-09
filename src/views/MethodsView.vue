<script setup lang="ts">
// No auth required — publicly accessible.
// Content comes from src/data/methods.json; this file only presents it.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRoute } from 'vue-router'
import {
  Atom, BookOpen, ChartColumn, Columns3, Dna, ExternalLink, Info, LayoutDashboard, Leaf, Link,
  Network, Ruler, ScanText, Search, Shapes, Sigma, Table2, Tags, X,
} from 'lucide-vue-next'
import { groupCategories, methodCategories, type ResolvedMethod } from '@/data/methods'

const route = useRoute()

// ── Display helpers ──────────────────────────────────────────────────────────
// Icons and level labels are cosmetic: unknown ids fall back to a default, so a
// new category or level in methods.json still renders without touching this file.
const categoryIcons: Record<string, Component> = {
  dataset: Table2,
  columns: Columns3,
  numeric: Sigma,
  categorical: Tags,
  relationships: Network,
  'dna-rna': Dna,
  protein: Atom,
  taxonomy: Leaf,
  uniprot: ScanText,
  annotation: BookOpen,
  units: Ruler,
  report: LayoutDashboard,
}
const iconFor = (id: string): Component => categoryIcons[id] ?? Shapes

const levelLabels: Record<string, string> = {
  dataset: 'Whole table',
  univariate: 'Per column',
  bivariate: 'Column pairs',
  multivariate: 'Across columns',
}
const levelLabel = (level: string): string => levelLabels[level] ?? level

// ── Totals ───────────────────────────────────────────────────────────────────
const allMethods = methodCategories.flatMap(c => c.methods)
const totalCount = allMethods.length
const publicationCount = new Set(
  allMethods.flatMap(m => (m.references ?? []).map(r => r.url).filter(Boolean))
).size

// ── Search ───────────────────────────────────────────────────────────────────
const query = ref('')

function matches(method: ResolvedMethod, categoryTitle: string, terms: string[]): boolean {
  const haystack = [
    categoryTitle,
    method.measure,
    method.level,
    method.level ? levelLabel(method.level) : undefined,
    method.description,
    method.definition,
    method.presentation,
    method.status,
    ...(method.references ?? []).flatMap(r => [r.label, r.title]),
  ].filter(Boolean).join(' ').toLowerCase()
  return terms.every(t => haystack.includes(t))
}

const visibleCategories = computed(() => {
  const terms = query.value.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return methodCategories
  return methodCategories
    .map(c => ({ ...c, methods: c.methods.filter(m => matches(m, c.title, terms)) }))
    .filter(c => c.methods.length > 0)
})

const visibleGroups = computed(() => groupCategories(visibleCategories.value))

const visibleCount = computed(() =>
  visibleCategories.value.reduce((n, c) => n + c.methods.length, 0)
)

// ── Scroll spy: highlight the category currently in view ────────────────────
const activeId = ref<string>(methodCategories[0]?.id ?? '')
let observer: IntersectionObserver | null = null

function observeSections() {
  if (!observer) return
  observer.disconnect()
  document.querySelectorAll('.methods-section').forEach(el => observer!.observe(el))
}

watch(visibleCategories, async (categories) => {
  if (!categories.some(c => c.id === activeId.value)) activeId.value = categories[0]?.id ?? ''
  await nextTick()
  observeSections()
})

onMounted(async () => {
  observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeId.value = entry.target.id
      }
    },
    // A section counts as active while it crosses the upper part of the viewport
    { rootMargin: '-120px 0px -65% 0px' }
  )
  observeSections()

  // Deep links (/methods#numeric, /methods#numeric-medcouple-mc). As in GuideView:
  // the app mounts after Keycloak init, so vue-router's own scroll has already run.
  if (!route.hash) return
  await nextTick()
  document.getElementById(decodeURIComponent(route.hash.slice(1)))
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="methods">

    <!-- Page Header -->
    <header class="page-header">
      <h2>Methods</h2>
      <p class="lead">
        Every measure BioProfileKit computes: what it tells you, how it is calculated, and where you find it in
        the report. References link to the original publication where one exists.
      </p>
      <div class="stats">
        <span><strong>{{ totalCount }}</strong> methods</span>
        <span><strong>{{ methodCategories.length }}</strong> categories</span>
        <span><strong>{{ publicationCount }}</strong> linked publications</span>
      </div>
    </header>

    <div class="methods-layout">

      <!-- Sidebar: search + category navigation -->
      <aside class="methods-sidebar">
        <div class="search">
          <Search class="search-icon" :size="16" aria-hidden="true" />
          <input
              v-model="query"
              type="search"
              placeholder="Search methods…"
              aria-label="Search methods, formulas and references"
          />
          <button v-if="query" class="search-clear" aria-label="Clear search" @click="query = ''">
            <X :size="14" />
          </button>
        </div>
        <p v-if="query" class="search-count" aria-live="polite">
          {{ visibleCount }} of {{ totalCount }} methods
        </p>

        <nav class="category-nav" aria-label="Method categories">
          <div v-for="group in visibleGroups" :key="group.title" class="nav-group">
            <span v-if="group.title" class="nav-group-title">{{ group.title }}</span>
            <a
                v-for="category in group.categories"
                :key="category.id"
                :href="`#${category.id}`"
                class="nav-item"
                :class="{ active: activeId === category.id }"
            >
              <component :is="iconFor(category.id)" :size="16" class="nav-icon" aria-hidden="true" />
              <span class="nav-title">{{ category.title }}</span>
              <span class="nav-count">{{ category.methods.length }}</span>
            </a>
          </div>
        </nav>

        <div class="notation">
          <span class="notation-title">Notation</span>
          <em>n</em> rows · <em>p</em> columns · <em>L</em> sequence length ·
          <em>pᵢ</em> share of category <em>i</em> · <em>μ</em> mean · <em>σ</em> standard deviation ·
          <em>med</em> median
        </div>
      </aside>

      <!-- Content -->
      <div class="methods-content">
        <section
            v-for="category in visibleCategories"
            :key="category.id"
            :id="category.id"
            class="methods-section"
        >
          <div class="section-header">
            <span class="section-icon">
              <component :is="iconFor(category.id)" :size="20" aria-hidden="true" />
            </span>
            <div>
              <h3>
                {{ category.title }}
                <span class="section-count">{{ category.methods.length }}</span>
              </h3>
              <p v-if="category.intro" class="section-intro">{{ category.intro }}</p>
              <RouterLink v-if="category.requires" :to="category.requires.to" class="requires">
                <Info :size="14" aria-hidden="true" />
                {{ category.requires.label }}
              </RouterLink>
            </div>
          </div>

          <div class="method-grid">
            <article
                v-for="method in category.methods"
                :key="method.anchor"
                :id="method.anchor"
                class="method-card"
                :class="{ planned: method.status === 'planned' }"
            >
              <div class="card-head">
                <h4>
                  {{ method.measure }}
                  <a :href="`#${method.anchor}`" class="card-link" aria-label="Link to this method">
                    <Link :size="13" />
                  </a>
                </h4>
                <div class="badges">
                  <span v-if="method.status" class="badge status">{{ method.status }}</span>
                  <span v-if="method.level" class="badge level">{{ levelLabel(method.level) }}</span>
                </div>
              </div>

              <p class="card-desc">{{ method.description }}</p>

              <div v-if="method.definition" class="formula">
                <span class="field-label">Computation</span>
                <code>{{ method.definition }}</code>
              </div>

              <div class="card-foot">
                <div v-if="method.presentation" class="foot-item">
                  <ChartColumn :size="14" class="foot-icon" aria-hidden="true" />
                  <span><span class="sr-label">In the report: </span>{{ method.presentation }}</span>
                </div>
                <div v-if="method.references?.length" class="foot-item">
                  <BookOpen :size="14" class="foot-icon" aria-hidden="true" />
                  <span class="refs">
                    <template v-for="reference in method.references" :key="reference.label">
                      <a
                          v-if="reference.url"
                          :href="reference.url"
                          :title="reference.title"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="ref"
                      >{{ reference.label }}<ExternalLink :size="11" class="ref-icon" aria-hidden="true" /></a>
                      <span v-else :title="reference.title" class="ref plain">{{ reference.label }}</span>
                    </template>
                  </span>
                </div>
              </div>
            </article>
          </div>
        </section>

        <div v-if="!visibleCategories.length" class="no-results">
          <p>No methods match “{{ query }}”.</p>
          <button class="btn btn-sm btn-outline" @click="query = ''">Clear search</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.methods {
  width: 100%;
}

/* ── Page Header ── */
.page-header {
  padding: 2.5rem 0 1.75rem;
  border-bottom: 1px solid var(--color-border);
}

.page-header h2 {
  font-size: 2rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 0.5rem 0;
}

.lead {
  color: var(--color-text);
  opacity: 0.8;
  font-size: 1.05rem;
  line-height: 1.6;
  margin: 0;
  max-width: 760px;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin-top: 1rem;
  font-size: 0.9rem;
  color: var(--color-text);
}

.stats strong {
  color: var(--color-primary);
  font-weight: 700;
}

/* ── Layout ── */
.methods-layout {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 2.5rem;
  align-items: start;
}

/* ── Sidebar ── */
.methods-sidebar {
  position: sticky;
  top: 86px; /* below the sticky global header */
  max-height: calc(100vh - 86px);
  overflow-y: auto;
  padding: 1.75rem 0 1.5rem;
}

.search {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 0.7rem;
  color: var(--color-text);
  opacity: 0.5;
  pointer-events: none;
}

.search input {
  width: 100%;
  padding: 0.55rem 2rem 0.55rem 2.1rem;
  font-size: 0.92rem;
  color: var(--color-text);
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.search input::-webkit-search-cancel-button {
  display: none;
}

.search input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(147, 34, 99, 0.12);
}

.search-clear {
  position: absolute;
  right: 0.4rem;
  display: flex;
  padding: 0.25rem;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
  opacity: 0.6;
}

.search-clear:hover {
  opacity: 1;
  background: var(--color-background-soft);
}

.search-count {
  margin: 0.5rem 0 0 0.2rem;
  font-size: 0.82rem;
  color: var(--color-text);
  opacity: 0.7;
}

.category-nav {
  margin-top: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.nav-group {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.nav-group-title {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text);
  opacity: 0.55;
  padding: 0 0.6rem 0.3rem;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.42rem 0.6rem;
  border-radius: 6px;
  font-size: 0.9rem;
  color: var(--color-text);
  text-decoration: none;
  transition: background 0.15s, color 0.15s;
}

.nav-item:hover {
  background: var(--color-background-soft);
  color: var(--color-heading);
}

.nav-item.active {
  background: rgba(147, 34, 99, 0.1);
  color: var(--color-primary);
  font-weight: 600;
}

.nav-icon {
  flex-shrink: 0;
  opacity: 0.75;
}

.nav-title {
  flex: 1;
  min-width: 0;
}

.nav-count {
  font-size: 0.75rem;
  font-weight: 500;
  opacity: 0.55;
}

.notation {
  margin-top: 1.5rem;
  padding: 0.85rem 0.9rem;
  border-radius: 8px;
  background: var(--color-background-soft);
  font-size: 0.8rem;
  line-height: 1.6;
  color: var(--color-text);
}

.notation-title {
  display: block;
  font-weight: 600;
  color: var(--color-heading);
  margin-bottom: 0.2rem;
}

/* ── Sections ── */
.methods-content {
  min-width: 0;
}

.methods-section {
  padding: 1.75rem 0 2.5rem;
  scroll-margin-top: 90px;
}

.methods-section + .methods-section {
  border-top: 1px solid var(--color-border);
  padding-top: 2.5rem;
}

.section-header {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  margin-bottom: 1.25rem;
}

.section-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(0, 68, 123, 0.08);
  color: var(--color-heading);
}

.section-header h3 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0.25rem 0 0.35rem;
}

.section-count {
  font-size: 0.78rem;
  font-weight: 600;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: var(--color-background-soft);
  color: var(--color-text);
}

.section-intro {
  margin: 0;
  color: var(--color-text);
  opacity: 0.8;
  line-height: 1.55;
  max-width: 680px;
}

.requires {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.5rem;
  font-size: 0.85rem;
  color: var(--color-primary);
  text-decoration: none;
}

.requires:hover {
  text-decoration: underline;
}

/* ── Method cards ── */
.method-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.method-card {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 1.1rem 1.2rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-background);
  scroll-margin-top: 110px;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.method-card:hover {
  border-color: rgba(0, 68, 123, 0.3);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

.method-card:target {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(147, 34, 99, 0.15);
}

.method-card.planned {
  border-style: dashed;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.card-head h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--color-heading);
}

.card-link {
  display: inline-flex;
  vertical-align: middle;
  margin-left: 0.3rem;
  color: var(--color-text);
  opacity: 0;
  transition: opacity 0.15s;
}

.method-card:hover .card-link,
.card-link:focus {
  opacity: 0.55;
}

.badges {
  display: flex;
  flex-shrink: 0;
  gap: 0.3rem;
}

.badge {
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.badge.level {
  background: rgba(0, 68, 123, 0.08);
  color: var(--color-heading);
}

.badge.status {
  background: rgba(147, 34, 99, 0.12);
  color: var(--bpk-pink-primary);
  text-transform: capitalize;
}

.card-desc {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.55;
  color: var(--color-text);
}

.formula {
  padding: 0.6rem 0.75rem;
  border-radius: 6px;
  background: var(--color-background-soft);
  border-left: 3px solid rgba(0, 68, 123, 0.35);
}

.field-label {
  display: block;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text);
  opacity: 0.55;
  margin-bottom: 0.2rem;
}

.formula code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--color-heading);
  background: none;
  padding: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.card-foot {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  font-size: 0.84rem;
  color: var(--color-text);
}

.foot-item {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  line-height: 1.45;
}

.foot-icon {
  flex-shrink: 0;
  margin-top: 0.15rem;
  opacity: 0.55;
}

.sr-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.refs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
}

.ref {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  color: var(--color-primary);
  text-decoration: none;
}

.ref:hover {
  text-decoration: underline;
}

.ref.plain {
  color: var(--color-text);
}

.ref-icon {
  opacity: 0.7;
}

.no-results {
  padding: 4rem 0;
  text-align: center;
  color: var(--color-text);
}

.no-results p {
  opacity: 0.7;
  margin: 0 0 1rem;
}

/* ── Narrow screens: sidebar on top, categories as wrapping chips ── */
@media (max-width: 900px) {
  .methods-layout {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .methods-sidebar {
    position: static;
    max-height: none;
    overflow: visible;
    padding-bottom: 0.5rem;
  }

  .category-nav {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .nav-group {
    display: contents;
  }

  .nav-group-title {
    display: none;
  }

  .nav-item {
    padding: 0.35rem 0.7rem;
    border: 1px solid var(--color-border);
    border-radius: 999px;
    font-size: 0.85rem;
  }

  .nav-item.active {
    background: transparent;
    color: var(--color-text);
    font-weight: 400;
  }

  .nav-title {
    flex: none;
  }

  .nav-icon {
    display: none;
  }

  .section-icon {
    width: 34px;
    height: 34px;
  }

  .section-header {
    gap: 0.75rem;
  }

  .notation {
    margin-top: 1rem;
  }

  .method-grid {
    grid-template-columns: 1fr;
  }
}
</style>
