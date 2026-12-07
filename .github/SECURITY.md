# Security Policy

## Supported versions

Only the currently deployed version of the web service at
[bioprofilekit.computational.bio](https://bioprofilekit.computational.bio) and the
latest state of the default branch receive security fixes.

## Reporting a vulnerability

**Please do not report security vulnerabilities in public issues, discussions or pull requests.**

Report them privately instead, by one of these routes:

- **Preferred:** [open a private security advisory](https://github.com/BioWarlock/BioProfileKit-Frontend/security/advisories/new) on GitHub
- **E-mail:** bioprofilekit@computational.bio, subject starting with `[SECURITY]`

Please include:

- a description of the vulnerability and its possible impact,
- steps to reproduce or a proof of concept,
- the affected page, endpoint or component.

We aim to acknowledge reports within 5 working days and will keep you informed about
the fix. We are happy to credit you in the advisory unless you prefer to remain anonymous.

## Scope

In scope: this frontend and the way it handles authentication, uploaded files and
embedded reports.

Vulnerabilities in the BioProfileKit command-line tool or its report templates are
handled the same way, but please mention that they concern the
[main repository](https://github.com/BioWarlock/BioProfileKit).

Please do not run automated scans or load tests against the production service, and do
not access or modify data of other users.
