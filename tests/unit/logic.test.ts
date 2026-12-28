import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../../src/data/exercises'
import { BALANCED, ORIGINAL, ROUTINES } from '../../src/data/routines'
import { exerciseSchema, routineSchema, type BandId, type Feel, type RoutineItem, type Session } from '../../src/data/schema'
import { addDays, dayIndex, weekOf, weekStart } from '../../src/logic/dates'
import { applyOption, countSets, describeChanges, makeEntry, setsByMuscle, suggest, timeLeft } from '../../src/logic/workout'

const library = new Map(EXERCISES.map((e) => [e.id, e]))
const by = (r: typeof BALANCED) => Object.fromEntries(setsByMuscle(r, library).map((x) => [x.muscle, x.sets]))
const total = (r: typeof BALANCED) => r.days.reduce((n, d) => n + countSets(d.items), 0)

describe('starting data', () => {
  it('is valid, with every reference pointing to a real exercise', () => {
    for (const e of EXERCISES) { exerciseSchema.parse(e); for (const x of [e.harder, e.easier]) if (x) expect(library.has(x)).toBe(true) }
    expect(library.size).toBe(EXERCISES.length)
    for (const r of ROUTINES) { routineSchema.parse(r); for (const d of r.days) for (const i of d.items) expect(library.has(i.exerciseId), i.exerciseId).toBe(true) }
  })
  it('matches the approved balanced routine', () => {
    expect(BALANCED.days.map((d) => countSets(d.items))).toEqual([15, 16, 0, 17, 16, 0, 0])
    expect(by(BALANCED)).toEqual({ Hamstrings: 7, Biceps: 5, 'Outer arm': 4, Shoulders: 6, Back: 9, Chest: 8, Thighs: 10, Glutes: 3, Calves: 5, Core: 5, 'Outer hips': 2 })
    expect(total(BALANCED)).toBe(64)
  })
  it('matches the original brief', () => {
    expect(ORIGINAL.days.map((d) => countSets(d.items))).toEqual([14, 14, 0, 12, 16, 0, 0])
    expect(total(ORIGINAL)).toBe(56)
    const t = (d: number, id: string) => { const i = ORIGINAL.days[d]!.items.find((x) => x.exerciseId === id)!; return [i.sets, i.max] }
    expect(t(0, 'push-up')).toEqual([3, 30]); expect(t(1, 'squat')).toEqual([3, 20]); expect(t(1, 'reverse-lunge')).toEqual([3, 15]); expect(t(3, 'pike-push-up')).toEqual([2, 20]); expect(t(4, 'dead-bug')).toEqual([2, 20])
  })
})

describe('dates', () => {
  it('starts the week on Monday, across a year end', () => {
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect(weekOf('2026-12-31')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    expect(dayIndex('2026-12-28')).toBe(0)
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
})

const session = (n: number, item: RoutineItem, value: number, feel?: Feel, band?: BandId): Session => {
  const entry = makeEntry(library.get(item.exerciseId)!, item, band)
  entry.sets = entry.sets.map(() => ({ status: 'done', ...(entry.side === 'none' ? { value } : { left: value, right: value }), ...(feel ? { feel } : {}) }))
  return { id: `s${n}`, status: 'done', date: `2026-12-0${n}`, planDate: `2026-12-0${n}`, name: 'x', startedAt: n, current: 0, entries: [entry] }
}
const squat: RoutineItem = { id: 'a', exerciseId: 'squat', sets: 3, min: 20, max: 20 }
const curl: RoutineItem = { id: 'b', exerciseId: 'kneeling-curl', sets: 3, min: 15, max: 20 }
const ask = (item: RoutineItem, s: Session[]) => suggest(library.get(item.exerciseId)!, item, s, library)

describe('suggestions', () => {
  it('needs two comfortable sessions in a row at the target', () => {
    expect(ask(squat, [session(1, squat, 20, 'comfortable')])).toBeUndefined()
    expect(ask(squat, [session(1, squat, 20, 'comfortable'), session(2, squat, 20, 'manageable')])).toBeUndefined()
    expect(ask(squat, [session(1, squat, 20, 'comfortable'), session(2, squat, 19, 'comfortable')])).toBeUndefined()
    expect(ask(squat, [session(1, squat, 20), session(2, squat, 20)])).toBeUndefined()
    const s = ask(squat, [session(1, squat, 20, 'comfortable'), session(2, squat, 21, 'comfortable')])!
    expect(s.options[0]).toMatchObject({ kind: 'target', min: 25, max: 25, hint: 'The increase you planned' })
    expect(s.options.at(-1)!.kind).toBe('stay')
  })
  it('offers the next band, and nothing beyond black', () => {
    const s = (b: BandId) => ask(curl, [session(1, curl, 20, 'comfortable', b), session(2, curl, 20, 'comfortable', b)])!.options
    expect(s('blue')[0]).toMatchObject({ kind: 'band', band: 'yellow' })
    expect(s('black').some((o) => o.kind === 'band')).toBe(false)
  })
  it('ignores sessions with a different band or target', () => {
    expect(ask(curl, [session(1, curl, 20, 'comfortable', 'blue'), session(2, curl, 20, 'comfortable', 'yellow')])).toBeUndefined()
    expect(ask({ ...squat, min: 25, max: 25 }, [session(1, squat, 25, 'comfortable'), session(2, squat, 25, 'comfortable')])).toBeUndefined()
  })
  it('offers something easier when sets fall short or hurt', () => {
    expect(ask(curl, [session(1, curl, 10, undefined, 'yellow'), session(2, curl, 11, undefined, 'yellow')])).toMatchObject({ direction: 'down', options: [{ kind: 'band', band: 'blue' }, { kind: 'target', min: 10, max: 15 }, { kind: 'stay' }] })
    expect(ask(squat, [session(1, squat, 20, 'uncomfortable'), session(2, squat, 20, 'uncomfortable')])!.direction).toBe('down')
  })
  it('does not push push-ups past 30 reps', () => {
    const p: RoutineItem = { id: 'p', exerciseId: 'push-up', sets: 3, min: 30, max: 30 }
    expect(ask(p, [session(1, p, 30, 'comfortable'), session(2, p, 30, 'comfortable')])!.options.map((o) => o.kind)).toEqual(['slow', 'swap', 'stay'])
  })
  it('changes only what was chosen', () => {
    expect(applyOption(squat, { kind: 'target', label: '', hint: '', min: 25, max: 25 })).toEqual({ ...squat, min: 25, max: 25 })
    expect(applyOption(squat, { kind: 'stay', label: '', hint: '' })).toEqual(squat)
  })
})

describe('routine edits', () => {
  it('lists every change in plain words', () => {
    const n = (id: string) => library.get(id)!.name
    expect(describeChanges([squat, curl], [{ ...curl, band: 'red' }, { ...squat, min: 25, max: 25 }], n)).toEqual(['Kneeling band curl: Red band', 'Bodyweight squats: 3 × 20 becomes 3 × 25', 'Change the order'])
    expect(describeChanges([squat, curl], [{ ...curl, disabled: true }], n)).toEqual(['Remove bodyweight squats', 'Pause kneeling band curl'])
    expect(describeChanges([squat], [squat], n)).toEqual([])
  })
})

it('keeps the rest timer right after the phone was locked', () => {
  expect(timeLeft({ endAt: 100_000, left: 75 }, 40_500)).toBe(60)
  expect(timeLeft({ endAt: 100_000, left: 75 }, 500_000)).toBe(0)
  expect(timeLeft({ endAt: null, left: 33 }, 500_000)).toBe(33)
})
