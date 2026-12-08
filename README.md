# LEAN

A personal, mobile-first fitness and nutrition PWA. A Supabase account is required to open LEAN. Signed-in users can access their private data on multiple devices, with local saves for offline use.

## Run it locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To check the production bundle locally:

```sh
npm run build
npm run preview
```

## Publish on GitHub Pages

1. Push this project to a GitHub repository on the `main` branch.
2. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` (or run **Deploy LEAN to GitHub Pages** from the Actions tab). The workflow builds the app and deploys `dist`.
4. Open the Pages URL shown in the workflow deployment. LEAN uses in-app section navigation without path-based routes, so it works from a GitHub project Pages URL.

If your default branch is not `main`, update the branch under `on.push.branches` in `.github/workflows/deploy.yml` to match it.

## Enable Supabase cloud sync

1. The LEAN Supabase project is at `https://supabase.com/dashboard/project/inqwgnmrshvjrmdqowso` (US East / Ohio). Its API URL and publishable key are configured for local development in this machine’s ignored `.env.local` file.
2. The migration at `supabase/migrations/20261208025350_lean_user_data.sql` is already applied. It creates a private per-user JSON row with RLS policies.
3. For local development, `.env.local` is configured. Restart Vite after changing it.
4. For GitHub Pages, set repository **Settings → Secrets and variables → Actions → Variables** named `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Copy both values from `.env.local` (never use a secret or `service_role` key). The Pages workflow embeds these public client values during build.
5. In Supabase **Authentication → URL Configuration**, set the Site URL to `https://professorknicks.github.io/Workout/` and add that URL plus `http://localhost:5173/**` to the allowed redirect URLs.
6. Re-run the Pages workflow. Create an account from LEAN’s sign-in screen and use that same email/password on each device.

Signing in is required to open the dashboard. A previously signed-in device can continue using its saved session offline. Changes save locally first and sync when a connection returns. When first connecting, LEAN merges local and cloud day logs; if a date has conflicting entries it keeps both meal entries, the larger water count, and completed workout status. Goals and schedules use the more recently changed copy. The browser keeps a local copy, and the JSON backup remains available.

## What’s included

- Today dashboard with daily calories/macros, meals, workout completion, and water.
- Food library with manually entered food items, serving sizes, macros, notes, and optional photos.
- Reusable meals built from library foods, with nutrition totals calculated from ingredient quantities.
- Daily meal plans assembled from saved meals. Apply a plan to any date; it creates planned snapshots that can be checked off as eaten, while planned entries stay separate from consumed nutrition totals.
- Weekly meal-plan schedules that assign saved plans to chosen weekdays between inclusive start and end dates; the Food Journal shows the active plan for each date and lets you add it with one tap.
- A one-time starter library with 15 estimated ingredient entries and a five-meal “My Daily Nutrition Plan”; saved meals remain editable and meal-plan nutrition recalculates from ingredient snapshots.
- A separate “Friday–Sunday Meal Plan” starter with day-specific meals, reusable overnight oats and chili, nut-label reminders on granola/pesto/protein items, and a flexible community dinner entry. Its weekday-specific meals can be assigned with the Weekly schedule controls.
- Food journal with daily macro progress, planned-vs-consumed totals, serving adjustments, completion toggles, and removal.
- Sunday–Saturday weekly and monthly workout calendar, with each included plan shown as its own event on shared days.
- Workout plans are saved with the signed-in user’s Supabase data. Checklist entries start from the recommendation and save actual lifting sets/reps or cardio distance/time.
- Body-weight history and a 14-day trend chart, plus a recent workout consistency view.
- Editable daily nutrition targets, JSON backup download, and backup restore.
- Offline app shell through a service worker and install metadata.

The default targets are 2,450 kcal, 170 g protein, 290 g carbs, and 68 g fat. Workout schedule starts with the requested Monday–Sunday plan. Daily body weight, food library items, saved meals, meal plans, meal logs, workout plans, and actual workout checkoffs are included in the signed-in user’s Supabase JSON data row and are restored when they sign in again. The added nutrition data uses the existing private JSON row, so no additional Supabase table or SQL migration is required.

## Personal data and Apple Health

LEAN stores each signed-in user’s plans, workout logs (including actual lifting/cardio results), daily weights, meals, and settings in that user’s private Supabase JSON row. A local copy supports offline use and syncs when the connection returns. Browser storage can still be cleared, so use **Settings → Download backup** for an extra JSON copy and **Restore from backup** to bring it back. Keep backup files private because they contain your personal entries.

Direct Apple Health/HealthKit integration is unavailable to a standard web app. LEAN does not simulate that connection; enter measurements manually.
