<script setup lang="ts">
import {RouterLink} from 'vue-router'
</script>

<template>
  <div class="landing">
    <!-- Hero Section -->
    <section class="hero">
      <h2 class="hero-title">BioProfileKit</h2>
      <p style=" hyphens: auto; text-align: justify;" class="hero-description">
        BioProfileKit is a specialized bioinformatics tool that enables scientists to analyze large, diverse datasets.
        Unlike traditional profilers, it offers customized analyses for genomics, proteomics, transcriptomics, and
        metabolomics, including sequence analysis and reports on nucleotide or amino acid distribution and abundance.
        It includes advanced visualizations for pattern and anomaly detection, along with interactive dashboards that
        display key metrics.
        Designed to be user-friendly, BioProfileKit is accessible to scientists without extensive data science skills.
      </p>
      <div class="cta-buttons">
        <RouterLink to="/submit" class="btn btn-primary">Submit Job</RouterLink>
        <a href="/api/docs" target="_blank" class="btn btn-secondary">API Documentation</a>
      </div>
    </section>

    <!-- Key Features -->
    <section id="features" class="section">
      <h3 class="section-title">Key Features</h3>
      <div class="features-grid">
        <div class="feature">
          <h4>Sequence Profiling</h4>
          <p style="text-align: justify;">Offering specialized support for analyzing DNA, RNA, and protein sequences by
            computing key metrics including length, GC content, k-mer frequencies, and amino acid composition.</p>
        </div>
        <div class="feature">
          <h4>Biological Metadata Recognition</h4>
          <p style="hyphens: auto;text-align: justify;">Automatically identifies and categorizes biological metadata
            using controlled vocabularies and ontologies, including taxonomies, organism details, and functional
            annotations such as GO and COG terms.</p>
        </div>
        <div class="feature">
          <h4>EDA Focus</h4>
          <p style="hyphens: auto; text-align: justify;">Emphasizes exploratory data analysis by providing an initial
            overview of the data structure, quality, and composition while flagging potential issues.</p>
        </div>
        <div class="feature">
          <h4>Summaries and Visualization</h4>
          <p style="text-align: justify; hyphens: auto;">Combines quantitative summaries with visualizations such as
            histograms, sequence logos, and heatmaps to quickly
            reveal patterns, outliers, and biologically meaningful trends.</p>
        </div>
        <div class="feature">
          <h4>Interactive Report</h4>
          <p style="text-align: justify; hyphens: auto;">Generates an interactive HTML report with dynamic filtering,
            expandable sections, and linked visual elements
            to support efficient exploratory workflows.</p>
        </div>
        <div class="feature">
          <h4>Usability and Accessibility</h4>
          <p style="text-align: justify; hyphens: auto;">Provides a user-friendly interface for early-stage data
            exploration and delivers results in a portable HTML format for easy access and sharing.</p>
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section id="how-it-works" class="section section-alt">
      <h3 class="section-title">How It Works</h3>
      <p class="section-intro">
        From upload to report in four steps. Prefer the command line? The CLI is available via
        <code>pip install BioProfileKit</code> — see the <RouterLink to="/guide#cli-vs-web">Guide</RouterLink>.
      </p>
      <div class="workflow">
        <div class="workflow-step">
          <div class="step-number">1</div>
          <div class="step-content">
            <h4>Upload File</h4>
            <p>Click to upload a file, or drag and drop a file into the field. Currently accepted file formats: .CSV, .TSV and .JSON (the CLI additionally reads .parquet).</p>
          </div>
        </div>
        <div class="workflow-step">
          <div class="step-number">2</div>
          <div class="step-content">
            <h4>Select Parameters</h4>
            <p>Choose the required parameter in the interface. Current options include a taxonomy analysis, a functional analysis, UniProt validation, specifying a target column, a K-mer size, and top N entries.</p>
          </div>
        </div>
        <div class="workflow-step">
          <div class="step-number">3</div>
          <div class="step-content">
            <h4>Submit Job</h4>
            <p>Press "Start Analysis" to submit the job. Wait until it finishes.</p>
          </div>
        </div>
        <div class="workflow-step">
          <div class="step-number">4</div>
          <div class="step-content">
            <h4>Download results</h4>
            <p>After the job succeeds, the results directory can be downloaded as a .ZIP file.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- REST API Section -->
    <section class="section">
      <h3 class="section-title">REST API</h3>
      <p class="section-intro">
        Full programmatic access to BioProfileKit through our documented REST API with OpenAPI/Swagger support.
      </p>
      <div class="api-endpoints">
        <div class="endpoint">
          <span class="method post">POST</span>
          <code>/jobs/</code>
          <span class="endpoint-desc">Create a new BioProfileKit job</span>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/jobs/{id}</code>
          <span class="endpoint-desc">Retrieve the current status and metadata of a given job</span>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/jobs/{id}/download</code>
          <span class="endpoint-desc">Download all results of a job as a single ZIP file</span>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/jobs/{id}/files</code>
          <span class="endpoint-desc">List all files produced by a given job</span>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/jobs/{id}/logs</code>
          <span class="endpoint-desc">Return the current content of a job's `job.log` file</span>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <code>/jobs/{id}/view/{file_path:path}</code>
          <span
              class="endpoint-desc">Serve a specific file from a job's output directory for inline browser display</span>
        </div>
      </div>
      <div class="api-cta">
        <!-- TODO Pfad anpassen -->
        <a href="/api/docs" target="_blank" class="btn btn-secondary">
          View Full API Documentation (Swagger)
        </a>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="section cta-section">
      <h3 class="section-title">Start Using BioProfileKit</h3>
      <p class="section-intro">
        Accelerate insights with a powerful, at-a-glance analytics snapshot: key metrics, visualizations, and
        trends deliver immediate clarity, while deep column-level analysis and rich visuals uncover data quality,
        distributions, and hidden relationships—turning raw data into confident decisions faster.
      </p>
      <!-- TODO -->
      <div class="cta-buttons">
        <RouterLink to="/submit" class="btn btn-primary">Submit Your First Job</RouterLink>
        <a href="https://github.com/BioWarlock" class="btn btn-secondary">View on GitHub</a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.landing {
  width: 100%;
}

