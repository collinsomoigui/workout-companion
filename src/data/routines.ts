import type { Routine, RoutineDay, RoutineItem } from './schema'

type Row = [exerciseId: string, sets: number, min: number, max?: number]
const day = (key: string, name: string, focus: string, rows: Row[]): RoutineDay => ({
  type: 'workout', name, focus,
  items: rows.map(([exerciseId, sets, min, max = min], i): RoutineItem => ({ id: `${key}-${i + 1}`, exerciseId, sets, min, max })),
})
const recovery = (focus: string): RoutineDay => ({ type: 'recovery', name: 'Recovery', focus, items: [] })
const rest: RoutineDay = { type: 'rest', name: 'Rest', focus: 'Full rest day', items: [] }

/** Approved on 28 December 2026. */
export const BALANCED: Routine = {
  id: 'balanced', name: 'Balanced routine',
  days: [
    day('b-mon', 'Upper Body A', 'Chest, back, shoulders and arms', [['push-up', 3, 30], ['kneeling-row', 3, 15, 20], ['pull-apart', 2, 20], ['kneeling-curl', 3, 15, 20], ['hammer-curl', 2, 15, 20], ['close-push-up', 2, 30]]),
    day('b-tue', 'Lower Body A', 'Legs, glutes and calves', [['squat', 3, 20], ['reverse-lunge', 2, 15], ['ham-curl', 3, 12, 15], ['band-bridge', 3, 20], ['lateral-walk', 2, 20], ['calf-raise', 3, 20]]),
    recovery('Optional walk, light mobility'),
    day('b-thu', 'Upper Body B', 'Back, lats, chest, shoulders and arms', [['pulldown', 3, 15, 20], ['kneeling-row', 3, 15, 20], ['wide-push-up', 3, 30], ['pike-push-up', 2, 8, 12], ['side-raise', 2, 12, 15], ['kneeling-curl', 2, 15, 20], ['hammer-curl', 2, 15, 20]]),
    day('b-fri', 'Lower Body B + Core', 'Legs, hamstrings and core', [['squat', 3, 20], ['reverse-lunge', 2, 15], ['single-rdl', 2, 10, 12], ['long-bridge', 2, 12, 15], ['calf-raise', 2, 20], ['plank', 3, 20, 30], ['dead-bug', 2, 10]]),
    recovery('Optional light activity'),
    rest,
  ],
}

/** The routine from the original brief, kept so it can be switched back on. */
export const ORIGINAL: Routine = {
  id: 'original', name: 'Original routine',
  days: [
    day('o-mon', 'Upper Body A', 'Chest, back, shoulders and arms', [['push-up', 3, 30], ['bent-row', 3, 20], ['pull-apart', 2, 20], ['close-push-up', 2, 30], ['self-curl', 2, 20], ['kneeling-curl', 2, 20]]),
    day('o-tue', 'Lower Body A', 'Legs, glutes and calves', [['squat', 3, 20], ['reverse-lunge', 3, 15], ['band-bridge', 3, 20], ['lateral-walk', 2, 20], ['calf-raise', 3, 20]]),
    recovery('Optional walk, light mobility'),
    day('o-thu', 'Upper Body B', 'Back, lats, chest, shoulders and arms', [['seated-row', 3, 20], ['wide-push-up', 3, 30], ['single-row', 2, 20], ['pike-push-up', 2, 20], ['close-push-up', 2, 30]]),
    day('o-fri', 'Lower Body B + Core', 'Legs, hamstrings and core', [['squat', 3, 20], ['reverse-lunge', 2, 15], ['good-morning', 2, 20], ['bridge', 2, 20], ['calf-raise', 2, 20], ['plank', 3, 20, 30], ['dead-bug', 2, 20]]),
    recovery('Optional light activity'),
    rest,
  ],
}
export const ROUTINES = [BALANCED, ORIGINAL]
