# BioProfileKit-Frontend

### TODO:
- Server-Config:
  - [vite.config.ts](vite.config.ts): Ports anpassen
  - nginx.conf: API Paths anpassen, LetsEncrypt Zertifikat besorgen und hinterlegen
- Docker
  - ~~Dockerfile~~
  - docker-compose.yml
  - ~~.dockerignore~~
- ~~index.html: Platzhalter~~
- Deployment:
  - ~~tsconfig.json~~
  - ~~package.json~~
  - ~~jsconfig.json~~
- src:
  - /api/:
    - ts-Interface zum Backend: Pfade anpassen
  - /public/:
    - Favicon
  - /assets/:
    - ~~base.css~~
    - ~~main.css~~
    - ~~BioProfileKit-Colorscheme als css~~
    - ~~Logos, ...~~
  - /router/: Routing der Seite
    - index.ts: Links anpassen
  - /views/: Einzelne Pages der Website
    - HomeView: Landing Page - TODO Texte und so 
    - SubmitJobView: Job Eingabe - TODO
    - JobView: Job Detailansicht - TODO
    - JobListView: Liste aller Jobs eines Users - TODO
  - /App.vue: Startpunkt der Vue-App
    - Links anpassen
  - ~~main.ts~~
  - ~~env.d.ts~~


# API
```yaml
openapi: "3.1.0"
info:
  title: "BioProfileKit_Backend API"
  description: "BioProfileKit_Backend API"
  version: "1.0.0"
servers:
  - url: "https://BioProfileKit_Backend"
paths:
  /health:
    get:
      summary: "GET health"
      responses:
        "200":
          description: "OK"
  /jobs:
    post:
      summary: "POST jobs"
      responses:
        "200":
          description: "OK"
  /jobs/{job_id}:
    get:
      summary: "GET jobs/{job_id}"
      parameters:
        - name: "job_id"
          in: "path"
          required: false
      responses:
        "200":
          description: "OK"
  /jobs/{job_id}/download:
    get:
      summary: "GET jobs/{job_id}/download"
      parameters:
        - name: "job_id"
          in: "path"
          required: false
      responses:
        "200":
          description: "OK"
  /jobs/{job_id}/files:
    get:
      summary: "GET jobs/{job_id}/files"
      parameters:
        - name: "job_id"
          in: "path"
          required: false
      responses:
        "200":
          description: "OK"
  /jobs/{job_id}/logs:
    get:
      summary: "GET jobs/{job_id}/logs"
      parameters:
        - name: "job_id"
          in: "path"
          required: false
      responses:
        "200":
          description: "OK"
  /jobs/{job_id}/view/{file_path:path}:
    get:
      summary: "GET jobs/{job_id}/view/{file_path:path}"
      parameters:
        - name: "job_id"
          in: "path"
          required: false
        - name: "file_path:path"
          in: "path"
          required: false
      responses:
        "200":
          description: "OK"
  /ready:
    get:
      summary: "GET ready"
      responses:
        "200":
          description: "OK"
```