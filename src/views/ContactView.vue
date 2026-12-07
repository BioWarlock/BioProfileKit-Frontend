<script setup lang="ts">
// No auth required — publicly accessible
import { ref, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { track } from '../analytics'
import cbioLogo from '../assets/cbio-logo-left.svg'
import denbiLogo from '../assets/denbi-logo.png'
import denbiLogo2x from '../assets/denbi-logo@2x.png'
import denbiLogo3x from '../assets/denbi-logo@3x.png'

// de.NBI user survey — participation is mandatory per §3.4 of the de.NBI/ELIXIR-DE service guidelines.
const DENBI_SURVEY_URL = 'https://www.surveymonkey.de/r/denbi-service?sc=bigi&tool=bioprofilekit'

interface TeamMember {
  name: string
  role: string
  orcid?: string
}

const team: TeamMember[] = [
  {
    name: 'Sonja Diedrich',
    role: 'Lead Developer (Backend)',
    orcid: '0009-0000-8875-1367',
  },
  {
    name: 'Maria Hansen',
    role: 'Lead Developer (Frontend)',
    orcid: '0009-0001-3265-8654',
  },
  {
    name: 'Julian Hahnfeld',
    role: 'Developer and contributor — Physicochemical Properties & Metadata Validation',
    orcid: '0000-0002-8784-9773',
  },
  {
    name: 'Felix Knopp',
    role: 'DevOps Engineer',
    orcid: '0009-0002-3806-5363',
  },
]

// ── Citation ──────────────────────────────────────────────────────────────────
// Software authors = the team above plus A. Goesmann (group leader, last author);
// S. Diedrich and M. Hansen are joint first authors. Keep in sync with CITATION.cff.
// ZENODO_DOI is the concept DOI (resolves to the latest version), not a version DOI.
// TODO: add the paper reference once it exists.
const ZENODO_DOI       = '10.5281/zenodo.24836212'
const SOFTWARE_VERSION = '1.0.3'
const SOFTWARE_TITLE   = 'BioProfileKit: Data-quality profiling for bioinformatics tabular data'
const PAPER = null as { text: string; doi: string } | null // e.g. { text: 'Diedrich S, Hansen M, … NAR Genom Bioinform. 2027.', doi: '10.1093/…' }

const CITATION_TEXT =
    `Diedrich S*, Hansen M*, Hahnfeld JM, Knopp F, Goesmann A. ${SOFTWARE_TITLE} ` +
    `(version ${SOFTWARE_VERSION}) [Software]. Zenodo; 2026.`

const CITATION_BIBTEX = `@software{bioprofilekit,
  author    = {Diedrich, Sonja and Hansen, Maria and Hahnfeld, Julian M. and Knopp, Felix and Goesmann, Alexander},
  title     = {{${SOFTWARE_TITLE}}},
  version   = {${SOFTWARE_VERSION}},
  year      = {2026},
  publisher = {Zenodo},
  doi       = {${ZENODO_DOI}},
  url       = {https://doi.org/${ZENODO_DOI}},
  license   = {MIT},
  note      = {S. Diedrich and M. Hansen contributed equally}
}`

const copied = ref(false)
const copyCitation = async () => {
  try {
    await navigator.clipboard.writeText(CITATION_BIBTEX)
    copied.value = true
    track('Citation Copied')
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    /* clipboard unavailable — the text stays selectable */
  }
}

// Deep link /contact#cite: the app mounts after Keycloak init, so scroll here.
const route = useRoute()
onMounted(async () => {
  if (!route.hash) return
  await nextTick()
  document.getElementById(decodeURIComponent(route.hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
})
</script>

<template>
  <div class="contact">

    <!-- Page Header -->
    <div class="page-header">
      <h2>Contact</h2>
      <p>Get in touch, report issues, or contribute to BioProfileKit.</p>
    </div>

    <div class="contact-grid">

      <!-- ── Left column ── -->
      <div class="contact-main">

        <!-- GitHub -->
        <section class="contact-section">
          <h3>GitHub</h3>
          <p>
            BioProfileKit is open source. Bug reports, feature requests, and
            pull requests are welcome via GitHub. Problems with the web service
            (login, upload, job page, report display, REST API) belong in the
            frontend repository; problems with report content or the command-line
            tool belong in the main repository.
          </p>
          <div class="link-row">
            <a
                href="https://github.com/BioWarlock/BioProfileKit-Frontend/issues"
                target="_blank"
                rel="noopener noreferrer"
                class="contact-link github-link"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z"/>
              </svg>
              Web service issues
            </a>
            <a
                href="https://github.com/BioWarlock/BioProfileKit/issues"
                target="_blank"
                rel="noopener noreferrer"
                class="contact-link github-link"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z"/>
              </svg>
              CLI &amp; report issues
            </a>
          </div>
        </section>

        <!-- Support -->
        <section class="contact-section">
          <h3>Support</h3>
          <p>
            For questions about usage, data formats, or analysis results,
            please reach out by e-mail. Include your job ID and a brief
            description of the issue.
          </p>
          <a
              href="mailto:bioprofilekit@computational.bio"
              class="contact-link mail-link"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
            bioprofilekit@computational.bio
          </a>
        </section>

        <!-- Research group -->
        <section class="contact-section">
          <h3>Research Group</h3>
          <a
              href="https://computational.bio.uni-giessen.de"
              target="_blank"
              rel="noopener noreferrer"
              class="group-logo-link"
          >
            <img :src="cbioLogo" alt="computational.bio — Bioinformatics and Systems Biology, JLU Giessen" class="group-logo" />
          </a>
          <p>
            BioProfileKit is developed by the
            <a href="https://computational.bio.uni-giessen.de" target="_blank" rel="noopener noreferrer">Bioinformatics and Systems Biology</a>
            group led by Prof. Dr. Alexander Goesmann at the
            <a href="https://www.uni-giessen.de" target="_blank" rel="noopener noreferrer">Justus Liebig University Giessen (JLU)</a>.
          </p>
          <p>
            As part of the Bielefeld-Giessen Resource Center for Microbial Bioinformatics (BiGi),
            the group contributes to
            <a href="https://www.denbi.de" target="_blank" rel="noopener noreferrer">de.NBI</a>
            (German Network for Bioinformatics Infrastructure), which also hosts BioProfileKit.
          </p>
        </section>

        <!-- How to cite -->
        <section id="cite" class="contact-section">
          <h3>How to Cite</h3>
          <p>
            If BioProfileKit helped your work, please cite it. This helps us keep the service running.
          </p>

          <div v-if="PAPER" class="cite-block">
            <div class="cite-label">Paper</div>
            <p class="cite-text">
              {{ PAPER.text }}
              <a :href="`https://doi.org/${PAPER.doi}`" target="_blank" rel="noopener noreferrer">doi:{{ PAPER.doi }}</a>
            </p>
          </div>

          <div class="cite-block">
            <div class="cite-label">Software</div>
            <p class="cite-text">
              {{ CITATION_TEXT }}
              <a :href="`https://doi.org/${ZENODO_DOI}`" target="_blank" rel="noopener noreferrer">doi:{{ ZENODO_DOI }}</a>
              <span class="cite-footnote">* These authors contributed equally.</span>
            </p>
            <div class="cite-bibtex">
              <pre><code>{{ CITATION_BIBTEX }}</code></pre>
              <button type="button" class="copy-btn" @click="copyCitation">{{ copied ? 'Copied' : 'Copy BibTeX' }}</button>
            </div>
          </div>

          <p class="cite-note">
            The DOI always resolves to the latest release; each version also has its own DOI on
            <a :href="`https://doi.org/${ZENODO_DOI}`" target="_blank" rel="noopener noreferrer">Zenodo</a>.
            Citation metadata is also available via the <code>CITATION.cff</code> in the
            <a href="https://github.com/BioWarlock/BioProfileKit" target="_blank" rel="noopener noreferrer">GitHub repository</a>.
          </p>

          <p class="cite-note">
            If you used the database checks, please also cite the resources behind them:
            <a href="https://www.ncbi.nlm.nih.gov/taxonomy" target="_blank" rel="noopener noreferrer">NCBI Taxonomy</a>,
            <a href="https://www.uniprot.org" target="_blank" rel="noopener noreferrer">UniProt</a>,
            <a href="https://geneontology.org" target="_blank" rel="noopener noreferrer">Gene Ontology</a> or
            <a href="https://www.ncbi.nlm.nih.gov/research/cog" target="_blank" rel="noopener noreferrer">COG</a>.
          </p>
        </section>

        <!-- Feedback / de.NBI User Survey -->
        <section id="feedback" class="contact-section">
          <h3>Feedback / de.NBI User Survey</h3>
          <div class="survey-block">
            <a
                href="https://www.denbi.de"
                target="_blank"
                rel="noopener noreferrer"
                class="survey-logo-link"
            >
              <img
                  :src="denbiLogo"
                  :srcset="`${denbiLogo} 1x, ${denbiLogo2x} 2x, ${denbiLogo3x} 3x`"
                  alt="de.NBI — German Network for Bioinformatics Infrastructure"
                  class="survey-logo"
              />
            </a>
            <div class="survey-body">
              <p>
                BioProfileKit is a service of de.NBI, the German Network for Bioinformatics
                Infrastructure. Your feedback helps us improve BioProfileKit and secures
                continued funding for the de.NBI service portfolio. Please take a few
                minutes to fill in the de.NBI user survey.
              </p>
              <a
                  :href="DENBI_SURVEY_URL"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="contact-link mail-link"
                  @click="track('Survey Opened')"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                Take the de.NBI user survey
              </a>
            </div>
          </div>
        </section>

      </div>

      <!-- ── Right column: Team ── -->
      <aside class="team-section">
        <h3>Team</h3>
        <div class="team-list">
          <div v-for="member in team" :key="member.name" class="team-member">
            <div class="member-avatar" aria-hidden="true">
              {{ member.name.charAt(0) }}
            </div>
            <div class="member-info">
              <span class="member-name">{{ member.name }}</span>
              <span class="member-role">{{ member.role }}</span>
              <a
                  v-if="member.orcid"
                  :href="`https://orcid.org/${member.orcid}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="orcid-link"
                  :aria-label="`ORCID profile of ${member.name}`"
              >
                <!-- ORCID logo SVG -->
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="#A6CE39" aria-hidden="true">
                  <path d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zm-1.75 6.5h-1.5v11h1.5V6.5zm3.25 0c3.036 0 5 1.928 5 5.5s-1.964 5.5-5 5.5h-1v-11h1zm0 9.5c2.2 0 3.5-1.4 3.5-4s-1.3-4-3.5-4h-.5v8h.5zM8.5 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
                </svg>
                {{ member.orcid }}
              </a>
            </div>
          </div>
        </div>
      </aside>

    </div>
  </div>
</template>

<style scoped>
.contact {
  width: 100%;
}

/* ── Page Header ── */
.page-header {
  padding: 2.5rem 0 1.5rem;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 2.5rem;
}

.page-header h2 {
  font-size: 2rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 0.5rem 0;
}

.page-header p {
  color: var(--color-text);
  opacity: 0.8;
  font-size: 1.05rem;
  margin: 0;
}

/* ── Layout ── */
.contact-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 3rem;
  align-items: start;
}

/* ── Contact Sections ── */
.contact-section {
  margin-bottom: 2.5rem;
  padding-bottom: 2.5rem;
  border-bottom: 1px solid var(--color-border);
}

.contact-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.contact-section h3 {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 0.6rem 0;
}

.contact-section p {
  color: var(--color-text);
  opacity: 0.8;
  font-size: 0.95rem;
  line-height: 1.65;
  margin: 0 0 1rem 0;
}

.contact-section p a {
  color: var(--color-primary);
  text-decoration: none;
}

.contact-section p a:hover {
  text-decoration: underline;
}

/* ── Contact Links ── */
.link-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.contact-link {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 1.1rem;
  border-radius: 6px;
  font-size: 0.93rem;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.2s;
  border: 1px solid var(--color-border);
}

.github-link {
  color: var(--color-heading);
  background: var(--color-background-soft);
}

.github-link:hover {
  border-color: var(--color-heading);
  background: var(--color-background);
}

.mail-link {
  color: var(--color-primary);
  background: rgba(147, 34, 99, 0.05);
  border-color: rgba(147, 34, 99, 0.2);
}

.mail-link:hover {
  background: rgba(147, 34, 99, 0.1);
  border-color: var(--color-primary);
}

/* ── Group logo ── */
.group-logo-link {
  display: inline-block;
  margin-bottom: 1rem;
}

.group-logo {
  display: block;
  width: 200px;
  height: auto;
}

/* ── de.NBI survey ── */
.survey-block {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
}

.survey-logo-link {
  flex-shrink: 0;
}

.survey-logo {
  display: block;
  width: 240px;
  height: auto;
}

.survey-body {
  flex: 1;
  min-width: 0;
}

@media (max-width: 600px) {
  .survey-block {
    flex-direction: column;
    gap: 1rem;
  }
}

/* ── Team ── */
.team-section {
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 1.5rem;
  position: sticky;
  top: 90px;
}

.team-section h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 1.25rem 0;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--color-border);
}

