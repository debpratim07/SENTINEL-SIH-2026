# Architecture

## Request path

The browser mounts one Supabase auth provider and one connected project provider in `src/main.tsx`. Identity and active memberships are loaded from `/api/me`. `ConnectedProjectContext` selects only projects returned for the authenticated user.

`src/lib/connected-api.ts` sends bearer-authenticated requests to the same-origin Node API. `server/app.ts` verifies the user with Supabase Auth, rechecks active project membership, and forwards the caller identity to Supabase. Database RLS and guarded RPCs enforce authorization independently of frontend controls.

## Evidence and actuals

Manual capture uses `sentinel_capture_manual`. Uploaded reports pass through `parseUploadedReport` and `extractReportIntelligence`, then persist through `sentinel_ingest_report`. Both paths preserve evidence and create pending events.

`sentinel_approve_actual` checks reviewer role, project, active schedule, L6 granularity, revision, and dates under database locks. The decision, schedule actual, event verification, and audit entry commit atomically. Existing actual dates cannot be overwritten through this workflow.

The optional provider boundary is server-only. Exact-quote validation and eligible activity checks precede persistence. Provider absence/failure is explicit and retains deterministic fallback. Neither suggestions nor confidence approve actuals.

## Core storage

| Objects | Purpose |
| --- | --- |
| `sentinel_projects`, `sentinel_memberships` | Project identity and active access |
| `sentinel_schedule_versions`, `sentinel_activities` | Active schedule and L5/L6 hierarchy |
| `sentinel_reports`, `sentinel_events` | Original extracted evidence and pending/verified events |
| `sentinel_review_decisions`, `sentinel_schedule_actuals` | Human decision provenance and authoritative execution dates |
| `sentinel_audit_events` | Persisted capture, ingestion, approval, and membership actions |
| `sentinel_schema_versions` | Application schema version records |

All application tables enable RLS. Authenticated clients receive scoped reads; writes use guarded functions. Administrators manage existing accounts by exact email in their own project. The last active Administrator cannot be demoted or deactivated.

## Connected views

`useConnectedWorkspace` loads project records for schedule, actuals, audit, reports, and intelligence views. Analytics are deterministic client-side calculations over returned data, not persisted historical snapshots or forecasts. Plan/execution percentages weight known L6 start and finish milestones equally; they are not earned-value or quantity-based completion measures.

API windows currently cap activities/events/actuals at 200, reports at 100, and audit entries at 50. Search and derived metrics share those limits. There is no durable processing queue, realtime refresh, binary attachment storage, or L5 actual rollup.

## Deployment

Local development uses Vite with a loopback Node API. Vercel uses `api/index.ts`, `vercel.json` rewrites, and existing hosted Supabase. Explicit allowed origins and Vercel-provided deployment origins are accepted; wildcard authenticated CORS is not used.
