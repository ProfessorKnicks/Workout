import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from '../lib/supabase'
import type { DayLog, State } from '../lib/leanTypes'
import { createPlanFromSchedule, createWeeklyRoutinePlan, defaultSchedule, migrateLegacyLogs, scheduleForPlans } from '../lib/workoutPlans'
export type LeanState = State
type SyncStatus = 'local' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error'
type AuthResult = { error?: string; notice?: string }

function readableError(reason: unknown, fallback: string): string {
  if (reason instanceof Error && reason.message) return reason.message
  if (typeof reason === 'string' && reason.trim()) return reason
  if (reason && typeof reason === 'object') {
    const value = reason as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown }
    const parts = [value.message, value.details, value.hint, value.code ? `Code: ${String(value.code)}` : '']
      .filter((part): part is string => typeof part === 'string' && !!part.trim())
    if (parts.length) return [...new Set(parts)].join(' · ')
  }
  return fallback
}

const originalPlan = createWeeklyRoutinePlan()
const originalState: LeanState = {
  goals: { calories: 2450, protein: 170, carbs: 290, fat: 68 },
  schedule: scheduleForPlans([originalPlan]),
  workoutPlans: [originalPlan],
  activePlanIds: [originalPlan.id],
  activePlanId: originalPlan.id,
  foodLibrary: [],
  savedMeals: [],
  mealPlans: [],
  mealPlanSchedules: [],
  nutritionStarterSeeded: false,
  nutritionWeekendSeeded: false,
  workoutRoutineSeeded: true,
  todoItems: [],
  days: {},
}
const emptyDay = (): DayLog => ({ meals: [], water: 0, waterUnit: 'oz', weight: null, workoutDone: false, workoutLogs: [], workoutLogClears: {}, todoChecks: {} })

function normalize(value: unknown): LeanState | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Partial<LeanState>
  if (!candidate.goals || !candidate.days || typeof candidate.days !== 'object') return null
  const legacySchedule = Array.isArray(candidate.schedule) ? candidate.schedule : defaultSchedule
  const existingPlans = Array.isArray(candidate.workoutPlans) ? candidate.workoutPlans : [createPlanFromSchedule(legacySchedule)]
  const existingActivePlanIds = Array.isArray(candidate.activePlanIds)
    ? candidate.activePlanIds.filter(id => existingPlans.some(plan => plan.id === id))
    : existingPlans.some(plan => plan.id === candidate.activePlanId) ? [candidate.activePlanId!] : existingPlans[0] ? [existingPlans[0].id] : []
  const shouldSeedRoutine = candidate.workoutRoutineSeeded !== true && !existingPlans.some(plan => plan.id === 'lean-weekly-routine')
  const routinePlan = createWeeklyRoutinePlan()
  const plans = shouldSeedRoutine ? [...existingPlans, routinePlan] : existingPlans
  let activePlanIds = existingActivePlanIds
  if (shouldSeedRoutine) {
    const untouchedLegacy = existingPlans.find(plan => plan.id === 'my-weekly-plan' && JSON.stringify(plan) === JSON.stringify(createPlanFromSchedule(defaultSchedule)))
    if (untouchedLegacy) activePlanIds = activePlanIds.filter(id => id !== untouchedLegacy.id)
    if (!activePlanIds.includes(routinePlan.id)) activePlanIds = [...activePlanIds, routinePlan.id]
  }
  const activePlanId = shouldSeedRoutine ? routinePlan.id : plans.some(plan => plan.id === candidate.activePlanId)
    ? candidate.activePlanId ?? null
    : activePlanIds[0] ?? null
  const activePlans = plans.filter(plan => activePlanIds.includes(plan.id))
  const legacyActivePlanId = existingPlans.some(plan => plan.id === candidate.activePlanId) ? candidate.activePlanId! : existingActivePlanIds[0] ?? null
  const migratedDays = migrateLegacyLogs(candidate.days as Record<string, unknown>, existingPlans, legacyActivePlanId)
  const days: Record<string, DayLog> = {}
  for (const [key, value] of Object.entries(migratedDays)) {
    if (!value || typeof value !== 'object') continue
    const day = value as Partial<DayLog>
    days[key] = {
      ...emptyDay(),
      ...day,
      meals: Array.isArray(day.meals) ? day.meals : [],
      water: Math.max(0, Number(day.water) || 0) * (day.waterUnit === 'oz' ? 1 : 8),
      waterUnit: 'oz',
      workoutLogs: Array.isArray(day.workoutLogs) ? day.workoutLogs : [],
      workoutLogClears: day.workoutLogClears && typeof day.workoutLogClears === 'object' ? day.workoutLogClears : {},
      todoChecks: day.todoChecks && typeof day.todoChecks === 'object' ? day.todoChecks : {},
    }
  }
  return {
    goals: { ...originalState.goals, ...candidate.goals },
    schedule: scheduleForPlans(activePlans),
    workoutPlans: plans,
    activePlanIds,
    activePlanId,
    foodLibrary: Array.isArray(candidate.foodLibrary) ? candidate.foodLibrary : [],
    savedMeals: Array.isArray(candidate.savedMeals) ? candidate.savedMeals : [],
    mealPlans: Array.isArray(candidate.mealPlans) ? candidate.mealPlans : [],
    mealPlanSchedules: Array.isArray(candidate.mealPlanSchedules) ? candidate.mealPlanSchedules.filter(item => item && typeof item.planId === 'string' && Array.isArray(item.weekdays) && typeof item.startDate === 'string' && typeof item.endDate === 'string') : [],
    nutritionStarterSeeded: candidate.nutritionStarterSeeded === true,
    nutritionWeekendSeeded: candidate.nutritionWeekendSeeded === true,
    workoutRoutineSeeded: candidate.workoutRoutineSeeded === true || shouldSeedRoutine,
    todoItems: Array.isArray(candidate.todoItems) ? candidate.todoItems.filter(item => item && typeof item.id === 'string' && typeof item.text === 'string') : [],
    days,
  }
}