.team-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.team-member {
  display: flex;
  gap: 0.85rem;
  align-items: flex-start;
}

.member-avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  background: var(--bpk-blue-deep);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.95rem;
}

.member-info {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.member-name {
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--color-heading);
}

.member-role {
  font-size: 0.82rem;
  color: var(--color-text);
  opacity: 0.7;
  line-height: 1.4;
}

.orcid-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.78rem;
  color: var(--color-text);
  opacity: 0.6;
  text-decoration: none;
  margin-top: 0.1rem;
  font-family: 'Monaco', 'Consolas', monospace;
  transition: opacity 0.15s;
}

.orcid-link:hover {
  opacity: 1;
  color: #A6CE39;
}

/* ── Citation ── */
.cite-block {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 1rem;
}

.cite-label {
  background: var(--bpk-blue-deep);
  color: white;
  font-size: 0.78rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.4rem 1rem;
}

.contact-section .cite-text {
  margin: 0;
  padding: 0.9rem 1rem;
  font-size: 0.9rem;
  line-height: 1.6;
  opacity: 1;
  overflow-wrap: anywhere;
}

.cite-footnote {
  display: block;
  margin-top: 0.35rem;
  font-size: 0.8rem;
  opacity: 0.7;
}

.cite-bibtex {
  position: relative;
  border-top: 1px solid var(--color-border);
  background: var(--color-background-soft);
}

.cite-bibtex pre {
  margin: 0;
  padding: 0.9rem 1rem;
  overflow-x: auto;
}

.cite-bibtex code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.8rem;
  color: var(--color-heading);
}

.copy-btn {
  position: absolute;
  top: 0.5rem;
  right: 0.6rem;
  padding: 0.3rem 0.7rem;
  font-size: 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-background);
  color: var(--color-text);
  cursor: pointer;
}

.copy-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.contact-section .cite-note {
  font-size: 0.88rem;
  margin: 0 0 0.6rem 0;
}

.contact-section .cite-note:last-child {
  margin-bottom: 0;
}

.cite-text a,
.cite-note a {
  color: var(--color-primary);
}

/* ── Responsive ── */
@media (max-width: 900px) {
  .contact-grid {
    grid-template-columns: 1fr;
  }

  .team-section {
    position: static;
  }
}
</style>