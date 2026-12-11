# LEAN

LEAN is a personal, mobile-first fitness and nutrition PWA. Today has a time-based greeting, daily nutrition summary, food/water/workout shortcuts, and an editable Daily List. The app also includes food and water tracking, reusable meal and workout plans, workout checklists, body-weight progress, and calendar views. Signed-in users store their data in a private Supabase row so it follows them between devices.

## Stack

React 18, TypeScript, Vite, Tailwind CSS v4, Supabase Auth/Postgres, and a small service worker for the app shell. There is no custom backend or HealthKit integration.

## Run locally

1. Install Node.js 22 or newer and npm.
2. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Do not use a service role key.
3. Run `npm install`, then `npm run dev` and open the local URL Vite prints.
4. `npm run build` creates `dist/`; `npm run preview` serves that production build locally.

## Deploy

Set GitHub repository Actions variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, configure Pages to use GitHub Actions, and push to `main`. The workflow in `.github/workflows/deploy.yml` builds and publishes `dist`. See [DEVELOPMENT_GUIDE.md](docs/DEVELOPMENT_GUIDE.md) for Supabase and deployment details.

## Continue development

Start with [AI_HANDOFF.md](docs/AI_HANDOFF.md), then verify its notes against the source. The [documentation index](docs/FILE_INDEX.md) links the architecture, features, data model, design system, decisions, roadmap, development guide, and known limitations.
