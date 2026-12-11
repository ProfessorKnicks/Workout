# Decisions and Project History

This record uses source and Git history. Reasons are stated only where the request/implementation makes them clear; historical commits do not prove every design rationale.

| Order | Decision / outcome | Evidence and reason known |
|---|---|---|
| Initial | Build a personal fitness/nutrition PWA in React/TypeScript/Vite with a warm mobile-first UI. | Initial project files and `4cc7945 Build workout tracking app`; see README and styles. |
| Cloud sync | Store app state in Supabase rather than making browser storage the ongoing source of truth. | `c4791dc Add cloud workout sync`, later `047ec79 Make Supabase the sole LEAN data store`; user's stated goal was same data across signed-in devices. |
| Account gate | Require sign-in to enter the app and use per-user cloud state. | `501f7b8 Require account sign-in to open LEAN`. |
| Workout plans | Plans are editable recommendations, allow multiple plans same day, and checklist actual work in a dialog. | `d2265fc`, `37a9ae0`, `af06ed2`, `0b52436`; requested actual sets/reps and cardio distance/time. |
| Workout persistence | Actual daily workout results and daily weight sync inside user's state row. | `0b52436 Capture actual workout results and sync daily data`; type model and sync hook. |
| Food library | Foods, ingredient-based reusable meals, meal plans/schedules, logs, and seed content are part of the personal app. | `b88ee79` through `097a100`; source modules and `FoodStudio.tsx`. |
| Calendar | Separate workout plans and food plan events; Sunday-to-Saturday presentation. | `87ac98b Add meal plans to calendar and separate workout plans`; calendar component source. |
| Section date reset and account area | Section changes return the selected date to current date; Profile has a minimal home screen and separate edit, goals, and settings pages. | `16f7309 Reset section dates and add profile settings tabs`; updated by Profile screen implementation. |
| Water unit | Water tracked in ounces, 64 oz target, can exceed goal; old unmarked glass values migrate at 8 oz each. | `4358b2e Simplify phone dashboard and track water in ounces`, sync normalization and UI. |
| Phone navigation | Four bottom items: Today, Calendar, Fitness, Profile; Fitness groups Food, Workouts, Progress. | `0775f4e Group fitness sections in bottom navigation`. |
| Daily task list | Keep reusable task definitions in account state and store checked status by date; editing uses an isolated draft so closing the dialog discards changes. | `4cb5a81 Add daily checklist`, `887e936 Improve daily checklist editing`; user asked for daily tasks and a modal edit flow with checkmark add/save controls. |
| Today presentation | Use only the leaf mark and LEAN wordmark, hide date/settings at top right on Today, remove the promotional subtitle, and greet according to local morning/afternoon/evening time. | `2fcbd4a Add time-based dashboard greeting` and current `App.tsx`; requested as a phone-focused cleanup. |
| No simulated Apple Health | Settings explain direct HealthKit access is unavailable to standard web apps. | Settings UI and user constraint. |

## Decisions to preserve unless the user redirects

- One private JSONB state row per authenticated user, protected by RLS; do not silently move back to local-only persistence.
- Supabase client uses only frontend-safe publishable configuration. Never expose a service-role secret.
- Cloud data is not available offline; be clear about this instead of implying local edits will sync later.
- Plans express recommendations; completed logs preserve actual results and should not be overwritten by later plan edits.
- Personal, non-commercial scope; do not add paid APIs, account sharing, or fake platform integrations without an explicit request.
- Keep persisted records in the signed-in Supabase account; no in-app JSON backup controls are exposed.

No alternatives/rationales beyond these are recorded with certainty. Confirm materially different architecture or product decisions with the user.
