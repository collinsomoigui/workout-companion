import { bandOf, BANDS, MUSCLES, type BandId, type Entry, type Exercise, type Muscle, type Routine, type RoutineItem, type Session, type SetLog, type Side, type Target, type Unit } from '../data/schema'

export const SIDE_NAMES: Record<Exclude<Side, 'none'>, [string, string]> = {
  arm: ['Left arm', 'Right arm'], leg: ['Left leg', 'Right leg'], side: ['Left side', 'Right side'], direction: ['To the left', 'To the right'],
}
const PER: Record<Side, string> = { none: '', arm: ' per arm', leg: ' per leg', side: ' per side', direction: ' each way' }

export const amount = (t: Pick<Target, 'min' | 'max'>) => (t.min === t.max ? `${t.max}` : `${t.min}–${t.max}`)
export const targetText = (t: Target, unit: Unit, side: Side) => `${t.sets} ${t.sets === 1 ? 'set' : 'sets'} of ${amount(t)} ${unit}${PER[side]}`
export const setTotal = (s: SetLog) => (s.status === 'done' ? (s.value ?? (s.left ?? 0) + (s.right ?? 0)) : 0)
export const entryTotal = (e: Entry) => e.sets.reduce((n, s) => n + setTotal(s), 0)
export const setText = (s: SetLog, unit: Unit) => (s.status === 'skipped' ? 'Skipped' : s.status === 'todo' ? 'Not done' : s.value !== undefined ? `${s.value} ${unit}` : `L ${s.left ?? 0}, R ${s.right ?? 0}`)

export const setsDone = (s: Session) => s.entries.reduce((n, e) => n + e.sets.filter((x) => x.status === 'done').length, 0)
export const setsPlanned = (s: Session) => s.entries.reduce((n, e) => n + e.sets.length, 0)
export const entryClosed = (e: Entry) => e.sets.every((s) => s.status !== 'todo')
export const activeItems = (items: RoutineItem[]) => items.filter((i) => !i.disabled)
export const countSets = (items: RoutineItem[]) => activeItems(items).reduce((n, i) => n + i.sets, 0)
/** A rough length in minutes, to the nearest 5: a warm-up, then each set with its rest. */
export const minutes = (items: RoutineItem[], rest: number, library: Map<string, Exercise>) => {
  const seconds = activeItems(items).reduce((n, i) => n + i.sets * ((library.get(i.exerciseId)?.side ?? 'none') === 'none' ? 45 : 80), 0)
  return Math.round((6 + (seconds + countSets(items) * rest) / 60) / 5) * 5
}
/** The main muscles a day trains. */
export const dayMuscles = (items: RoutineItem[], library: Map<string, Exercise>) => new Set(activeItems(items).flatMap((i) => library.get(i.exerciseId)?.muscle ?? []))
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

export function makeEntry(ex: Exercise, item: RoutineItem, lastBand?: BandId): Entry {
  const { sets, min, max, slow } = item
  return {
    id: item.id, exerciseId: ex.id, name: ex.name, muscle: ex.muscle, unit: ex.unit, side: ex.side, equipment: ex.equipment,
    target: slow ? { sets, min, max, slow } : { sets, min, max },
    ...(ex.equipment === 'band' && (item.band ?? lastBand) ? { band: item.band ?? lastBand } : {}),
    sets: Array.from({ length: sets }, () => ({ status: 'todo' as const })),
  }
}

/** Planned sets a week for each main muscle, most first. */
export function setsByMuscle(routine: Routine, library: Map<string, Exercise>): { muscle: Muscle; sets: number }[] {
  const n = new Map<Muscle, number>()
  for (const d of routine.days) for (const i of activeItems(d.items)) {
    const m = library.get(i.exerciseId)?.muscle
    if (m) n.set(m, (n.get(m) ?? 0) + i.sets)
  }
  return MUSCLES.filter((m) => n.has(m)).map((m) => ({ muscle: m, sets: n.get(m)! })).sort((a, b) => b.sets - a.sets)
}
export function doneByMuscle(sessions: Session[]): Map<Muscle, number> {
  const n = new Map<Muscle, number>()
  for (const s of sessions) for (const e of s.entries) n.set(e.muscle, (n.get(e.muscle) ?? 0) + e.sets.filter((x) => x.status === 'done').length)
  return n
}

export interface Past { session: Session; entry: Entry }
/** Every finished workout that includes this exercise, newest first. */
export const historyOf = (exerciseId: string, sessions: Session[]): Past[] =>
  sessions.filter((s) => s.status === 'done')
    .sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)
    .flatMap((session) => session.entries.filter((e) => e.exerciseId === exerciseId && e.sets.some((x) => x.status === 'done')).map((entry) => ({ session, entry })))

const low = (s: SetLog) => (s.value !== undefined ? s.value : Math.min(s.left ?? 0, s.right ?? 0))

export type Option =
  | { kind: 'target'; label: string; hint: string; min: number; max: number }
  | { kind: 'slow'; label: string; hint: string }
  | { kind: 'band'; label: string; hint: string; band: BandId }
  | { kind: 'swap'; label: string; hint: string; exerciseId: string }
  | { kind: 'stay'; label: string; hint: string }
export interface Suggestion { exerciseId: string; direction: 'up' | 'down'; reason: string; options: Option[]; sessionId: string }

/**
 * Looks at the last two workouts with this exercise. It only ever suggests: nothing changes until the change is confirmed.
 * Up: every set reached the top target and felt comfortable, twice in a row.
 * Down: sets fell short of the lower target, or felt uncomfortable, twice in a row.
 */
