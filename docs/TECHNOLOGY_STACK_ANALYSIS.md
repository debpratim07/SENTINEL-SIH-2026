# SENTINEL — Technology Stack Analysis

> **Purpose:** Technical analysis of the technologies used in the SENTINEL SIH 2026 repository, their responsibilities, integration points, and architectural rationale.
>
> **Scope:** This document analyses the checked-in source tree, package manifests, configuration, database migrations, tests, and existing project documentation. It describes the repository as inspected; it does not claim that every optional integration is enabled in the deployed environment.

## 1. Project and architecture summary

SENTINEL is a web application for reconciling infrastructure field reports with project schedule activities. It is designed to preserve source evidence, extract candidate execution events, route those candidates through an authorized human-review process, and record verified schedule actuals with an audit trail.

The central workflow is:

1. A user submits a manual progress update or uploads a field report.
2. The application parses the input and extracts candidate events with supporting evidence.
3. Candidates are stored as pending events rather than immediately changing schedule actuals.
4. An authorized reviewer selects or confirms the relevant L6 schedule activity and reviews the evidence.
5. A guarded database operation records the decision, schedule actual, event status, and audit entry transactionally.

The architecture is a browser-based React application, a Node.js/TypeScript API, and a Supabase-hosted PostgreSQL data layer. Vite provides the frontend development and production build pipeline. The repository also contains a Vercel serverless entrypoint and deployment configuration.

```text
Browser
  React + TypeScript UI
       |
       | same-origin /api requests with bearer token
       v
Node.js + TypeScript API
       |
       | Supabase JS client / authenticated user context
       v
Supabase Auth + PostgreSQL
       |
       +-- Row Level Security
       +-- guarded database functions (RPC)
       +-- project, schedule, evidence, review and audit records

Report upload path:
PDF / DOCX / XLSX / CSV / TXT
       |
       v
Server-side parsing
       |
       v
Evidence-grounded extraction (deterministic by default;
optional server-side AI provider)
       |
       v
Pending event -> human review -> verified schedule actual
```

## 2. Frontend technologies

### 2.1 React 19

**Role:** React is the UI library used to build the application interface from reusable components.

**Evidence in the repository:** `react` and `react-dom` are runtime dependencies. The application entry point is `src/main.tsx`; the main application composition is in `src/App.tsx`. The source tree is divided into components, pages, context providers, hooks, and reusable libraries.

**How it is used:**

- `src/main.tsx` mounts the application and its shared providers.
- `src/App.tsx` composes the main application routes/views.
- `src/components/` contains reusable interface elements such as navigation, dashboard cards, capture drawers, review dialogs, and charts.
- `src/pages/` contains larger user-facing views such as schedule, reports, review queue, audit log, administration, and insights.
- `src/context/` manages shared authentication, project, and role state.
- `src/hooks/` contains shared workspace-loading and dialog-related behaviour.

**Why it fits:** The application has multiple connected screens that share identity, active project, role, schedule, and review state. React's component model and context/hooks support this structure and allow common interface elements to be reused.

### 2.2 TypeScript

**Role:** TypeScript provides static typing for frontend and backend application code.

**Evidence:** `.ts` and `.tsx` files are used throughout `src/`, `server/`, and `api/`. The root package includes TypeScript and the repository has separate `tsconfig.json` and `tsconfig.server.json` configurations.

**How it is used:**

- Frontend types are shared through files such as `src/lib/connected-types.ts`.
- API and ingestion code defines typed request, configuration, and extraction structures.
- The server has a dedicated type-check command: `pnpm run check:server`.
- The frontend configuration uses strict type checking and bundler-oriented module resolution.

**Why it fits:** The system passes structured data between UI components, API routes, extraction functions, and database operations. Explicit types help make event kinds, dates, roles, candidate fields, and API payloads easier to reason about. TypeScript does not replace runtime validation; untrusted HTTP and uploaded-file inputs still require explicit checks.

### 2.3 Tailwind CSS 4

**Role:** Tailwind CSS supplies utility-based styling for the frontend.

**Evidence:** `tailwindcss` and `@tailwindcss/vite` are dependencies, the Vite configuration registers the Tailwind Vite plugin, and `src/index.css` is the global stylesheet entry point.

**How it is used:** The styling system combines Tailwind utilities with project-specific CSS files, including `src/pages/connected-workspace.css`, `src/styles/flow-motion.css`, `src/styles/flow-tokens.css`, and `src/styles/industrial-experience.css`.

**Why it fits:** Utility classes support consistent spacing, layout, responsive behaviour, and rapid composition. Dedicated CSS remains useful for more specialised industrial-flow visuals, animation, and design tokens.

### 2.4 Recharts

**Role:** Recharts provides chart components for data visualisation.

