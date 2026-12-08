import { useMemo, useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, Check, ChevronDown, Dumbbell, Plus, Settings, Trash2 } from 'lucide-react'
import type { DayLog, State, WorkoutExercise, WorkoutLog, WorkoutPlan, WorkoutPlanDay } from './lib/leanTypes'
import { createBlankPlan, createExercise, createFourDayUpperPlan, createWorkoutDay, formatExercise, scheduleForPlan } from './lib/workoutPlans'
import './workout.css'

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayLog = (state: State, key: string): DayLog => state.days[key] ? { ...state.days[key], workoutLogs: state.days[key].workoutLogs ?? [], workoutLogClears: state.days[key].workoutLogClears ?? {} } : { meals: [], water: 0, weight: null, workoutDone: false, workoutLogs: [], workoutLogClears: {} }

type Props = { state: State; setState: React.Dispatch<React.SetStateAction<State>>; date: string; setDate: (value: string) => void; mode: 'week' | 'month'; setMode: (value: 'week' | 'month') => void; cursor: Date; setCursor: (value: Date) => void }

export function WorkoutPlanner({ state, setState, date, setDate, mode, setMode, cursor, setCursor }: Props) {
  const [editing, setEditing] = useState(true)
  const plans = state.workoutPlans ?? []
  const active = plans.find(plan => plan.id === state.activePlanId) ?? null
  const planDay = active?.days.find(day => day.weekday === (new Date(`${date}T12:00:00`).getDay() + 6) % 7)
  const log = planDay ? dayLog(state, date).workoutLogs.find(item => item.planId === active?.id && item.dayId === planDay.id) : undefined
  const checked = new Set(log?.exercises.filter(saved => planDay?.exercises.some(exercise => exercise.id === saved.id)).map(exercise => exercise.id) ?? [])
  const entries = useMemo(() => {
    const base = mode === 'week' ? new Date(cursor) : new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const offset = (base.getDay() + 6) % 7
    base.setDate(base.getDate() - offset)
    const count = mode === 'week' ? 7 : 42
    return Array.from({ length: count }, (_, index) => { const value = new Date(base); value.setDate(base.getDate() + index); return value })
  }, [cursor, mode])

  const savePlans = (next: WorkoutPlan[], activeId = state.activePlanId) => setState(previous => ({ ...previous, workoutPlans: next, activePlanId: activeId && next.some(plan => plan.id === activeId) ? activeId : next[0]?.id ?? null, schedule: scheduleForPlan(next.find(plan => plan.id === activeId) ?? next[0]) }))
  const updatePlan = (update: (plan: WorkoutPlan) => WorkoutPlan) => { if (active) savePlans(plans.map(plan => plan.id === active.id ? update(plan) : plan)) }
  const changeDay = (dayId: string, update: (day: WorkoutPlanDay) => WorkoutPlanDay) => updatePlan(plan => ({ ...plan, days: plan.days.map(day => day.id === dayId ? update(day) : day) }))
  const changeExercise = (dayId: string, exerciseId: string, update: (exercise: WorkoutExercise) => WorkoutExercise) => changeDay(dayId, day => ({ ...day, exercises: day.exercises.map(exercise => exercise.id === exerciseId ? update(exercise) : exercise) }))
  const toggleExercise = (exercise: WorkoutExercise) => {
    if (!active || !planDay) return
    setState(previous => {
      const current = dayLog(previous, date)
      const prior = current.workoutLogs.find(item => item.planId === active.id && item.dayId === planDay.id)
      const selected = new Map((prior?.exercises ?? []).map(item => [item.id, item]))
      if (selected.has(exercise.id)) selected.delete(exercise.id)
      else selected.set(exercise.id, { ...exercise })
      const exercises = [...selected.values()]
      const workoutLogs: WorkoutLog[] = current.workoutLogs.filter(item => item.planId !== active.id || item.dayId !== planDay.id)
      const completedAt = new Date().toISOString()
      const clearKey = `${active.id}:${planDay.id}`
      const workoutLogClears = { ...current.workoutLogClears }
      if (exercises.length) {
        delete workoutLogClears[clearKey]
        workoutLogs.push({ planId: active.id, planName: active.name, dayId: planDay.id, title: planDay.title, exercises, completedAt, isComplete: planDay.exercises.length > 0 && planDay.exercises.every(item => selected.has(item.id)) })
      } else workoutLogClears[clearKey] = completedAt
      return { ...previous, days: { ...previous.days, [date]: { ...current, workoutLogs, workoutLogClears, workoutDone: workoutLogs.some(item => item.isComplete) } } }
    })
  }
  const addPlan = (plan: WorkoutPlan) => savePlans([...plans, plan], plan.id)
  const removePlan = () => {
    if (!active || !window.confirm(`Remove “${active.name}” from your plans? Past checked exercises stay in your history.`)) return
    const rest = plans.filter(plan => plan.id !== active.id)
    savePlans(rest, rest[0]?.id ?? null)
  }
  const heading = mode === 'week' ? `Week of ${cursor.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return <>
    <header className="page-head"><p className="eyebrow">YOUR MOVEMENT PLAN</p><h1>Build a rhythm that fits.</h1><p className="subhead">Choose a plan, shape each session, and check off what you complete.</p></header>
    <section className="card planner-calendar">
      <div className="planner-cal-head"><div><p className="eyebrow">YOUR CALENDAR</p><h2>{heading}</h2></div><div className="planner-cal-controls"><div className="segmented"><button className={mode === 'week' ? 'selected' : ''} onClick={() => setMode('week')}>Week</button><button className={mode === 'month' ? 'selected' : ''} onClick={() => setMode('month')}>Month</button></div><button className="icon-button" aria-label="Previous" onClick={() => { const next = new Date(cursor); next.setDate(next.getDate() - (mode === 'week' ? 7 : 30)); setCursor(next) }}><ArrowLeft size={16}/></button><button className="icon-button" aria-label="Next" onClick={() => { const next = new Date(cursor); next.setDate(next.getDate() + (mode === 'week' ? 7 : 30)); setCursor(next) }}><ArrowRight size={16}/></button><button className="secondary-button" onClick={() => { setCursor(new Date()); setDate(dateKey(new Date())) }}>Today</button></div></div>
      <div className={`calendar-grid ${mode === 'month' ? 'month-grid' : ''}`}>{weekdays.map(day => <div className="weekday-head" key={day}>{day.slice(0, 3).toUpperCase()}</div>)}{entries.map(value => { const key = dateKey(value), index = (value.getDay() + 6) % 7, chosen = active?.days.find(day => day.weekday === index), saved = dayLog(state, key).workoutLogs.some(item => item.isComplete); return <button key={key} onClick={() => setDate(key)} className={`calendar-day ${date === key ? 'selected' : ''} ${mode === 'month' && value.getMonth() !== cursor.getMonth() ? 'muted' : ''}`}><span className="calendar-day-number">{value.getDate()}</span>{chosen && <span className="day-event"><i className={saved ? 'event-check' : ''}>{saved ? <Check size={10}/> : <Dumbbell size={10}/>}</i><span>{chosen.title}</span></span>}</button> })}</div>
      <p className="planner-calendar-note"><span><i/>{active?.name ?? 'No active plan'}</span><span>Tap a day to review its checklist</span></p>
    </section>

    <section className="card plan-editor">
      <div className="plan-editor-head"><div><p className="eyebrow">PLAN LIBRARY</p><h2>Workout plans</h2></div><button className="secondary-button" onClick={() => setEditing(value => !value)}><Settings size={15}/>{editing ? 'Finish editing' : 'Edit plan'}</button></div>
      <div className="plan-picker-row"><label className="plan-select"><span>Active plan</span><span className="select-wrap"><select value={active?.id ?? ''} onChange={event => savePlans(plans, event.target.value || null)}><option value="">No plan selected</option>{plans.map(plan => <option value={plan.id} key={plan.id}>{plan.name}</option>)}</select><ChevronDown size={15}/></span></label><button className="secondary-button" onClick={() => addPlan(createFourDayUpperPlan())}><Plus size={15}/>4 Day Upper</button><button className="secondary-button" onClick={() => addPlan(createBlankPlan())}><Plus size={15}/>Blank plan</button></div>
      {active && editing && <>
        <label className="plan-name-field">Plan name<input value={active.name} maxLength={48} onChange={event => updatePlan(plan => ({ ...plan, name: event.target.value }))}/></label>
        <div className="plan-days">{active.days.map((workout, dayIndex) => <article className="workout-day-editor" key={workout.id}>
          <div className="workout-day-head"><div><p className="eyebrow">SESSION {String(dayIndex + 1).padStart(2, '0')}</p><input aria-label="Workout title" className="workout-title-input" value={workout.title} maxLength={48} onChange={event => changeDay(workout.id, day => ({ ...day, title: event.target.value }))}/></div><button className="icon-button danger-button" aria-label="Remove workout day" onClick={() => updatePlan(plan => ({ ...plan, days: plan.days.filter(day => day.id !== workout.id) }))}><Trash2 size={16}/></button></div>
          <label className="weekday-select">Day of week<select value={workout.weekday} onChange={event => changeDay(workout.id, day => ({ ...day, weekday: Number(event.target.value) }))}>{weekdays.map((name, index) => <option value={index} key={name}>{name}</option>)}</select></label>
          {workout.exercises.length > 0 && <div className="exercise-edit-list">{workout.exercises.map(exercise => <ExerciseEditor key={exercise.id} exercise={exercise} onChange={next => changeExercise(workout.id, exercise.id, () => next)} onRemove={() => changeDay(workout.id, day => ({ ...day, exercises: day.exercises.filter(item => item.id !== exercise.id) }))}/>)}</div>}
          <div className="exercise-add-actions"><button onClick={() => changeDay(workout.id, day => ({ ...day, exercises: [...day.exercises, createExercise('strength')] }))}><Plus size={14}/>Strength</button><button onClick={() => changeDay(workout.id, day => ({ ...day, exercises: [...day.exercises, createExercise('cardio')] }))}><Plus size={14}/>Cardio</button></div>
        </article>)}</div>
        <div className="plan-editor-footer"><button className="secondary-button" onClick={() => updatePlan(plan => ({ ...plan, days: [...plan.days, createWorkoutDay(plan.days.length % 7, plan.days.length + 1)] }))}><Plus size={15}/>Add workout day</button><button className="text-link danger-text" onClick={removePlan}><Trash2 size={14}/>Remove this plan</button></div>
      </>}
      {!active && <div className="planner-empty"><Dumbbell size={20}/><b>No plan selected</b><span>Add a 4 day upper or blank plan to start building your week.</span></div>}
    </section>

    <section className="card checklist-card"><div className="plan-editor-head"><div><p className="eyebrow">{date}</p><h2>{planDay?.title ?? 'Your checklist'}</h2></div><span className="checklist-count">{checked.size}{planDay ? ` / ${planDay.exercises.length}` : ''}</span></div>
      {!planDay ? <div className="planner-empty"><Activity size={20}/><b>Rest or open day</b><span>No workout is assigned here. Add a workout day in the plan editor above.</span></div> : planDay.exercises.length === 0 ? <div className="planner-empty"><Dumbbell size={20}/><b>This workout is ready for exercises</b><span>Add strength or cardio to this session in the editor above.</span></div> : <div className="exercise-check-list">{planDay.exercises.map(exercise => <label className={`exercise-check-row ${checked.has(exercise.id) ? 'is-checked' : ''}`} key={exercise.id}><input type="checkbox" checked={checked.has(exercise.id)} onChange={() => toggleExercise(exercise)}/><span className="exercise-check-icon"><Check size={14}/></span><span className="exercise-check-copy"><b>{exercise.name || (exercise.type === 'strength' ? 'Strength exercise' : 'Cardio')}</b><small>{formatExercise(exercise)}</small></span><span className="exercise-kind">{exercise.type === 'strength' ? 'STRENGTH' : 'CARDIO'}</span></label>)}</div>}
      {log && <div className="past-workouts"><b>Saved checkoffs · {active?.name}</b><p>{log.exercises.map(formatExercise).join(' · ')}</p><small>These details are saved with this session, even if you later edit the plan.</small></div>}
      {!planDay && dayLog(state, date).workoutLogs.length > 0 && <div className="past-workouts"><b>Completed before plan changes</b>{dayLog(state, date).workoutLogs.map(item => <p key={`${item.planId}-${item.dayId}`}>{item.title}: {item.exercises.map(formatExercise).join(', ')}</p>)}</div>}
    </section>
  </>
}

function ExerciseEditor({ exercise, onChange, onRemove }: { exercise: WorkoutExercise; onChange: (value: WorkoutExercise) => void; onRemove: () => void }) {
  return <div className="exercise-editor"><div className="exercise-editor-heading"><span className="exercise-type-chip">{exercise.type === 'strength' ? <Dumbbell size={13}/> : <Activity size={13}/>} {exercise.type === 'strength' ? 'Strength' : 'Cardio'}</span><button className="icon-button danger-button" aria-label="Remove exercise" onClick={onRemove}><Trash2 size={14}/></button></div>
    <label className="exercise-name-field">Exercise<input value={exercise.name} placeholder={exercise.type === 'strength' ? 'e.g. Bench press' : 'e.g. Easy run'} maxLength={48} onChange={event => onChange({ ...exercise, name: event.target.value })}/></label>
    {exercise.type === 'strength' ? <div className="exercise-fields"><NumberField label="Sets" value={exercise.sets} min={1} max={99} onChange={value => onChange({ ...exercise, sets: value })}/><label>Reps<input value={exercise.reps ?? ''} placeholder="8–10" maxLength={20} onChange={event => onChange({ ...exercise, reps: event.target.value })}/></label></div> : <div className="exercise-fields"><NumberField label="Distance (mi)" value={exercise.distanceMi} step="0.1" min={0} max={500} onChange={value => onChange({ ...exercise, distanceMi: value })}/><NumberField label="Speed (mph)" value={exercise.speedMph} step="0.1" min={0} max={100} onChange={value => onChange({ ...exercise, speedMph: value })}/><NumberField label="Time (min)" value={exercise.durationMin} step="1" min={0} max={1440} onChange={value => onChange({ ...exercise, durationMin: value })}/></div>}
  </div>
}

function NumberField({ label, value, onChange, ...props }: { label: string; value?: number; onChange: (value?: number) => void; min?: number; max?: number; step?: number | string }) {
  return <label>{label}<input type="number" value={value ?? ''} {...props} onChange={event => { const next = event.target.value; onChange(next === '' ? undefined : Number(next)) }}/></label>
}