/* Hero Section */
.hero {
  padding: 3rem 0 2rem;
  text-align: center;
}

.hero-title {
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1.3;
  margin: 0 0 1.5rem 0;
  color: var(--color-heading);
}

.hero-description {
  font-size: 1.15rem;
  color: var(--color-text);
  opacity: 0.8;
  max-width: 700px;
  margin: 0 auto 2rem;
}

.cta-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

.btn {
  padding: 0.75rem 1.5rem;
  font-size: 0.95rem;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
  text-decoration: none;
  display: inline-block;
}

.btn-primary {
  background: var(--bpk-pink-primary);
  color: white;
}

.btn-primary:hover {
  background: var(--bpk-pink-hover);
}

.btn-secondary {
  background: transparent;
  color: var(--bpk-blue-mid);
  border: 1px solid var(--bpk-blue-mid);
}

.btn-secondary:hover {
  background: rgba(15, 101, 160, 0.1);
}

/* Sections */
.section {
  padding: 3rem 0;
}

.section-alt {
  background: var(--color-background-soft);
  margin: 0 -2rem;
  padding: 3rem 2rem;
}

.section-title {
  font-size: 1.85rem;
  font-weight: 600;
  text-align: center;
  margin: 0 0 1rem 0;
  color: var(--color-heading);
}

.section-intro {
  text-align: center;
  font-size: 1.05rem;
  color: var(--color-text);
  opacity: 0.8;
  max-width: 700px;
  margin: 0 auto 2.5rem;
}

/* Features Grid */
.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
  margin-top: 2.5rem;
}

.feature {
  text-align: center;
  padding: 1.5rem;
  border-radius: 8px;
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  transition: all 0.3s;
}

.feature:hover {
  border-color: var(--color-border-hover);
  transform: translateY(-2px);
}

.feature-icon {
  font-size: 2rem;
  margin-bottom: 1rem;
}

.feature h4 {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0 0 0.5rem 0;
  color: var(--color-heading);
}

.feature p {
  color: var(--color-text);
  opacity: 0.8;
  margin: 0;
  line-height: 1.6;
  font-size: 0.95rem;
}

/* Workflow */
.workflow {
  max-width: 800px;
  margin: 0 auto;
}

.workflow-step {
  display: flex;
  gap: 1.25rem;
  margin-bottom: 1.75rem;
  align-items: flex-start;
}

.step-number {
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
  font-size: 1rem;
}

.step-content h4 {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 0 0 0.35rem 0;
  color: var(--color-heading);
}

.step-content p {
  color: var(--color-text);
  opacity: 0.8;
  margin: 0;
  line-height: 1.6;
}

/* API Endpoints */
.api-endpoints {
  max-width: 700px;
  margin: 0 auto 2rem;
}

.endpoint {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.method {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  min-width: 60px;
  text-align: center;
}

.method.get {
  background: #E1F5FE;
  color: var(--bpk-blue-deep);
}

.method.post {
  background: #FCE4EC;
  color: var(--bpk-pink-primary);
}

.method.delete {
  background: #ffebee;
  color: #c62828;
}

.endpoint code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.9rem;
  color: var(--color-heading);
}

.endpoint-desc {
  color: var(--color-text);
  opacity: 0.8;
  font-size: 0.9rem;
  margin-left: auto;
}

.api-cta {
  text-align: center;
}

/* CTA Section */
.cta-section {
  text-align: center;
  padding: 4rem 0;
}

/* Responsive */
@media (max-width: 768px) {
  .hero-title {
    font-size: 1.75rem;
  }

  .hero-description {
    font-size: 1rem;
  }

  .section-title {
    font-size: 1.5rem;
  }

  .features-grid {
    grid-template-columns: 1fr;
  }

  .endpoint {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .endpoint-desc {
    margin-left: 0;
  }
}
</style>
