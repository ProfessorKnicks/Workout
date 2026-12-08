import type { MealPlan, MealPlanSchedule, MealPlanSlot } from './leanTypes'

export function getScheduledMealPlan(schedules: MealPlanSchedule[] = [], plans: MealPlan[] = [], date: string): MealPlan | null {
  const weekday = new Date(`${date}T12:00:00`).getDay()
  const activeRules = schedules
    .filter(rule => rule.startDate <= date && date <= rule.endDate && rule.weekdays.includes(weekday))
    .sort((a, b) => (a.updatedAt ?? '').localeCompare(b.updatedAt ?? ''))
  const rule = activeRules[activeRules.length - 1]
  return rule ? plans.find(plan => plan.id === rule.planId) ?? null : null
}

export function getMealSlotsForDate(plan: MealPlan | null | undefined, date: string): MealPlanSlot[] {
  if (!plan) return []
  const weekday = new Date(`${date}T12:00:00`).getDay()
  return plan.slots
    .filter(slot => slot.weekday === undefined || slot.weekday === weekday)
    .sort((a, b) => (a.scheduledTime ?? (a.flexible ? '19:00' : '99:99')).localeCompare(b.scheduledTime ?? (b.flexible ? '19:00' : '99:99')))
}

export function formatScheduledTime(value?: string): string {
  if (!value) return 'Flexible'
  const [hour, minute] = value.split(':').map(Number)
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}