function hasLegacyWater(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const days = (value as Partial<LeanState>).days
  return !!days && typeof days === 'object' && Object.values(days).some(day => !!day && typeof day === 'object' && (day as Partial<DayLog>).waterUnit !== 'oz')
}

function mergeStates(local: LeanState, cloud: LeanState, localWinsSettings: boolean): LeanState {
  const settings = localWinsSettings ? local : cloud
  const days: Record<string, DayLog> = { ...cloud.days }
  for (const [key, localDay] of Object.entries(local.days)) {
    const cloudDay = days[key]
    if (!cloudDay) {
      days[key] = localDay
      continue
    }
    const meals = new Map(cloudDay.meals.map(meal => [meal.id, meal]))
    localDay.meals.forEach(meal => meals.set(meal.id, meal))
    const cleared = { ...cloudDay.workoutLogClears }
    for (const [key, timestamp] of Object.entries(localDay.workoutLogClears)) {
      const cloudTimestamp = cloudDay.workoutLogClears[key]
      if (!cloudTimestamp || timestamp > cloudTimestamp) cleared[key] = timestamp
    }
    const logs = new Map(cloudDay.workoutLogs.map(log => [`${log.planId}:${log.dayId}`, log]))
    localDay.workoutLogs.forEach(log => {
      const logKey = `${log.planId}:${log.dayId}`
      const existing = logs.get(logKey)
      if (!existing || new Date(log.completedAt).getTime() >= new Date(existing.completedAt).getTime()) logs.set(logKey, log)
    })
    for (const [key, timestamp] of Object.entries(cleared)) {
      const existing = logs.get(key)
      if (existing && timestamp >= existing.completedAt) logs.delete(key)
    }
    const workoutLogs = [...logs.values()]
    const weekday = (new Date(`${key}T12:00:00`).getDay() + 6) % 7
    const planned = settings.workoutPlans.filter(plan => settings.activePlanIds.includes(plan.id)).flatMap(plan => plan.days.filter(day => day.weekday === weekday && day.exercises.length > 0).map(day => ({ plan, day })))
    const workoutDone = planned.length > 0
      ? planned.every(({ plan, day }) => workoutLogs.some(log => log.planId === plan.id && log.dayId === day.id && log.isComplete))
      : workoutLogs.some(log => log.isComplete) || (workoutLogs.length === 0 && (localDay.workoutDone || cloudDay.workoutDone))
    days[key] = {
      meals: [...meals.values()],
      water: Math.max(localDay.water, cloudDay.water),
      waterUnit: 'oz',
      weight: localDay.weight ?? cloudDay.weight,
      workoutDone,
      workoutLogs,
      workoutLogClears: cleared,
      todoChecks: { ...cloudDay.todoChecks, ...localDay.todoChecks },
    }
  }
  return {
    goals: settings.goals,
    schedule: settings.schedule,
    workoutPlans: settings.workoutPlans,
    activePlanIds: settings.activePlanIds,
    activePlanId: settings.activePlanId,
    foodLibrary: settings.foodLibrary,
    savedMeals: settings.savedMeals,
    mealPlans: settings.mealPlans,
    mealPlanSchedules: settings.mealPlanSchedules,
    nutritionStarterSeeded: settings.nutritionStarterSeeded,
    nutritionWeekendSeeded: settings.nutritionWeekendSeeded,
    workoutRoutineSeeded: settings.workoutRoutineSeeded,
    todoItems: localWinsSettings ? local.todoItems : cloud.todoItems,
    days,
  }
}

