<script setup lang="ts">
// No auth required — publicly accessible
import { onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

// ── Deep links (/guide#param-tax, /guide#faq-job-failed) ──────────────────────
// The app mounts only after Keycloak init, so vue-router's own scroll on the
// first navigation runs before this page exists. Scroll here instead, and open
// a collapsed <details> block if the target sits inside one.
onMounted(async () => {
  if (!route.hash) return
  await nextTick()
  const el = document.getElementById(decodeURIComponent(route.hash.slice(1)))
  if (!el) return
  const details = el.closest('details')
  if (details) details.open = true
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
})
</script>

<template>
  <div class="guide">

    <!-- Page Header -->
    <div class="page-header">
      <h2>Guide</h2>
      <p>Everything you need to get started with BioProfileKit — parameters, reports, quality checks, and a worked example.</p>
    </div>

    <!-- In-page navigation -->
    <nav class="inpage-nav" aria-label="Guide sections">
      <a href="#parameters">Parameters</a>
      <a href="#report-structure">Reports</a>
      <a href="#quality">Quality Checks</a>
      <a href="#results">Results &amp; Files</a>
      <a href="#example">Example</a>
      <a href="#cli-vs-web">Web or CLI?</a>
      <a href="#faq">FAQ</a>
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
          <tr id="param-input">
            <td><code>-i</code> / <code>--input</code></td>
            <td>File upload</td>
            <td>Path</td>
            <td><span class="badge required">Yes</span></td>
            <td>—</td>
            <td>
              The input file, one row per sample or record. Web interface: <code>.csv</code>, <code>.tsv</code>,
              <code>.json</code>; the CLI additionally reads <code>.parquet</code>. The file must be UTF-8 encoded,
              the delimiter (comma, tab, semicolon or pipe) is detected automatically, and the first row should
              contain meaningful column names.
            </td>
          </tr>
          <tr id="param-tax">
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
          <tr id="param-func">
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
          <tr id="param-uniprot">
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
          <tr id="param-target">
            <td><code>-tc</code> / <code>--target_column</code></td>
            <td>Target Column <span class="web-control">(select)</span></td>
            <td>String</td>
            <td><span class="badge optional">No</span></td>
            <td><code>None</code></td>
            <td>
              Name of a column to use as the target variable in the Multivariate Statistics tab — for example
              a class label or a phenotype. Adds a balance plot, feature–target correlations, a mutual
              information ranking, relationship plots for the most informative features, and the target
              leakage check. In the web interface, the column names are read from your file and offered as a list.
            </td>
          </tr>
          <tr id="param-kmer">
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
          <tr id="param-topn">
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
        How each measure is computed is documented on the <RouterLink to="/methods">Methods</RouterLink> page.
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
            <li>Quality assessment with pass / warn / fail checks — see <a href="#quality">Quality Checks</a></li>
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

    <!-- ── Quality Checks ────────────────────────────────────────────────── -->
    <section id="quality" class="guide-section">
      <h3>Quality Checks</h3>
      <p class="section-intro">
        The Analysis Overview ends with a quality assessment: up to 20 automatic checks in four categories. Each check
        gets one of three results, and the worst result decides the banner at the top.
      </p>

      <div class="status-cards">
        <div class="status-card status-pass">
          <span class="status-label">Pass</span>
          <p>Nothing to do. Checks that do not apply to your data — e.g. sequence checks without sequence columns — also pass.</p>
          <p class="status-banner">All pass → <strong>No Quality Issues</strong></p>
        </div>
        <div class="status-card status-warn">
          <span class="status-label">Warn</span>
          <p>Worth a look, but often fine in context — an ID column is high-cardinality by design. Decide whether it matters for your analysis.</p>
          <p class="status-banner">Any warning → <strong>Minor Quality Issues</strong></p>
        </div>
        <div class="status-card status-fail">
          <span class="status-label">Fail</span>
          <p>Likely to distort results or downstream models. Fix the data, or document why it is acceptable, before you use it.</p>
          <p class="status-banner">Any fail → <strong>Major Quality Issues</strong></p>
        </div>
      </div>

      <p class="qa-hint">
        Each check in the report links to the section with the details. The thresholds per check:
      </p>

      <details class="qa-group">
        <summary>Dataset Structure <span class="qa-count">4 checks</span></summary>
        <div class="table-wrapper">
          <table class="param-table qa-table">
            <thead><tr><th>Check</th><th>Warn</th><th>Fail</th><th>What to do</th></tr></thead>
            <tbody>
            <tr><td>Sample Size vs Feature Count</td><td>&lt; 10 rows per column</td><td>&lt; 3 rows per column</td><td>Add samples or drop columns you do not need; few rows per feature make statistics unreliable.</td></tr>
            <tr><td>Duplicate Rows</td><td>&gt; 5% of rows</td><td>&gt; 20% of rows</td><td>Check whether they are replicates or export errors, and remove accidental copies.</td></tr>
            <tr><td>Duplicate Columns</td><td>any</td><td>—</td><td>Keep one copy.</td></tr>
            <tr><td>Empty Rows</td><td>any</td><td>—</td><td>Remove them.</td></tr>
            </tbody>
          </table>
        </div>
      </details>

      <details class="qa-group">
        <summary>Column Quality <span class="qa-count">8 checks</span></summary>
        <div class="table-wrapper">
          <table class="param-table qa-table">
            <thead><tr><th>Check</th><th>Warn</th><th>Fail</th><th>What to do</th></tr></thead>
            <tbody>
            <tr><td>Missing Values</td><td>a column &gt; 30% missing</td><td>a column &gt; 50% missing</td><td>Fill gaps where possible, otherwise drop or impute; the MCAR test in Multivariate Statistics shows whether values are missing at random.</td></tr>
            <tr><td>Empty Column</td><td>—</td><td>a column is completely empty</td><td>Remove it.</td></tr>
            <tr><td>Feature Variance</td><td>one category covers ≥ 95% of a column</td><td>a column has a single value</td><td>Such columns carry (almost) no information; drop them for modelling.</td></tr>
            <tr><td>High Cardinality</td><td>≥ 90% unique values</td><td>—</td><td>Expected for IDs; for other categories consider grouping rare values.</td></tr>
            <tr><td>Mixed Types</td><td>—</td><td>a column mixes types, e.g. numbers and text</td><td>Fix the odd entries, e.g. "n/a" or units typed into a numeric column.</td></tr>
            <tr><td>Infinity Check</td><td>—</td><td>any infinite value</td><td>Usually a division by zero upstream; correct the calculation.</td></tr>
            <tr><td>Skewness</td><td>|skewness| &gt; 1</td><td>|skewness| &gt; 2</td><td>Consider a log or similar transformation before statistical modelling.</td></tr>
            <tr><td>Outliers (Adjusted IQR)</td><td>&gt; 5% of rows</td><td>&gt; 15% of rows</td><td>Separate measurement errors from real biological extremes before removing anything.</td></tr>
            </tbody>
          </table>
        </div>
      </details>

      <details class="qa-group">
        <summary>Biological <span class="qa-count">6 checks</span></summary>
        <div class="table-wrapper">
          <table class="param-table qa-table">
            <thead><tr><th>Check</th><th>Warn</th><th>Fail</th><th>What to do</th></tr></thead>
            <tbody>
            <tr><td>Sequence Validity</td><td>invalid sequences; &gt; 5% ambiguous characters on average; &gt; 1% DNA sequences with stop codons</td><td>&gt; 15% ambiguous characters on average</td><td>The Column Analysis lists the invalid sequences; check for wrong alphabets, gaps or truncated entries.</td></tr>
            <tr><td>Sequence Redundancy (Reverse Complement)</td><td>&gt; 10% reverse-complement duplicates</td><td>&gt; 30%</td><td>Both strands of the same sequence are present; keep one orientation.</td></tr>
            <tr><td>Taxonomy Validity</td><td>any invalid name</td><td>—</td><td>Check spelling and replace outdated names with the suggested current name.</td></tr>
            <tr><td>Unit Validity</td><td>more than one unit in a column, or values and units in the same cell</td><td>—</td><td>Convert to a single unit and keep values and units in separate columns.</td></tr>
            <tr><td>UniProt Validity</td><td>invalid entries or outdated names</td><td>—</td><td>Check the listed entries against UniProt.</td></tr>
            <tr><td>Functional Annotation Validity</td><td>any invalid COG / GO entry</td><td>invalid entries exceed half of the unique values</td><td>Check ID format and spelling; obsolete terms may need to be replaced.</td></tr>
            </tbody>
          </table>
        </div>
      </details>

      <details class="qa-group">
        <summary>Relationships <span class="qa-count">2 checks</span></summary>
        <div class="table-wrapper">
          <table class="param-table qa-table">
            <thead><tr><th>Check</th><th>Warn</th><th>Fail</th><th>What to do</th></tr></thead>
            <tbody>
            <tr><td>Target Leakage <span class="web-control">(only with a target column)</span></td><td>a feature–target association ≥ 0.90</td><td>≥ 0.98</td><td>Check whether the feature is derived from the target; remove it before training a model.</td></tr>
            <tr><td>Multicollinearity</td><td>a column pair with association ≥ 0.90</td><td>—</td><td>The columns carry the same information; keep one for modelling.</td></tr>
            </tbody>
          </table>
        </div>
      </details>
    </section>

    <!-- ── Results & Files ───────────────────────────────────────────────── -->
    <section id="results" class="guide-section section-alt">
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
    <section id="example" class="guide-section">
      <h3>Example</h3>
      <p class="section-intro">
        The example dataset is a subset of the <a href="https://www.iedb.org" target="_blank" rel="noopener">Immune Epitope Database (IEDB)</a>:
        MHC binding assays for viral peptides with the peptide sequence, source organism and host, measured binding
        affinities and a binding class.
      </p>

      <div class="example-actions">
        <RouterLink :to="{ path: '/submit', query: { example: 'iedb' } }" class="btn btn-primary">Try it yourself</RouterLink>
        <a href="https://biowarlock.github.io/BioProfileKit/" target="_blank" rel="noopener" class="btn btn-secondary">View a finished example report</a>
      </div>
      <p class="example-actions-hint">
        <em>Try it yourself</em> loads the example into the submit form with the options below preset (login required).
        Change any option and submit again to see how the report changes.
      </p>

      <div class="example-block">
        <div class="example-label">CLI</div>
        <pre><code>bioprofilekit \
  -i iedb_demo.tsv \
  -t \
  -tc bind_class \
  -k 3 \
  -n 20</code></pre>
      </div>

      <div class="example-block">
        <div class="example-label">Web Interface</div>
        <div class="example-web-steps">
          <div class="web-step">
            <span class="web-step-field">Input File</span>
            <span class="web-step-value"><code>iedb_demo.tsv</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Taxonomy Analysis</span>
            <span class="web-step-value"><code>On</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Functional Analysis</span>
            <span class="web-step-value"><code>None</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">UniProt Validation</span>
            <span class="web-step-value"><code>None</code></span>
          </div>
          <div class="web-step">
            <span class="web-step-field">Target Column</span>
            <span class="web-step-value"><code>bind_class</code></span>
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
        <h4>What to look at</h4>
        <ul>
          <li>
            <strong>Analysis Overview</strong> — dataset size, missing values, duplicate rows and the quality
            assessment banner.
          </li>
          <li>
            <strong>Column Analysis</strong> — protein sequence features for <code>peptide</code> (composition,
            k-mers, physicochemical properties), taxonomy validation for the organism columns, and numeric
            profiles of the binding measurements.
          </li>
          <li>
            <strong>Multivariate Statistics</strong> — association heatmaps, missing-value analysis and, because
            <code>bind_class</code> is the target, its class balance plus feature–target correlations and
            mutual information.
          </li>
        </ul>
      </div>
    </section>

    <!-- ── Web or CLI ────────────────────────────────────────────────────── -->
    <section id="cli-vs-web" class="guide-section section-alt">
      <h3>Web Service or Command Line?</h3>
      <p class="section-intro">
        Both run the same analysis and produce the same report. Choose by where your data should live and how
        you want to work.
      </p>

      <div class="report-cards">
        <div class="report-card">
          <h4>Web service</h4>
          <ul class="card-list">
            <li>No installation — upload a file and read the report in the browser</li>
            <li>Login via de.NBI AAI required to submit jobs</li>
            <li>Input: <code>.csv</code>, <code>.tsv</code>, <code>.json</code></li>
            <li>Runs on de.NBI cloud infrastructure; results are kept for a limited time</li>
            <li>Recommended for datasets with many columns, where report rendering takes long on a laptop</li>
            <li>Scriptable through the REST API</li>
          </ul>
        </div>
        <div class="report-card">
          <h4>Command line</h4>
          <ul class="card-list">
            <li>Your data never leaves your machine</li>
            <li>Additionally reads <code>.parquet</code></li>
            <li>Fits into scripts and pipelines</li>
            <li>Requires Python 3.13 or newer; installed from PyPI with <code>pip</code></li>
            <li>Reference data (taxonomy, GO, COG, UniProt) is downloaded on first use and cached for 30 days</li>
          </ul>
        </div>
      </div>

      <div class="example-block install-block">
        <div class="example-label">Install the CLI</div>
        <pre><code>pip install BioProfileKit

bioprofilekit -i input.tsv -t</code></pre>
      </div>
      <p class="notes-inline">
        Prebuilt wheels are available for Linux, macOS and Windows; on other platforms pip builds from source,
        which needs a C compiler. Package:
        <a href="https://pypi.org/project/BioProfileKit/" target="_blank" rel="noopener">pypi.org/project/BioProfileKit</a>.
        Source code, issues and documentation:
        <a href="https://github.com/BioWarlock/BioProfileKit" target="_blank" rel="noopener">github.com/BioWarlock/BioProfileKit</a>.
        The reference data cache can be refreshed ahead of time with <code>bioprofiledata --all</code>.
      </p>
    </section>

    <!-- ── FAQ ───────────────────────────────────────────────────────────── -->
    <section id="faq" class="guide-section">
      <h3>FAQ</h3>

      <div class="faq-list">
        <details id="faq-job-failed" class="faq-item">
          <summary>Why did my job fail?</summary>
          <p>
            Open the job and switch to the <strong>Log</strong> tab — it shows the step where the run stopped.
            Common causes are a file that is not UTF-8 encoded, a format other than <code>.csv</code>,
            <code>.tsv</code> or <code>.json</code>, or a malformed first row. If the log does not help,
            <RouterLink to="/contact">contact us</RouterLink> and include the job link.
          </p>
        </details>

        <details id="faq-not-detected" class="faq-item">
          <summary>Why was my taxonomy, UniProt or COG/GO column not recognized?</summary>
          <p>
            These checks only run if the matching option is enabled. A column is recognized when most of its
            values match the reference database — at least 80% for organism names, COG/GO entries and UniProt
            values, at least 90% for NCBI taxonomy IDs. Typos, mixed content in one column (e.g. a name and an
            ID together) or free-text descriptions keep a column below that threshold. UniProt validation also
            skips columns that were already recognized as sequences, taxonomy, measurements or annotations.
          </p>
        </details>

        <details id="faq-header" class="faq-item">
          <summary>The submit form says no column headers were detected. What does that mean?</summary>
          <p>
            The form checks whether the first row looks like column names or like data, e.g. if it is mostly
            numbers or auto-generated names such as <code>gene_0</code>, <code>gene_1</code>. Add a first row
            with meaningful column names — the report uses them throughout. You can still type a target column
            name manually.
          </p>
        </details>

        <details id="faq-duration" class="faq-item">
          <summary>How long does a job take?</summary>
          <p>
            It depends on the size of the file and the options. The database checks take longest, TrEMBL far more
            than Swiss-Prot. You do not have to keep the page open — the job continues on the server and you can
            return to it via the <strong>Jobs</strong> page in the same browser.
          </p>
        </details>

        <details id="faq-other-device" class="faq-item">
          <summary>Why don't I see my jobs on another computer?</summary>
          <p>
            The Jobs list is stored in your browser, not in your account. Bookmark the job page or download the
            ZIP if you want to access the results elsewhere.
          </p>
        </details>

        <details id="faq-retention" class="faq-item">
          <summary>How long are my results kept?</summary>
          <p>
            Submitted files and results are deleted automatically after a limited retention period. Download the
            ZIP to keep them — the report inside works offline.
          </p>
        </details>

        <details id="faq-privacy" class="faq-item">
          <summary>What happens to my data?</summary>
          <p>
            Files are processed on de.NBI infrastructure, are not shared with third parties and are deleted after
            the retention period. Details are in the <RouterLink to="/imprint">privacy policy</RouterLink>. If your
            data must not leave your institution, use the <a href="#cli-vs-web">command-line version</a>.
          </p>
        </details>

        <details id="faq-account" class="faq-item">
          <summary>Do I need an account?</summary>
          <p>
            Reading the guide and the example report does not. To submit jobs, log in with the
            <strong>Login</strong> button via keycloak.
          </p>
        </details>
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

/* ── Deep-link target highlight ── */
.param-table tr:target td {
  background: rgba(147, 34, 99, 0.07);
}

.report-card > h4:first-child {
  margin-bottom: 0.25rem;
}

/* ── Buttons ── */
.btn {
  padding: 0.65rem 1.25rem;
  font-size: 0.95rem;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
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

/* ── Quality checks ── */
.status-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.status-card {
  border: 1px solid var(--color-border);
  border-top-width: 4px;
  border-radius: 8px;
  padding: 1rem 1.25rem;
  background: var(--color-background);
}

.status-card p {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--color-text);
}

.status-label {
  display: inline-block;
  padding: 0.15rem 0.55rem;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.status-pass { border-top-color: #198754; }
.status-pass .status-label { background: rgba(25, 135, 84, 0.12); color: #146c43; }
.status-warn { border-top-color: #d39e00; }
.status-warn .status-label { background: rgba(211, 158, 0, 0.16); color: #8a6600; }
.status-fail { border-top-color: #c62828; }
.status-fail .status-label { background: rgba(198, 40, 40, 0.12); color: #a11d1d; }

.status-card .status-banner {
  margin-top: 0.75rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--color-border);
  font-size: 0.85rem;
  opacity: 0.85;
}

.qa-hint {
  margin: 0 0 0.75rem;
  font-size: 0.93rem;
  color: var(--color-text);
}

.qa-group,
.faq-item {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-background);
  margin-bottom: 0.6rem;
}

.qa-group > summary,
.faq-item > summary {
  cursor: pointer;
  padding: 0.85rem 1.1rem;
  font-weight: 600;
  color: var(--color-heading);
  list-style-position: inside;
}

.qa-group > summary:hover,
.faq-item > summary:hover {
  background: var(--color-background-soft);
}

.qa-count {
  margin-left: 0.5rem;
  font-weight: 400;
  font-size: 0.85rem;
  color: var(--color-text);
  opacity: 0.6;
}

.qa-group .table-wrapper {
  border-top: 1px solid var(--color-border);
}

.qa-table td:first-child {
  font-weight: 500;
  color: var(--color-heading);
  min-width: 11rem;
}

.param-table td:first-child code {
  white-space: nowrap;
}

.qa-table td:nth-child(2),
.qa-table td:nth-child(3) {
  min-width: 9rem;
}

/* ── Example actions ── */
.example-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 0.6rem;
}

.example-actions-hint {
  font-size: 0.88rem;
  color: var(--color-text);
  opacity: 0.75;
  margin: 0 0 2rem;
}

.install-block {
  margin-top: 1.5rem;
}

.notes-inline {
  font-size: 0.93rem;
  line-height: 1.6;
  color: var(--color-text);
  margin: 0;
  max-width: 720px;
}

.notes-inline a,
.faq-item a,
.section-intro a,
.card-list a {
  color: var(--bpk-pink-primary);
}

.notes-inline code,
.faq-item code {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.88rem;
  color: var(--color-heading);
  background: var(--color-background-soft);
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
}

/* ── FAQ ── */
.faq-list {
  max-width: 820px;
}

.faq-item p {
  margin: 0;
  padding: 0 1.1rem 1rem;
  font-size: 0.93rem;
  line-height: 1.65;
  color: var(--color-text);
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