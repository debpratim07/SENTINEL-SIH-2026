# Security policy

Report suspected vulnerabilities privately to the repository owner through GitHub private vulnerability reporting when available. If unavailable, ask the owner for a private reporting channel without disclosing exploit details in a public issue.

Include the affected commit, component, impact, and a minimal reproduction using synthetic data. Do not include credentials, session tokens, personal data, or real project reports.

SENTINEL relies on Supabase Auth, project memberships, RLS, and guarded database functions. Frontend visibility is not authorization. Never place service-role keys or model-provider credentials in `VITE_` variables.

The staging environment is a demonstration deployment, not a production security certification. Audit history is protected by application permissions, not immutable against privileged database administrators. Keep secrets out of repositories and rotate any exposed credential through its issuing service.
