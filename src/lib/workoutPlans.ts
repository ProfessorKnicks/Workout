import type { WorkoutExercise, WorkoutPlan, WorkoutPlanDay } from './leanTypes'

export const defaultSchedule = [
  'Chest & shoulders · 1.5 mi run @ 7 mph',
  'Back & arms · 1.5 mi run @ 6.5 mph',
  'Soccer · evening',
  'Chest & back · 1.5 mi run @ 6.5 mph',
  'Arms & shoulders · 1 mi run @ 7 mph',
  'Recovery day',
  'Rest day',
]

const makeId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`

export function createPlanFromSchedule(schedule: string[], planId = 'my-weekly-plan'): WorkoutPlan {
  const days: WorkoutPlanDay[] = schedule.slice(0, 7).flatMap((entry, weekday) => {
    const [titlePart, ...details] = String(entry || '').split(' · ')
    const title = titlePart.trim()
    if (!title || /^(rest|recovery)/i.test(title)) return []
    const rest = details.join(' · ')
    const run = rest.match(/([\d.]+)\s*mi\s*run\s*@\s*([\d.]+)\s*mph/i)
    const exercise: WorkoutExercise | null = run
      ? { id: `legacy-${weekday}-run`, type: 'cardio', name: 'Run', distanceMi: Number(run[1]), speedMph: Number(run[2]) }
      : title.toLowerCase().includes('soccer')
        ? { id: `legacy-${weekday}-soccer`, type: 'cardio', name: 'Soccer', note: rest || undefined }
        : null
    return [{
      id: `legacy-day-${weekday}`,
      weekday,
      title,
      exercises: exercise ? [exercise] : [],
    }]
  })
  return { id: planId, name: 'My weekly plan', days }
}

export function scheduleForPlan(plan?: WorkoutPlan | null): string[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const day = plan?.days.find(item => item.weekday === weekday)
    if (!day) return 'Rest day'
    const cardio = day.exercises.filter(item => item.type === 'cardio').map(formatExercise)
    return [day.title || 'Workout', ...cardio].join(' · ')
  })
}

export function scheduleForPlans(plans: WorkoutPlan[]): string[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const sessions = plans.flatMap(plan => {
      const day = plan.days.find(item => item.weekday === weekday)
      if (!day) return []
      const cardio = day.exercises.filter(item => item.type === 'cardio').map(formatExercise)
      return [[day.title, ...cardio].filter(Boolean).join(' · ')]
    })
    return sessions.length ? sessions.join(' + ') : 'Rest day'
  })
}

export function formatExercise(exercise: WorkoutExercise): string {
  if (exercise.type === 'strength') {
    const work = [exercise.sets ? `${exercise.sets} sets` : '', exercise.reps ? `${exercise.reps} reps` : ''].filter(Boolean).join(' × ')
    return work ? `${exercise.name} · ${work}` : exercise.name
  }
  const details = [
    exercise.distanceMi ? `${exercise.distanceMi} mi` : '',
    exercise.speedMph ? `${exercise.speedMph} mph` : '',
    exercise.durationMin ? `${Math.floor(Math.round(exercise.durationMin * 60) / 60)}:${String(Math.round(exercise.durationMin * 60) % 60).padStart(2, '0')} min` : '',
  ].filter(Boolean)
  if (exercise.distanceMi && exercise.speedMph && !exercise.durationMin) {
    const seconds = Math.round(exercise.distanceMi / exercise.speedMph * 3600)
    details.push(`~${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} min`)
  }
  return [exercise.name, ...details].filter(Boolean).join(' · ')
}

export function createFourDayUpperPlan(): WorkoutPlan {
  return {
    id: makeId('plan'),
    name: '4 Day Upper',
    days: [
      { id: makeId('day'), weekday: 0, title: 'Upper A', exercises: [] },
      { id: makeId('day'), weekday: 1, title: 'Upper B', exercises: [] },
      { id: makeId('day'), weekday: 3, title: 'Upper C', exercises: [] },
      { id: makeId('day'), weekday: 4, title: 'Upper D', exercises: [] },
    ],
  }
}

export function createWeeklyRoutinePlan(): WorkoutPlan {
  const strengthDay = (id: string, weekday: number, title: string, exercises: [string, number, number][]): WorkoutPlanDay => ({
    id,
    weekday,
    title,
    exercises: exercises.map(([name, sets, reps], index) => ({ id: `${id}-exercise-${index + 1}`, type: 'strength', name, sets, reps: String(reps) })),
  })
  return {
    id: 'lean-weekly-routine',
    name: 'Weekly Workout Routine',
    days: [
      strengthDay('lean-routine-monday', 0, 'Chest & Shoulders', [
        ['DB Incline Press', 4, 8], ['Incline Machine', 3, 8], ['Cable High-to-Lows', 3, 10],
        ['Chest Press Machine', 3, 10], ['Pec Deck', 3, 12], ['DB Shoulder Press', 3, 12], ['Lateral Raises', 4, 12],
      ]),
      strengthDay('lean-routine-tuesday', 1, 'Back & Arms', [
        ['Lat Pushdowns', 3, 12], ['Lat Pulldowns', 3, 8], ['D-Handle Rows', 3, 8], ['Lat-Focused Row', 3, 12],
        ['Hammer Rope Curls', 3, 12], ['EZ Bar Curls', 3, 12], ['Tricep Pushdowns', 3, 12], ['Overhead Rope Extension', 3, 12],
      ]),
      { id: 'lean-routine-wednesday', weekday: 2, title: 'Rest / Soccer', exercises: [] },
      strengthDay('lean-routine-thursday', 3, 'Chest & Back', [
        ['Pull-Ups', 3, 8], ['T-Bar Row', 3, 8], ['Smith Machine Row', 3, 10], ['Rear Delt Flys', 3, 12],
        ['DB Incline Press', 3, 8], ['DB Flat Press', 3, 8], ['Pec Deck', 4, 12],
      ]),
      strengthDay('lean-routine-friday', 4, 'Shoulders & Arms', [
        ['Shoulder Press', 3, 10], ['Lateral Raises', 4, 12], ['Shoulder Press Machine', 4, 12], ['Rear Deltoid Machine', 3, 15],
        ['Tricep Pushdowns', 3, 12], ['Overhead Tricep Extension', 3, 12], ['Seated Incline Curls', 3, 12], ['Cable Rope Curls', 2, 12],
      ]),
    ],
  }
}

export function createBlankPlan(): WorkoutPlan {
  return { id: makeId('plan'), name: 'New plan', days: [] }
}

export function createWorkoutDay(weekday: number, number: number): WorkoutPlanDay {
  return { id: makeId('day'), weekday, title: `Workout ${number}`, exercises: [] }
}

export function createExercise(type: WorkoutExercise['type']): WorkoutExercise {
  return type === 'strength'
    ? { id: makeId('exercise'), type, name: '', sets: 3, reps: '8' }
    : { id: makeId('exercise'), type, name: 'Run', distanceMi: 1.5, speedMph: 6 }
}

export function migrateLegacyLogs(days: Record<string, unknown>, plans: WorkoutPlan[], activePlanId: string | null) {
  const active = plans.find(plan => plan.id === activePlanId) ?? plans[0]
  return Object.fromEntries(Object.entries(days).map(([date, raw]) => {
    const day = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
    if (Array.isArray(day.workoutLogs) || !day.workoutDone || !active) return [date, day]
    const dateObject = new Date(`${date}T12:00:00`)
    const weekday = (dateObject.getDay() + 6) % 7
    const planDay = active.days.find(item => item.weekday === weekday)
    if (!planDay?.exercises.length) return [date, { ...day, workoutLogs: [] }]
    return [date, {
      ...day,
      workoutLogs: [{
        planId: active.id,
        planName: active.name,
        dayId: planDay.id,
        title: planDay.title,
        exercises: planDay.exercises,
        completedAt: new Date(`${date}T12:00:00`).toISOString(),
        isComplete: true,
      }],
    }]
  }))
}
