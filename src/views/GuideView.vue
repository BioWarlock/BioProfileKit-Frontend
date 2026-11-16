<script setup lang="ts">
// No auth required — publicly accessible
</script>

<template>
  <div class="guide">

    <!-- Page Header -->
    <div class="page-header">
      <h2>Guide</h2>
      <p>Everything you need to get started with BioProfileKit — parameters, report structure, results, and a worked example.</p>
    </div>

    <!-- In-page navigation -->
    <nav class="inpage-nav" aria-label="Guide sections">
      <a href="#parameters">Parameters</a>
      <a href="#report-structure">Report Structure</a>
      <a href="#results">Results &amp; Files</a>
      <a href="#example">Example</a>
    </nav>

    <!-- ── Parameters ────────────────────────────────────────────────────── -->
    <section id="parameters" class="guide-section">
      <h3>Parameters</h3>
      <p class="section-intro">
        BioProfileKit accepts a tabular data file and a set of optional flags that control which analyses are performed.
        Without any flags, you already get the full statistical profile, sequence analysis, quality assessment and
        multivariate statistics — the flags add biological database checks on top.
      </p>

      <div class="table-wrapper">
        <table class="param-table">
          <thead>
          <tr>
            <th>CLI Flag</th>
            <th>Web Interface</th>
            <th>Type</th>
            <th>Required</th>
            <th>Default</th>
            <th>Description</th>
          </tr>
          </thead>
          <tbody>
          <tr>
            <td><code>-i</code> / <code>--input</code></td>
            <td>File upload</td>
            <td>Path</td>
            <td><span class="badge required">Yes</span></td>
            <td>—</td>
            <td>
              The input file. Web interface: <code>.csv</code>, <code>.tsv</code>, <code>.json</code>.
              The CLI additionally reads <code>.parquet</code>. The delimiter (comma, tab, semicolon or pipe)
              is detected automatically; the first row should contain the column names.
            </td>
          </tr>
          <tr>
            <td><code>-t</code> / <code>--tax</code></td>
            <td>Taxonomy Analysis <span class="web-control">(toggle)</span></td>
            <td>Flag</td>
            <td><span class="badge optional">No</span></td>
            <td><code>False</code></td>
            <td>
              Detects columns containing organism names or NCBI taxonomy IDs and validates them against the
              NCBI taxonomy: validity rate, rank distribution (flags columns that mix ranks), outdated names
              with their current scientific name, and a lineage sunburst plot.
            </td>
          </tr>
          <tr>
            <td><code>-f</code> / <code>--func</code></td>
            <td>Functional Analysis <span class="web-control">(select)</span></td>
            <td>Choice</td>
            <td><span class="badge optional">No</span></td>
            <td><code>None</code></td>
            <td>
              Detects and validates functional annotation columns. Accepted values:
              <code>cog</code> (Clusters of Orthologous Groups — IDs or names; adds category and group
              distribution charts) or <code>go</code> (Gene Ontology term IDs; adds a distribution by
              GO namespace). Works independently of <code>--tax</code>.
            </td>
          </tr>
          <tr>
            <td><code>-u</code> / <code>--uniprot</code></td>
            <td>UniProt Validation <span class="web-control">(select)</span></td>
            <td>Choice</td>
            <td><span class="badge optional">No</span></td>
            <td><code>None</code></td>
            <td>
              Checks columns against UniProt and reports whether they contain accessions, protein names,
              EC numbers or gene names, with valid and invalid entries. <code>swissprot</code> uses the
              manually reviewed Swiss-Prot set — smaller, faster and more precise. <code>trembl</code> uses
              the automatically annotated TrEMBL set — far larger, slower, but covers more entries.
              Columns already identified as sequences, taxonomy, measurements or functional annotation
              are skipped.
            </td>
          </tr>
          <tr>
            <td><code>-tc</code> / <code>--target_column</code></td>
            <td>Target Column <span class="web-control">(select)</span></td>
            <td>String</td>
            <td><span class="badge optional">No</span></td>
            <td><code>None</code></td>
            <td>
              Name of a column to use as the target variable in the Multivariate Statistics tab — for example
              a class label or a phenotype. Adds a balance plot, feature–target correlations, a mutual
              information ranking and relationship plots for the most informative features. In the web
              interface, the column names are read from your file and offered as a list.
            </td>
          </tr>
          <tr>
            <td><code>-k</code> / <code>--kmer</code></td>
            <td>K-mer Size <span class="web-control">(number, 1–10)</span></td>
            <td>Integer</td>
            <td><span class="badge optional">No</span></td>
            <td><code>3</code></td>
            <td>
              Length <em>k</em> of the k-mers counted in sequence columns (DNA, RNA, protein). Larger values
              capture longer motifs but increase computation time.
            </td>
          </tr>
          <tr>
            <td><code>-n</code> / <code>--top_n</code></td>
            <td>Top N Entries <span class="web-control">(number, 1–20)</span></td>
            <td>Integer</td>
            <td><span class="badge optional">No</span></td>
            <td><code>20</code></td>
            <td>
              How many entries ranked lists show in the Column Analysis — most notably the most frequent
              k-mers in sequence columns and the most frequent values in categorical columns.
              Values above 20 are capped at 20.
            </td>
          </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ── Report Structure ──────────────────────────────────────────────── -->
    <section id="report-structure" class="guide-section section-alt">
      <h3>Report Structure</h3>
      <p class="section-intro">
        Every completed job produces an interactive HTML report divided into three sections, each available
        as its own tab on the job page. Biological checks only appear for columns where they apply.
      </p>

      <div class="report-cards">
        <div class="report-card">
          <div class="report-card-header">
            <span class="report-number">1</span>
            <h4>Analysis Overview</h4>
          </div>
          <p>The dataset at a glance — start here.</p>
          <ul class="card-list">
            <li>Row and column counts, data types, missing-value rates</li>
            <li>Duplicate rows (searchable table) and duplicate columns</li>
            <li>Counts of detected column kinds: numeric, categorical, empty, DNA / RNA / protein sequences, taxonomy, functional annotation and measurement columns</li>
            <li>Quality assessment with pass / warn / fail checks across all categories</li>
          </ul>
        </div>

        <div class="report-card">
          <div class="report-card-header">
            <span class="report-number">2</span>
            <h4>Column Analysis</h4>
          </div>
          <p>A detailed breakdown per column, depending on what the column contains.</p>
          <ul class="card-list">
            <li><strong>Numeric:</strong> descriptive statistics, histogram, skewness, outliers</li>
            <li><strong>Categorical:</strong> top-<em>N</em> values, cardinality, imbalance, constant columns</li>
            <li><strong>DNA / RNA:</strong> length and GC content distribution, AT/GC skew, ambiguous bases (N/R/Y), k-mers, sequence logo</li>
            <li><strong>Protein:</strong> amino acid composition and groups, ambiguous residues (X/J/U/V/O/B/Z), k-mers, physicochemical properties such as molecular weight, isoelectric point, GRAVY and instability index</li>
            <li><strong>Biological metadata:</strong> taxonomy, COG/GO and UniProt validation (if enabled), unit and range checks for measurement columns</li>
          </ul>
        </div>

        <div class="report-card">
          <div class="report-card-header">
            <span class="report-number">3</span>
            <h4>Multivariate Statistics</h4>
          </div>
          <p>Patterns across columns.</p>
          <ul class="card-list">
            <li>Combined association heatmap (Pearson, Cramér's V, η²) plus each measure individually, and the strongest pairwise associations</li>
            <li>Missing-value matrix, missing-value bar chart and Little's MCAR test</li>
            <li>Box plots and scatter matrix for numeric columns</li>
            <li>With a target column: balance plot, feature–target correlation, mutual information ranking and relationship plots</li>
          </ul>
        </div>
      </div>
    </section>

    <!-- ── Results & Files ───────────────────────────────────────────────── -->
    <section id="results" class="guide-section">
      <h3>Results &amp; Files</h3>
      <p class="section-intro">
        After submitting, you are taken to the job page. It refreshes automatically while the job is queued
        or running, and the report tabs appear once it has succeeded.
      </p>

      <div class="table-wrapper">
        <table class="param-table">
          <thead>
          <tr>
            <th>Where</th>
            <th>What you find there</th>
          </tr>
          </thead>
          <tbody>
          <tr>
            <td>Details tab</td>
            <td>Status, the parameters you chose, duration, the list of result files and the <strong>Download ZIP</strong> button.</td>
          </tr>
          <tr>
            <td>Report tabs</td>
            <td>Analysis Overview, Column Analysis and Multivariate Statistics, shown directly in the browser.</td>
          </tr>
          <tr>
            <td>Log tab</td>
            <td>The full run log with highlighted steps, warnings and quality checks — the first place to look if a job failed.</td>
          </tr>
          <tr>
            <td>ZIP download</td>
            <td>
              The complete output folder: the HTML report pages (open <code>index.html</code> offline),
              <code>results.json</code> with all computed results in machine-readable form, the static
              assets and the job log.
            </td>
          </tr>
          <tr>
            <td>Jobs page</td>
            <td>All jobs you submitted <strong>from this browser</strong>. The list is stored locally, so jobs from another browser or device do not appear there.</td>
          </tr>
          </tbody>
        </table>
      </div>

      <div class="notes">
        <p>
          <strong>Keep your results:</strong> results are deleted automatically after a retention period.
          Download the ZIP if you need them later.
        </p>
        <p>
          <strong>Programmatic access:</strong> all functions are available via the REST API — see the
          <RouterLink to="/docs">API documentation</RouterLink>. Your access token is in the user menu under
          <em>Show Auth Token</em>.
        </p>
      </div>
    </section>

    <!-- ── Example ───────────────────────────────────────────────────────── -->
    <section id="example" class="guide-section section-alt">
      <h3>Example</h3>
      <p class="section-intro">
        A protein dataset with the columns <code>protein_id</code>, <code>organism</code>, <code>cog_id</code>,
        <code>sequence</code> and <code>localization</code>, profiled with taxonomy, COG and Swiss-Prot validation,
        using the subcellular localization as target column.
      </p>

      <div class="example-block">
        <div class="example-label">CLI</div>
        <pre><code>bioprofilekit \
  -i proteins.tsv \
  -t \
  -f cog \
  -u swissprot \
  -tc localization \
  -k 3 \
  -n 20</code></pre>
      </div>

      <div class="example-block">
        <div class="example-label">Web Interface</div>
        <div class="example-web-steps">
          <div class="web-step">
            <span class="web-step-field">Input File</span>
            <span class="web-step-value"><code>proteins.tsv</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Taxonomy Analysis</span>
            <span class="web-step-value"><code>On</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Functional Analysis</span>
            <span class="web-step-value"><code>COG</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">UniProt Validation</span>
            <span class="web-step-value"><code>Swiss-Prot</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Target Column</span>
            <span class="web-step-value"><code>localization</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">K-mer Size</span>
            <span class="web-step-value"><code>3</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Top N Entries</span>
            <span class="web-step-value"><code>20</code></span>
          </div>
        </div>
      </div>

      <div class="example-outputs">
        <h4>What this produces</h4>
        <ul>
          <li>
            <strong>Analysis Overview</strong> — dataset statistics, duplicates, the detected column kinds
            and the quality assessment.
          </li>
          <li>
            <strong>Column Analysis</strong> — protein sequence features for <code>sequence</code>
            (composition, k-mers, physicochemical properties, sequence logo), taxonomy validation and lineage
            for <code>organism</code>, COG category charts for <code>cog_id</code>, UniProt accession
            matches for <code>protein_id</code> (if it holds UniProt accessions), and value counts for
            <code>localization</code>.
          </li>
          <li>
            <strong>Multivariate Statistics</strong> — association heatmaps, missing-value analysis, and —
            because a target column is set — the class balance of <code>localization</code> plus
            feature–target correlations and mutual information.
          </li>
          <li>
            <strong>ZIP download</strong> — the HTML report, <code>results.json</code> and the job log,
            ready to archive or share.
          </li>
        </ul>
      </div>
    </section>

  </div>
</template>

<style scoped>
.guide {
  width: 100%;
}

/* ── Page Header ── */
.page-header {
  padding: 2.5rem 0 1.5rem;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 0;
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

/* ── In-page navigation ── */
.inpage-nav {
  display: flex;
  gap: 0.25rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 0;
  overflow-x: auto;
}

.inpage-nav a {
  padding: 0.4rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  color: var(--color-text);
  text-decoration: none;
  white-space: nowrap;
  transition: all 0.15s;
}

.inpage-nav a:hover {
  background: var(--color-background-soft);
  color: var(--color-primary);
}

/* ── Sections ── */
.guide-section {
  padding: 3rem 0;
  border-bottom: 1px solid var(--color-border);
}

.guide-section:last-child {
  border-bottom: none;
}

.guide-section h3 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 0.75rem 0;
}

.section-intro {
  color: var(--color-text);
  opacity: 0.8;
  font-size: 1rem;
  margin: 0 0 2rem 0;
  max-width: 720px;
}

.section-alt {
  background: var(--color-background-soft);
  margin: 0 -2rem;
  padding: 3rem 2rem;
}

/* ── Parameter Table ── */
.table-wrapper {
  overflow-x: auto;
}

.param-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}

