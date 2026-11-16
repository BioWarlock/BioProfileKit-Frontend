<script setup lang="ts">
// No auth required — publicly accessible

const LAST_EDITED = '2026-11-16'
const lastEditedLabel = `Last edited: ${new Date(LAST_EDITED).toLocaleDateString('en-GB', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})}`
</script>

<template>
  <div class="legal-page">
    <div class="page-header">
      <h2>Terms of Service</h2>
      <p>Please read these terms carefully before using BioProfileKit.</p>
    </div>

    <div class="legal-body">

      <p class="preamble">
        These Terms of Service govern the use of the BioProfileKit web service,
        hereafter referred to as BioProfileKit, for automated profiling of
        bioinformatics tabular data. The operator, hereafter referred to as the
        Operator, is the Chair of Bioinformatics and Systems Biology at
        Justus Liebig University Giessen (JLU). The terms of service are binding
        for all users, regardless of how access is provided.
      </p>

      <section class="legal-section">
        <h3>Consent to Use</h3>
        <p>
          By using BioProfileKit, you agree to comply with these Terms of Service
          and accept them as a legal agreement between you and the Operator.
        </p>
      </section>

      <section class="legal-section">
        <h3>Authorization</h3>
        <p>
          Access to BioProfileKit requires authentication via the de.NBI AAI /
          Keycloak identity provider. You agree and warrant that you are authorized
          to upload and process the data files you submit through this web service.
          You are solely responsible for the data you upload, including compliance
          with applicable data protection regulations (in particular the GDPR where
          personal data is involved).
        </p>
      </section>

      <section class="legal-section">
        <h3>Acceptable Use</h3>
        <p>You agree to use BioProfileKit exclusively for lawful, research-oriented purposes. In particular, you must not:</p>
        <ul>
          <li>upload data containing personally identifiable information (PII) without appropriate prior anonymisation;</li>
          <li>attempt to circumvent authentication, rate limits, or access controls;</li>
          <li>use the service in a manner that disrupts or degrades performance for other users;</li>
          <li>submit data whose processing would violate applicable law or third-party rights.</li>
        </ul>
      </section>

      <section class="legal-section">
        <h3>Availability</h3>
        <p>
          The Operator's responsibilities include planning, providing, operating,
          maintaining, and servicing BioProfileKit. These services are provided
          within the scope of available resources, in particular personnel, compute,
          and storage capacity on de.NBI infrastructure. No guarantees can be given
          with regard to availability or freedom from errors. In particular, no
          service level agreement is entered into.
        </p>
      </section>

      <section class="legal-section">
        <h3>Data Protection and Confidentiality</h3>
        <p>
          We are committed to treating the files and analysis results you submit
          confidentially. Submitted files are processed transiently and retained
          for a limited period to allow you to retrieve your reports; they are
          then deleted automatically. We will not share your data with third
          parties without your explicit consent, unless required by law or
          necessary to provide the web service.
        </p>
        <p>
          For full details on how personal data is processed, please refer to the
          <RouterLink to="/imprint">Privacy Policy</RouterLink>.
        </p>
      </section>

      <section class="legal-section">
        <h3>Security</h3>
        <p>
          We implement appropriate technical and organisational measures to ensure
          the security of submitted data and to prevent unauthorised access,
          disclosure, or loss of data.
        </p>
      </section>

      <section class="legal-section">
        <h3>Intellectual Property</h3>
        <p>
          You retain all intellectual property rights in the data files you submit.
          BioProfileKit source code is published under an open-source licence; please
          refer to the
          <a href="https://github.com/BioWarlock" target="_blank" rel="noopener noreferrer">
            GitHub organisation
          </a>
          for the applicable licence terms.
        </p>
      </section>

      <section class="legal-section">
        <h3>Disclaimer of Liability</h3>
        <p>
          We accept no liability for losses or damages arising from the use of
          BioProfileKit, unless such losses result from gross negligence or wilful
          misconduct on the part of the Operator.
        </p>
      </section>

      <section class="legal-section">
        <h3>Data Deletion</h3>
        <p>
          You have the right to request deletion of data associated with your
          account. We will delete your data within a reasonable period after
          receiving such a request, unless legal or legitimate reasons for
          retention apply. For further rights under the GDPR, see the
          <RouterLink to="/imprint">Privacy Policy</RouterLink>.
        </p>
      </section>

      <section class="legal-section">
        <h3>Software License</h3>
        <p>
          The BioProfileKit source code is released under the
          <strong>MIT License</strong>. You are free to use, copy, modify, merge,
          publish, distribute, sublicense, and/or sell copies of the software,
          subject to the conditions of that license.
        </p>
        <p>
          The MIT License applies to the source code only and does not grant any
          rights to use the BioProfileKit name, logo, or branding, nor does it
          imply endorsement of derivative works by Justus Liebig University
          Giessen or the de.NBI network.
        </p>
        <p>
          The full license text is available in the
          <a href="https://github.com/BioWarlock" target="_blank" rel="noopener noreferrer">
            BioWarlock GitHub organisation
          </a>.
        </p>
      </section>

      <section class="legal-section">
        <h3>Changes to These Terms</h3>
        <p>
          We reserve the right to update these Terms of Service at any time.
          Changes will be notified by publishing the revised version on this page.
          Your continued use of BioProfileKit after such changes constitutes
          acceptance of the updated terms.
        </p>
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

.preamble {
  font-size: 0.95rem;
  line-height: 1.75;
  color: var(--color-text);
  opacity: 0.8;
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--color-border);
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

.legal-section p {
  color: var(--color-text);
  opacity: 0.85;
  font-size: 0.95rem;
  line-height: 1.7;
  margin: 0 0 0.75rem 0;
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