**Evidence:** `recharts` is a runtime dependency and is used by dashboard and performance-oriented components. The source tree includes `PlanVsActualChart.tsx`, `DisciplinePerformance.tsx`, and other dashboard/insight views.

**Why it fits:** SENTINEL presents schedule and execution information in visual form. A React-native charting library integrates naturally with the component architecture and can render charts from application data.

**Interpretation boundary:** The architecture documentation states that current analytics are deterministic calculations over the returned project dataset. They should not be described as predictive analytics or earned-value calculations unless a specific implementation supports that claim.

### 2.5 Lucide React

**Role:** Lucide React supplies interface icons.

**Evidence:** `lucide-react` is a runtime dependency and appears in the frontend import inventory.

**Why it fits:** A consistent icon library helps communicate navigation, actions, status, and workflow concepts while keeping icons as reusable React components.

## 3. Build and development tooling

### 3.1 Vite 8

**Role:** Vite is the frontend development server and production bundler.

**Evidence:** `vite` and `@vitejs/plugin-react` are development dependencies. `vite.config.ts` registers the React and Tailwind plugins, defines the `@` alias for `src/`, configures the development server, and proxies `/api` requests to the local API on port `5174`.

**How it is used:**

- `pnpm run dev` starts the frontend development server.
- `pnpm run build` creates the production frontend bundle.
- `pnpm run preview` serves a production build locally.
- The Vite development proxy forwards `/api` calls to the Node API.

**Why it fits:** Vite provides a fast frontend feedback loop and a straightforward production build. The `/api` proxy also lets the browser use same-origin API paths during local development.

### 3.2 pnpm

**Role:** pnpm manages dependencies and scripts.

**Evidence:** The repository includes `pnpm-lock.yaml`, a separate database lockfile, and CI setup for pnpm `10.34.3`.

**Why it fits:** Lockfiles make dependency installation reproducible across developer machines and CI. The database test package is managed separately under `database/`.

### 3.3 TypeScript compiler and formatter

The repository uses TypeScript for type checking and `oxfmt` for formatting. The scripts include `check:server`, and `format`. The README also documents a frontend TypeScript check using `pnpm exec tsc --noEmit`.

There is no separate lint script declared in the root package manifest; therefore this analysis does not claim that ESLint or another linter is part of the configured validation pipeline.

## 4. Backend and API technologies

### 4.1 Node.js

**Role:** Node.js runs the backend API and server-side report-processing logic.

**Evidence:** Backend files are located in `server/` and `api/`. The root package uses ES modules and declares a Node runtime requirement. The development API command runs `server/index.ts` using Node's TypeScript execution support.

**How it is used:**

- `server/index.ts` starts the local API server.
- `server/app.ts` contains the request handler, route handling, authentication checks, role checks, and database calls.
- `api/index.ts` provides the Vercel serverless entrypoint.
- Node built-in modules are used for HTTP handling, cryptographic hashing, streams, and related server tasks.

**Why it fits:** The application needs a server-side boundary for authentication verification, permission checks, report parsing, and protected database operations. Node.js allows the frontend and backend to share the TypeScript language and related data types.

### 4.2 API design and request handling

The checked-in backend uses Node's HTTP interfaces and a custom request handler rather than declaring a general-purpose Express or Fastify dependency. The API exposes endpoints for health, current user/project membership, workspace data, events, reviews, members, and reports.

Requests use bearer-token authentication. The server verifies the user through Supabase Auth, checks active project membership, applies role-based restrictions, and then performs database reads or calls guarded database functions.

The API also includes request validation, response headers, request identifiers, timeouts on outbound fetch operations, and an in-process request counter. The code comments describe the rate limiter as protection for an initial single-instance deployment; it should not be represented as a distributed rate-limiting system.

### 4.3 Supabase JavaScript client

**Role:** The Supabase client connects the Node API and frontend authentication layer to Supabase services.

**Evidence:** `@supabase/supabase-js` is a runtime dependency. The repository includes `src/lib/supabase.ts`, authentication context code, and server-side use in `server/app.ts`.

**How it is used:**

- Browser-side Supabase configuration supports authentication flows.
- The backend verifies bearer tokens using Supabase Auth.
- The backend queries project-scoped records and invokes PostgreSQL functions through RPC calls.
- The server forwards the caller's bearer token in its Supabase client configuration, so database access is evaluated in the authenticated user's context.

**Security significance:** The browser is not treated as the sole authorization boundary. The API checks identity and active membership, while PostgreSQL RLS and guarded functions provide additional enforcement at the data layer.

## 5. Database and data-integrity technologies

### 5.1 PostgreSQL

**Role:** PostgreSQL is the relational database used to persist project, membership, schedule, report, event, review, actual, and audit information.

**Evidence:** SQL migrations are stored under `database/migrations/`. The database README documents schema setup and testing.

