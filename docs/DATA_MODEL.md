# Data Model and Persistence

## Storage overview

LEAN stores a complete user's app `State` as one JSONB document in `public.lean_user_data`. The row's `user_id` is both primary key and a cascading foreign key to `auth.users`. RLS policies permit authenticated CRUD only when `auth.uid() = user_id`. `updated_at` is maintained by client upserts. There are no per-food or per-workout relational tables in the current migration.

The browser may retain a Supabase Auth session. The prior `lean-data` local state is only read during one-time migration and then cleared on successful reconciliation. JSON backups are user-managed files, not automatic local persistence.

## TypeScript structures

Definitions are in `src/lib/leanTypes.ts`; this summary follows those definitions.

```ts
type Macro = { calories: number; protein: number; carbs: number; fat: number }

type State = {
  goals: Macro
  schedule: string[]
  workoutPlans: WorkoutPlan[]
  activePlanIds: string[]
  activePlanId: string | null
  foodLibrary: FoodItem[]
  savedMeals: SavedMeal[]
  mealPlans: MealPlan[]
  mealPlanSchedules: MealPlanSchedule[]
  todoItems: TodoItem[]
  nutritionStarterSeeded?: boolean
  nutritionWeekendSeeded?: boolean
  days: Record<string, DayLog> // local date key YYYY-MM-DD
}
```

`TodoItem` is `{ id: string; text: string }`. These task definitions are reused daily. Each `DayLog.todoChecks` maps task IDs to completion booleans, so checking a task on one date does not check it on another.

The Daily List editor stages additions and removals in a UI draft. The app updates `State.todoItems` only when the save check is selected; closing the dialog, clicking outside it, or pressing Escape discards the draft.

### Nutrition

- `FoodItem`: id/name, optional brand/image/notes, serving size and unit, category, macros.
- `RecipeFood`: food identity/name, quantity, serving size/unit, optional image/notes, macros for its base serving.
- `SavedMeal`: id/name/category (`Breakfast`, `Lunch`, `Dinner`, `Snack`, `Custom`), ingredient snapshots (`RecipeFood[]`), optional image/instructions/notes.
- `MealPlanSlot`: id/category, saved meal ID, servings, optional scheduled time, weekday, flexibility/calorie allowance, and a `SavedMeal` snapshot.
- `MealPlan`: id/name/ordered slots.
- `MealPlanSchedule`: id, plan ID, weekdays, inclusive start/end date, updated timestamp.
- Daily `Meal`: id/name/time/items, done flag, macro totals, optional category/image/planned/plan/source IDs/servings/base macros.

Meal plan slots snapshot meals so a plan can retain its own state if source library entries are edited. Nutrition totals are calculated from ingredient data and quantity; stated estimates are not authoritative external nutrition facts.

### Workouts

- `WorkoutExercise`: id/type (`strength` or `cardio`), name, optional recommended sets/reps, distance/speed/duration, note.
- `WorkoutPlanDay`: id, weekday (0 Monday through 6 Sunday), title and exercises.
- `WorkoutPlan`: id/name/days.
- `WorkoutLog`: plan/day IDs and names/title, actual `WorkoutLogExercise[]`, completion timestamp and completion flag.
- `WorkoutLogExercise` extends the exercise recommendation with optional actual sets/reps/distance/duration fields.
- Multiple active plan IDs allow distinct workout sessions on the same weekday.

### Daily log

`DayLog` holds daily meals, water amount and optional `waterUnit: 'oz'`, body weight or `null`, legacy/simple `workoutDone`, detailed workout logs, clear timestamps used to resolve log removals, and `todoChecks: Record<string, boolean>`. Water is normalized to ounces; legacy values without the unit marker are treated as 8 oz per old glass.

## Relationships

```text
auth.users 1 ─── 0..1 lean_user_data
lean_user_data.data (JSON document)
  ├── workoutPlans ─── workout days ─── exercise recommendations
  ├── foodLibrary ─── savedMeals ─── ingredient snapshots
  ├── mealPlans ─── slots ─── saved meal snapshots
  ├── mealPlanSchedules ─── mealPlans by planId/date/weekdays
  ├── todoItems ─── task definitions reused across dates
  └── days[YYYY-MM-DD] ─── meals, water, weight, workoutLogs, todoChecks
```

IDs are client-generated UUID-based strings (`crypto.randomUUID()`); weekday values differ by context only in whether UI labels are Sunday-first or the model's Monday-zero schedule. Check the specific helper when converting dates.

## Validation and normalization

`useLeanSync.ts` validates minimum state shape (`goals`, `days`), fills defaults, filters active plan references and meal schedule shape, normalizes arrays and dates' day values, and migrates legacy workout logs. Inputs add their own bounds: workout sets maximum 5, positive meal quantities, serving bounds, macros/weight numeric ranges. JSON restore checks basic top-level shape and applies default values.

## Example database row

```json
{
  "user_id": "<authenticated-user-uuid>",
  "data": {
    "goals": { "calories": 2450, "protein": 170, "carbs": 290, "fat": 68 },
    "schedule": ["..."],
    "workoutPlans": [], "activePlanIds": [], "activePlanId": null,
    "foodLibrary": [], "savedMeals": [], "mealPlans": [],
    "mealPlanSchedules": [], "todoItems": [], "days": { "2026-12-09": { "meals": [], "water": 0, "waterUnit": "oz", "weight": null, "workoutDone": false, "workoutLogs": [], "workoutLogClears": {}, "todoChecks": {} } }
  },
  "updated_at": "<database timestamp>"
}
```

The sample is illustrative; current-state fields should be verified in `leanTypes.ts` and normalization before migrations or import changes.

## Backup and migration

Settings exports a wrapper containing `app`, `version`, `exportedAt`, and state fields. Restore currently replaces current state after shallow compatibility defaults and converts unmarked water units. Cloud loading also imports legacy local browser data once when appropriate, uploads the result, then clears legacy keys after a successful write. Do not log or publish backup contents; they contain personal data and optional embedded images.
