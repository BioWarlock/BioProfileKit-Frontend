# Contributing to the BioProfileKit Web Service

Thank you for your interest in improving BioProfileKit! This repository contains the
**Vue 3 / TypeScript frontend** of the web service at
[bioprofilekit.computational.bio](https://bioprofilekit.computational.bio).

## Where does my issue belong?

| Your topic | Where to go |
|---|---|
| **Web interface**:<br/>login, upload, job page, report display, downloads, REST API | Issues in **this repository** |
| **Report content**:<br/>statistics, plots, quality checks, taxonomy/UniProt/GO/COG validation | [BioWarlock/BioProfileKit](https://github.com/BioWarlock/BioProfileKit/issues) |
| Command-line tool, `pip install BioProfileKit` | [BioWarlock/BioProfileKit](https://github.com/BioWarlock/BioProfileKit/issues) |
| Questions and ideas | [Discussions](https://github.com/BioWarlock/BioProfileKit-Frontend/discussions) |
| Security vulnerabilities | See [SECURITY.md](SECURITY.md) — never in a public issue |

Not sure? Open the issue here; we will transfer it if needed.

## Reporting bugs

Please use the issue templates. They ask for the information we need most often:
browser and version, steps to reproduce and, if possible, a small non-confidential file.

**Do not post confidential data, personal data or access tokens in issues.** The auth
token shown under *Show Auth Token* grants access to your account; never paste it anywhere public.

## Contributing code

1. For anything larger than a small fix, open an issue first so we can agree on the approach.
2. Fork the repository and create a branch from the default branch
   (e.g. `fix/report-tab-firefox` or `feat/job-filter`).
3. Install dependencies and build:

   ```bash
   npm install
   npm run build
   ```

   To run the frontend without a backend and Keycloak, use `npm run dev:mock`
   (see [mock/README.md](../mock/README.md)). Running against a real backend requires
   a BioProfileKit backend instance and a Keycloak client; see the [README](../README.md).
4. Keep pull requests focused on one change and fill in the pull request template.
5. Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages,
   e.g. `[fix] Keep plots visible after tab switch`.

### Things to keep in mind

- **Browsers:** reports are embedded in sandboxed `srcdoc` iframes, which behave differently
  in Firefox and Chromium. Please test UI changes that touch the job view in both.
- **Privacy:** analytics events must never contain file names, column names, file contents,
  job IDs or account data. See `src/analytics.ts`.
- **Accessibility:** keep colour contrast, keyboard navigation and ARIA labels intact.
- **Language:** code, comments, UI texts and documentation are in English.

## License

By contributing, you agree that your contributions are licensed under the
[MIT License](../LICENSE) of this project.

## Code of Conduct

This project follows our [Code of Conduct](CODE_OF_CONDUCT.md). By participating,
you are expected to uphold it.