.param-table th {
  text-align: left;
  padding: 0.75rem 1rem;
  background: var(--color-background-soft);
  color: var(--color-heading);
  font-weight: 600;
  border-bottom: 2px solid var(--color-border);
  white-space: nowrap;
}

.param-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  vertical-align: top;
  line-height: 1.5;
}

.param-table tr:last-child td {
  border-bottom: none;
}

.param-table tr:hover td {
  background: var(--color-background-soft);
}

.param-table code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.88rem;
  color: var(--color-heading);
  background: var(--color-background-soft);
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
}

.badge {
  display: inline-block;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  font-size: 0.78rem;
  font-weight: 600;
}

.badge.required {
  background: rgba(147, 34, 99, 0.12);
  color: var(--bpk-pink-primary);
}

.badge.optional {
  background: var(--color-background-soft);
  color: var(--color-text);
  border: 1px solid var(--color-border);
}

.web-control {
  font-size: 0.78rem;
  color: var(--color-text);
  opacity: 0.55;
  font-weight: 400;
}

/* ── Report Cards ── */
.report-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
}

.report-card {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
}

.report-card-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.report-number {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  background: var(--bpk-blue-deep);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.9rem;
}

.report-card h4 {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0;
}

.report-card p {
  color: var(--color-text);
  opacity: 0.85;
  font-size: 0.93rem;
  line-height: 1.65;
  margin: 0;
}

