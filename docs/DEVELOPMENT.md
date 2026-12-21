# Development and operations

## Environment

Copy `.env.example` to `.env.local`. Never commit credentials.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL; public browser configuration |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public publishable key; never a service-role key |
| `API_PORT` | Local API port; defaults to 5174 |
| `ALLOWED_ORIGINS` | Comma-separated allowed frontend origins |
| `SENTINEL_AI_ENDPOINT` | Optional server-only structured-output endpoint |
| `SENTINEL_AI_KEY` | Optional server-only provider credential |
| `SENTINEL_AI_MODEL` | Optional model identifier |

Vercel deployment hostnames are allowlisted using its system variables. Localhost remains supported. Supabase confirmation and recovery redirect URLs must include the intended frontend origin and recovery route.

## Commands

Use Node.js 24+ for the existing test-runner flags. CI validates on Node.js 24. Use the install, development, and validation commands in the root README. `pnpm run format` invokes the formatter; review its changes before committing. There is no separate lint command.

Database tests are isolated and do not validate hosted authentication, provider availability, or multi-connection concurrency. Provider tests use mocked responses rather than real billable calls. Browser acceptance remains necessary for authenticated end-to-end behavior.

## Staging checks

1. Confirm the deployed branch/commit in Vercel.
2. Check `/api/health`, then authenticate with an authorized test account.
3. Verify membership, schedule, actuals, audit, and Administrator Team Access where permitted.
4. Reload and confirm session restoration; sign out and confirm project data clears.
5. Inspect browser failures and callback routes. Use synthetic data and avoid creating records for read-only checks.

Deploy only from a reviewed commit. Configure secrets in the hosting platform, preserve same-origin `/api` routing and SPA fallback, and confirm database migration compatibility before enabling uploads.
