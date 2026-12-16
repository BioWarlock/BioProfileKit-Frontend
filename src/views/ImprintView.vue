<script setup lang="ts">
// No auth required — publicly accessible

const LAST_EDITED = '2026-12-16'
const lastEditedLabel = `Last edited: ${new Date(LAST_EDITED).toLocaleDateString('en-GB', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})}`
</script>

<template>
  <div class="legal-page">
    <div class="page-header">
      <h2>Imprint &amp; Privacy Policy</h2>
      <p>Legal notice (§ 5 DDG) and data protection information (GDPR / DSGVO).</p>
    </div>

    <div class="legal-body">

      <!-- ── Imprint ── -->
      <section class="legal-section">
        <h3>Responsible Institution</h3>
        <address>
          President of the<br>
          <strong>Justus Liebig University Giessen (JLU)</strong><br>
          Ludwigstraße 23<br>
          35390 Gießen<br>
          Germany
        </address>
        <p style="margin-top: 0.75rem">
          Contact:
          <a href="mailto:bioprofilekit@computational.bio">bioprofilekit@computational.bio</a>
        </p>
      </section>

      <!-- ── Privacy Policy ── -->
      <div class="section-group-title">Privacy Policy</div>

      <section class="legal-section">
        <h3>1. Controller</h3>
        <p>
          The controller responsible for data processing within the meaning of
          the General Data Protection Regulation (GDPR) is:
        </p>
        <address>
          President of the<br>
          Justus Liebig University Giessen (JLU)<br>
          Ludwigstraße 23<br>
          35390 Gießen<br>
          Germany<br>
        </address>
        <p style="margin-top: 0.75rem">
          Contact:
          <a href="mailto:bioprofilekit@computational.bio">bioprofilekit@computational.bio</a>
        </p>
      </section>

      <section class="legal-section">
        <h3>2. Collection of Personal Data</h3>
        <p>
          We collect personal data when you register for an account via the
          de.NBI AAI / Keycloak identity provider. The following data is processed:
        </p>
        <ul>
          <li>A self-selected display name</li>
          <li>An e-mail address provided through your identity provider</li>
          <li>A unique user identifier (subject ID) issued by the identity provider</li>
        </ul>
        <p>
          Files submitted for analysis are processed transiently on de.NBI
          infrastructure. Job results are retained for a limited period to allow
          you to retrieve your reports and are then deleted automatically.
          We do not share submitted data with third parties.
        </p>
      </section>

      <section class="legal-section">
        <h3>3. Purpose of Data Processing</h3>
        <p>
          The personal data provided by you is used exclusively to create and
          maintain your user account and to associate submitted analysis jobs
          with your session. If an e-mail address is provided, we may use it
          to inform you about account-related events (e.g. job completion,
          system updates).
        </p>
      </section>

      <section class="legal-section">
        <h3>4. Legal Basis for Data Processing</h3>
        <p>
          The legal basis for processing your personal data for account creation
          and service provision is Art. 6 para. 1 lit. b GDPR (performance of
          a contract or pre-contractual measures). Where processing is based on
          your consent, the legal basis is Art. 6 para. 1 lit. a GDPR.
        </p>
      </section>

      <section class="legal-section">
        <h3>5. Storage Period</h3>
        <p>
          Your personal data will be stored for the duration of your account.
          If you request deletion of your account, your personal data will be
          deleted promptly, provided no legal retention obligations apply.
          Submitted files and derived analysis results are deleted automatically
          after a defined retention period.
        </p>
      </section>

      <section class="legal-section">
        <h3>6. Web Analytics (Plausible)</h3>
        <p>
          To understand how the service is used and to improve it, we use
          <a href="https://plausible.io" target="_blank" rel="noopener noreferrer">Plausible Analytics</a>,
          an open-source web analytics software. Plausible is operated on servers
          of Justus Liebig University Giessen; no data is transferred to third parties.
          Analytics requests are first sent to the BioProfileKit web server and
          forwarded from there to the Plausible instance; they are not logged on
          the BioProfileKit web server.
        </p>
        <p>
          Plausible does not use cookies and does not store any information on
          your device. It does not track you across websites or devices. The
          following data is collected in aggregated form:
        </p>
        <ul>
          <li>Visited pages (job identifiers are removed from the address), referring website, browser, operating system, device type and country</li>
          <li>Anonymous usage events, e.g. that a job was submitted, a report was viewed or results were downloaded, together with coarse categories such as file format, file-size range, selected analysis options or job duration range</li>
        </ul>
        <p>
          File names, column names, file contents, account data and job
          identifiers are never sent to the analytics service. Your IP address
          and browser user agent are only used to determine your country and to
          compute a salted hash that is rotated daily, which allows counting
          unique visitors per day without identifying you; the IP address
          itself is not stored. Usage statistics cannot be linked to your
          user account.
        </p>
        <p>
          <!-- TODO: confirm legal basis with the JLU data protection officer -->
          The legal basis is Art. 6 para. 1 lit. e GDPR in conjunction with
          the university's public task of providing and improving research
          infrastructure.
        </p>
      </section>

      <section class="legal-section">
        <h3>7. Your Rights as a Data Subject</h3>
        <p>You have the following rights under the GDPR:</p>
        <ul>
          <li><strong>Right of access</strong> (Art. 15 GDPR) — you may request information about the personal data we hold about you.</li>
          <li><strong>Right to rectification</strong> (Art. 16 GDPR) — you may request correction of inaccurate data.</li>
          <li><strong>Right to erasure</strong> (Art. 17 GDPR) — you may request deletion of your data, subject to legal retention obligations.</li>
          <li><strong>Right to restriction of processing</strong> (Art. 18 GDPR).</li>
          <li><strong>Right to data portability</strong> (Art. 20 GDPR) — you may request your data in a portable format or have it transferred to another controller.</li>
          <li><strong>Right to withdraw consent</strong> (Art. 7 para. 3 GDPR) — where processing is based on consent, you may withdraw it at any time without affecting the lawfulness of prior processing.</li>
          <li><strong>Right to lodge a complaint</strong> (Art. 77 GDPR) — you may lodge a complaint with the Hessian Data Protection Officer (<em>Der Hessische Beauftragte für Datenschutz und Informationsfreiheit</em>).</li>
        </ul>
      </section>

      <section class="legal-section">
        <h3>8. Contact for Data Protection Enquiries</h3>
        <p>
          If you have any questions about the collection, processing, or use of
          your personal data, please contact us at:
          <a href="mailto:bioprofilekit@computational.bio">bioprofilekit@computational.bio</a>
        </p>
      </section>

      <section class="legal-section">
        <h3>9. Data Protection Officer</h3>
        <p>The contact details of the official Data Protection Officer at JLU are:</p>
        <address>
          Justus Liebig University Giessen<br>
          Der behördliche Datenschutzbeauftragte<br>
          Ludwigstraße 23<br>
          35390 Gießen<br>
          Tel: 0641 99-12230 / 0641 99-12250<br>
          <a href="mailto:datenschutz@uni-giessen.de">datenschutz@uni-giessen.de</a>
        </address>
      </section>

      <p class="last-updated">
        <time :datetime="LAST_EDITED">{{ lastEditedLabel }}</time>
      </p>

    </div>
  </div>
