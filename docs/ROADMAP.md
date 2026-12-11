# Roadmap

## Completed milestones (from source and commit history)

- Initial LEAN workout tracker and visual shell.
- Supabase cloud data sync, account sign-in, RLS-backed personal row.
- Editable multiple workout plans, same-day plans, checklist dialog, actual exercise results.
- Food library, editable ingredient meals, meal plans, recurring weekly schedule, starter plans.
- Combined food/workout calendar with separate events and Sunday–Saturday calendar layout.
- Profile home and dedicated profile/goals/settings screens, current-date reset on section change, cloud-only data access.
- Cloud-only ongoing data, water in ounces, phone-oriented dashboard shortcuts, grouped Fitness navigation.
- Daily List with reusable tasks, per-date checkmarks, and a discardable edit dialog.
- Today header cleanup with a simplified LEAN brand, hidden top-right date/settings controls, and local-time greeting.
- GitHub Pages deployment workflow and app-shell PWA metadata/cache.

## Current milestone

No separate active milestone is marked in repository state or documentation. The existing source appears to contain the requested app capabilities. Ask the user for the next priority before treating a suggestion below as approved work.

## Confirmed remaining tasks

No uncompleted, explicitly approved task was discoverable in the repository at this documentation pass. Production Supabase state, deployment status, and any off-repository issue tracker cannot be verified from source.

## Recommendations (not user-approved plans)

1. Add focused automated tests for data normalization/migration, meal-plan date selection, and workout completion calculations.
2. Test sync conflict behavior across two simultaneously active devices; current focus refresh only runs when local state is clean, and there is no realtime subscription.
3. Consider splitting large JSON documents into relational rows or Supabase Storage if meal images or history make the single row unwieldy.
4. Revisit progress consistency calculation so its denominator reflects the user's active workout plans rather than generic weekdays, if that better matches desired metric.
5. Add auth recovery flows such as password reset if requested.
6. Evaluate offline support as an explicit product decision; current cloud-only data behavior is intentional and should not be replaced accidentally.

## Bugs / technical debt

No verified open bug list or tracker is present in this repository. The lack of automated tests, single-row data document, and weekday-based consistency calculation are known technical limitations/opportunities, not confirmed user-facing defects.
