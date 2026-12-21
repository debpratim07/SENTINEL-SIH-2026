# SENTINEL engineering guidance

Read README.md, docs/ARCHITECTURE.md, and docs/DEVELOPMENT.md before changing behavior. The project is React/Vite with a Node API and Supabase PostgreSQL.

Do not assume a development server is already running. Use the documented scripts. Validate frontend/server types, API/frontend tests, isolated database tests, and the production build.

Preserve evidence grounding, pending-only extraction, human approval, project isolation, and existing-actual protection. Never use prototype RoleContext as real authorization. Do not apply hosted migrations, change memberships, or deploy unless authorized.

Keep credentials out of files and tool output. Preserve third-party notices. Keep historical checkpoints and conversation notes outside the published tree.
