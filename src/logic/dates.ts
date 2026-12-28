/* Dates are stored as local calendar days, such as 2026-12-28, so a late workout never lands on the wrong day. */
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const shortDay = (i: number) => DAY_NAMES[i]!.slice(0, 3)

export const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y!, m! - 1, d!, 12)
}
export const today = () => toKey(new Date())
export const addDays = (key: string, n: number) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}
/** Monday is 0 and Sunday is 6. */
export const dayIndex = (key: string) => (fromKey(key).getDay() + 6) % 7
export const weekStart = (key: string) => addDays(key, -dayIndex(key))
export const weekOf = (key: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(key), i))
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)

const format = (o: Intl.DateTimeFormatOptions) => (key: string) => new Intl.DateTimeFormat('en-GB', o).format(fromKey(key)).replace(',', '')
export const longDate = format({ weekday: 'long', day: 'numeric', month: 'long' })
export const mediumDate = format({ weekday: 'short', day: 'numeric', month: 'short' })
export const shortDate = format({ day: 'numeric', month: 'short' })
export const fullDate = format({ day: 'numeric', month: 'long', year: 'numeric' })
export const dayNumber = (key: string) => fromKey(key).getDate()
export const weekLabel = (start: string) => `${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(fromKey(start))} to ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(fromKey(addDays(start, 6)))}`
