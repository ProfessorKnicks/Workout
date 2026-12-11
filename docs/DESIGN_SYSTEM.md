# Design System

## Visual direction

Warm, quiet, minimal and personal. The interface uses a cream canvas, olive actions and accents, white rounded cards, muted gray-green supporting text, and restrained shadows. Prefer clear at-a-glance summaries and lightweight actions over dense dashboard chrome.

## Colors

| Token / use | Hex |
|---|---|
| Cream background (`--cream`) | `#f7f6f1` |
| Main text (`--ink`) | `#34362f` |
| Muted text (`--muted`) | `#84857d` |
| Border (`--line`) | `#ecebe5` |
| Olive accent (`--olive`) | `#697658` |
| Dark olive (`--olive-dark`) | `#566447` |
| Pale olive (`--olive-light`) | `#edf0e8` |
| White card (`--white`) | `#ffffff` |

Additional chart, surface, and status colors are set directly in feature CSS; keep them coordinated with these base colors.

## Typography

`index.html` loads DM Sans for body/UI text and Manrope for display headings. Global styles use DM Sans as the body font and Manrope for larger headings and the brand. If Google Fonts cannot load, fallback is sans-serif. Keep labels concise and readable on small screens.

## Layout and spacing

- Desktop: fixed left sidebar (about 238 px), top header, centered content with max widths, and multi-column dashboard/progress layouts.
- Mobile: sidebar hidden, compact brand/header, single-column content, bottom navigation with safe-area padding, and bottom-sheet style dialogs.
- Cards use white backgrounds, thin warm borders, roughly 16 px corner radius, and low-opacity shadows.
- The brand lockup is the leaf mark plus “LEAN”; the supporting tagline has been removed.
- Common controls use compact rounded corners, clear borders, and olive primary actions. Destructive actions are muted terracotta.
- CSS files contain much of the component styling; Tailwind is installed but not the dominant styling approach.

## Navigation

Primary nav: Today, Calendar, Fitness, Profile. On phone it is a fixed bottom bar with icons and labels. Fitness contains Food, Workouts, Progress sub-tabs. Profile opens a minimal home screen with a centered avatar/name and Edit profile, Update Goals, Settings, and Sign out actions. Changing sections resets the selected date to the current date. Preserve these labels and navigation hierarchy unless the user explicitly changes it.

## Common components and interaction

- Cards group related summaries, forms and lists.
- Primary/secondary/text buttons distinguish main actions from alternatives.
- Food/water quick actions and workout checklists use dialogs that dismiss by outside click and have mobile sheet behavior where implemented.
- The Today header uses a time-of-day greeting and hides its top-right date/settings controls. The Daily List sits below the icon shortcuts with visible spacing.
- Daily List editing is a discardable dialog: close, outside click, and Escape cancel; a checkmark saves. New task rows show an empty checkbox, text input, and checkmark action; current tasks use minus controls while editing.
- Empty states should describe the next useful action, rather than leaving blank space.
- Checklist rows represent persisted actions and actual values; keep suggestion and actual results visually understandable.
- Forms use labels, input bounds, required fields, and in-context errors.

## Responsive and accessibility notes

Most feature CSS switches at 720 px. The base viewport is at least 320 px wide. Use semantic buttons/forms, accessible names for icon-only buttons, visible focus styles where available, and maintain usable touch targets. Verify both narrow phone widths and desktop when changing layout.

## Assets

`public/leaf.svg` is the app icon and brand mark. `public/manifest.webmanifest` references it. Food images are optional user-supplied URL or upload content, downscaled to JPEG data URLs; there are no bundled food photography assets.