function newerLocalSettings(local: LeanState, cloudUpdatedAt: string): boolean {
  let localUpdatedAt: string | null = null
  try { localUpdatedAt = window.localStorage.getItem('lean-data-updated-at') } catch { /* Browser storage may be blocked. */ }
  if (localUpdatedAt) return new Date(localUpdatedAt).getTime() > new Date(cloudUpdatedAt).getTime()
  const customGoals = JSON.stringify(local.goals) !== JSON.stringify(originalState.goals)
  const legacyDefaultPlan = createPlanFromSchedule(defaultSchedule)
  const standardPlanSets = [
    [originalPlan],
    [legacyDefaultPlan],
    [legacyDefaultPlan, createWeeklyRoutinePlan()],
  ]
  const customPlans = !standardPlanSets.some(plans => JSON.stringify(local.workoutPlans) === JSON.stringify(plans))
  const customFoodData = local.foodLibrary.length > 0 || local.savedMeals.length > 0 || local.mealPlans.length > 0 || local.mealPlanSchedules.length > 0 || local.nutritionStarterSeeded === true || local.nutritionWeekendSeeded === true
  const loggedDays = Object.values(local.days).some(day => day.meals.length > 0 || day.water > 0 || day.weight !== null || day.workoutDone || day.workoutLogs.length > 0)
  return customGoals || customPlans || customFoodData || loggedDays
}

