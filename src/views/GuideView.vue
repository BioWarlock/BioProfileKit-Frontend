<script setup lang="ts">
// No auth required — publicly accessible
</script>

<template>
  <div class="guide">

    <!-- Page Header -->
    <div class="page-header">
      <h2>Guide</h2>
      <p>Everything you need to get started with BioProfileKit — parameters, report structure, and a worked example.</p>
    </div>

    <!-- In-page navigation -->
    <nav class="inpage-nav" aria-label="Guide sections">
      <a href="#parameters">Parameters</a>
      <a href="#report-structure">Report Structure</a>
      <a href="#example">Example</a>
    </nav>

    <!-- ── Parameters ────────────────────────────────────────────────────── -->
    <section id="parameters" class="guide-section">
      <h3>Parameters</h3>
      <p class="section-intro">
        BioProfileKit accepts a tabular data file and a set of optional flags that control which analyses are performed.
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
            <td>Path to the input file. Accepted formats: <code>.csv</code>, <code>.tsv</code>, <code>.json</code>, <code>.parquet</code>.</td>
          </tr>
          <tr>
            <td><code>-t</code> / <code>--tax</code></td>
            <td>Taxonomy Analysis <span class="web-control">(toggle)</span></td>
            <td>Flag</td>
            <td><span class="badge optional">No</span></td>
            <td><code>False</code></td>
            <td>
              Enable taxonomy validation. When set, BioProfileKit checks
              taxonomic identifiers against the NCBI taxonomy and reports
              validity, lineage, and rank.
            </td>
          </tr>
          <tr>
            <td><code>-f</code> / <code>--func</code></td>
            <td>Functional Analysis <span class="web-control">(select)</span></td>
            <td>Choice</td>
            <td><span class="badge optional">No</span></td>
            <td><code>None</code></td>
            <td>
              Enable functional annotation analysis. Accepted values:
              <code>cog</code> (Clusters of Orthologous Genes) or
              <code>go</code> (Gene Ontology terms).
              Annotation is applied to columns that are identified as
              taxonomy columns — <code>--tax</code> must therefore also
              be set.
            </td>
          </tr>
          <tr>
            <td><code>-tc</code> / <code>--target_column</code></td>
            <td>Target Column <span class="web-control">(text input)</span></td>
            <td>String</td>
            <td><span class="badge optional">No</span></td>
            <td><code>None</code></td>
            <td>
              Name of a column to use as the target variable in the
              multivariate analysis (Multivariate Statistics tab). Influences
              plots such as the balance plot, feature–target correlation,
              and mutual information. The column does not need to contain
              biological sequences.
            </td>
          </tr>
          <tr>
            <td><code>-k</code> / <code>--kmer</code></td>
            <td>K-mer Size <span class="web-control">(number input)</span></td>
            <td>Integer</td>
            <td><span class="badge optional">No</span></td>
            <td><code>3</code></td>
            <td>
              Length <em>k</em> of the k-mers to count in sequence columns
              (DNA, RNA, protein). Larger values capture longer sequence
              motifs but increase computation time.
            </td>
          </tr>
          <tr>
            <td><code>-n</code> / <code>--top_n</code></td>
            <td>Top N Entries <span class="web-control">(number input)</span></td>
            <td>Integer</td>
            <td><span class="badge optional">No</span></td>
            <td><code>20</code></td>
            <td>
              Controls how many top entries are shown in ranked lists within
              the Column Analysis report — most notably the top-<em>N</em>
              k-mer frequencies in sequence columns and top-<em>N</em>
              value counts in categorical columns.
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
        Every completed job produces an interactive HTML report divided into
        three sections, each accessible as its own tab.
      </p>

      <div class="report-cards">
        <div class="report-card">
          <div class="report-card-header">
            <span class="report-number">1</span>
            <h4>Analysis Overview</h4>
          </div>
          <p>
            A high-level numerical summary of the entire dataset. Covers row
            and column counts, data-type distribution, missing-value rates,
            and duplicate rows (with a searchable duplicate table). Includes
            a quality assessment report with pass / warn / fail checks across
            all analysis categories. When sequence columns are present,
            sequence-level metrics appear here as well.
          </p>
        </div>

        <div class="report-card">
          <div class="report-card-header">
            <span class="report-number">2</span>
            <h4>Column Analysis</h4>
          </div>
          <p>
            A detailed per-column breakdown. Numeric columns receive
            descriptive statistics and histograms. Categorical columns show
            value distributions and top-N value counts. Sequence columns
            (DNA, RNA, protein) display amino-acid or nucleotide composition,
            top-N k-mer frequencies, and a WebLogo sequence logo. Biological
            metadata columns are validated with three-state quality badges
            (pass / warn / fail). Measurement columns receive unit and range
            checks.
          </p>
        </div>

        <div class="report-card">
          <div class="report-card-header">
            <span class="report-number">3</span>
            <h4>Multivariate Statistics</h4>
          </div>
          <p>
            Cross-column visualizations revealing dataset-wide patterns.
            Always produced: a combined correlation heatmap (Pearson,
            Cramér's V, η²), individual Pearson / Cramér's V / η² heatmaps,
            top pairwise associations, missing-value matrix, missing-value
            bar chart, box plots, scatter matrix, and Little's MCAR test
            result. When a target column is provided, additional plots are
            added: a balance plot, feature–target correlation chart, mutual
            information ranking, and per-feature relationship plots.
          </p>
        </div>
      </div>
    </section>

    <!-- ── Example ───────────────────────────────────────────────────────── -->
    <section id="example" class="guide-section">
      <h3>Example</h3>
      <p class="section-intro">
        The following example runs BioProfileKit on a protein dataset with
        COG functional annotation and taxonomy validation enabled.
      </p>

      <div class="example-block">
        <div class="example-label">CLI</div>
        <pre><code>bioprofilekit \
  -i proteins.tsv \
  -f cog \
  -t \
  -tc sequence \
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
            <span class="web-step-field">Functional Analysis</span>
            <span class="web-step-value"><code>COG</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Taxonomy</span>
            <span class="web-step-value"><code>Enabled</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Target Column</span>
            <span class="web-step-value"><code>sequence</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">K-mer Size</span>
            <span class="web-step-value"><code>3</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Top N</span>
            <span class="web-step-value"><code>20</code></span>
          </div>
        </div>
      </div>

      <div class="example-outputs">
        <h4>What this produces</h4>
        <ul>
          <li>
            <strong>Analysis Overview</strong> — dataset-level statistics,
            duplicate table, and quality assessment report.
          </li>
          <li>
            <strong>Column Analysis</strong> — per-column breakdowns including
            protein sequence features (composition, k-mer frequencies, WebLogo),
            COG annotation badges on taxonomy columns, and top-N value counts
            for categorical columns.
          </li>
          <li>
            <strong>Multivariate Statistics</strong> — full correlation suite
            (Pearson, Cramér's V, η²), missing-value matrix, scatter matrix,
            box plots, and — because a target column is provided — balance
            plot, feature–target correlations, and mutual information plots.
          </li>
          <li>
            <strong>Output directory</strong> — a ZIP archive containing the
            HTML report and all static assets, ready to share or archive.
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