The schema includes objects for:

- Projects and project memberships.
- Schedule versions and schedule activities.
- Uploaded reports and extracted events.
- Review decisions and verified schedule actuals.
- Audit events and schema-version tracking.

**Why it fits:** SENTINEL's workflow depends on relationships between projects, users, schedules, source reports, candidate events, approvals, and audit records. A relational database supports foreign-key relationships, constraints, transactions, and structured access control.

### 5.2 Supabase Auth and Row Level Security

**Role:** Supabase Auth provides user identity, while PostgreSQL Row Level Security (RLS) restricts access to data.

**Evidence:** The architecture documentation and database migrations describe RLS-enabled application tables and project-scoped access. The backend also checks active membership and roles before performing protected actions.

**Security model:**

1. A user authenticates through Supabase Auth.
2. The API verifies the user's bearer token.
3. The API checks active membership in the requested project.
4. Role checks restrict operations such as administration and report capture.
5. PostgreSQL RLS and guarded database functions enforce data-layer permissions.

This is a defence-in-depth design: frontend visibility, API checks, and database policies are not treated as interchangeable controls.

### 5.3 PostgreSQL functions and transactional workflow

The repository uses database RPC functions for important state-changing operations. Examples documented by the architecture include `sentinel_capture_manual`, `sentinel_ingest_report`, and `sentinel_approve_actual`.

The approval workflow is especially important. The documented design checks reviewer permissions, project and schedule context, L6 activity granularity, revision and date rules under database locks. The review decision, schedule actual, event verification, and audit record are committed atomically.

**Why this matters:** A schedule actual is an authoritative business record. Keeping the related approval and audit changes in one database transaction helps prevent partially applied state changes. The design also prevents this workflow from silently overwriting existing verified actual dates.

## 6. Document ingestion and extraction libraries

SENTINEL accepts PDF, DOCX, XLSX, CSV, and TXT reports. Parsing is implemented server-side in `server/report-ingestion.ts`.

| Library | Input | Role in SENTINEL |
|---|---|---|
| `pdf-parse` | PDF | Extracts embedded PDF text. Scanned-image OCR is not enabled. |
| `mammoth` | DOCX | Extracts raw text from Word documents. |
| `xlsx` (SheetJS) | XLSX | Reads workbook sheets and converts sheet content to CSV-like text. Formulas are not executed. |
| Node `TextDecoder` | TXT / CSV | Decodes UTF-8 text with fatal error handling. |
| Node `crypto` | All uploaded formats | Computes a SHA-256 hash of the original uploaded bytes. |

The ingestion code applies input checks, including filename validation, content-type/extension matching, base64 validation, source-size verification, a 4 MB upload limit, and a 50,000-character extracted-text limit. The extracted text is cleaned before it is passed further into the event-extraction workflow.

**Important limitation:** PDF support extracts embedded text; it does not perform OCR on scanned page images. Spreadsheet formulas are not recalculated or executed during ingestion; displayed cell values are used as evidence text.

## 7. Intelligence and optional AI integration

The repository includes `server/intelligence.ts` and related tests. The documented default extraction path is deterministic. An optional server-side provider can be configured for AI-assisted structured extraction.

The documented Groq integration uses the OpenAI-compatible chat-completions endpoint with the fixed `openai/gpt-oss-20b` model and strict JSON Schema output. A legacy compatible-provider adapter is also retained through environment configuration.

The AI boundary is deliberately advisory:

- Extracted candidates must be checked against exact source evidence.
- Suggested activity IDs must correspond to eligible project activities.
- Provider absence or failure leads to explicit status and deterministic fallback.
- AI confidence does not authorize or approve schedule actuals.
- Human review remains required before authoritative schedule updates.

This distinction is central to the system's trust model: AI may assist with extracting candidate information, but it does not replace project authorization or human verification.

## 8. Testing and quality assurance

### 8.1 Node.js built-in test runner

The root package uses Node's built-in `node:test` runner. Test files cover API behaviour, authentication callbacks, deployment configuration, report ingestion, intelligence extraction, and frontend library logic.

The test scripts are separated into:

- `pnpm run test:api`
- `pnpm run test:frontend`

This separation makes it possible to validate backend routes and extraction separately from frontend data/business-logic modules.

### 8.2 PGlite

**Role:** PGlite provides a lightweight PostgreSQL-compatible environment for database tests.

**Evidence:** `database/package.json` declares `@electric-sql/pglite`, and `database/tests/manual-reconciliation.test.mjs` contains the database test suite.

**Why it fits:** Database functions and SQL behaviour can be tested in an isolated local environment without modifying hosted project data. The development documentation also notes that these tests do not prove hosted authentication behaviour or multi-connection concurrency.