/* ── Card lists ── */
.card-list {
  margin: 0.75rem 0 0;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.card-list li {
  color: var(--color-text);
  opacity: 0.85;
  font-size: 0.9rem;
  line-height: 1.55;
}

/* ── Notes under the results table ── */
.notes {
  margin-top: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-width: 720px;
}

.notes p {
  margin: 0;
  font-size: 0.93rem;
  line-height: 1.6;
  color: var(--color-text);
}

.notes a {
  color: var(--bpk-pink-primary);
}

.section-intro code,
.notes code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.88rem;
  color: var(--color-heading);
  background: var(--color-background-soft);
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
}

/* ── Example ── */
.example-block {
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 1.5rem;
}

.example-label {
  background: var(--bpk-blue-deep);
  color: white;
  font-size: 0.78rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.4rem 1rem;
}

.example-block pre {
  margin: 0;
  padding: 1.25rem 1.5rem;
  overflow-x: auto;
}

.example-block pre code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.9rem;
  color: var(--color-heading);
  background: none;
  padding: 0;
}

.example-web-steps {
  padding: 1rem 1.5rem;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem 2rem;
}

.web-step {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.92rem;
}

.web-step-field {
  color: var(--color-text);
  opacity: 0.7;
  white-space: nowrap;
  min-width: 140px;
}

.web-step-value code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.88rem;
  color: var(--color-heading);
  background: var(--color-background);
  padding: 0.15rem 0.4rem;
  border-radius: 3px;
  border: 1px solid var(--color-border);
}

.example-outputs {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
}

.example-outputs h4 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 1rem 0;
}

.example-outputs ul {
  margin: 0;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.example-outputs li {
  color: var(--color-text);
  font-size: 0.93rem;
  line-height: 1.6;
  opacity: 0.85;
}

.example-outputs code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.85rem;
  color: var(--color-heading);
  background: var(--color-background-soft);
  padding: 0.1rem 0.3rem;
  border-radius: 3px;
}

/* ── Responsive ── */
@media (max-width: 768px) {
  .section-alt {
    margin: 0 -1rem;
    padding: 2.5rem 1rem;
  }

  .report-cards {
    grid-template-columns: 1fr;
  }

  .example-web-steps {
    grid-template-columns: 1fr;
  }

  .web-step-field {
    min-width: 120px;
  }

  .param-table th:nth-child(3),
  .param-table td:nth-child(3),
  .param-table th:nth-child(4),
  .param-table td:nth-child(4) {
    display: none; /* hide "Type" and "Required" on small screens */
  }
}
</style>