export function useLeanSync(state: LeanState, setState: (value: LeanState) => void) {
  const [session, setSession] = useState<Session | null>(null)
  const [recoveryRequired, setRecoveryRequired] = useState(false)
  const [authLoading, setAuthLoading] = useState(supabaseConfigured)
  const [status, setStatus] = useState<SyncStatus>('local')
  const [error, setError] = useState('')
  const [readyUserId, setReadyUserId] = useState<string | null>(null)
  const [loadRetry, setLoadRetry] = useState(0)
  const [saveRetry, setSaveRetry] = useState(0)
  const latestState = useRef(state)
  const lastSavedJson = useRef('')
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  latestState.current = state

  useEffect(() => {
    if (!supabase) return
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setRecoveryRequired(true)
      if (event === 'SIGNED_OUT') setRecoveryRequired(false)
      setAuthLoading(false)
      setError('')
    })
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message)
      setSession(data.session)
      setAuthLoading(false)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session || !supabase) {
      setReadyUserId(null)
      setStatus('local')
      return
    }
    const client = supabase
    let canceled = false
    setReadyUserId(null)
    setStatus('loading')
    setError('')

    void (async () => {
      const { data, error: readError } = await client
        .from('lean_user_data')
        .select('data, updated_at')
        .eq('user_id', session.user.id)
        .maybeSingle()
      if (readError) throw readError
      if (canceled) return

      let legacyRaw: string | null = null
      try { legacyRaw = window.localStorage.getItem('lean-data') } catch { /* Continue with the Supabase row. */ }
      const local = normalize(JSON.parse(legacyRaw ?? 'null'))
      const cloud = normalize(data?.data)
      const importLegacy = !!local && (!cloud || newerLocalSettings(local, data?.updated_at ?? '1970-01-01T00:00:00.000Z'))
      const migrateCloudWater = !!cloud && hasLegacyWater(data?.data)
      const loaded = cloud
        ? importLegacy ? mergeStates(local!, cloud, newerLocalSettings(local!, data?.updated_at ?? '1970-01-01T00:00:00.000Z')) : cloud
        : local ?? normalize(state) ?? originalState
      setState(loaded)
      latestState.current = loaded
      if (!cloud || importLegacy || migrateCloudWater) {
        const { error: writeError } = await client.from('lean_user_data').upsert({
          user_id: session.user.id,
          data: loaded,
          updated_at: new Date().toISOString(),
        })
        if (writeError) throw writeError
      }
      if (canceled) return
      lastSavedJson.current = JSON.stringify(loaded)
      try {
        window.localStorage.removeItem('lean-data')
        window.localStorage.removeItem('lean-data-updated-at')
      } catch { /* The cloud copy is already saved; blocked browser storage is fine. */ }
      setReadyUserId(session.user.id)
      setStatus('synced')
    })().catch((reason: unknown) => {
      if (canceled) return
      const message = readableError(reason, 'Could not sync your LEAN data.')
      setError(message)
      setStatus(navigator.onLine ? 'error' : 'offline')
    })

    return () => { canceled = true }
  // The first reconciliation should run once per signed-in account.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id, loadRetry])

  useEffect(() => {
    if (!session || !supabase || readyUserId !== session.user.id) return
    const client = supabase
    let canceled = false
    const timer = window.setTimeout(() => {
      setStatus('syncing')
      setError('')
      saveQueue.current = saveQueue.current.catch(() => undefined).then(async () => {
        if (canceled) return
        const snapshot = latestState.current
        const serialized = JSON.stringify(snapshot)
        const { error: writeError } = await client.from('lean_user_data').upsert({
          user_id: session.user.id,
          data: snapshot,
          updated_at: new Date().toISOString(),
        })
        if (writeError) throw writeError
        if (canceled) return
        lastSavedJson.current = serialized
        if (JSON.stringify(latestState.current) === serialized) setStatus('synced')
      }).catch((reason: unknown) => {
        if (!canceled) {
          setError(readableError(reason, 'Could not save your LEAN data to Supabase.'))
          setStatus(navigator.onLine ? 'error' : 'offline')
        }
      })
    }, 350)
    return () => { canceled = true; window.clearTimeout(timer) }
  }, [state, session?.user.id, readyUserId, saveRetry])

  useEffect(() => {
    if (!session || !supabase || readyUserId !== session.user.id) return
    const client = supabase
    let canceled = false
    const refreshFromCloud = async () => {
      if (document.visibilityState === 'hidden' || JSON.stringify(latestState.current) !== lastSavedJson.current) return
      const { data, error: readError } = await client.from('lean_user_data').select('data').eq('user_id', session.user.id).maybeSingle()
      if (canceled || readError || !data?.data) return
      const remote = normalize(data.data)
      if (!remote) return
      const serialized = JSON.stringify(remote)
      if (serialized === lastSavedJson.current || JSON.stringify(latestState.current) !== lastSavedJson.current) return
      latestState.current = remote
      lastSavedJson.current = serialized
      setState(remote)
      setStatus('synced')
    }
    const onVisible = () => { if (document.visibilityState === 'visible') void refreshFromCloud() }
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    return () => { canceled = true; window.removeEventListener('focus', onVisible); document.removeEventListener('visibilitychange', onVisible) }
  }, [session?.user.id, readyUserId])

  useEffect(() => {
    const reconnect = () => {
      if (session && readyUserId === session.user.id) setSaveRetry(value => value + 1)
      else setLoadRetry(value => value + 1)
    }
    window.addEventListener('online', reconnect)
    return () => window.removeEventListener('online', reconnect)
  }, [session?.user.id, readyUserId])

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: 'Add the Supabase project values to enable cloud sync.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? { error: error.message } : {}
  }, [])

  const signUp = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: 'Add the Supabase project values to enable cloud sync.' }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.href.split('#')[0] },
    })
    if (error) return { error: error.message }
    return data.session
      ? { notice: 'Account created. Your LEAN data is syncing.' }
      : { notice: 'Account created. Check your email to confirm it, then sign in.' }
  }, [])

  const signOut = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return {}
    const { error } = await supabase.auth.signOut()
    return error ? { error: error.message } : {}
  }, [])

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split('#')[0] })
    return error ? { error: error.message } : { notice: 'If that email belongs to an account, a password reset link has been sent.' }
  }, [])

  const updateRecoveryPassword = useCallback(async (password: string): Promise<AuthResult> => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return { error: error.message }
    setRecoveryRequired(false)
    return { notice: 'Password updated.' }
  }, [])

  const updateProfile = useCallback(async (profile: { first_name: string; last_name: string; full_name: string; phone_number: string; avatar_data: string }) => {
    if (!supabase || !session?.user.id) return { error: 'You need to be signed in to update your profile.' }
    let avatarPath = String(session.user.user_metadata?.avatar_path ?? '')
    if (profile.avatar_data.startsWith('data:image/')) {
      const image = await fetch(profile.avatar_data).then(response => response.blob())
      avatarPath = `${session.user.id}/avatar.jpg`
      const { error: uploadError } = await supabase.storage.from('lean-avatars').upload(avatarPath, image, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: true,
      })
      if (uploadError) return { error: uploadError.message }
    }
    const { avatar_data: _legacyAvatar, ...profileFields } = profile
    const { error } = await supabase.auth.updateUser({ data: { ...profileFields, avatar_path: avatarPath || null, avatar_data: null } })
    return error ? { error: error.message } : {}
  }, [session])

  const getAvatarUrl = useCallback(async (path: string) => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { data, error } = await supabase.storage.from('lean-avatars').createSignedUrl(path, 60 * 60)
    return error ? { error: error.message } : { url: data.signedUrl }
  }, [])

  const updateEmail = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { error } = await supabase.auth.updateUser({ email })
    return error ? { error: error.message } : { notice: 'A confirmation link was sent to your email.' }
  }, [])

  const updatePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    if (!supabase || !session?.user.email) return { error: 'You need to be signed in to change your password.' }
    const { error: authError } = await supabase.auth.signInWithPassword({ email: session.user.email, password: currentPassword })
    if (authError) return { error: 'Current password is incorrect.' }
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    return error ? { error: error.message } : { notice: 'Password updated.' }
  }, [session?.user.email])

  const deleteAccount = useCallback(async () => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { error } = await supabase.functions.invoke('delete-account', { body: { confirm: true } })
    if (error) return { error: error.message }
    const signedOut = await supabase.auth.signOut({ scope: 'local' })
    return signedOut.error ? { error: signedOut.error.message } : { notice: 'Your account was deleted.' }
  }, [])

  return {
    configured: supabaseConfigured,
    session,
    recoveryRequired,
    authLoading,
    status,
    error,
    signIn,
    signUp,
    signOut,
    requestPasswordReset,
    updateRecoveryPassword,
    updateProfile,
    getAvatarUrl,
    updateEmail,
    updatePassword,
    deleteAccount,
    retrySync: () => {
      if (session && readyUserId === session.user.id) setSaveRetry(value => value + 1)
      else setLoadRetry(value => value + 1)
    },
  }
}
