import { useEffect, useMemo, useState } from 'react'
import { Activity, Apple, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, Dumbbell, Plus, Settings, Trash2, X } from 'lucide-react'
import type { DayLog, MealPlanSlot, State, WorkoutExercise, WorkoutLog, WorkoutLogExercise, WorkoutPlan, WorkoutPlanDay, WorkoutSetLog } from './lib/leanTypes'
import { createBlankPlan, createExercise, createFourDayUpperPlan, createWorkoutDay, formatExercise, scheduleForPlans } from './lib/workoutPlans'
import { formatScheduledTime, getMealSlotsForDate, getScheduledMealPlan } from './lib/mealPlanSchedules'
import './workout.css'

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const calendarWeekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
type ActualValues = Pick<WorkoutLogExercise, 'actualSets' | 'actualReps' | 'actualDistanceMi' | 'actualDurationMin'>
type ExerciseSelection = { planId: string; dayId: string; exerciseId: string }
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayLog = (state: State, key: string): DayLog => state.days[key] ? { ...state.days[key], workoutLogs: state.days[key].workoutLogs ?? [], workoutLogClears: state.days[key].workoutLogClears ?? {}, todoChecks: state.days[key].todoChecks ?? {} } : { meals: [], water: 0, waterUnit: 'oz', weight: null, workoutDone: false, workoutLogs: [], workoutLogClears: {}, todoChecks: {} }
const fmtCalendar = (value: number) => Number.isInteger(value) ? String(value) : value.toFixed(1)
const durationParts = (minutes?: number) => { const totalSeconds = Math.max(0, Math.round((minutes ?? 0) * 60)); return { minutes: Math.floor(totalSeconds / 60), seconds: totalSeconds % 60 } }
const durationLabel = (minutes?: number) => { if (minutes === undefined || minutes <= 0) return ''; const { minutes: wholeMinutes, seconds } = durationParts(minutes); return `${wholeMinutes}:${String(seconds).padStart(2, '0')} min` }
function slotTotals(slot: MealPlanSlot) {
  const servings = slot.servings || 1
  return slot.snapshot.foods.reduce((total, food) => ({
    calories: total.calories + food.calories * food.quantity * servings,
    protein: total.protein + food.protein * food.quantity * servings,
    carbs: total.carbs + food.carbs * food.quantity * servings,
    fat: total.fat + food.fat * food.quantity * servings,
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 })
}

function recommendedActual(exercise: WorkoutExercise): ActualValues {
  if (exercise.type === 'strength') {
    const reps = exercise.reps?.match(/\d+(?:\.\d+)?/)?.[0]
    return { actualSets: Math.max(1, Math.min(5, Math.round(exercise.sets ?? 3))), actualReps: reps ? Number(reps) : undefined }
  }
  return { actualDistanceMi: exercise.distanceMi, actualDurationMin: exercise.durationMin ?? (exercise.distanceMi && exercise.speedMph ? Math.round(exercise.distanceMi / exercise.speedMph * 60) : undefined) }
}

function canLogActual(exercise: WorkoutExercise, actual: ActualValues) {
  return exercise.type === 'strength'
    ? actual.actualSets !== undefined && actual.actualSets >= 1 && actual.actualSets <= 5 && actual.actualReps !== undefined && actual.actualReps >= 1
    : actual.actualDistanceMi !== undefined && actual.actualDistanceMi > 0 && actual.actualDurationMin !== undefined && actual.actualDurationMin > 0
}

function formatCompletedExercise(exercise: WorkoutLogExercise) {
  if (exercise.type === 'strength') {
    const sets = exercise.actualSets ?? exercise.sets
    const reps = exercise.actualReps ?? exercise.reps
    return [exercise.name, sets ? `${sets} sets` : '', reps ? `${reps} reps` : ''].filter(Boolean).join(' · ')
  }
  return [exercise.name, exercise.actualDistanceMi ?? exercise.distanceMi ? `${exercise.actualDistanceMi ?? exercise.distanceMi} mi` : '', durationLabel(exercise.actualDurationMin ?? exercise.durationMin)].filter(Boolean).join(' · ')
}

function DurationFields({ label, value, onChange }: { label: string; value?: number; onChange: (minutes?: number) => void }) {
  const parts = durationParts(value)
  const update = (minutes: number, seconds: number) => onChange(minutes === 0 && seconds === 0 ? undefined : Math.min(1440, minutes + seconds / 60))
  return <fieldset className="duration-fields"><legend>{label}</legend><label>Min<input aria-label={`${label} minutes`} type="number" min="0" max="1440" step="1" inputMode="numeric" value={parts.minutes || ''} placeholder="0" onChange={event => update(event.target.value === '' ? 0 : Math.min(1440, Number(event.target.value)), parts.seconds)}/></label><span>:</span><label>Sec<input aria-label={`${label} seconds`} type="number" min="0" max="59" step="1" inputMode="numeric" value={parts.seconds || ''} placeholder="00" onChange={event => update(parts.minutes, event.target.value === '' ? 0 : Math.min(59, Number(event.target.value)))}/></label></fieldset>
}

function saveExerciseCheck(setState: Props['setState'], date: string, activePlans: WorkoutPlan[], weekday: number, plan: WorkoutPlan, planDay: WorkoutPlanDay, exercise: WorkoutExercise, actual: ActualValues) {
  setState(previous => {
    const current = dayLog(previous, date)
    const prior = current.workoutLogs.find(item => item.planId === plan.id && item.dayId === planDay.id)
    const selected = new Map((prior?.exercises ?? []).map(item => [item.id, item]))
    if (selected.has(exercise.id)) selected.delete(exercise.id)
    else selected.set(exercise.id, { ...exercise, ...actual })
    const exercises = [...selected.values()]
    const workoutLogs: WorkoutLog[] = current.workoutLogs.filter(item => item.planId !== plan.id || item.dayId !== planDay.id)
    const completedAt = new Date().toISOString()
    const clearKey = `${plan.id}:${planDay.id}`
    const workoutLogClears = { ...current.workoutLogClears }
    if (exercises.length) {
      delete workoutLogClears[clearKey]
      workoutLogs.push({ planId: plan.id, planName: plan.name, dayId: planDay.id, title: planDay.title, exercises, completedAt, isComplete: planDay.exercises.length > 0 && planDay.exercises.every(item => selected.has(item.id)) })
    } else workoutLogClears[clearKey] = completedAt
    const scheduled = activePlans.flatMap(selectedPlan => selectedPlan.days.filter(day => day.weekday === weekday && day.exercises.length > 0).map(day => ({ plan: selectedPlan, day })))
    const workoutDone = scheduled.length > 0 && scheduled.every(item => workoutLogs.some(entry => entry.planId === item.plan.id && entry.dayId === item.day.id && entry.isComplete))
    return { ...previous, days: { ...previous.days, [date]: { ...current, workoutLogs, workoutLogClears, workoutDone } } }
  })
}

function saveActualEdit(setState: Props['setState'], date: string, plan: WorkoutPlan, day: WorkoutPlanDay, exercise: WorkoutExercise, actual: ActualValues) {
  setState(previous => {
    const current = dayLog(previous, date)
    if (!current.workoutLogs.some(log => log.planId === plan.id && log.dayId === day.id && log.exercises.some(item => item.id === exercise.id))) return previous
    const workoutLogs = current.workoutLogs.map(log => log.planId === plan.id && log.dayId === day.id ? { ...log, completedAt: new Date().toISOString(), exercises: log.exercises.map(item => item.id === exercise.id ? { ...item, ...actual } : item) } : log)
    return { ...previous, days: { ...previous.days, [date]: { ...current, workoutLogs } } }
  })
}

type Props = { view: 'calendar' | 'plans'; state: State; setState: React.Dispatch<React.SetStateAction<State>>; date: string; setDate: (value: string) => void; mode: 'week' | 'month'; setMode: (value: 'week' | 'month') => void; cursor: Date; setCursor: (value: Date) => void }

export function WorkoutPlanner({ view, state, setState, date, setDate, mode, setMode, cursor, setCursor }: Props) {
  const [workoutMode, setWorkoutMode] = useState<'daily' | 'builder'>('daily')
  const [selectedExercise, setSelectedExercise] = useState<{ planId: string; dayId: string; exerciseId: string } | null>(null)
  const [editing, setEditing] = useState(false)
  const [checklistOpen, setChecklistOpen] = useState(false)
  const plans = state.workoutPlans ?? []
  const active = plans.find(plan => plan.id === state.activePlanId) ?? null
  const activePlanIds = state.activePlanIds ?? (active ? [active.id] : [])
  const activePlans = plans.filter(plan => activePlanIds.includes(plan.id))
  const entries = useMemo(() => {
    const base = mode === 'week' ? new Date(cursor) : new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    base.setDate(base.getDate() - base.getDay())
    const count = mode === 'week' ? 7 : 42
    return Array.from({ length: count }, (_, index) => { const value = new Date(base); value.setDate(base.getDate() + index); return value })
  }, [cursor, mode])

  const savePlans = (next: WorkoutPlan[], activeId = state.activePlanId, selectedIds = activePlanIds) => {
    const nextIds = selectedIds.filter(id => next.some(plan => plan.id === id))
    const editId = activeId && next.some(plan => plan.id === activeId) ? activeId : (activeId === null ? null : nextIds[0] ?? next[0]?.id ?? null)
    setState(previous => ({ ...previous, workoutPlans: next, activePlanIds: nextIds, activePlanId: editId, schedule: scheduleForPlans(next.filter(plan => nextIds.includes(plan.id))) }))
  }
  const updatePlan = (update: (plan: WorkoutPlan) => WorkoutPlan) => { if (active) savePlans(plans.map(plan => plan.id === active.id ? update(plan) : plan)) }
  const changeDay = (dayId: string, update: (day: WorkoutPlanDay) => WorkoutPlanDay) => updatePlan(plan => ({ ...plan, days: plan.days.map(day => day.id === dayId ? update(day) : day) }))
  const changeExercise = (dayId: string, exerciseId: string, update: (exercise: WorkoutExercise) => WorkoutExercise) => updatePlan(plan => {
    const sourceDay = plan.days.find(day => day.id === dayId)
    const source = sourceDay?.exercises.find(item => item.id === exerciseId)
    if (!sourceDay || !source) return plan
    const routineId = source.routineId
    return { ...plan, days: plan.days.map(day => ({ ...day, exercises: day.exercises.map(exercise => exercise.id === exerciseId || (routineId && exercise.routineId === routineId) ? update(exercise) : exercise) })) }
  })
  const assignExerciseDay = (dayId: string, exerciseId: string, weekday: number, checked: boolean) => updatePlan(plan => {
    const sourceDay = plan.days.find(day => day.id === dayId)
    const source = sourceDay?.exercises.find(item => item.id === exerciseId)
    if (!sourceDay || !source) return plan
    const routineId = source.routineId ?? source.id
    const days = plan.days.map(day => ({ ...day, exercises: day.id === sourceDay.id ? day.exercises.map(item => item.id === source.id ? { ...item, routineId } : item) : day.exercises }))
    let target = days.find(day => day.weekday === weekday)
    if (!target && checked) {
      target = createWorkoutDay(weekday, days.length + 1)
      days.push(target)
    }
    if (!target) return plan
    if (target.id === sourceDay.id) return checked ? { ...plan, days } : { ...plan, days: days.map(day => day.id === sourceDay.id ? { ...day, exercises: day.exercises.filter(item => item.id !== source.id) } : day) }
    return { ...plan, days: days.map(day => day.id !== target!.id ? day : { ...day, exercises: checked ? day.exercises.some(item => (item.routineId ?? item.id) === routineId) ? day.exercises : [...day.exercises, { ...source, id: crypto.randomUUID(), routineId }] : day.exercises.filter(item => (item.routineId ?? item.id) !== routineId) }) }
  })
  const moveExercise = (dayId: string, index: number, offset: number) => changeDay(dayId, day => { const target = index + offset; if (target < 0 || target >= day.exercises.length) return day; const exercises = [...day.exercises]; [exercises[index], exercises[target]] = [exercises[target], exercises[index]]; return { ...day, exercises } })
  const addPlan = (plan: WorkoutPlan) => savePlans([...plans, plan], plan.id, [...activePlanIds, plan.id])
  const removePlan = () => {
    if (!active || !window.confirm(`Remove “${active.name}” from your plans? Past checked exercises stay in your history.`)) return
    const rest = plans.filter(plan => plan.id !== active.id)
    savePlans(rest, rest[0]?.id ?? null, activePlanIds.filter(id => id !== active.id))
  }
  const heading = mode === 'week' ? `Week of ${cursor.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const selectedWeekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
  const selectedMealPlan = getScheduledMealPlan(state.mealPlanSchedules, state.mealPlans, date)
  const selectedMealSlots = getMealSlotsForDate(selectedMealPlan, date)
  const selectedWorkoutSessions = activePlans.flatMap(plan => plan.days.filter(day => day.weekday === selectedWeekday && day.exercises.length > 0).map(day => ({ plan, day })))

  return <>
    {view === 'calendar' ? <>
    <header className="page-head"><p className="eyebrow">YOUR CALENDAR</p><h1>Movement & meals, together.</h1><p className="subhead">See workouts and scheduled meals for each day, in time order.</p></header>
    <section className="card planner-calendar">
      <div className="planner-cal-head"><div><p className="eyebrow">YOUR CALENDAR</p><h2>{heading}</h2></div><div className="planner-cal-controls"><div className="segmented"><button className={mode === 'week' ? 'selected' : ''} onClick={() => setMode('week')}>Week</button><button className={mode === 'month' ? 'selected' : ''} onClick={() => setMode('month')}>Month</button></div><button className="icon-button" aria-label="Previous" onClick={() => { const next = new Date(cursor); next.setDate(next.getDate() - (mode === 'week' ? 7 : 30)); setCursor(next) }}><ArrowLeft size={16}/></button><button className="icon-button" aria-label="Next" onClick={() => { const next = new Date(cursor); next.setDate(next.getDate() + (mode === 'week' ? 7 : 30)); setCursor(next) }}><ArrowRight size={16}/></button><button className="secondary-button" onClick={() => { setCursor(new Date()); setDate(dateKey(new Date())) }}>Today</button></div></div>
      <div className={`calendar-grid ${mode === 'month' ? 'month-grid' : ''}`}>{calendarWeekdays.map(day => <div className="weekday-head" key={day}>{day.slice(0, 3).toUpperCase()}</div>)}{entries.map(value => { const key = dateKey(value), index = (value.getDay() + 6) % 7, logs = dayLog(state, key).workoutLogs, workoutEvents = activePlans.flatMap(plan => plan.days.filter(day => day.weekday === index).map(day => ({ plan, day, saved: logs.some(log => log.planId === plan.id && log.dayId === day.id && log.isComplete) }))), mealPlan = getScheduledMealPlan(state.mealPlanSchedules, state.mealPlans, key), mealEvents = getMealSlotsForDate(mealPlan, key), visibleMeals = mode === 'week' ? mealEvents : mealEvents.slice(0, 1); return <button key={key} onClick={() => setDate(key)} className={`calendar-day ${date === key ? 'selected' : ''} ${mode === 'month' && value.getMonth() !== cursor.getMonth() ? 'muted' : ''}`}><span className="calendar-day-number">{value.getDate()}</span>{workoutEvents.map(({ plan, day, saved }) => <span className="day-event" key={`${plan.id}-${day.id}`}><i className={saved ? 'event-check' : ''}>{saved ? <Check size={10}/> : <Dumbbell size={10}/>}</i><span>{plan.name} · {day.title}</span></span>)}{visibleMeals.map(slot => <span className="day-event calendar-meal-event" key={`${mealPlan?.id}-${slot.id}`}><i><Apple size={10}/></i><span>{slot.flexible ? 'Flexible' : formatScheduledTime(slot.scheduledTime)} · {slot.snapshot.name}</span></span>)}{mode === 'month' && mealEvents.length > 1 && <span className="calendar-more-meals">+{mealEvents.length - 1} meals</span>}</button> })}</div>
      <p className="planner-calendar-note"><span><i/>{activePlans.length ? `${activePlans.length} workout plans` : 'No active workout plans'}{state.mealPlanSchedules.length ? ` · ${state.mealPlanSchedules.length} food schedules` : ''}</span><span>Tap a day to review its agenda</span></p>
    </section>
    <section className="card calendar-agenda"><div className="calendar-agenda-head"><div><p className="eyebrow">DAY AGENDA</p><h2>{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h2></div>{selectedMealPlan && <span className="calendar-plan-chip">{selectedMealPlan.name}</span>}</div>{selectedMealSlots.length > 0 && <div className="calendar-agenda-meals"><h3>Meals</h3>{selectedMealSlots.map(slot => { const totals = slotTotals(slot); return <div className="calendar-agenda-row food-agenda-row" key={slot.id}><span className="agenda-time">{slot.flexible ? 'Flexible' : formatScheduledTime(slot.scheduledTime)}</span><Apple size={15}/><span className="agenda-item-copy"><b>{slot.snapshot.name}</b><small>{slot.category}{slot.flexible ? ` · suggested ${slot.calorieAllowance?.min ?? 800}–${slot.calorieAllowance?.max ?? 900} kcal` : ` · ${fmtCalendar(totals.calories)} kcal · P ${fmtCalendar(totals.protein)}g · C ${fmtCalendar(totals.carbs)}g · F ${fmtCalendar(totals.fat)}g`}</small></span></div> })}</div>}{selectedWorkoutSessions.length > 0 && <div className="calendar-agenda-workouts"><h3>Workouts</h3>{selectedWorkoutSessions.map(({ plan, day }) => <div className="calendar-agenda-row" key={`${plan.id}-${day.id}`}><span className="agenda-time">Planned</span><Dumbbell size={15}/><span className="agenda-item-copy"><b>{day.title}</b><small>{plan.name} · {day.exercises.length} exercises</small></span></div>)}</div>}{!selectedMealSlots.length && !selectedWorkoutSessions.length && <div className="food-mini-empty">Nothing scheduled for this day.</div>}</section>
    <section className="card checklist-launch-card"><div><p className="eyebrow">DAILY CHECKLIST</p><h2>Ready to move?</h2><p>Open your checklist for {date} to see every workout from your included plans.</p></div><button className="primary-button" onClick={() => setChecklistOpen(true)}><Check size={16}/>Open exercise checklist</button></section>
    </> : <>
    <header className="page-head workout-section-head"><p className="eyebrow">YOUR MOVEMENT</p><h1>{workoutMode === 'daily' ? 'Today’s workout.' : 'Build a rhythm that fits.'}</h1><p className="subhead">{workoutMode === 'daily' ? 'Log your sets and track today’s progress.' : 'Shape your planned routine and organize each session.'}</p></header>
    <div className="workout-section-tabs" role="tablist" aria-label="Workout section"><button role="tab" aria-selected={workoutMode === 'daily'} className={workoutMode === 'daily' ? 'selected' : ''} onClick={() => { setWorkoutMode('daily'); setSelectedExercise(null) }}><Check size={15}/>Daily Workout</button><button role="tab" aria-selected={workoutMode === 'builder'} className={workoutMode === 'builder' ? 'selected' : ''} onClick={() => { setWorkoutMode('builder'); setSelectedExercise(null) }}><Settings size={15}/>Workout Builder</button></div>
    {workoutMode === 'daily' && (selectedExercise ? <ExerciseLoggingPage state={state} setState={setState} date={date} selection={selectedExercise} onBack={() => setSelectedExercise(null)}/> : <DailyWorkout state={state} date={date} onOpenExercise={setSelectedExercise} onFinish={() => finishWorkout(setState, date, activePlans)} onBuilder={() => setWorkoutMode('builder')}/>)}
    {workoutMode === 'builder' && <section className="card plan-editor">
      <div className="plan-editor-head"><div><p className="eyebrow">PLAN LIBRARY</p><h2>Workout plans</h2></div><button className="secondary-button" onClick={() => setEditing(value => !value)}><Settings size={15}/>{editing ? 'Finish editing' : 'Edit plan'}</button></div>
      <div className="plan-picker-row"><label className="plan-select"><span>Workout plan</span><span className="select-wrap"><select value={active?.id ?? ''} onChange={event => { savePlans(plans, event.target.value || null); setEditing(false) }}><option value="">No plan selected</option>{plans.map(plan => <option value={plan.id} key={plan.id}>{plan.name}</option>)}</select><ChevronDown size={15}/></span></label>{active && <button className="secondary-button plan-remove-button" onClick={removePlan}><Trash2 size={15}/>Remove plan</button>}<button className="secondary-button" onClick={() => { addPlan(createFourDayUpperPlan()); setEditing(false) }}><Plus size={15}/>4 Day Upper</button><button className="secondary-button" onClick={() => { addPlan(createBlankPlan()); setEditing(false) }}><Plus size={15}/>Blank plan</button></div>
      {plans.length > 0 && <div className="plan-active-toggle"><b>Plans included in your calendar</b><div>{plans.map(plan => <label key={plan.id}><input type="checkbox" checked={activePlanIds.includes(plan.id)} onChange={() => savePlans(plans, active?.id ?? plan.id, activePlanIds.includes(plan.id) ? activePlanIds.filter(id => id !== plan.id) : [...activePlanIds, plan.id])}/><span>{plan.name}</span></label>)}</div><small>Include multiple plans; sessions on the same weekday appear together.</small></div>}
      {active && editing && <>
        <label className="plan-name-field">Plan name<input value={active.name} maxLength={48} onChange={event => updatePlan(plan => ({ ...plan, name: event.target.value }))}/></label>
        <div className="plan-days">{active.days.map((workout, dayIndex) => <article className="workout-day-editor" key={workout.id}>
          <div className="workout-day-head"><div><p className="eyebrow">SESSION {String(dayIndex + 1).padStart(2, '0')}</p><input aria-label="Workout title" className="workout-title-input" value={workout.title} maxLength={48} onChange={event => changeDay(workout.id, day => ({ ...day, title: event.target.value }))}/></div><button className="icon-button danger-button" aria-label="Remove workout day" onClick={() => updatePlan(plan => ({ ...plan, days: plan.days.filter(day => day.id !== workout.id) }))}><Trash2 size={16}/></button></div>
          <label className="weekday-select">Day of week<select value={workout.weekday} onChange={event => changeDay(workout.id, day => ({ ...day, weekday: Number(event.target.value) }))}>{weekdays.map((name, index) => <option value={index} key={name}>{name}</option>)}</select></label>
          {workout.exercises.length > 0 && <div className="exercise-edit-list">{workout.exercises.map((exercise, exerciseIndex) => <ExerciseEditor key={exercise.id} exercise={exercise} onChange={next => changeExercise(workout.id, exercise.id, () => next)} onMoveUp={() => moveExercise(workout.id, exerciseIndex, -1)} onMoveDown={() => moveExercise(workout.id, exerciseIndex, 1)} canMoveUp={exerciseIndex > 0} canMoveDown={exerciseIndex < workout.exercises.length - 1} assignedDays={active.days.filter(day => day.exercises.some(item => (item.routineId ?? item.id) === (exercise.routineId ?? exercise.id))).map(day => day.weekday)} onToggleDay={(weekday, checked) => assignExerciseDay(workout.id, exercise.id, weekday, checked)} onRemove={() => changeDay(workout.id, day => ({ ...day, exercises: day.exercises.filter(item => item.id !== exercise.id) }))}/>)}</div>}
          <div className="exercise-add-actions"><button onClick={() => changeDay(workout.id, day => ({ ...day, exercises: [...day.exercises, createExercise('strength')] }))}><Plus size={14}/>Strength</button><button onClick={() => changeDay(workout.id, day => ({ ...day, exercises: [...day.exercises, createExercise('cardio')] }))}><Plus size={14}/>Cardio</button></div>
        </article>)}</div>
        <div className="plan-editor-footer"><button className="secondary-button" onClick={() => updatePlan(plan => ({ ...plan, days: [...plan.days, createWorkoutDay(plan.days.length % 7, plan.days.length + 1)] }))}><Plus size={15}/>Add workout day</button></div>
      </>}
      {active && !editing && <div className="plan-days plan-days-readonly">{active.days.length ? active.days.map((workout, dayIndex) => <article className="workout-day-editor workout-day-summary" key={workout.id}><div className="workout-day-head"><div><p className="eyebrow">SESSION {String(dayIndex + 1).padStart(2, '0')} · {weekdays[workout.weekday]}</p><h3>{workout.title}</h3></div></div>{workout.exercises.length ? <ul className="workout-summary-exercises">{workout.exercises.map(exercise => <li key={exercise.id}><span className="exercise-type-chip">{exercise.type === 'strength' ? <Dumbbell size={13}/> : <Activity size={13}/>} {exercise.type === 'strength' ? 'Strength' : 'Cardio'}</span><span><b>{exercise.name || 'Unnamed exercise'}</b><small>{formatExercise(exercise)}</small></span></li>)}</ul> : <p className="checklist-empty-note">{workout.title.toLowerCase().includes('soccer') ? 'Rest day. Soccer in the evening; add a gym session only if you choose to.' : 'No exercises added to this session yet.'}</p>}</article>) : <div className="planner-empty"><Dumbbell size={20}/><b>No workout days yet</b><span>Select Edit plan to add days and exercises.</span></div>}</div>}
      {!active && <div className="planner-empty"><Dumbbell size={20}/><b>No plan selected</b><span>Add a 4 day upper or blank plan to start building your week.</span></div>}
    </section>}
    </>}
    {checklistOpen && view === 'calendar' && <WorkoutChecklistDialog state={state} setState={setState} date={date} onClose={() => setChecklistOpen(false)}/>}
  </>
}

function plannedSets(exercise: WorkoutExercise): WorkoutSetLog[] {
  const count = Math.max(1, Math.min(20, Math.round(exercise.sets ?? 3)))
  return Array.from({ length: count }, (_, index) => ({ id: `${exercise.id}-set-${index + 1}`, setNumber: index + 1, completed: false, isExtra: false }))
}

function findExerciseLog(state: State, date: string, planId: string, dayId: string, exerciseId: string) {
  return dayLog(state, date).workoutLogs.find(log => log.planId === planId && log.dayId === dayId)?.exercises.find(item => item.id === exerciseId)
}

function exerciseIsComplete(exercise: WorkoutExercise, entry: WorkoutLogExercise | undefined, sessionComplete = false) {
  if (entry?.isComplete) return true
  if (exercise.type === 'strength' && entry?.setLogs?.length) { const planned = entry.setLogs.filter(set => !set.isExtra); return planned.length > 0 && planned.every(set => set.completed) }
  if (exercise.type === 'cardio' && entry?.isComplete) return true
  return sessionComplete && !entry?.setLogs?.length
}

function writeExerciseLog(setState: Props['setState'], date: string, plan: WorkoutPlan, day: WorkoutPlanDay, exercise: WorkoutExercise, patch: Partial<WorkoutLogExercise>) {
  setState(previous => {
    const current = dayLog(previous, date)
    const prior = current.workoutLogs.find(log => log.planId === plan.id && log.dayId === day.id)
    const previousExercise = prior?.exercises.find(item => item.id === exercise.id)
    const updatedExercise = { ...exercise, ...previousExercise, ...patch, id: exercise.id, type: exercise.type } as WorkoutLogExercise
    const exercises = [...(prior?.exercises.filter(item => item.id !== exercise.id) ?? []), updatedExercise]
    const isComplete = day.exercises.length > 0 && day.exercises.every(item => {
      const logged = item.id === exercise.id ? updatedExercise : prior?.exercises.find(saved => saved.id === item.id)
      return exerciseIsComplete(item, logged)
    })
    const workoutLogs = current.workoutLogs.filter(log => log.planId !== plan.id || log.dayId !== day.id)
    workoutLogs.push({ planId: plan.id, planName: plan.name, dayId: day.id, title: day.title, exercises, completedAt: new Date().toISOString(), isComplete })
    const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
    const scheduled = previous.workoutPlans.filter(item => previous.activePlanIds.includes(item.id)).flatMap(item => item.days.filter(itemDay => itemDay.weekday === weekday && itemDay.exercises.length > 0).map(itemDay => ({ plan: item, day: itemDay })))
    const workoutDone = scheduled.length > 0 && scheduled.every(({ plan: plannedPlan, day: plannedDay }) => workoutLogs.some(log => log.planId === plannedPlan.id && log.dayId === plannedDay.id && log.isComplete))
    return { ...previous, days: { ...previous.days, [date]: { ...current, workoutLogs, workoutDone } } }
  })
}

function finishWorkout(setState: Props['setState'], date: string, plans: WorkoutPlan[]) {
  const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
  const sessions = plans.flatMap(plan => plan.days.filter(day => day.weekday === weekday && day.exercises.length > 0).map(day => ({ plan, day })))
  setState(previous => {
    const current = dayLog(previous, date)
    const logs = [...current.workoutLogs]
    sessions.forEach(({ plan, day }) => {
      const index = logs.findIndex(log => log.planId === plan.id && log.dayId === day.id)
      const existing = index >= 0 ? logs[index] : undefined
      const completed: WorkoutLog = { planId: plan.id, planName: plan.name, dayId: day.id, title: day.title, exercises: existing?.exercises ?? [], completedAt: new Date().toISOString(), isComplete: true }
      if (index >= 0) logs[index] = completed
      else logs.push(completed)
    })
    return { ...previous, days: { ...previous.days, [date]: { ...current, workoutLogs: logs, workoutDone: sessions.length > 0 } } }
  })
}

function DailyWorkout({ state, date, onOpenExercise, onFinish, onBuilder }: { state: State; date: string; onOpenExercise: (selection: ExerciseSelection) => void; onFinish: () => void; onBuilder: () => void }) {
  const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
  const sessions = state.workoutPlans.filter(plan => state.activePlanIds.includes(plan.id)).flatMap(plan => plan.days.filter(day => day.weekday === weekday && day.exercises.length > 0).map(day => ({ plan, day })))
  const logs = dayLog(state, date).workoutLogs
  const exercises = sessions.flatMap(({ plan, day }) => day.exercises.map(exercise => ({ plan, day, exercise })))
  const completed = exercises.filter(({ plan, day, exercise }) => exerciseIsComplete(exercise, logs.find(log => log.planId === plan.id && log.dayId === day.id)?.exercises.find(item => item.id === exercise.id), logs.find(log => log.planId === plan.id && log.dayId === day.id)?.isComplete)).length
  const isComplete = sessions.length > 0 && sessions.every(({ plan, day }) => logs.some(log => log.planId === plan.id && log.dayId === day.id && log.isComplete))
  return <>
    <section className="card daily-workout-overview"><div className="daily-workout-top"><div><p className="eyebrow">{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()}</p><h2>{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</h2></div>{sessions.length > 0 && <div className={`workout-status-pill ${isComplete ? 'completed' : completed ? 'in-progress' : ''}`}>{isComplete ? 'Completed' : completed ? 'In progress' : 'Not started'}</div>}</div>
      {sessions.length === 0 ? <div className="daily-workout-empty"><span className="soft-icon"><Dumbbell size={20}/></span><b>No workout scheduled today</b><p>Rest, recovery, and unscheduled days are part of the plan too.</p><button className="secondary-button" onClick={onBuilder}><Settings size={15}/>Open Workout Builder</button></div> : <>
        <div className="workout-progress-summary"><div><b>{completed} / {exercises.length}</b><span>exercises completed</span></div><div className="workout-progress-track"><i style={{ width: `${exercises.length ? completed / exercises.length * 100 : 0}%` }}/></div></div>
        <div className="daily-workout-sessions">{sessions.map(({ plan, day }) => { const sessionLog = logs.find(log => log.planId === plan.id && log.dayId === day.id); return <section className="daily-workout-session" key={`${plan.id}-${day.id}`}><div className="daily-workout-session-title"><div><small>{plan.name}</small><h3>{day.title}</h3></div><span>{day.exercises.filter(exercise => exerciseIsComplete(exercise, sessionLog?.exercises.find(item => item.id === exercise.id), sessionLog?.isComplete)).length}/{day.exercises.length}</span></div><div className="daily-exercise-list">{day.exercises.map(exercise => { const entry = sessionLog?.exercises.find(item => item.id === exercise.id), done = exerciseIsComplete(exercise, entry, sessionLog?.isComplete), completedSets = entry?.setLogs?.filter(set => set.completed).length ?? (done ? entry?.actualSets ?? exercise.sets ?? 0 : 0), setGoal = exercise.sets ?? 0; return <button type="button" key={exercise.id} className={`daily-exercise-card ${done ? 'complete' : completedSets ? 'in-progress' : ''}`} onClick={() => onOpenExercise({ planId: plan.id, dayId: day.id, exerciseId: exercise.id })}><span className="daily-exercise-copy"><b>{exercise.name || 'Unnamed exercise'}</b><small>Recommended: {formatExercise(exercise)}</small>{exercise.type === 'strength' && <small className="daily-exercise-progress">{completedSets} / {setGoal} sets completed</small>}</span><span className={`workout-status-pill ${done ? 'completed' : completedSets ? 'in-progress' : ''}`}>{done ? 'Completed' : completedSets ? 'In progress' : 'Not started'}</span><ArrowRight size={16}/></button> })}</div></section> })}</div>
        <button className={`primary-button finish-workout-button ${isComplete ? 'workout-finished' : ''}`} onClick={onFinish} disabled={isComplete}>{isComplete ? <><Check size={16}/>Workout completed</> : <><Check size={16}/>Finish workout</>}</button><p className="workout-save-note">Set changes save automatically. You can finish with fewer sets than planned.</p>
      </>}
    </section>
  </>
}

function ExerciseLoggingPage({ state, setState, date, selection, onBack }: { state: State; setState: Props['setState']; date: string; selection: ExerciseSelection; onBack: () => void }) {
  const plan = state.workoutPlans.find(item => item.id === selection.planId)
  const day = plan?.days.find(item => item.id === selection.dayId)
  const exercise = day?.exercises.find(item => item.id === selection.exerciseId)
  if (!plan || !day || !exercise) return <section className="card daily-workout-overview"><button className="profile-back" onClick={onBack}><ArrowLeft size={16}/>Daily Workout</button><div className="daily-workout-empty"><b>This exercise is no longer in the planned routine.</b><p>Its saved workout history is still preserved.</p></div></section>
  const entry = findExerciseLog(state, date, plan.id, day.id, exercise.id)
  const sets = exercise.type === 'strength' ? entry?.setLogs ?? plannedSets(exercise) : []
  const done = exerciseIsComplete(exercise, entry, dayLog(state, date).workoutLogs.find(log => log.planId === plan.id && log.dayId === day.id)?.isComplete)
  const updateSets = (nextSets: WorkoutSetLog[], completedOverride?: boolean) => { const requiredSets = nextSets.filter(set => !set.isExtra); return writeExerciseLog(setState, date, plan, day, exercise, { setLogs: nextSets.map((set, index) => ({ ...set, setNumber: index + 1 })), actualSets: nextSets.filter(set => set.completed).length, actualReps: nextSets.find(set => set.completed)?.actualReps, isComplete: completedOverride ?? (requiredSets.length > 0 && requiredSets.every(set => set.completed)) }) }
  const updateCardio = (patch: Partial<WorkoutLogExercise>) => writeExerciseLog(setState, date, plan, day, exercise, patch)
  return <section className="card exercise-logging-page"><button className="profile-back" onClick={onBack}><ArrowLeft size={16}/>Daily Workout</button><header className="exercise-log-head"><div><p className="eyebrow">{day.title} · {weekdays[day.weekday]}</p><h2>{exercise.name}</h2><p>Recommended: {formatExercise(exercise)}</p></div><span className={`workout-status-pill ${done ? 'completed' : entry?.setLogs?.some(set => set.completed) ? 'in-progress' : ''}`}>{done ? 'Completed' : entry?.setLogs?.some(set => set.completed) ? 'In progress' : 'Not started'}</span></header>
    {exercise.type === 'strength' ? <div className="actual-set-list">{sets.map((set, index) => <article className={`actual-set-card ${set.completed ? 'complete' : ''}`} key={set.id}><div className="actual-set-title"><b>Set {index + 1}</b><button type="button" className="delete-meal" aria-label={`Remove set ${index + 1}`} onClick={() => updateSets(sets.filter((_, setIndex) => setIndex !== index))}><X size={15}/></button></div><div className="actual-set-inputs"><label>Reps<input type="number" min="1" max="999" step="1" inputMode="numeric" placeholder="Reps" value={set.actualReps ?? ''} onChange={event => { const value = event.target.value === '' ? undefined : Math.min(999, Math.max(1, Number(event.target.value))); updateSets(sets.map((item, setIndex) => setIndex === index ? { ...item, actualReps: value } : item)) }}/></label><label>Weight (lb)<input type="number" min="0" max="2000" step="0.1" inputMode="decimal" placeholder="0" value={set.actualWeightLb ?? ''} onChange={event => { const value = event.target.value === '' ? undefined : Math.min(2000, Math.max(0, Number(event.target.value))); updateSets(sets.map((item, setIndex) => setIndex === index ? { ...item, actualWeightLb: value } : item)) }}/></label></div><button type="button" className={`set-complete-button ${set.completed ? 'completed' : ''}`} onClick={() => updateSets(sets.map((item, setIndex) => setIndex === index ? { ...item, completed: !item.completed } : item))}>{set.completed ? <><Check size={15}/>Set completed</> : 'Complete set'}</button></article>)}</div> : <div className="cardio-log-inputs"><label>Actual distance (mi)<input type="number" min="0.01" max="500" step="0.01" value={entry?.actualDistanceMi ?? ''} placeholder={exercise.distanceMi?.toString() ?? 'Miles'} onChange={event => updateCardio({ actualDistanceMi: event.target.value === '' ? undefined : Math.max(0.01, Number(event.target.value)) })}/></label><DurationFields label="Actual time" value={entry?.actualDurationMin ?? exercise.durationMin} onChange={actualDurationMin => updateCardio({ actualDurationMin })}/><button type="button" className={`set-complete-button ${done ? 'completed' : ''}`} onClick={() => updateCardio({ isComplete: !done })}>{done ? <><Check size={15}/>Cardio completed</> : 'Complete cardio'}</button></div>}
    {exercise.type === 'strength' && <div className="exercise-log-actions"><button type="button" className="secondary-button add-set-button" onClick={() => updateSets([...sets, { id: `${exercise.id}-set-${crypto.randomUUID()}`, setNumber: sets.length + 1, completed: false, isExtra: true }])}><Plus size={15}/>Add set</button><button type="button" className={`primary-button ${done ? 'workout-finished' : ''}`} onClick={() => updateSets(sets, !done)} disabled={done}><Check size={15}/>{done ? 'Exercise completed' : 'Finish exercise'}</button></div>}
    <p className="workout-save-note"><Check size={13}/>Progress saves automatically to this workout date.</p>
  </section>
}

export function WorkoutChecklistDialog({ state, setState, date, onClose }: { state: State; setState: Props['setState']; date: string; onClose: () => void }) {
  const [drafts, setDrafts] = useState<Record<string, ActualValues>>({})
  const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
  const plans = state.workoutPlans.filter(plan => state.activePlanIds.includes(plan.id))
  const sessions = plans.flatMap(plan => plan.days.filter(day => day.weekday === weekday).map(day => ({ plan, day })))
  const logs = dayLog(state, date).workoutLogs
  const checkedFor = (plan: WorkoutPlan, day: WorkoutPlanDay) => new Set(logs.find(item => item.planId === plan.id && item.dayId === day.id)?.exercises.filter(saved => day.exercises.some(exercise => exercise.id === saved.id)).map(exercise => exercise.id) ?? [])
  const keyFor = (plan: WorkoutPlan, exercise: WorkoutExercise) => `${plan.id}:${exercise.id}`
  const actualFor = (plan: WorkoutPlan, day: WorkoutPlanDay, exercise: WorkoutExercise): ActualValues => {
    const saved = logs.find(item => item.planId === plan.id && item.dayId === day.id)?.exercises.find(item => item.id === exercise.id)
    return { ...recommendedActual(exercise), ...saved, ...drafts[keyFor(plan, exercise)] }
  }
  const editActual = (plan: WorkoutPlan, day: WorkoutPlanDay, exercise: WorkoutExercise, actual: ActualValues) => {
    setDrafts(previous => ({ ...previous, [keyFor(plan, exercise)]: actual }))
    if (checkedFor(plan, day).has(exercise.id)) {
      if (canLogActual(exercise, actual)) saveActualEdit(setState, date, plan, day, exercise, actual)
      else saveExerciseCheck(setState, date, plans, weekday, plan, day, exercise, actual)
    }
  }
  const completed = sessions.reduce((total, { plan, day }) => total + checkedFor(plan, day).size, 0)
  const count = sessions.reduce((total, { day }) => total + day.exercises.length, 0)
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) }, [onClose])

  return <div className="workout-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><section className="workout-checklist-modal" role="dialog" aria-modal="true" aria-labelledby="workout-checklist-title">
    <header className="workout-modal-head"><div><p className="eyebrow">DAILY CHECKLIST</p><h2 id="workout-checklist-title">{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h2><p>{sessions.length ? `${sessions.length} session${sessions.length === 1 ? '' : 's'} · ${completed} of ${count} exercises checked` : 'No sessions scheduled for this day'}</p></div><button className="icon-button" onClick={onClose} aria-label="Close checklist"><X size={19}/></button></header>
    <div className="workout-modal-body">{sessions.length === 0 ? <div className="planner-empty"><Activity size={20}/><b>A little space to rest</b><span>There are no workouts in your included plans for this day.</span></div> : sessions.map(({ plan, day }) => { const checked = checkedFor(plan, day), saved = logs.find(item => item.planId === plan.id && item.dayId === day.id); return <section className="checklist-session" key={`${plan.id}-${day.id}`}><div className="checklist-session-head"><div><b>{plan.name}</b><small>{day.title}</small></div><span>{checked.size} / {day.exercises.length}</span></div>{day.exercises.length === 0 ? <p className="checklist-empty-note">No exercises added to this session yet.</p> : <div className="exercise-check-list">{day.exercises.map(exercise => { const actual = actualFor(plan, day, exercise), isChecked = checked.has(exercise.id), valuesReady = canLogActual(exercise, actual); return <div className={`exercise-check-row ${isChecked ? 'is-checked' : ''}`} key={exercise.id}><label className="exercise-check-main"><input type="checkbox" checked={isChecked} disabled={!exercise.name.trim() || (!isChecked && !valuesReady)} onChange={() => saveExerciseCheck(setState, date, plans, weekday, plan, day, exercise, actual)}/><span className="exercise-check-icon"><Check size={14}/></span><span className="exercise-check-copy"><b>{exercise.name || 'Name this exercise in your plan'}</b><small>Recommended: {formatExercise(exercise)}</small></span><span className="exercise-kind">{exercise.type === 'strength' ? 'STRENGTH' : 'CARDIO'}</span></label><div className="actual-input-fields">{exercise.type === 'strength' ? <><label>Actual sets<select value={actual.actualSets ?? 3} onChange={event => editActual(plan, day, exercise, { ...actual, actualSets: Number(event.target.value) })}>{[1, 2, 3, 4, 5].map(value => <option value={value} key={value}>{value}</option>)}</select></label><label>Reps per set<input type="number" min="1" max="999" step="1" placeholder="Reps" value={actual.actualReps ?? ''} onChange={event => editActual(plan, day, exercise, { ...actual, actualReps: event.target.value === '' ? undefined : Math.min(999, Math.max(1, Number(event.target.value))) })}/></label></> : <><label>Actual distance (mi)<input type="number" min="0.01" max="500" step="0.01" placeholder="Miles" value={actual.actualDistanceMi ?? ''} onChange={event => editActual(plan, day, exercise, { ...actual, actualDistanceMi: event.target.value === '' ? undefined : Math.min(500, Math.max(0.01, Number(event.target.value))) })}/></label><DurationFields label="Actual time" value={actual.actualDurationMin} onChange={actualDurationMin => editActual(plan, day, exercise, { ...actual, actualDurationMin })}/></>}</div>{!isChecked && !valuesReady && <small className="actual-required-note">Enter actual results above before checking off.</small>}</div>})}</div>}{saved && <div className="past-workouts"><b>Saved actual workout</b><p>{saved.exercises.map(formatCompletedExercise).join(' · ')}</p></div>}</section> })}
      {logs.length > 0 && <section className="past-workouts modal-history"><b>History from plans not included now</b>{logs.filter(log => !plans.some(plan => plan.id === log.planId && plan.days.some(day => day.id === log.dayId && day.weekday === weekday))).map(log => <p key={`${log.planId}-${log.dayId}`}>{log.planName} · {log.title}: {log.exercises.map(formatCompletedExercise).join(', ')}</p>)}</section>}
    </div><footer className="workout-modal-footer"><span><Check size={14}/> Checkoffs save automatically and sync with your account</span><button className="primary-button" onClick={onClose}>Done</button></footer>
  </section></div>
}

function ExerciseEditor({ exercise, onChange, onRemove, onMoveUp, onMoveDown, canMoveUp, canMoveDown, assignedDays, onToggleDay }: { exercise: WorkoutExercise; onChange: (value: WorkoutExercise) => void; onRemove: () => void; onMoveUp: () => void; onMoveDown: () => void; canMoveUp: boolean; canMoveDown: boolean; assignedDays: number[]; onToggleDay: (weekday: number, checked: boolean) => void }) {
  return <div className="exercise-editor"><div className="exercise-editor-heading"><span className="exercise-type-chip">{exercise.type === 'strength' ? <Dumbbell size={13}/> : <Activity size={13}/>} {exercise.type === 'strength' ? 'Strength' : 'Cardio'}</span><span className="exercise-editor-actions"><button className="icon-button" aria-label="Move exercise up" onClick={onMoveUp} disabled={!canMoveUp}><ArrowUp size={14}/></button><button className="icon-button" aria-label="Move exercise down" onClick={onMoveDown} disabled={!canMoveDown}><ArrowDown size={14}/></button><button className="icon-button danger-button" aria-label="Remove exercise" onClick={onRemove}><Trash2 size={14}/></button></span></div>
    <label className="exercise-name-field">Exercise<input value={exercise.name} placeholder={exercise.type === 'strength' ? 'e.g. Bench press' : 'e.g. Easy run'} maxLength={48} onChange={event => onChange({ ...exercise, name: event.target.value })}/></label>
    {exercise.type === 'strength' ? <div className="exercise-fields"><NumberField label="Sets" value={exercise.sets} min={1} max={5} onChange={value => onChange({ ...exercise, sets: value === undefined ? undefined : Math.min(5, Math.max(1, value)) })}/><label>Reps<input type="text" inputMode="numeric" value={exercise.reps ?? ''} placeholder="8–10" maxLength={20} onChange={event => onChange({ ...exercise, reps: event.target.value })}/></label></div> : <div className="exercise-fields"><NumberField label="Distance (mi)" value={exercise.distanceMi} step="0.1" min={0} max={500} onChange={value => onChange({ ...exercise, distanceMi: value })}/><NumberField label="Speed (mph)" value={exercise.speedMph} step="0.1" min={0} max={100} onChange={value => onChange({ ...exercise, speedMph: value })}/><DurationFields label="Recommended time" value={exercise.durationMin} onChange={durationMin => onChange({ ...exercise, durationMin })}/></div>}
    <div className="exercise-assigned-days"><span>Scheduled days</span><div>{weekdays.map((name, weekday) => <label key={name}><input type="checkbox" checked={assignedDays.includes(weekday)} onChange={event => onToggleDay(weekday, event.target.checked)}/>{name.slice(0, 3)}</label>)}</div></div>
  </div>
}

function NumberField({ label, value, onChange, ...props }: { label: string; value?: number; onChange: (value?: number) => void; min?: number; max?: number; step?: number | string }) {
  return <label>{label}<input type="number" value={value ?? ''} {...props} onChange={event => { const next = event.target.value; onChange(next === '' ? undefined : Number(next)) }}/></label>
}
