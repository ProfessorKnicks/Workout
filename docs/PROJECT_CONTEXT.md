# LEAN Project Context

## Purpose

LEAN is a personal fitness and nutrition tracker for a person who wants one place to plan meals and workouts, record what actually happened, and review progress. It is a single-user-oriented product, though the account model supports private per-account records. It has no commercial, advertising, or social-product scope in the current repository.

## Goals and core functionality

- Make today’s nutrition, hydration, and workout actions quick to review on a phone.
- Show a concise time-based greeting and an editable Daily List whose checkmarks are recorded by date.
- Track food entries, ingredient-based meals, reusable meal plans, recurring weekday/date-range schedules, and nutrition goals.
- Create multiple reusable workout plans, combine plans on a day, and record actual workout results separately from recommendations.
- Record water in ounces and body weight by date.
- Review daily activity in weekly/monthly calendar views and review weight/workout consistency.
- Keep the same personal data available on signed-in devices by storing it in Supabase.
- Keep tracking data in the user's signed-in Supabase account across devices.

## Current status

The main app is implemented and has GitHub Pages deployment configuration. Source includes email/password Supabase sign-up/sign-in, private cloud data loading and saving, nutrition and workout planning/logging, calendar, progress, profile/settings, a date-specific Daily List, and a cached PWA app shell. The inspected Git history includes the daily checklist and time-based greeting commits. No additional active app feature task is identified; roadmap recommendations are not approved commitments. Current production deployment and remote Supabase configuration cannot be verified from source alone.

## Intended user and experience

The experience is for personal daily use, especially on an iPhone-sized screen. It should feel calm, warm, minimal, and quick to use. It should support a larger desktop layout too. It should be honest about whether data is synced and about platform limitations.

## Requirements and constraints

- React + TypeScript + Vite; Tailwind CSS v4.
- Static hosting compatible with GitHub Pages. Navigation is in-app state, not path-based routing.
- No required custom backend, paid API, or account service other than the configured Supabase project.
- Supabase client configuration uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; never place service-role or secret keys in client code or docs.
- Personal records require Internet access and a signed-in session. The PWA caches an app shell; it is not an offline data store.
- Keep existing behavior and personal data safe when changing state shapes; inspect normalization/migration code and preserve backup compatibility.
- No fake Apple Health integration. Standard web apps cannot access HealthKit directly.

## Current defaults

- Nutrition: 2,450 kcal, 170 g protein, 290 g carbohydrates, 68 g fat.
- Water: 64 oz goal; tracked in ounces, with over-goal values allowed.
- Workout rhythm: Monday chest/shoulders and 1.5 mi run at 7 mph; Tuesday back/arms and 1.5 mi at 6.5 mph; Wednesday evening soccer; Thursday chest/back and 1.5 mi at 6.5 mph; Friday arms/shoulders and 1 mi at 7 mph; Saturday recovery; Sunday rest. This is starter content and can be edited.

## Long-term direction

The repository does not state a committed long-term roadmap beyond the personal tracker capabilities described above. Keep the product personal, portable, and understandable. Treat proposals in `ROADMAP.md` as suggestions, not approved commitments.
