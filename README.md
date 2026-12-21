# SENTINEL

**Field evidence. Human verification. Schedule truth.**

SENTINEL reconciles infrastructure field reports with L5/L6 project schedules. It preserves supporting evidence, proposes execution events, and requires authorized human verification before updating schedule actuals.

[Live staging demo](https://sentinel-sih-2026-staging.vercel.app/) · [Architecture](docs/ARCHITECTURE.md) · [Development](docs/DEVELOPMENT.md) · [Security](SECURITY.md)

## Capabilities

- **Evidence capture:** structured manual updates and server-side PDF, DOCX, XLSX, CSV, and TXT ingestion.
- **Review workflow:** pending events, exact source quotes, manual L6 selection, required review reasons, and transactional approval.
- **Schedule visibility:** L5/L6 hierarchy, planned dates, timelines, and persisted verified start/finish dates.
- **Project intelligence:** milestone performance, deterministic exceptions, data-quality ratios, and historical execution durations.
- **Governance:** Supabase authentication, project-scoped roles, Administrator Team Access, and persisted audit history.
- **Adaptive interface:** mobile navigation, responsive views, keyboard-accessible overlays, and reduced-motion support.

## Workflow

```text
Field report / manual update
          ↓
Parsing and evidence-grounded extraction
          ↓
Pending event + supporting source quote
          ↓
Authorized human review + L6 activity selection
          ↓
Verified schedule actual + audit record
```

Extraction is advisory. A confidence score never grants approval. Unknown dates remain unknown, and existing verified actuals cannot be silently overwritten.

## Technology

| Layer | Implementation |
| --- | --- |
| Interface | React 19, TypeScript, Tailwind CSS 4 |
| Build | Vite 8 |
| API | Node.js / TypeScript; Vercel serverless entrypoint |
| Identity and persistence | Supabase Auth and PostgreSQL with Row Level Security |
| Document parsing | pdf-parse, Mammoth, SheetJS |
| Validation | Node test runner and PGlite PostgreSQL |

## Run locally

Prerequisites: Node.js 24+ for development and the test runner, and pnpm 10.34.3. The application package declares a Node.js 22.18+ runtime minimum; its existing test-isolation flag requires a newer Node release.

```sh
git clone https://github.com/debpratim07/SENTINEL-SIH-2026.git
cd SENTINEL-SIH-2026
pnpm install --frozen-lockfile
pnpm --dir database install --frozen-lockfile
```

Copy `.env.example` to `.env.local` and configure the Supabase URL and publishable key. Provision the database using the [database setup guide](database/README.md). Signup does not grant project membership.

Start the API and frontend in separate terminals:

```sh
pnpm run dev:api
```

```sh
pnpm run dev --port 5173 --strictPort
```

Open `http://127.0.0.1:5173`. The frontend proxies `/api` to the local API on port 5174.

## Validate

```sh
pnpm exec tsc --noEmit
pnpm run check:server
pnpm run test:api
pnpm run test:frontend
pnpm --dir database test
pnpm run build
```

Database tests use isolated PGlite instances; they do not require or modify hosted project data. GitHub Actions runs the same checks on pushes and pull requests.

## Configuration and capability boundaries

The default extraction path is deterministic. Optional server-only Groq extraction uses `SENTINEL_AI_PROVIDER=groq` and `GROQ_API_KEY`, with the fixed `openai/gpt-oss-20b` model. Keep the Groq account on its Free plan; the application cannot enforce provider billing. The legacy compatible adapter remains available through `SENTINEL_AI_ENDPOINT`, `SENTINEL_AI_KEY`, and `SENTINEL_AI_MODEL`. It validates exact evidence and project activity IDs, and explicitly falls back when unavailable or unsuccessful. A live provider is not required to run SENTINEL; Gemini is not integrated as a dedicated provider.

Uploads are limited to 4 MB and 50,000 extracted characters. PDF support reads embedded text, without scanned-document OCR. Original binary uploads are processed transiently; extracted text, metadata, and source hashes are retained.

Primavera P6/MS Project integrations, schedule imports, L5 actual rollups, predictive analytics, and persisted clarification/conflict-resolution workflows are not available. Analytics describe the returned project dataset, which is currently bounded rather than paginated.

## Deployment

The repository supports Vercel with a static Vite frontend, same-origin `/api` serverless routing, and SPA fallback. Configure environment variables through the hosting platform. `GET /api/health` checks API availability; it does not test database readiness. `/workspace` remains an engineering reference route.

See [Development](docs/DEVELOPMENT.md) for configuration and [Architecture](docs/ARCHITECTURE.md) for trust boundaries.

## Contributing and usage

Read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing changes. Report vulnerabilities privately using [SECURITY.md](SECURITY.md).

No open-source license is currently granted for this repository. Contact the repository owner for reuse permission. Third-party notices are retained alongside the industrial-flow components.
