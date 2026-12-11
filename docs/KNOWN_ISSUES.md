# Known Issues and Limitations

This document separates observed limitations from unverified runtime problems. No open issue tracker was found in the inspected repository.

## Confirmed limitations

- **No offline personal data:** service worker caches the app shell/assets only. LEAN requires network access to load and save a user's records.
- **No realtime sync:** a clean app state refreshes Supabase on browser focus/visibility; there is no Realtime subscription. Changes on another active device may not appear until refresh/focus or reload.
- **One JSON document per user:** the full library, plans, images, and dated history share one JSONB value. This is simple but may become large; no measured size/performance issue was confirmed.
- **Embedded images:** uploaded food images are resized then stored as data URLs inside the JSON state. This contributes to document size; no Supabase Storage integration exists.
- **Progress consistency metric:** source calculates planned weekdays Monday–Friday for the recent 28-day percentage rather than checking active per-day plans. This may not represent customized plans accurately.
- **No automated test script:** `package.json` defines dev/build/preview/deploy but no `test` or lint command.
- **HealthKit unavailable:** standard web app cannot directly access Apple HealthKit; user-entered data is supported.
- **Fonts rely on Google Fonts availability:** external font loading is not cached explicitly; fallback sans-serif remains.
- **Restore replaces state:** JSON restore has basic shape checks and defaults, but no merge/preview or account-switch confirmation flow was found. Use a private backup and ensure the intended account is signed in.
- **Daily List task names are shared:** the same task definitions appear each day; only their completion state is date-specific. There is no per-weekday task template or schedule.

## Not verified from repository

- Whether the Supabase migration is applied to the live project and RLS policies match the file.
- Whether GitHub Pages Actions variables, redirects, and latest deployment are currently configured correctly.
- Any browser/device-specific issues that are not represented in source or a tracked issue.
- Any precise production performance, database row-size, or sync-conflict behavior under real multi-device usage.

## Workarounds

- For current cloud sync problems, reconnect and use the app's retry action; validate Supabase Auth, URL/key build configuration, table, and RLS settings.
- Keep periodic JSON exports in a private location. Backups include personal data and possibly embedded meal images.
- If a deployment looks stale, inspect the Actions run and service-worker cache/update behavior; do not delete user data to clear an app-shell cache.