</template>

<style scoped>
.legal-page {
  width: 100%;
  max-width: 760px;
}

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

.section-group-title {
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--color-heading);
  padding: 1.5rem 0 1rem;
  border-top: 2px solid var(--color-primary);
  margin-top: 1rem;
  opacity: 0.9;
}

.legal-section {
  padding-bottom: 2rem;
  margin-bottom: 2rem;
  border-bottom: 1px solid var(--color-border);
}

.legal-section:last-of-type {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.legal-section h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--color-heading);
  margin: 0 0 0.75rem 0;
}

.legal-section p,
.legal-section address {
  color: var(--color-text);
  opacity: 0.85;
  font-size: 0.95rem;
  line-height: 1.7;
  margin: 0 0 0.75rem 0;
  font-style: normal;
}

.legal-section p:last-child {
  margin-bottom: 0;
}

.legal-section ul {
  color: var(--color-text);
  opacity: 0.85;
  font-size: 0.95rem;
  line-height: 1.7;
  margin: 0 0 0.75rem 1.25rem;
  padding: 0;
}

.legal-section li {
  margin-bottom: 0.35rem;
}

.legal-section a {
  color: var(--color-primary);
  text-decoration: none;
}

.legal-section a:hover {
  text-decoration: underline;
}

.last-updated {
  font-size: 0.82rem;
  color: var(--color-text);
  opacity: 0.5;
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}
</style>