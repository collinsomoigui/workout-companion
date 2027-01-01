import { db, DEFAULT_SETTINGS, prepare } from './db'
import { ROUTINES } from './routines'
import { backupSchema, type Backup, type Exercise, type Routine, type RoutineItem, type Session, type Settings } from './schema'
import { activeItems, applyOption, historyOf, makeEntry, type Option } from '../logic/workout'
import { today } from '../logic/dates'

/* Screens call these functions and never write to storage themselves. */

export const newId = () => crypto.randomUUID()
export const saveSettings = (changes: Partial<Settings>) => db.settings.update('app', changes)

export async function startWorkout(planDate: string, index: number): Promise<Session> {
  return db.transaction('rw', [db.sessions, db.exercises, db.routines, db.settings], async () => {
    const running = await db.sessions.where('status').equals('active').first()
    if (running) return running
    const settings = (await db.settings.get('app')) ?? DEFAULT_SETTINGS
    const routine = (await db.routines.get(settings.routineId))!
    const past = await db.sessions.toArray()
    const plan = routine.days[index]!
    const entries = []
    for (const item of activeItems(plan.items)) {
      const ex = await db.exercises.get(item.exerciseId)
      if (ex && !ex.removed) entries.push(makeEntry(ex, item, historyOf(ex.id, past)[0]?.entry.band))
    }
    const session: Session = { id: newId(), status: 'active', date: today(), planDate, name: plan.name, startedAt: Date.now(), current: 0, entries }
    await db.sessions.add(session)
    return session
  })
}

/** Changes a saved workout. The change is written straight away, so nothing is lost if the app closes. */
export const editSession = (id: string, change: (s: Session) => void) =>
  db.sessions.where('id').equals(id).modify((s) => { change(s) })

export async function finishWorkout(id: string, note: string) {
  await db.transaction('rw', db.sessions, db.days, async () => {
    const s = await db.sessions.get(id)
    if (!s) return
    delete s.timer
    await db.sessions.put({ ...s, status: 'done', finishedAt: s.finishedAt ?? Date.now(), ...(note.trim() ? { note: note.trim() } : {}) })
    await setDay(s.planDate, { done: true })
  })
}
export const deleteSession = (id: string) => db.sessions.delete(id)

export async function setDay(date: string, change: { done?: boolean; protein?: number }) {
  await db.days.put({ ...(await db.days.get(date)), date, ...change })
}

export async function saveDayItems(routineId: Routine['id'], index: number, items: RoutineItem[]) {
  await db.routines.where('id').equals(routineId).modify((r) => { r.days[index]!.items = items })
}
export async function restoreRoutine(id: Routine['id']) {
  await db.routines.put(structuredClone(ROUTINES.find((r) => r.id === id)!))
}

export async function answerSuggestion(exerciseId: string, sessionId: string, option?: Option, dayIndexes: number[] = []) {
  await db.transaction('rw', db.settings, db.routines, async () => {
    const s = (await db.settings.get('app'))!
    await db.settings.update('app', { answered: { ...s.answered, [exerciseId]: sessionId } })
    if (option && option.kind !== 'stay') {
      await db.routines.where('id').equals(s.routineId).modify((r) => {
        for (const i of dayIndexes) r.days[i]!.items = r.days[i]!.items.map((x) => (x.exerciseId === exerciseId ? applyOption(x, option) : x))
      })
    }
  })
}

export const saveExercise = (ex: Exercise) => db.exercises.put({ ...ex, edited: true })
/** Takes an exercise out of the library and both routines. Past workouts keep their own copy. */
export async function removeExercise(id: string) {
  await db.transaction('rw', db.exercises, db.routines, async () => {
    await db.exercises.update(id, { removed: true })
    await db.routines.toCollection().modify((r) => { for (const d of r.days) d.items = d.items.filter((i) => i.exerciseId !== id) })
  })
}
export const bringBackExercise = (id: string) => db.exercises.update(id, { removed: false })

export async function makeBackup(): Promise<Backup> {
  const [exercises, routines, sessions, days, checkins, settings] = await Promise.all([
    db.exercises.toArray(), db.routines.toArray(), db.sessions.toArray(), db.days.toArray(), db.checkins.toArray(), db.settings.get('app'),
  ])
  return { app: 'workout-companion', version: 1, exportedAt: new Date().toISOString(), exercises, routines, sessions, days, checkins, settings: settings ?? DEFAULT_SETTINGS }
}

export function readBackup(text: string): { ok: true; backup: Backup } | { ok: false; message: string } {
  let data: unknown
  try { data = JSON.parse(text) } catch { return { ok: false, message: 'This file is not a workout backup. Choose the .json file you exported from this app.' } }
  const result = backupSchema.safeParse(data)
  if (result.success) return { ok: true, backup: result.data }
  const mine = typeof data === 'object' && data !== null && 'app' in data && data.app === 'workout-companion'
  return { ok: false, message: mine ? 'This backup is damaged or incomplete, so nothing was imported. Try an older backup.' : 'This file is not a workout backup. Choose the .json file you exported from this app.' }
}

const tables = () => [db.exercises, db.routines, db.sessions, db.days, db.checkins, db.settings]

/**
 * Merge adds workouts, ticks and check-ins that are missing here, and keeps this device's routine and settings.
 * Replace swaps everything for what is in the backup, except the theme, which belongs to the device.
 */
export async function importBackup(b: Backup, mode: 'merge' | 'replace') {
  await db.transaction('rw', tables(), async () => {
    if (mode === 'replace') {
      const theme = (await db.settings.toCollection().first())?.theme ?? b.settings.theme
      await Promise.all(tables().map((t) => t.clear()))
      await db.exercises.bulkPut(b.exercises)
      await db.routines.bulkPut(b.routines)
      await db.settings.put({ ...b.settings, theme })
      await db.sessions.bulkPut(b.sessions)
      await db.days.bulkPut(b.days)
      await db.checkins.bulkPut(b.checkins)
      return
    }
    const have = async (t: { toCollection(): { primaryKeys(): PromiseLike<unknown[]> } }) => new Set(await t.toCollection().primaryKeys())
    const [ex, se, ch] = [await have(db.exercises), await have(db.sessions), await have(db.checkins)]
    await db.exercises.bulkAdd(b.exercises.filter((x) => !ex.has(x.id)))
    await db.sessions.bulkAdd(b.sessions.filter((x) => !se.has(x.id) && x.status === 'done'))
    await db.checkins.bulkAdd(b.checkins.filter((x) => !ch.has(x.id)))
    for (const d of b.days) {
      const mine = await db.days.get(d.date)
      await db.days.put({ ...d, ...mine, ...(d.done || mine?.done ? { done: true } : {}) })
    }
  })
  await prepare()
}

export async function resetEverything() {
  await db.transaction('rw', tables(), async () => { await Promise.all(tables().map((t) => t.clear())) })
  await prepare()
}
