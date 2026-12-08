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
    exercise.durationMin ? `${exercise.durationMin} min` : '',
  ].filter(Boolean)
  if (exercise.distanceMi && exercise.speedMph && !exercise.durationMin) {
    details.push(`~${Math.round(exercise.distanceMi / exercise.speedMph * 60)} min`)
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
