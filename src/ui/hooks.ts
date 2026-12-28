import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import type { Checkin, DayLog, Exercise, Routine, Session, Settings } from '../data/schema'

const hash = () => window.location.hash.replace(/^#/, '') || '/today'
/** The address after the # decides which screen is open. This works on GitHub Pages without any server set-up. */
export const useRoute = () => useSyncExternalStore((f) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, hash)
export const go = (path: string, replace = false) => { if (replace) window.location.replace(`#${path}`); else window.location.hash = path }

export interface AppData {
  settings: Settings
  routine: Routine
  library: Map<string, Exercise>
  sessions: Session[]
  done: Session[]
  active?: Session
  days: Map<string, DayLog>
  checkins: Checkin[]
}
export function useAppData(): AppData | undefined {
  const raw = useLiveQuery(async () => {
    const settings = await db.settings.get('app')
    if (!settings) return undefined
    const [routine, exercises, sessions, days, checkins] = await Promise.all([db.routines.get(settings.routineId), db.exercises.toArray(), db.sessions.toArray(), db.days.toArray(), db.checkins.orderBy('date').reverse().toArray()])
    return routine ? { settings, routine, exercises, sessions, days, checkins } : undefined
  })
  return useMemo(() => {
    if (!raw) return undefined
    const sessions = raw.sessions.sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)
    return {
      settings: raw.settings, routine: raw.routine, checkins: raw.checkins, sessions,
      done: sessions.filter((s) => s.status === 'done'),
      active: sessions.find((s) => s.status === 'active'),
      library: new Map(raw.exercises.map((e) => [e.id, e])),
      days: new Map(raw.days.map((d) => [d.date, d])),
    }
  }, [raw])
}

/** The current time, refreshed while something on screen depends on it. */
export function useNow(every: number, on = true) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    if (!on) return
    const tick = () => set(Date.now())
    tick()
    const id = setInterval(tick, every)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [every, on])
  return now
}

/** Keeps the phone screen on during a workout, where the browser allows it. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let gone = false
    const ask = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      try { const l = await navigator.wakeLock.request('screen'); if (gone) void l.release(); else lock = l } catch { /* Low battery can refuse this. The workout still works. */ }
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => { gone = true; document.removeEventListener('visibilitychange', ask); void lock?.release() }
  }, [])
}

let audio: AudioContext | undefined
/** Phones only allow sound after a tap, so this is called from the button that starts the timer. */
export const readySound = () => { try { audio ??= new AudioContext(); void audio.resume() } catch { /* No sound available. */ } }
export function chime() {
  navigator.vibrate?.([200, 100, 200])
  if (!audio) return
  for (const [at, hz] of [[0, 660], [0.22, 880]] as const) {
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + at
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.45)
  }
}
