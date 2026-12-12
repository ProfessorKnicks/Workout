# Architecture

## Stack and runtime

- React 18 with TypeScript 5.6; Vite 6 builds and serves the SPA.
- Tailwind CSS v4 is included through `@tailwindcss/vite`; most current visual styling is authored in CSS files.
- `lucide-react` supplies interface icons.
- `@supabase/supabase-js` provides Supabase Auth and Postgres calls.
- `gh-pages` supports the optional `npm run deploy` script. GitHub Actions Pages workflow is the configured deployment route.
- Browser APIs used include localStorage for Supabase auth persistence and one-time legacy data migration, canvas for profile image resizing, and Service Worker/Cache Storage for the app shell.

## Structure

```text
src/
  App.tsx                 Main navigation, Today food editing/dashboard and Daily List, calendar, profile/settings
  FoodStudio.tsx          Food library, meal builder, meal plans, journal, image picker
  WorkoutPlanner.tsx      Workout calendar/plans/checklist dialog
  hooks/useLeanSync.ts    Auth session, row load/save, legacy migration, sync states
  lib/leanTypes.ts        Shared persisted TypeScript model
  lib/supabase.ts         Supabase client initialization from Vite environment
  lib/workoutPlans.ts     Schedule defaults, workout helpers, legacy workout migration
  lib/mealPlanSchedules.ts Meal schedule date resolution helpers
  lib/dailyNutritionPlan.ts Starter daily plan data
  lib/weekendNutritionPlan.ts Starter weekend plan data
  *.css                  Global, cloud/auth, food, workout, Daily List, and Today food editing styles
public/
  sw.js                   App-shell cache service worker
  manifest.webmanifest    Install metadata
  leaf.svg                App icon
supabase/migrations/     SQL schema and RLS migration
.github/workflows/       GitHub Pages build/deployment
```

## Application flow

`src/main.tsx` loads the React app, global styles, and service worker. `App.tsx` owns the top-level data state and section state. The primary sections are Today, Calendar, Fitness, and Profile. Fitness switches among Food, Workouts, and Progress; Profile opens a compact home screen with the saved photo and full name plus Edit profile, Update Goals, Settings, and Sign out actions. Profile subpages are managed in `src/ProfileSection.tsx`. Profile names are saved as separate first/last metadata plus a combined compatibility field. A new signed-in session always opens Today. Navigation is button-driven state and resets the selected date to the current date on section changes. There is no router dependency or URL route state.

Food and workout screens receive state plus a state setter from `App`; edits therefore update the shared state object. FoodStudio is lazy-loaded. The workout checklist is a dialog and the Today shortcuts open dialogs/sheets. Today includes a time-of-day greeting and a Daily List; its editor stages task additions/removals until the save check is pressed, and outside click, Escape, or the close control discards the draft. `useLeanSync` gates the main app until a signed-in user's record has been loaded successfully.

## State and persistence

`State` in `src/lib/leanTypes.ts` is the canonical app data shape. One row per authenticated user in `public.lean_user_data` contains the whole state as JSONB. `useLeanSync` loads via `select`, normalizes/migrates old shapes, and upserts changes after a 350 ms debounce. It serializes writes through a promise queue. Focus and visibility events can refresh a clean in-memory state from Supabase; there is no Supabase Realtime subscription.

The reusable `todoItems` list and each date's `DayLog.todoChecks` are part of this same JSON document; no separate table is needed.

Supabase Auth persists the session in browser storage. LEAN records are cloud-only after transition: the old `lean-data` and `lean-data-updated-at` localStorage entries may be read for one-time migration and are cleared after successful cloud reconciliation. Errors/offline states gate access to records and offer retry; the app does not promise offline editing or queuing. Account profile name and phone number are stored in compact Supabase Auth user metadata. Profile photos are JPEGs in the private `lean-avatars` Storage bucket, with only the small object path in metadata; never store image data URLs in user metadata because that metadata is included in JWT claims and bloats request headers. Email changes use the standard Supabase confirmation email. Account deletion uses the authenticated `supabase/functions/delete-account` Edge Function so the service-role key never reaches the browser. In-app JSON backup controls are not currently exposed.

## Database and security

The migration creates `public.lean_user_data(user_id uuid primary key references auth.users on delete cascade, data jsonb not null, updated_at timestamptz not null)`. RLS is enabled and select/insert/update/delete policies require `auth.uid() = user_id`. The browser client uses the URL and publishable key. Never use a service-role key in a frontend build.

## PWA and routing

Vite uses `base: './'`, and the app uses no path routes, which allows the static app to load beneath a GitHub Pages project path. `src/main.tsx` registers `public/sw.js`. It precaches the app root, index, manifest, and leaf icon, then caches same-origin successful GET responses and provides a cached navigation fallback. Supabase data still requires a network connection.

## Dependencies and integrations

There are no external nutrition, workout, analytics, or HealthKit APIs. Google Fonts are loaded by `index.html` (DM Sans and Manrope); if unavailable, the UI falls back to system sans-serif. Supabase is the only runtime data/auth service.
