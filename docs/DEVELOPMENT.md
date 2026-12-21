# Development and operations

## Environment

Copy `.env.example` to `.env.local`. Never commit credentials.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL; public browser configuration |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public publishable key; never a service-role key |
| `API_PORT` | Local API port; defaults to 5174 |
| `ALLOWED_ORIGINS` | Comma-separated allowed frontend origins |
| `SENTINEL_AI_PROVIDER` | `groq` for the fixed Groq integration; `compatible` for the legacy adapter |
| `GROQ_API_KEY` | Server-only key from a Groq Free-plan account |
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

## Groq activation

1. Create a Groq account at https://console.groq.com and keep it on the Free plan. Do not enable paid billing. The application cannot determine or enforce the account's billing plan; the same API/model can be billed on a paid account.
2. Create an API key. Set `SENTINEL_AI_PROVIDER=groq` and `GROQ_API_KEY` in the API environment (`.env.local` locally; sensitive/encrypted server environment variables in Vercel). Never use a `VITE_` prefix or paste the key into reports, browser code, issues, or logs.
3. The selected integration uses `https://api.groq.com/openai/v1/chat/completions` and `openai/gpt-oss-20b` with strict JSON Schema. Legacy endpoint/model settings are ignored when Groq is selected. There is no automatic provider/model switch or network retry.
4. Restart the local API, or deploy the reviewed commit after configuring Vercel. A key in Vercel does not change existing deployments until redeployment. Check an authorized synthetic upload before using real project reports. Uploading sends extracted text and eligible L6 schedule context to Groq.
5. Confirm the response says `extraction_method=ai` and `ai_status=used`, inspect the exact quotes/dates/activity references, and leave candidates pending for human review. Missing keys use `unavailable`; quota, timeout, refusal, truncation, or validation failure use `failed` with deterministic fallback. Do not describe fallback as AI success.

Groq requests have a 20-second timeout, a 4,096-token completion cap, low reasoning effort, and a 12,000-character serialized report/context guard. Larger inputs use the complete deterministic path rather than silently truncating evidence. The character guard is not a token counter; Groq may still reject requests under its current account limits. Free quotas and model availability can change. No code setting guarantees permanently free hosting or inference.

Provider and model versions are not yet persisted in dedicated provenance columns. Existing records preserve extraction method, AI status, warnings, source evidence, and suggestions. This integration does not change the database schema or approval transaction.

References: [Groq structured output](https://console.groq.com/docs/structured-outputs), [rate limits](https://console.groq.com/docs/rate-limits).
