# Development Guide

## Prerequisites

- Node.js 22+ (the Pages workflow uses Node 22), npm, and Git.
- Access to the project's Supabase project for local or deployed auth/data.
- GitHub repository permissions to configure Pages and Actions variables for deployment.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the ignored local file. These are client build values; never use a service-role key. Do not commit `.env.local`.
3. Run `npm install` (or `npm ci` for the lockfile-exact install).
4. Run `npm run dev`; Vite binds to `0.0.0.0` so the development server can be reached on the local network if firewall settings allow it.
5. Open the printed URL. Sign in or create a user in the configured Supabase project.

The migration in `supabase/migrations/20261208025350_lean_user_data.sql` defines the required table/RLS. Determine whether it has been applied in the target Supabase project; repository files cannot confirm remote database state.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite development server |
| `npm run build` | TypeScript project build then Vite production bundle into `dist/` |
| `npm run preview` | Serve the built bundle locally |
| `npm run deploy` | Build and publish with `gh-pages` CLI (optional path) |

There is no test or lint script declared in `package.json`. Do not claim a test suite passed unless one has been added and run.

## Environment variables

Names only:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Vite exposes `VITE_` variables to browser bundles. The Supabase publishable/anon client key is designed for browser use with RLS; secrets and service-role keys are not. Local values belong in ignored `.env.local`. GitHub Pages build values belong in repository Actions **Variables** under the names above.

## Supabase/auth setup

- Apply the SQL migration to the intended Supabase project if not already applied.
- Apply `supabase/migrations/20261212093000_lean_avatar_storage.sql` to create the private profile-photo bucket and RLS rules; it also removes legacy base64 `avatar_data` claims from Auth metadata.
- Check that the table has RLS enabled and policies restrict each operation to `auth.uid() = user_id`.
- Configure Supabase Auth Site URL and allowed redirect URLs for local Vite and the deployed Pages URL.
- Enable email/password sign-up as desired. If email confirmation is enabled, the user must confirm before signing in.
- Profile email changes use Supabase's standard email-confirmation flow; no phone MFA or SMS provider is required. Configure the project's Auth email templates and redirect URLs if confirmation links should return to the deployed app.
- Deploy account deletion from a Supabase CLI session linked to this project: `supabase link --project-ref YOUR_PROJECT_REF`, then `supabase functions deploy delete-account`. The function verifies the signed-in user's JWT and uses `SUPABASE_SERVICE_ROLE_KEY` only in the Edge Function runtime; never add that secret to Vite variables or GitHub Pages. Account deletion cascades to the user's `lean_user_data` row.
- Email updates follow the Supabase Auth email-confirmation settings, so the user may need to confirm the change from their inbox before the new address becomes active.
- Never paste credentials into source files, logs, documentation, or commits.

Remote configuration cannot be verified from the repository alone. Do not assume a migration was applied just because its file exists.

## Build and verification workflow

Before a code change, inspect `git status`, read relevant components and shared model/sync code, and identify data-compatibility implications. Run `npm run build` for a production compile when asked to verify or when implementation work warrants it. Manually exercise auth, saves, plan changes, dates, and restore flows against a safe test account when changing those flows. The repository currently lacks automated tests.

When changing Today, check the morning/afternoon/evening greeting boundaries, confirm the date/settings controls remain hidden only on Today, and verify the Daily List dialog's save and discard paths. Daily task definitions are shared across dates, but completion maps are date-specific. This data is part of the existing JSONB row; no SQL migration is required for additions to the JSON document.

For documentation-only work, inspect source claims and `git diff --check`; a build is generally unnecessary because no application code changed.

## Git workflow

The inspected branch was `main`; the project has a sequential feature-oriented commit history. Start with `git status --short`, make a focused change, inspect the diff, and avoid committing environment files or personal exports. Never assume the current branch remains main in future work.

## GitHub Pages deployment

1. Configure the repository's Pages source as **GitHub Actions**.
2. In repository Settings → Secrets and variables → Actions → Variables, define `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Configure Supabase Auth Site URL and redirect allowlist to match the exact GitHub Pages deployment URL, including project path.
4. Push to `main` or run “Deploy LEAN to GitHub Pages” from Actions.
5. Inspect both build and deploy jobs. Build failures may result if the required variables are missing. Open the deployed URL and sign in to verify cloud access.

The workflow builds with `npm ci`, `npm run build`, uploads `dist`, then deploys Pages. Vite base is relative (`./`) and the app has no path router.

## Troubleshooting

- **Blank/unavailable dashboard:** confirm connectivity, Supabase URL/key in the build environment, Auth redirect configuration, table migration, and RLS policies. Redeploy after changing Actions Variables; existing bundles do not update themselves.
- **Data load error:** the app blocks access when cloud reads/writes fail. Reconnect and use Retry; check browser console/network and Supabase table/policy state.
- **Phone works but desktop does not:** check desktop cached service-worker assets, browser console, signed-in account, and whether each browser is using the same deployed URL/account. Service worker caches app files, not private data.
- **Stale app shell after deploy:** the service worker version constant is in `public/sw.js`; inspect install/update behavior before changing cache strategy.
- **Missing font:** Google Fonts are fetched externally; system sans-serif fallback is expected.
