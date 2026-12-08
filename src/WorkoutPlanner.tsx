import { useMemo, useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, Check, ChevronDown, Dumbbell, Plus, Settings, Trash2 } from 'lucide-react'
import type { DayLog, State, WorkoutExercise, WorkoutLog, WorkoutPlan, WorkoutPlanDay } from './lib/leanTypes'
import { createBlankPlan, createExercise, createFourDayUpperPlan, createWorkoutDay, formatExercise, scheduleForPlans } from './lib/workoutPlans'
import './workout.css'

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayLog = (state: State, key: string): DayLog => state.days[key] ? { ...state.days[key], workoutLogs: state.days[key].workoutLogs ?? [], workoutLogClears: state.days[key].workoutLogClears ?? {} } : { meals: [], water: 0, weight: null, workoutDone: false, workoutLogs: [], workoutLogClears: {} }

type Props = { state: State; setState: React.Dispatch<React.SetStateAction<State>>; date: string; setDate: (value: string) => void; mode: 'week' | 'month'; setMode: (value: 'week' | 'month') => void; cursor: Date; setCursor: (value: Date) => void }

export function WorkoutPlanner({ state, setState, date, setDate, mode, setMode, cursor, setCursor }: Props) {
  const [editing, setEditing] = useState(true)
  const plans = state.workoutPlans ?? []
  const active = plans.find(plan => plan.id === state.activePlanId) ?? null
  const activePlanIds = state.activePlanIds ?? (active ? [active.id] : [])
  const activePlans = plans.filter(plan => activePlanIds.includes(plan.id))
  const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7
  const planDays = activePlans.flatMap(plan => plan.days.filter(day => day.weekday === weekday).map(day => ({ plan, day })))
  const savedLogs = dayLog(state, date).workoutLogs
  const savedFor = (plan: WorkoutPlan, day: WorkoutPlanDay) => savedLogs.find(item => item.planId === plan.id && item.dayId === day.id)
  const checkedFor = (plan: WorkoutPlan, day: WorkoutPlanDay) => new Set(savedFor(plan, day)?.exercises.filter(saved => day.exercises.some(exercise => exercise.id === saved.id)).map(exercise => exercise.id) ?? [])
  const checkedCount = planDays.reduce((count, item) => count + checkedFor(item.plan, item.day).size, 0)
  const exerciseCount = planDays.reduce((count, item) => count + item.day.exercises.length, 0)
  const entries = useMemo(() => {
    const base = mode === 'week' ? new Date(cursor) : new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const offset = (base.getDay() + 6) % 7
    base.setDate(base.getDate() - offset)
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
  const changeExercise = (dayId: string, exerciseId: string, update: (exercise: WorkoutExercise) => WorkoutExercise) => changeDay(dayId, day => ({ ...day, exercises: day.exercises.map(exercise => exercise.id === exerciseId ? update(exercise) : exercise) }))
  const toggleExercise = (plan: WorkoutPlan, planDay: WorkoutPlanDay, exercise: WorkoutExercise) => {
    setState(previous => {
      const current = dayLog(previous, date)
      const prior = current.workoutLogs.find(item => item.planId === plan.id && item.dayId === planDay.id)
      const selected = new Map((prior?.exercises ?? []).map(item => [item.id, item]))
      if (selected.has(exercise.id)) selected.delete(exercise.id)
      else selected.set(exercise.id, { ...exercise })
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
  const addPlan = (plan: WorkoutPlan) => savePlans([...plans, plan], plan.id, [...activePlanIds, plan.id])
  const removePlan = () => {
    if (!active || !window.confirm(`Remove “${active.name}” from your plans? Past checked exercises stay in your history.`)) return
    const rest = plans.filter(plan => plan.id !== active.id)
    savePlans(rest, rest[0]?.id ?? null, activePlanIds.filter(id => id !== active.id))
  }
  const heading = mode === 'week' ? `Week of ${cursor.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return <>
    <header className="page-head"><p className="eyebrow">YOUR MOVEMENT PLAN</p><h1>Build a rhythm that fits.</h1><p className="subhead">Choose a plan, shape each session, and check off what you complete.</p></header>
    <section className="card planner-calendar">
      <div className="planner-cal-head"><div><p className="eyebrow">YOUR CALENDAR</p><h2>{heading}</h2></div><div className="planner-cal-controls"><div className="segmented"><button className={mode === 'week' ? 'selected' : ''} onClick={() => setMode('week')}>Week</button><button className={mode === 'month' ? 'selected' : ''} onClick={() => setMode('month')}>Month</button></div><button className="icon-button" aria-label="Previous" onClick={() => { const next = new Date(cursor); next.setDate(next.getDate() - (mode === 'week' ? 7 : 30)); setCursor(next) }}><ArrowLeft size={16}/></button><button className="icon-button" aria-label="Next" onClick={() => { const next = new Date(cursor); next.setDate(next.getDate() + (mode === 'week' ? 7 : 30)); setCursor(next) }}><ArrowRight size={16}/></button><button className="secondary-button" onClick={() => { setCursor(new Date()); setDate(dateKey(new Date())) }}>Today</button></div></div>
      <div className={`calendar-grid ${mode === 'month' ? 'month-grid' : ''}`}>{weekdays.map(day => <div className="weekday-head" key={day}>{day.slice(0, 3).toUpperCase()}</div>)}{entries.map(value => { const key = dateKey(value), index = (value.getDay() + 6) % 7, chosen = activePlans.flatMap(plan => plan.days.filter(day => day.weekday === index).map(day => `${plan.name}: ${day.title}`)), logs = dayLog(state, key).workoutLogs, scheduled = activePlans.flatMap(plan => plan.days.filter(day => day.weekday === index && day.exercises.length > 0).map(day => ({ plan, day }))), saved = scheduled.length > 0 && scheduled.every(item => logs.some(log => log.planId === item.plan.id && log.dayId === item.day.id && log.isComplete)); return <button key={key} onClick={() => setDate(key)} className={`calendar-day ${date === key ? 'selected' : ''} ${mode === 'month' && value.getMonth() !== cursor.getMonth() ? 'muted' : ''}`}><span className="calendar-day-number">{value.getDate()}</span>{chosen.length > 0 && <span className="day-event"><i className={saved ? 'event-check' : ''}>{saved ? <Check size={10}/> : <Dumbbell size={10}/>}</i><span>{chosen.join(' + ')}</span></span>}</button> })}</div>
      <p className="planner-calendar-note"><span><i/>{activePlans.length ? `${activePlans.length} plans included` : 'No active plans'}</span><span>Tap a day to review its checklist</span></p>
    </section>

    <section className="card plan-editor">
      <div className="plan-editor-head"><div><p className="eyebrow">PLAN LIBRARY</p><h2>Workout plans</h2></div><button className="secondary-button" onClick={() => setEditing(value => !value)}><Settings size={15}/>{editing ? 'Finish editing' : 'Edit plan'}</button></div>
      <div className="plan-picker-row"><label className="plan-select"><span>Plan to edit</span><span className="select-wrap"><select value={active?.id ?? ''} onChange={event => savePlans(plans, event.target.value || null)}><option value="">No plan selected</option>{plans.map(plan => <option value={plan.id} key={plan.id}>{plan.name}</option>)}</select><ChevronDown size={15}/></span></label><button className="secondary-button" onClick={() => addPlan(createFourDayUpperPlan())}><Plus size={15}/>4 Day Upper</button><button className="secondary-button" onClick={() => addPlan(createBlankPlan())}><Plus size={15}/>Blank plan</button></div>
      {plans.length > 0 && <div className="plan-active-toggle"><b>Plans included in your calendar</b><div>{plans.map(plan => <label key={plan.id}><input type="checkbox" checked={activePlanIds.includes(plan.id)} onChange={() => savePlans(plans, active?.id ?? plan.id, activePlanIds.includes(plan.id) ? activePlanIds.filter(id => id !== plan.id) : [...activePlanIds, plan.id])}/><span>{plan.name}</span></label>)}</div><small>Include multiple plans; sessions on the same weekday appear together.</small></div>}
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

    <section className="card checklist-card"><div className="plan-editor-head"><div><p className="eyebrow">{date}</p><h2>{planDays.length ? planDays.map(item => item.day.title).join(' + ') : 'Your checklist'}</h2></div><span className="checklist-count">{checkedCount}{exerciseCount > 0 ? ` / ${exerciseCount}` : ''}</span></div>
      {planDays.length === 0 ? <div className="planner-empty"><Activity size={20}/><b>Rest or open day</b><span>No active plan has a workout assigned here. Activate a plan or add a workout day above.</span></div> : planDays.map(({ plan, day }) => { const checked = checkedFor(plan, day), log = savedFor(plan, day); return <div className="checklist-session" key={`${plan.id}-${day.id}`}><div className="checklist-session-head"><b>{plan.name}</b><span>{checked.size} / {day.exercises.length}</span></div>{day.exercises.length === 0 ? <p className="checklist-empty-note">Add exercises to this session in the plan editor.</p> : <div className="exercise-check-list">{day.exercises.map(exercise => <label className={`exercise-check-row ${checked.has(exercise.id) ? 'is-checked' : ''}`} key={exercise.id}><input type="checkbox" checked={checked.has(exercise.id)} disabled={!exercise.name.trim()} onChange={() => toggleExercise(plan, day, exercise)}/><span className="exercise-check-icon"><Check size={14}/></span><span className="exercise-check-copy"><b>{exercise.name || (exercise.type === 'strength' ? 'Name this strength exercise' : 'Name this cardio session')}</b><small>{formatExercise(exercise)}</small></span><span className="exercise-kind">{exercise.type === 'strength' ? 'STRENGTH' : 'CARDIO'}</span></label>)}</div>}{log && <div className="past-workouts"><b>Saved checkoffs</b><p>{log.exercises.map(formatExercise).join(' · ')}</p><small>Details are saved with this session if the plan changes.</small></div>}</div> })}
      {savedLogs.length > 0 && <div className="past-workouts"><b>Saved history from other or removed plans</b>{savedLogs.filter(log => !activePlans.some(plan => plan.id === log.planId && plan.days.some(day => day.id === log.dayId && day.weekday === weekday))).map(item => <p key={`${item.planId}-${item.dayId}`}>{item.planName} · {item.title}: {item.exercises.map(formatExercise).join(', ')}</p>)}</div>}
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