### 8.3 GitHub Actions

The workflow `.github/workflows/ci.yml` runs on pushes and pull requests. It installs pnpm, sets up Node.js 24, installs root and database dependencies, then runs frontend type checking, server type checking, API tests, frontend tests, database tests, and the production build.

This gives the repository an automated validation gate for proposed changes. The CI workflow is a validation pipeline; it should not be confused with deployment unless a separate deployment workflow is configured.

## 9. Deployment technologies

### 9.1 Vercel

The repository includes `vercel.json` and `api/index.ts` for a Vercel deployment model. The documented deployment serves the built Vite frontend and routes same-origin `/api` requests to the serverless API entrypoint, with SPA fallback behaviour.

### 9.2 Environment-based configuration

`.env.example` documents public Supabase browser configuration, API port and allowed origins, plus optional server-only AI provider settings. Secret provider credentials are intended to remain server-side and must not be exposed through `VITE_` variables or committed to the repository.

### 9.3 Operational boundaries

The README and development guide document several current limitations:

- `/api/health` confirms API availability, not database readiness.
- No durable processing queue is implemented.
- No real-time refresh mechanism is documented as implemented.
- Original binary uploads are processed transiently; extracted text, metadata, and source hashes are retained.
- API result windows are capped; the documented views are not fully paginated.
- Primavera P6/MS Project integrations and schedule imports are not available in this release.
- L5 actual rollups and predictive analytics are not available.

These limitations are important when describing the technology stack accurately in a project report or interview.

## 10. Technology-to-responsibility matrix

| Technology | Architectural layer | Main responsibility |
|---|---|---|
| React 19 | Frontend | Component-based user interface |
| TypeScript | Frontend and backend | Static typing and maintainable application code |
| Tailwind CSS 4 | Frontend styling | Utility-based responsive styling |
| Recharts | Frontend visualisation | Charts for schedule and project insights |
| Lucide React | Frontend UI | Icons |
| Vite 8 | Build tooling | Development server and production bundling |
| Node.js | Backend runtime | API execution and server-side processing |
| Supabase JS | Service integration | Auth verification, database queries and RPC calls |
| Supabase Auth | Identity | User authentication |
| PostgreSQL | Persistence | Relational project and workflow data |
| PostgreSQL RLS | Data security | Project-scoped row access enforcement |
| `pdf-parse` | Ingestion | Embedded PDF text extraction |
| Mammoth | Ingestion | DOCX text extraction |
| SheetJS (`xlsx`) | Ingestion | Spreadsheet content extraction |
| Node test runner | Testing | API, extraction and frontend logic tests |
| PGlite | Database testing | Isolated PostgreSQL-compatible tests |
| GitHub Actions | CI | Automated checks on pushes and pull requests |
| Vercel | Hosting | Frontend hosting and serverless API routing |

## 11. Overall assessment

The stack is organised around a TypeScript-based web application with a clear separation between frontend presentation, backend request handling, document ingestion, and database-enforced business workflows.

Its most important architectural characteristic is not any single framework. It is the combination of evidence-preserving ingestion, authenticated project-scoped access, PostgreSQL RLS, guarded transactional functions, and mandatory human verification before schedule actuals become authoritative.

The use of React and Vite supports the interactive interface; Node.js and TypeScript support server-side processing; Supabase and PostgreSQL provide identity and durable relational state; specialised parsers support multiple report formats; and the Node test runner, PGlite, and GitHub Actions provide automated validation.

The system also has explicit capability boundaries. It should be presented as an evidence reconciliation and human-verified schedule update platform, not as a fully autonomous AI scheduler, OCR platform, predictive analytics engine, or direct Primavera/MS Project integration.

## 12. Source files reviewed for this analysis

The following repository files and directories were used to prepare this document:

- `package.json` and `pnpm-lock.yaml`
- `database/package.json` and `database/pnpm-lock.yaml`
- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/DEVELOPMENT.md`
- `SECURITY.md` and `CONTRIBUTING.md`
- `.env.example`
- `vite.config.ts`, `tsconfig.json`, and `tsconfig.server.json`
- `.github/workflows/ci.yml`
- `src/main.tsx`, `src/App.tsx`, `src/components/`, `src/pages/`, `src/context/`, `src/hooks/`, and `src/lib/`
- `server/app.ts`, `server/report-ingestion.ts`, `server/intelligence.ts`, and their test files
- `api/index.ts`
- `database/migrations/`, `database/README.md`, and `database/tests/`

---

**Contribution note:** This document is a technology-stack analysis of the existing repository. It does not change application behaviour, database schema, dependencies, or deployment configuration. Before merging, the repository owner should review the content and confirm that this analysis is an acceptable documentation contribution. The contributor should describe it as technical research/documentation, not as implementation of the underlying technologies.
