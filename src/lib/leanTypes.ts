export type Macro = { calories: number; protein: number; carbs: number; fat: number }
export type Meal = { id: string; name: string; time: string; items: string; done: boolean } & Macro
export type WorkoutExercise = {
  id: string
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
}
export type WorkoutLog = {
  planId: string
  planName: string
  dayId: string
  title: string
  exercises: WorkoutLogExercise[]
  completedAt: string
  isComplete: boolean
}
export type DayLog = {
  meals: Meal[]
  water: number
  weight: number | null
  workoutDone: boolean
  workoutLogs: WorkoutLog[]
  workoutLogClears: Record<string, string>
}
export type State = {
  goals: Macro
  schedule: string[]
  workoutPlans: WorkoutPlan[]
  activePlanIds: string[]
  activePlanId: string | null
  days: Record<string, DayLog>
}
