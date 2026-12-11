# LEAN — AI Project Handoff

> Before making any changes, read this handoff document, PROJECT_CONTEXT.md, ARCHITECTURE.md, FEATURES.md, DESIGN_SYSTEM.md, DEVELOPMENT_GUIDE.md, and ROADMAP.md. Then inspect the actual repository to verify the documented state. Do not assume the documentation is more current than the source code.

## What this project is

LEAN is a personal, mobile-first fitness and nutrition PWA built with React, TypeScript, Vite and Tailwind CSS v4. It tracks food/macros, meal plans, water, workouts and actual completed exercise data, daily weight, and activity history. It has email/password accounts and stores each signed-in user's app state in a private Supabase JSONB row. It is deployed as a static app through GitHub Pages configuration.

## Development state

The source includes the requested main workflows: Today, Calendar, grouped Fitness (Food/Workouts/Progress), Profile; a reusable daily to-do list with per-date completion; reusable food/workout plans; meal schedules; daily workout checklists with actual values; weight and water logging; and cloud sync. The to-do definitions and checks live in the existing per-user JSON row, with defaults for older data. Today uses a time-of-day greeting with the user's first name and is the landing section after every sign-in. It allows editing each date-specific food journal entry from the Food popup. That edit changes only the daily entry, not its saved Food Library item or reusable meal. Daily List editing uses a discardable dialog with remove controls and checkmark actions for new items. Profile has a compact home screen showing the saved photo and combined first/last name, plus profile editing, nutrition-goal editing, password changes, email confirmation through Supabase Auth, and confirmed account deletion. In-app JSON backup controls were removed because account data is stored in Supabase. Deletion needs `supabase/functions/delete-account` deployed. The production Supabase configuration and latest remote deployment are not verifiable from the repository.

## How to continue

1. Read the documents named in the instruction at the top, then inspect `git status`, package scripts, and relevant source.
2. Ask what the user wants next if there is no current task. Roadmap recommendations are suggestions, not authorization.
3. Keep scope personal; no backend/account system beyond Supabase, paid APIs, secrets in client code, or simulated HealthKit.
4. Protect user data. Review `src/lib/leanTypes.ts` and `src/hooks/useLeanSync.ts` before editing persisted fields. Preserve normalization, legacy migrations, and existing logs.
5. A plan is a recommendation; actual workout logs are historical records. Avoid silently recalculating history when editing plans.
6. Keep the phone experience central: warm cream, olive, quick Today actions, the simple logo/name, time-based greeting, Daily List card, dialogs, four-item bottom nav, and compact profile screens.
7. Report sync as cloud-only and network-dependent. Do not say data is available offline or will queue while offline.
8. Do not include `.env.local`, backup JSON, Supabase credentials, or personal data in commits or shared output. Only public client configuration names are documented.
9. Build with `npm run build` when implementation work requires verification. There is no automated test script currently.
10. Make docs reflect source after implementation changes; do not treat this handoff as authoritative over code.

## First files to inspect

1. `src/App.tsx` — main section state, Today/to-do list/Profile/Settings, current-date behavior, water and weight.
2. `src/hooks/useLeanSync.ts` — auth, cloud load/save, state normalization, one-time migration, conflict handling.
3. `src/lib/leanTypes.ts` — persisted data structures.
4. `src/lib/supabase.ts` and `supabase/migrations/20261208025350_lean_user_data.sql` — public client setup, table and RLS.
5. `src/FoodStudio.tsx` and `src/lib/mealPlanSchedules.ts` — food library, meal plans and schedules.
6. `src/WorkoutPlanner.tsx` and `src/lib/workoutPlans.ts` — plan editor, calendar, checklist, actual logs.
7. `src/style.css`, `src/foodStudio.css`, `src/workout.css`, `src/cloud.css`, `src/auth.css` — UI styles.
8. `.github/workflows/deploy.yml`, `vite.config.ts`, `public/sw.js`, `public/manifest.webmanifest` — hosting, base path and PWA shell.

## Local commands

Use Node 22+ and npm. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in an ignored `.env.local` copied from `.env.example`, install dependencies, run `npm run dev`; use `npm run build` and `npm run preview` for production bundle review. Never use a service-role key in the browser.

## Current technical and product caveats

- The complete account state is one JSONB row; image data URLs increase its size.
- User data needs an online Supabase connection; the service worker is for the shell only.
- Cross-device updates refresh on focus/visibility, with no realtime subscription.
- Existing consistency percentage counts weekdays, not a customized active-plan schedule.
- Restore replaces current state after minimal shape checking.
- Direct HealthKit access is unavailable to standard web apps.
- No automated test/lint script or verified open bug tracker was found.

See `KNOWN_ISSUES.md` and `ROADMAP.md` for details and clearly labeled recommendations.
