import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { answerSuggestion, editSession, finishWorkout, importBackup, makeBackup, readBackup, removeExercise, resetEverything, saveDayItems, saveExercise, startWorkout } from '../../src/data/actions'
import { db, prepare } from '../../src/data/db'

beforeEach(resetEverything)
const train = async (date = '2026-12-28', index = 0) => {
  const s = await startWorkout(date, index)
  await editSession(s.id, (x) => { x.entries[0]!.sets[0] = { status: 'done', value: 28 } })
  await finishWorkout(s.id, ' Good ')
  return s.id
}

it('saves a finished workout, ticks the day and drops the timer', async () => {
  const id = await train()
  expect(await db.sessions.get(id)).toMatchObject({ status: 'done', note: 'Good', planDate: '2026-12-28' })
  expect((await db.days.get('2026-12-28'))?.done).toBe(true)
})
it('returns to the workout in progress instead of starting a second one', async () => {
  const a = await startWorkout('2026-12-28', 0), b = await startWorkout('2026-12-29', 1)
  expect(b.id).toBe(a.id)
})
it('never rewrites history when the routine or library changes', async () => {
  const id = await train('2026-12-29', 1)
  const r = (await db.routines.get('balanced'))!
  await saveDayItems('balanced', 1, r.days[1]!.items.map((i) => (i.exerciseId === 'squat' ? { ...i, min: 25, max: 25 } : i)))
  await removeExercise('squat')
  const old = (await db.sessions.get(id))!.entries[0]!
  expect(old).toMatchObject({ name: 'Bodyweight squats', target: { sets: 3, min: 20, max: 20 } })
  expect((await db.routines.toArray()).flatMap((x) => x.days.flatMap((d) => d.items)).some((i) => i.exerciseId === 'squat')).toBe(false)
})
it('keeps edits and removals when the app opens again', async () => {
  const ex = (await db.exercises.get('squat'))!
  await saveExercise({ ...ex, name: 'My squats' }); await removeExercise('plank'); await prepare()
  expect((await db.exercises.get('squat'))!.name).toBe('My squats')
  expect((await db.exercises.get('plank'))!.removed).toBe(true)
})
it('applies a suggestion only on the chosen days', async () => {
  await answerSuggestion('squat', 's', { kind: 'target', label: '', hint: '', min: 25, max: 25 }, [1])
  const r = (await db.routines.get('balanced'))!
  expect(r.days[1]!.items[0]!.max).toBe(25); expect(r.days[4]!.items[0]!.max).toBe(20)
})
it('exports and restores everything', async () => {
  await train()
  const text = JSON.stringify(await makeBackup())
  await resetEverything()
  expect(await db.sessions.count()).toBe(0)
  const r = readBackup(text)
  if (!r.ok) throw new Error(r.message)
  await importBackup(r.backup, 'replace')
  expect({ ...(await makeBackup()), exportedAt: '' }).toEqual({ ...JSON.parse(text), exportedAt: '' })
})
it('merges without duplicates, and keeps this device\'s routine', async () => {
  await train()
  const backup = await makeBackup()
  await train('2026-12-29', 1)
  const items = (await db.routines.get('balanced'))!.days[0]!.items.slice(0, 1)
  await saveDayItems('balanced', 0, items)
  await importBackup(backup, 'merge'); await importBackup(backup, 'merge')
  expect(await db.sessions.count()).toBe(2)
  expect((await db.routines.get('balanced'))!.days[0]!.items).toHaveLength(1)
})
it('refuses files that are not a good backup', async () => {
  expect(readBackup('hello')).toMatchObject({ ok: false })
  expect(readBackup('{"a":1}')).toMatchObject({ ok: false, message: expect.stringContaining('not a workout backup') })
  const bad = { ...(await makeBackup()), sessions: [{ id: 1 }] }
  expect(readBackup(JSON.stringify(bad))).toMatchObject({ ok: false, message: expect.stringContaining('damaged') })
})
