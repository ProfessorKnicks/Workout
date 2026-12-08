import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from '../lib/supabase'

export type Macro = { calories: number; protein: number; carbs: number; fat: number }
export type Meal = { id: string; name: string; time: string; items: string; done: boolean } & Macro
export type DayLog = { meals: Meal[]; water: number; weight: number | null; workoutDone: boolean }
export type LeanState = { goals: Macro; schedule: string[]; days: Record<string, DayLog> }
type SyncStatus = 'local' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error'
type AuthResult = { error?: string; notice?: string }

const originalSchedule = [
  'Chest & shoulders · 1.5 mi run @ 7 mph',
  'Back & arms · 1.5 mi run @ 6.5 mph',
  'Soccer · evening',
  'Chest & back · 1.5 mi run @ 6.5 mph',
  'Arms & shoulders · 1 mi run @ 7 mph',
  'Recovery day',
  'Rest day',
]
const originalState: LeanState = {
  goals: { calories: 2450, protein: 170, carbs: 290, fat: 68 },
  schedule: originalSchedule,
  days: {},
}
const emptyDay = (): DayLog => ({ meals: [], water: 0, weight: null, workoutDone: false })

function normalize(value: unknown): LeanState | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Partial<LeanState>
  if (!candidate.goals || !candidate.days || !Array.isArray(candidate.schedule)) return null
  const days: Record<string, DayLog> = {}
  for (const [key, value] of Object.entries(candidate.days)) {
    if (!value || typeof value !== 'object') continue
    const day = value as Partial<DayLog>
    days[key] = {
      ...emptyDay(),
      ...day,
      meals: Array.isArray(day.meals) ? day.meals : [],
    }
  }
  return {
    goals: { ...originalState.goals, ...candidate.goals },
    schedule: originalSchedule.map((entry, index) => candidate.schedule?.[index] ?? entry),
    days,
  }
}

function mergeStates(local: LeanState, cloud: LeanState, localWinsSettings: boolean): LeanState {
  const days: Record<string, DayLog> = { ...cloud.days }
  for (const [key, localDay] of Object.entries(local.days)) {
    const cloudDay = days[key]
    if (!cloudDay) {
      days[key] = localDay
      continue
    }
    const meals = new Map(cloudDay.meals.map(meal => [meal.id, meal]))
    localDay.meals.forEach(meal => meals.set(meal.id, meal))
    days[key] = {
      meals: [...meals.values()],
      water: Math.max(localDay.water, cloudDay.water),
      weight: localDay.weight ?? cloudDay.weight,
      workoutDone: localDay.workoutDone || cloudDay.workoutDone,
    }
  }
  return {
    goals: localWinsSettings ? local.goals : cloud.goals,
    schedule: localWinsSettings ? local.schedule : cloud.schedule,
    days,
  }
}

function newerLocalSettings(local: LeanState, cloudUpdatedAt: string): boolean {
  const localUpdatedAt = localStorage.getItem('lean-data-updated-at')
  if (localUpdatedAt) return new Date(localUpdatedAt).getTime() > new Date(cloudUpdatedAt).getTime()
  const customGoals = JSON.stringify(local.goals) !== JSON.stringify(originalState.goals)
  const customSchedule = JSON.stringify(local.schedule) !== JSON.stringify(originalSchedule)
  return customGoals || customSchedule
}

export function useLeanSync(state: LeanState, setState: (value: LeanState) => void) {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(supabaseConfigured)
  const [status, setStatus] = useState<SyncStatus>('local')
  const [error, setError] = useState('')
  const [syncReady, setSyncReady] = useState(false)
  const [retry, setRetry] = useState(0)
  const busy = useRef(false)

  useEffect(() => {
    if (!supabase) return
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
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
      setSyncReady(false)
      setStatus('local')
      return
    }
    const client = supabase
    let canceled = false
    setSyncReady(false)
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

      const local = normalize(JSON.parse(localStorage.getItem('lean-data') ?? 'null')) ?? state
      const cloud = normalize(data?.data)
      const merged = cloud
        ? mergeStates(local, cloud, newerLocalSettings(local, data?.updated_at ?? '1970-01-01T00:00:00.000Z'))
        : local
      setState(merged)
      const { error: writeError } = await client.from('lean_user_data').upsert({
        user_id: session.user.id,
        data: merged,
        updated_at: new Date().toISOString(),
      })
      if (writeError) throw writeError
      if (canceled) return
      setSyncReady(true)
      setStatus('synced')
    })().catch((reason: unknown) => {
      if (canceled) return
      const message = reason instanceof Error ? reason.message : 'Could not sync your LEAN data.'
      setError(message)
      setStatus(navigator.onLine ? 'error' : 'offline')
      // Local logging remains available; a later online event or retry will try again.
    })

    return () => { canceled = true }
  // The first reconciliation should run once per signed-in account.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id, retry])

  useEffect(() => {
    if (!session || !supabase || !syncReady) return
    const client = supabase
    let canceled = false
    const timer = window.setTimeout(() => {
      if (busy.current) return
      busy.current = true
      setStatus('syncing')
      setError('')
      void (async () => {
        const { error: writeError } = await client.from('lean_user_data').upsert({
          user_id: session.user.id,
          data: state,
          updated_at: new Date().toISOString(),
        })
        if (canceled) return
        if (writeError) {
          setError(writeError.message)
          setStatus(navigator.onLine ? 'error' : 'offline')
        } else {
          setStatus('synced')
        }
      })().catch((reason: unknown) => {
        if (!canceled) {
          setError(reason instanceof Error ? reason.message : 'Could not sync your LEAN data.')
          setStatus(navigator.onLine ? 'error' : 'offline')
        }
      }).finally(() => { busy.current = false })
    }, 700)
    return () => { canceled = true; window.clearTimeout(timer) }
  }, [state, session?.user.id, syncReady, retry])

  useEffect(() => {
    const reconnect = () => setRetry(value => value + 1)
    window.addEventListener('online', reconnect)
    return () => window.removeEventListener('online', reconnect)
  }, [])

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

  return {
    configured: supabaseConfigured,
    session,
    authLoading,
    status,
    error,
    signIn,
    signUp,
    signOut,
    retrySync: () => setRetry(value => value + 1),
  }
}
