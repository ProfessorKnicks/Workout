# LEAN

A personal, mobile-first fitness and nutrition PWA. LEAN runs without an account or backend. Your logs and settings are saved in this browser on this device using local storage.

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

## What’s included

- Today dashboard with daily calories/macros, meals, workout completion, and water.
- Food journal with meal details, macro totals, completion toggles, and removal.
- Weekly and monthly movement calendar, editable workout schedule, and completion tracking.
- Body-weight history and a 14-day trend chart, plus a recent workout consistency view.
- Editable daily nutrition targets, JSON backup download, and backup restore.
- Offline app shell through a service worker and install metadata.

The default targets are 2,450 kcal, 170 g protein, 290 g carbs, and 68 g fat. Workout schedule starts with the requested Monday–Sunday plan.

## Personal data and Apple Health

LEAN stores data in `localStorage` for the current browser origin. Browser data can be cleared by the browser, and data does not automatically sync between devices or between a local URL and the GitHub Pages URL. Use **Settings → Download backup** to save a JSON copy and **Restore from backup** to bring it back. Keep backup files private because they contain your personal entries.

Direct Apple Health/HealthKit integration is unavailable to a standard web app. LEAN does not simulate that connection; enter measurements manually.
