import Dexie, { type EntityTable } from 'dexie'
import type { Checkin, DayLog, Exercise, Routine, Session, Settings } from './schema'
import { EXERCISES } from './exercises'
import { ROUTINES } from './routines'

export const DEFAULT_SETTINGS: Settings = {
  id: 'app', routineId: 'balanced', theme: 'light', restSeconds: 75, autoRest: true, sound: true, proteinMeals: 4, backpack: false, answered: {},
}

export const db = new Dexie('workout-companion') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  routines: EntityTable<Routine, 'id'>
  sessions: EntityTable<Session, 'id'>
  days: EntityTable<DayLog, 'date'>
  checkins: EntityTable<Checkin, 'id'>
  settings: EntityTable<Settings, 'id'>
}
db.version(1).stores({ exercises: 'id', routines: 'id', sessions: 'id, status, date', days: 'date', checkins: 'id, date', settings: 'id' })
// The black and amber look arrived in January 2027. Devices that had never chosen a theme move to it once.
db.version(2).upgrade((tx) => tx.table('settings').where('id').equals('app').modify((s: Settings) => { if (s.theme === 'system') s.theme = 'light' }))

/** Adds anything missing, and refreshes built-in exercises that were never edited. Never touches edits or history. */
export async function prepare() {
  await db.transaction('rw', db.exercises, db.routines, db.settings, async () => {
    const saved = new Map((await db.exercises.toArray()).map((e) => [e.id, e]))
    await db.exercises.bulkPut(EXERCISES.filter((e) => !saved.get(e.id)?.edited && !saved.get(e.id)?.removed))
    for (const r of ROUTINES) if (!(await db.routines.get(r.id))) await db.routines.add(structuredClone(r))
    const s = await db.settings.get('app')
    await db.settings.put({ ...DEFAULT_SETTINGS, ...s })
  })
}
