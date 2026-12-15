export type Macro = { calories: number; protein: number; carbs: number; fat: number }
export type Meal = {
  id: string
  name: string
  time: string
  items: string
  done: boolean
  category?: string
  image?: string
  planned?: boolean
  planId?: string
  sourceMealId?: string
  servings?: number
  baseMacros?: Macro
} & Macro
export type FoodCategory = 'Protein' | 'Carbs' | 'Fruits' | 'Vegetables' | 'Dairy' | 'Snacks' | 'Other'
export type FoodItem = {
  id: string
  name: string
  brand?: string
  servingSize: number
  servingUnit: string
  category: FoodCategory
  image?: string
  notes?: string
} & Macro
export type RecipeFood = {
  foodId: string
  name: string
  quantity: number
  servingSize: number
  servingUnit: string
  image?: string
  notes?: string
} & Macro
export type SavedMeal = {
  id: string
  name: string
  category: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | 'Custom'
  foods: RecipeFood[]
  image?: string
  instructions?: string
  notes?: string
}
export type MealPlanSlot = { id: string; category: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks'; mealId: string; servings: number; scheduledTime?: string; weekday?: number; flexible?: boolean; calorieAllowance?: { min: number; max: number }; snapshot: SavedMeal }
export type MealPlan = { id: string; name: string; slots: MealPlanSlot[] }
export type MealPlanSchedule = { id: string; planId: string; weekdays: number[]; startDate: string; endDate: string; updatedAt: string }
export type WorkoutExercise = {
  id: string
  routineId?: string
  type: 'strength' | 'cardio'
  name: string
  sets?: number
  reps?: string
  distanceMi?: number
  speedMph?: number
  durationMin?: number
  note?: string
}
export type WorkoutPlanDay = { id: string; weekday: number; title: string; exercises: WorkoutExercise[] }
export type WorkoutPlan = { id: string; name: string; days: WorkoutPlanDay[] }
export type WorkoutLogExercise = WorkoutExercise & {
  actualSets?: number
  actualReps?: number
  actualDistanceMi?: number
  actualDurationMin?: number
  isComplete?: boolean
  setLogs?: WorkoutSetLog[]
}
export type WorkoutSetLog = { id: string; setNumber: number; actualReps?: number; actualWeightLb?: number; completed: boolean; isExtra?: boolean }
export type WorkoutLog = {
  planId: string
  planName: string
  dayId: string
  title: string
  exercises: WorkoutLogExercise[]
  completedAt: string
  isComplete: boolean
}
export type TodoItem = { id: string; text: string }
export type DayLog = {
  meals: Meal[]
  water: number
  waterUnit?: 'oz'
  weight: number | null
  workoutDone: boolean
  workoutLogs: WorkoutLog[]
  workoutLogClears: Record<string, string>
  todoChecks: Record<string, boolean>
}
export type State = {
  goals: Macro
  schedule: string[]
  workoutPlans: WorkoutPlan[]
  activePlanIds: string[]
  activePlanId: string | null
  foodLibrary: FoodItem[]
  savedMeals: SavedMeal[]
  mealPlans: MealPlan[]
  mealPlanSchedules: MealPlanSchedule[]
  nutritionStarterSeeded?: boolean
  nutritionWeekendSeeded?: boolean
  workoutRoutineSeeded?: boolean
  todoItems: TodoItem[]
  days: Record<string, DayLog>
}
