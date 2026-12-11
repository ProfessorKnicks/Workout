# File Index

## Root and configuration

| Path | Purpose | Common changes |
|---|---|---|
| `README.md` | Short overview, local start, deploy pointer, handoff links. | Keep concise setup current. |
| `package.json`, `package-lock.json` | Dependencies and scripts. | Add dependencies/scripts; preserve lockfile with npm. |
| `vite.config.ts` | React/Tailwind plugins and relative base path for static hosting. | Build/Pages base behavior. |
| `index.html` | HTML shell, metadata, external font links, app title. | Document title/metadata/fonts. |
| `.env.example` | Placeholder names for local Supabase configuration. | Variable names only; never add real values. |
| `.gitignore` | Excludes environment files and build output. | Protect secrets and local files. |

## Application source

| Path | Purpose | Common changes |
|---|---|---|
| `src/main.tsx` | React entry, CSS imports, service-worker registration. | Startup/PWA registration. |
| `src/App.tsx` | Top-level data state, nav, Today greeting and Daily List, Calendar/Fitness/Profile/Settings, weight/water, backup. | Dashboard, navigation, daily list, account/settings UX. |
| `src/ProfileSection.tsx` | Profile home, profile editing, nutrition goals, account security settings, email MFA and account deletion confirmation. | User-facing Profile and Settings flows. |
| `src/profile.css` | Responsive profile, edit-profile, account-settings and destructive-action styling. | Profile layouts on desktop and phone. |
| `src/todo.css` | Daily checklist component styles and responsive behavior. | To-do list appearance. |
| `src/todayFood.css` | Today food-row edit affordances and food entry editor dialog styles. | Today food editing appearance. |
| `src/FoodStudio.tsx` | Food library, saved meals, meal plans, schedules, journal and image picker. | Nutrition feature behavior. |
| `src/WorkoutPlanner.tsx` | Workout calendar, plan/day/exercise editing, checklist dialog and actual logs. | Workout behavior. |
| `src/hooks/useLeanSync.ts` | Supabase auth, load/save, normalization, migration, retries and focus refresh. | Persistence/auth/data compatibility. Review carefully before altering. |
| `src/lib/leanTypes.ts` | Persisted model types. | Data structure changes. |
| `src/lib/supabase.ts` | Supabase client initialization from environment names. | Client configuration only. |
| `src/lib/workoutPlans.ts` | Default schedule, plan helpers, exercise formatting and legacy log migration. | Workout defaults/date mappings. |
| `src/lib/mealPlanSchedules.ts` | Resolve meal plan for dates and weekdays. | Scheduling rules. |
| `src/lib/dailyNutritionPlan.ts` | Starter daily meals/ingredients. | Starter meal content. |
| `src/lib/weekendNutritionPlan.ts` | Starter Friday–Sunday meal content. | Weekend starter content. |

## Styling and assets

| Path | Purpose |
|---|---|
| `src/style.css` | Global design tokens, layout, base components, responsive rules. |
| `src/foodStudio.css` | Food/nutrition feature styles. |
| `src/workout.css` | Workout planner/checklist/calendar styles. |
| `src/cloud.css` | Sync status and cloud settings styles. |
| `src/auth.css` | Sign-in, setup, and data unavailable screens. |
| `supabase/functions/delete-account/index.ts` | Authenticated account deletion using server-side Supabase admin credentials. |
| `public/sw.js` | Service worker cache and offline shell fallback. |
| `public/manifest.webmanifest` | Install metadata and theme colors. |
| `public/leaf.svg` | App icon. |

## Database and deployment

| Path | Purpose |
|---|---|
| `supabase/migrations/20261208025350_lean_user_data.sql` | Per-user JSONB row schema and RLS policies. |
| `.github/workflows/deploy.yml` | Build and deploy to GitHub Pages using Actions. |

## Documentation

| Path | Purpose |
|---|---|
| `docs/AI_HANDOFF.md` | Read-first continuation briefing and exact source verification instruction. |
| `docs/PROJECT_CONTEXT.md` | Purpose, intended user, constraints and status. |
| `docs/ARCHITECTURE.md` | Runtime, files, state and integrations. |
| `docs/FEATURES.md` | Status-oriented feature inventory. |
| `docs/DESIGN_SYSTEM.md` | Colors, typography, layout, responsive patterns. |
| `docs/DATA_MODEL.md` | Persisted types, database row, migration and backup. |
| `docs/DEVELOPMENT_GUIDE.md` | Local setup, environment names, build, deployment and troubleshooting. |
| `docs/DECISIONS.md` | Git/source-supported decisions and product constraints. |
| `docs/ROADMAP.md` | Completed milestones, unknown commitments and recommendations. |
| `docs/KNOWN_ISSUES.md` | Confirmed limitations and unverified operational details. |

## Common task map

- Add/change navigation or dashboard interactions: `src/App.tsx`, `src/style.css`.
- Change food/meal planner: `src/FoodStudio.tsx`, `src/lib/leanTypes.ts`, `src/foodStudio.css`.
- Change workout plans/calendar/checklist: `src/WorkoutPlanner.tsx`, `src/lib/workoutPlans.ts`, `src/lib/leanTypes.ts`, `src/workout.css`.
- Change saved data shape/migration: `src/lib/leanTypes.ts`, `src/hooks/useLeanSync.ts`, backup logic in `src/App.tsx`, and `docs/DATA_MODEL.md`.
- Change Supabase table/RLS: add a migration under `supabase/migrations/`; review RLS and deploy carefully.
- Change GitHub Pages/PWA behavior: `.github/workflows/deploy.yml`, `vite.config.ts`, `public/sw.js`, `public/manifest.webmanifest`.