export function suggest(ex: Exercise, item: RoutineItem, sessions: Session[], library: Map<string, Exercise>): Suggestion | undefined {
  const past = historyOf(ex.id, sessions).slice(0, 2)
  if (past.length < 2) return
  const same = past.every(({ entry: e }) => e.target.min === item.min && e.target.max === item.max && !!e.target.slow === !!item.slow) && past[0]!.entry.band === past[1]!.entry.band
  if (!same) return
  const all = past.map((p) => p.entry.sets)
  const easy = all.every((sets) => sets.every((s) => s.status === 'done' && low(s) >= item.max && s.feel === 'comfortable'))
  const hard = all.every((sets) => sets.some((s) => s.status === 'done' && (low(s) < item.min || s.feel === 'uncomfortable')))
  if (!easy && !hard) return
  const options: Option[] = []
  const band = item.band ?? past[0]!.entry.band
  const at = BANDS.findIndex((b) => b.id === band)
  const label = ex.unit
  if (easy) {
    const next = BANDS[at + 1]
    if (ex.equipment === 'band' && at >= 0 && next) options.push({ kind: 'band', band: next.id, label: `Use the ${next.name} band`, hint: `${next.label}, one step up from ${bandOf(band)!.name}` })
    if (ex.equipment !== 'band' && (item.max < 30 || ex.unit === 'seconds')) {
      const by = ex.unit === 'seconds' ? 10 : 5
      options.push({ kind: 'target', min: item.min + by, max: item.max + by, label: `Go up to ${item.max + by} ${label}`, hint: ex.id === 'squat' && item.max === 20 ? 'The increase you planned' : 'A small step, same exercise' })
    }
    if (!item.slow && ex.unit === 'reps') options.push({ kind: 'slow', label: 'Lower for 3 seconds each rep', hint: 'Harder without adding reps' })
    const harder = ex.harder && library.get(ex.harder)
    if (harder && !harder.removed && ex.equipment !== 'band') options.push({ kind: 'swap', exerciseId: harder.id, label: `Switch to ${lower(harder.name)}`, hint: harder.equipment === 'backpack' ? 'Needs a loaded backpack' : 'A harder version' })
  } else {
    const prev = BANDS[at - 1]
    if (ex.equipment === 'band' && at > 0 && prev) options.push({ kind: 'band', band: prev.id, label: `Use the ${prev.name} band`, hint: `${prev.label}, one step down from ${bandOf(band)!.name}` })
    const by = ex.unit === 'seconds' ? 10 : item.min > 12 ? 5 : 2
    if (item.min - by >= 1) options.push({ kind: 'target', min: item.min - by, max: item.max - by, label: `Aim for ${amount({ min: item.min - by, max: item.max - by })} ${label}`, hint: 'Fewer, better reps' })
    const easier = ex.easier && library.get(ex.easier)
    if (easier && !easier.removed) options.push({ kind: 'swap', exerciseId: easier.id, label: `Switch to ${lower(easier.name)}`, hint: 'An easier version' })
  }
  options.push({ kind: 'stay', label: item.slow || ex.equipment === 'band' ? 'Keep it as it is' : `Stay at ${amount(item)} ${label}`, hint: easy ? 'Keep building control' : 'Give it more time' })
  return {
    exerciseId: ex.id, direction: easy ? 'up' : 'down', options, sessionId: past[0]!.session.id,
    reason: easy
      ? `You reached the target on every set in your last two sessions, with 4 or more left each time.`
      : `Some sets were short of the target or uncomfortable in your last two sessions.`,
  }
}
export const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function applyOption(item: RoutineItem, o: Option): RoutineItem {
  switch (o.kind) {
    case 'target': return { ...item, min: o.min, max: o.max }
    case 'slow': return { ...item, slow: true }
    case 'band': return { ...item, band: o.band }
    case 'swap': { const { band: _band, slow: _slow, ...rest } = item; return { ...rest, exerciseId: o.exerciseId } }
    case 'stay': return item
  }
}

/** Plain-language list of what an edit changes, shown before anything is saved. */
export function describeChanges(before: RoutineItem[], after: RoutineItem[], name: (id: string) => string): string[] {
  const out: string[] = []
  for (const b of before) if (!after.some((a) => a.id === b.id)) out.push(`Remove ${lower(name(b.exerciseId))}`)
  for (const a of after) {
    const b = before.find((x) => x.id === a.id)
    const n = name(a.exerciseId)
    if (!b) { out.push(`Add ${lower(n)}, ${a.sets} × ${amount(a)}`); continue }
    if (b.exerciseId !== a.exerciseId) out.push(`Replace ${lower(name(b.exerciseId))} with ${lower(n)}`)
    if (b.sets !== a.sets || b.min !== a.min || b.max !== a.max) out.push(`${n}: ${b.sets} × ${amount(b)} becomes ${a.sets} × ${amount(a)}`)
    if (!!b.slow !== !!a.slow) out.push(`${n}: ${a.slow ? 'lower for 3 seconds each rep' : 'normal lowering speed'}`)
    if (b.band !== a.band) out.push(`${n}: ${a.band ? `${bandOf(a.band)!.name} band` : 'no set band'}`)
    if (!!b.disabled !== !!a.disabled) out.push(`${a.disabled ? 'Pause' : 'Bring back'} ${lower(n)}`)
  }
  const order = (l: RoutineItem[], o: RoutineItem[]) => l.filter((x) => o.some((y) => y.id === x.id)).map((x) => x.id).join()
  if (order(before, after) !== order(after, before)) out.push('Change the order')
  return out
}

/* Rest timer. It stores the end time, not a countdown, so it is right after the phone has been locked. */
export const timeLeft = (t: { endAt: number | null; left: number }, now: number) => (t.endAt === null ? t.left : Math.max(0, Math.ceil((t.endAt - now) / 1000)))
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
