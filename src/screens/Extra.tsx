import { useState, type ChangeEvent } from 'react'
import { answerSuggestion, newId } from '../data/actions'
import { db } from '../data/db'
import { MEASURES } from '../data/schema'
import { DAY_NAMES, longDate, today } from '../logic/dates'
import { activeItems } from '../logic/workout'
import { go, type AppData } from '../ui/hooks'
import { BackLink, Button, Card, Field, field, Icon, Screen, Title, useFeedback } from '../ui/kit'
import { suggestions } from './Today'

/** A suggested next step. The routine changes only after a choice and a tap on Update. */
export function NextStep({ data, id }: { data: AppData; id: string }) {
  const s = suggestions(data).find((x) => x.exerciseId === id), ex = data.library.get(id)
  const on = data.routine.days.flatMap((d, i) => (activeItems(d.items).some((x) => x.exerciseId === id) ? [i] : []))
  const [pick, setPick] = useState(-1)
  const [days, setDays] = useState(on)
  const { say } = useFeedback()
  if (!s || !ex) return <Screen head={<><BackLink to="/today">Today</BackLink><Title sub="Your routine is up to date.">Nothing to adjust</Title></>}><Button look="outline" small className="self-start" onClick={() => go('/today')}>Back to Today</Button></Screen>
  const option = s.options[pick]
  const save = async () => {
    const before = { routine: data.routine, answered: data.settings.answered }
    await answerSuggestion(id, s.sessionId, option, days)
    say(option!.kind === 'stay' ? 'Kept as it is' : 'Routine updated', option!.kind === 'stay' ? undefined : async () => { await db.routines.put(before.routine); await db.settings.update('app', { answered: before.answered }) })
    go('/today')
  }
  return (
    <Screen narrow head={<><BackLink to="/today">Today</BackLink>
      <Title sub={`${ex.name}. ${s.reason}`}>{s.direction === 'up' ? 'Ready for a little more?' : 'Want to ease this one?'}</Title></>}>
      <div role="group" aria-label={`Options for ${ex.name}`} className="flex flex-col gap-2.5">{s.options.map((o, i) => (
        <button key={i} type="button" aria-pressed={pick === i} onClick={() => setPick(i)} className={`flex min-h-[76px] items-center gap-3.5 rounded-[22px] px-4 py-3 text-left ${pick === i ? 'border-2 border-accent bg-raised' : 'border border-edge bg-card'}`}><span aria-hidden="true" className={`size-6 shrink-0 rounded-full ${pick === i ? 'border-[7px] border-accent' : 'border-[1.5px] border-edge'}`} /><span className="flex flex-col gap-0.5"><span className="text-base font-semibold">{o.label}</span><span className="text-sm text-muted">{o.hint}</span></span></button>))}</div>
      {on.length > 1 && option && option.kind !== 'stay' && <div role="group" aria-label="Use this on" className="flex flex-col gap-2"><span className="text-sm text-muted">Use this on</span><div className="flex gap-2">{on.map((i) => { const y = days.includes(i); return <button key={i} type="button" aria-pressed={y} onClick={() => setDays(y ? days.filter((d) => d !== i) : [...days, i])} className={`min-h-11 flex-1 rounded-full text-sm font-semibold ${y ? 'border-2 border-accent bg-raised' : 'border border-edge'}`}>{DAY_NAMES[i]}</button> })}</div></div>}
      <p className="text-center text-sm leading-relaxed text-muted">Your routine stays the same until you confirm here.</p>
      <Button disabled={!option || (option.kind !== 'stay' && !days.length)} onClick={save}>{option?.kind === 'stay' ? 'Keep my routine' : 'Update my routine'}</Button>
      <Button look="text" small onClick={async () => { await answerSuggestion(id, s.sessionId); say('We will ask again after your next session'); go('/today') }}>Decide later</Button>
    </Screen>
  )
}

async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.8)
}
export function CheckinForm({ data }: { data: AppData }) {
  const [m, setM] = useState<Record<string, string>>({})
  const [push, setPush] = useState(''), [note, setNote] = useState(''), [photos, setPhotos] = useState<string[]>([]), [error, setError] = useState('')
  const { say } = useFeedback()
  const last = data.checkins[0]
  const num = (t: string) => Number(t.replace(',', '.'))
  const bad = (id: string) => { const t = m[id]; return t && !(num(t) >= 1 && num(t) <= 300) ? 'Enter a number between 1 and 300.' : undefined }
  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, 3 - photos.length)
    e.target.value = ''
    try { const more = await Promise.all(files.map(shrink)); setPhotos((p) => [...p, ...more].slice(0, 3)); setError('') } catch { setError('That photo could not be read. Try another one, or a JPG or PNG.') }
  }
  const save = async () => {
    const measures = Object.fromEntries(Object.entries(m).filter(([, t]) => t).map(([k, t]) => [k, Math.round(num(t) * 10) / 10]))
    if (MEASURES.some((x) => bad(x.id))) { setError('Check the measurements marked above.'); return }
    if (!Object.keys(measures).length && !push && !photos.length) { setError('Add at least one measurement, photo or push-up result.'); return }
    await db.checkins.add({ id: newId(), date: today(), measures, photos, ...(push ? { pushups: Math.min(500, Number(push)) } : {}), ...(note.trim() ? { note: note.trim() } : {}) })
    say('Check-in saved'); go('/progress/checkins')
  }
  return (
    <Screen narrow head={<><BackLink to="/progress/checkins">Check-ins</BackLink>
      <Title sub={`${longDate(today())}. Every part is optional.`}>Check-in</Title></>}>
      <Card title="Tape measurements" side="cm"><p className="-mt-1 text-sm leading-relaxed text-muted">Relax the muscle, keep the tape snug, and measure at the same spot each time.</p>
        <div className="grid grid-cols-2 gap-3">{MEASURES.map((x) => <Field key={x.id} label={x.name} error={bad(x.id)}>{(p) => <input {...p} inputMode="decimal" value={m[x.id] ?? ''} placeholder={last?.measures[x.id] ? `Last ${last.measures[x.id]}` : ''} onChange={(e) => setM({ ...m, [x.id]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 5) })} className={field} />}</Field>)}</div></Card>
      <Card title="Push-up test"><Field label="Good push-ups in one go. Stop when your form slips.">{(p) => <input {...p} inputMode="numeric" value={push} placeholder={last?.pushups !== undefined ? `Last ${last.pushups}` : ''} onChange={(e) => setPush(e.target.value.replace(/\D/g, '').slice(0, 3))} className={field} />}</Field></Card>
      <Card title="Photos" side="Up to 3"><p className="-mt-1 text-sm leading-relaxed text-muted">Use the same place, light and distance each time. Front, side and back work well. They are never uploaded.</p>
        {photos.length > 0 && <div className="grid grid-cols-3 gap-2">{photos.map((p, i) => <div key={i} className="relative"><img src={p} alt={`New photo ${i + 1}`} className="aspect-[3/4] w-full rounded-xl object-cover" /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))} className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full bg-bg text-ink"><Icon name="close" size={20} /></button></div>)}</div>}
        {photos.length < 3 && <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-edge px-4 text-[15px] font-semibold focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent">Add photos<input type="file" accept="image/*" multiple onChange={add} className="sr-only" /></label>}</Card>
      <Field label="Note, optional">{(p) => <textarea {...p} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} py-3`} />}</Field>
      {error && <p role="alert" className="text-sm font-semibold text-warn">{error}</p>}
      <Button onClick={save}>Save check-in</Button>
    </Screen>
  )
}
