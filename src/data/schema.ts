import { z } from 'zod'

/* Every record the app stores is described here. The same descriptions check backup files on import. */

export const BANDS = [
  { id: 'green', name: 'Green', label: 'X-Light', colour: '#3FA66B', thickness: 3 },
  { id: 'blue', name: 'Blue', label: 'Light', colour: '#3B7DD8', thickness: 4 },
  { id: 'yellow', name: 'Yellow', label: 'Medium', colour: '#E8C33A', thickness: 5 },
  { id: 'red', name: 'Red', label: 'Heavy', colour: '#D5483F', thickness: 6 },
  { id: 'black', name: 'Black', label: 'X-Heavy', colour: '#101414', thickness: 7 },
] as const
export const bandId = z.enum(['green', 'blue', 'yellow', 'red', 'black'])
export type BandId = z.infer<typeof bandId>
export const bandOf = (id?: BandId) => BANDS.find((b) => b.id === id)

export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Outer arm', 'Triceps', 'Thighs', 'Hamstrings', 'Glutes', 'Outer hips', 'Calves', 'Core'] as const
export const muscle = z.enum(MUSCLES)
export type Muscle = z.infer<typeof muscle>

export const unit = z.enum(['reps', 'seconds', 'steps'])
export type Unit = z.infer<typeof unit>
export const equipment = z.enum(['bodyweight', 'band', 'backpack'])
export type Equipment = z.infer<typeof equipment>
/** What "left and right" is called for this exercise. `none` means both sides work together. */
export const side = z.enum(['none', 'arm', 'leg', 'side', 'direction'])
export type Side = z.infer<typeof side>

export const exerciseSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  muscle,
  unit,
  side,
  equipment,
  setup: z.string().max(600).optional(),
  steps: z.array(z.string().max(400)).max(12),
  safety: z.string().max(400).optional(),
  demo: z.object({ label: z.string(), url: z.string().url().startsWith('https://') }).optional(),
  harder: z.string().optional(),
  easier: z.string().optional(),
  custom: z.boolean().optional(),
  edited: z.boolean().optional(),
  removed: z.boolean().optional(),
})
export type Exercise = z.infer<typeof exerciseSchema>

export const LIMITS = { sets: 10, target: 200, value: 600 }
const count = z.number().int().min(0).max(LIMITS.value)

export const targetSchema = z.object({
  sets: z.number().int().min(1).max(LIMITS.sets),
  min: z.number().int().min(1).max(LIMITS.target),
  max: z.number().int().min(1).max(LIMITS.target),
  slow: z.boolean().optional(),
})
export type Target = z.infer<typeof targetSchema>

export const itemSchema = targetSchema.extend({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  band: bandId.optional(),
  disabled: z.boolean().optional(),
})
export type RoutineItem = z.infer<typeof itemSchema>

export const daySchema = z.object({
  type: z.enum(['workout', 'recovery', 'rest']),
  name: z.string().max(60),
  focus: z.string().max(200),
  items: z.array(itemSchema).max(30),
})
export type RoutineDay = z.infer<typeof daySchema>

export const routineSchema = z.object({
  id: z.enum(['balanced', 'original']),
  name: z.string(),
  days: z.array(daySchema).length(7),
})
export type Routine = z.infer<typeof routineSchema>

export const FEELS = [
  { id: 'comfortable', name: 'Comfortable', hint: '4 or more left' },
  { id: 'manageable', name: 'Manageable', hint: '2 or 3 left' },
  { id: 'challenging', name: 'Challenging', hint: '0 or 1 left' },
  { id: 'uncomfortable', name: 'Uncomfortable', hint: 'Pain or poor form' },
] as const
export const feel = z.enum(['comfortable', 'manageable', 'challenging', 'uncomfortable'])
export type Feel = z.infer<typeof feel>

export const setSchema = z.object({
  status: z.enum(['todo', 'done', 'skipped']),
  value: count.optional(),
  left: count.optional(),
  right: count.optional(),
  feel: feel.optional(),
})
export type SetLog = z.infer<typeof setSchema>

/** One exercise inside a workout. It copies the exercise and target of that day, so later edits never rewrite history. */
export const entrySchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  name: z.string(),
  muscle,
  unit,
  side,
  equipment,
  target: targetSchema,
  band: bandId.optional(),
  sets: z.array(setSchema).max(20),
  note: z.string().max(500).optional(),
})
export type Entry = z.infer<typeof entrySchema>

export const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const timerSchema = z.object({ total: z.number(), endAt: z.number().nullable(), left: z.number() })
export type Timer = z.infer<typeof timerSchema>

export const sessionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['active', 'done']),
  /** The day the workout was really done. */
  date: dateKey,
  /** The planned day it counts for. */
  planDate: dateKey,
  name: z.string(),
  startedAt: z.number(),
  finishedAt: z.number().optional(),
  warmedUp: z.boolean().optional(),
  current: z.number().int().min(0),
  entries: z.array(entrySchema).max(40),
  note: z.string().max(1000).optional(),
  timer: timerSchema.optional(),
})
export type Session = z.infer<typeof sessionSchema>

export const dayLogSchema = z.object({ date: dateKey, done: z.boolean().optional(), protein: z.number().int().min(0).max(12).optional() })
export type DayLog = z.infer<typeof dayLogSchema>

export const MEASURES = [
  { id: 'upperArmLeft', name: 'Left upper arm' },
  { id: 'upperArmRight', name: 'Right upper arm' },
  { id: 'chest', name: 'Chest' },
  { id: 'shoulders', name: 'Shoulders' },
  { id: 'waist', name: 'Waist' },
  { id: 'thigh', name: 'Thigh' },
] as const
export const checkinSchema = z.object({
  id: z.string().min(1),
  date: dateKey,
  measures: z.record(z.string(), z.number().min(1).max(300)),
  pushups: z.number().int().min(0).max(500).optional(),
  photos: z.array(z.string().startsWith('data:image/')).max(3),
  note: z.string().max(500).optional(),
})
export type Checkin = z.infer<typeof checkinSchema>

export const settingsSchema = z.object({
  id: z.literal('app'),
  routineId: z.enum(['balanced', 'original']),
  theme: z.enum(['system', 'dark', 'light']),
  restSeconds: z.number().int().min(15).max(300),
  autoRest: z.boolean(),
  sound: z.boolean(),
  proteinMeals: z.number().int().min(0).max(8),
  backpack: z.boolean(),
  lastExport: z.number().optional(),
  /** Suggestions already answered: exercise id to the workout that prompted them. */
  answered: z.record(z.string(), z.string()),
})
export type Settings = z.infer<typeof settingsSchema>

export const backupSchema = z.object({
  app: z.literal('workout-companion'),
  version: z.literal(1),
  exportedAt: z.string(),
  exercises: z.array(exerciseSchema),
  routines: z.array(routineSchema).min(1),
  sessions: z.array(sessionSchema),
  days: z.array(dayLogSchema),
  checkins: z.array(checkinSchema),
  settings: settingsSchema,
})
export type Backup = z.infer<typeof backupSchema>
