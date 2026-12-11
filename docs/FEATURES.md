# Feature Inventory

Status reflects the source inspected for this handoff. “Complete” means implemented in the current source, not independently audited in production.

## Completed

| Feature | Purpose and behavior | Main files | Limits / follow-up |
|---|---|---|---|
| Account access | Email/password sign-up and sign-in; edit full name, phone number, resized profile photo, and email; change password; verify email changes by phone MFA; sign out; request account deletion through an authenticated Edge Function. | `src/ProfileSection.tsx`, `src/hooks/useLeanSync.ts`, `src/lib/supabase.ts`, `supabase/functions/delete-account/index.ts` | Phone MFA requires Supabase phone authentication and an SMS provider. Deploy the delete-account Edge Function before deletion is available. |
| Private cloud persistence | Loads and saves each user's whole state to a Supabase JSONB row; shows sync/error states; retries and refreshes on focus/visibility. | `src/hooks/useLeanSync.ts`, `src/lib/supabase.ts`, `supabase/migrations/20261208025350_lean_user_data.sql` | Requires network to access data; no realtime subscription or offline write queue. |
| One-time legacy migration | Reads old `lean-data` browser cache, reconciles with cloud, handles water-unit migration, uploads and clears old keys on success. | `src/hooks/useLeanSync.ts` | Preserve carefully and avoid reintroducing browser data as ongoing source of truth. |
| Today dashboard | Daily macro totals/progress, Food/Water/Workout icon shortcuts, a local-time Good Morning/Afternoon/Evening greeting, and a simplified header with only the LEAN logo/name. The top-right date and settings controls are hidden on Today. | `src/App.tsx`, `src/style.css` | Workout shortcut opens the workout dialog; food/water use at-a-glance dialogs. |
| Edit food entry from Today | Select a food row button to edit its date-specific name, time, ingredients/notes, and calorie/macronutrient values. The editor includes a delete action. | `src/App.tsx`, `src/todayFood.css` | This edits the daily log entry only; it does not edit the Food Library item or reusable meal definition. |
| Daily to-do checklist | Reusable account-level task list with date-specific completion checks. The editor is a dialog with minus controls for removals, an empty checkbox and text input for a new item, and checkmark actions to add the draft item or save all edits. | `src/App.tsx`, `src/todo.css`, `src/lib/leanTypes.ts`, `src/hooks/useLeanSync.ts` | Starts empty; task labels are shared each day, while checkmarks are stored per date. Outside click, Escape, or the top-left close discards edits; the top-right check saves them. |
| Nutrition goals | Editable calories, protein, carbohydrate, and fat targets. Defaults are 2450/170/290/68. | `src/App.tsx`, `src/lib/leanTypes.ts` | Values are numeric targets, with validation through input bounds. |
| Food library | Add/edit/delete foods with serving measure, category, macro values, notes, optional image; search/library views. | `src/FoodStudio.tsx`, `src/foodStudio.css` | Values are user-entered estimates; no external nutrition database. Images are resized data URLs in the JSON document. |
| Reusable meals and meal plans | Compose saved meals from ingredient snapshots, recalculate macros from quantities, edit/duplicate plans and remove individual meals; add entries to a daily journal. | `src/FoodStudio.tsx`, `src/lib/leanTypes.ts`, starter plan modules | Ingredient data is snapshot-based; changes to a library food do not necessarily revise prior recipe snapshots. Verify current UI before changing semantics. |
| Meal schedules | Assign a plan to selected weekdays and an inclusive date range; calendar shows food and workout events individually and food entries in time/order context. | `src/lib/mealPlanSchedules.ts`, `src/FoodStudio.tsx`, `src/WorkoutPlanner.tsx` | Overlapping schedules resolve to the most recently updated matching schedule according to helper logic. |
| Starter nutrition content | Seed daily and Friday–Sunday meal plans with estimated ingredient nutrition for a signed-in account. | `src/lib/dailyNutritionPlan.ts`, `src/lib/weekendNutritionPlan.ts`, `src/App.tsx` | Seed runs once via state flags; estimates remain editable. |
| Water | Log ounces, add/subtract 8 oz or enter a value, show progress toward 64 oz; over-goal values allowed. | `src/App.tsx`, `src/hooks/useLeanSync.ts` | Legacy unmarked values are converted from glasses at 8 oz each. |
| Workout plans | Create/edit/delete plans and days, include strength/cardio exercises, activate multiple plans on the same weekday. | `src/WorkoutPlanner.tsx`, `src/lib/workoutPlans.ts` | Plans are user-specific JSON content, not shared templates. |
| Actual workout checklist | Opens in a dialog; recommendations are prefilled; actual lifting sets (maximum 5) and reps or actual cardio distance/duration can be entered and logged per plan/day. | `src/WorkoutPlanner.tsx`, `src/lib/leanTypes.ts` | Editing a plan later should not rewrite historical completed logs. |
| Calendar | Sunday–Saturday weekly/monthly calendar; separate workout-plan events and meal events can coexist on a date. | `src/WorkoutPlanner.tsx`, `src/App.tsx` | UI navigation state rather than deep links. |
| Weight and progress | Save daily weight in kg; show a 14-day chart and recent workout consistency view. | `src/App.tsx` | Consistency denominator currently counts weekdays Monday–Friday, not each customized planned workout. This is a metric limitation to investigate. |
| Profile/settings | Minimal profile page with profile photo/name, edit profile, nutrition goals, account settings, and sign out. Settings include password change, phone-verified email change, and confirmed account deletion; backup/restore stays available in App data. | `src/ProfileSection.tsx`, `src/hooks/useLeanSync.ts` | Email changes require phone MFA configuration; account deletion requires the Edge Function deployment. |
| JSON backup/restore | Download full state JSON and restore from a selected JSON file, including older water units. | `src/App.tsx` | Restore replaces current state; no merge/preview workflow. Keep backup files private. |
| PWA shell | Install metadata, app icon and service worker cache for app shell/assets. | `src/main.tsx`, `public/sw.js`, `public/manifest.webmanifest`, `public/leaf.svg` | Personal data is unavailable offline. |
| GitHub Pages | Main-branch Actions workflow installs, builds and deploys `dist`. | `.github/workflows/deploy.yml`, `vite.config.ts` | Requires repository Actions variables and Pages configured to GitHub Actions. |

## In Progress

No in-progress code task is identified in the inspected repository. Check Git status, issues, and the user's latest request before assuming this status remains current.

## Planned

No approved future feature plan was found in the repository. See “Recommendations” in `ROADMAP.md` for non-committed ideas.

## Not Implemented

- Direct Apple Health/HealthKit integration; a standard web app cannot directly access HealthKit.
- Offline access to personal records, offline edits, or queued cloud writes.
- Custom backend/API, account roles, social features, or shared plans.
- Third-party nutrition lookup or automatic exercise data integration.
- URL-based routes/deep linking.
