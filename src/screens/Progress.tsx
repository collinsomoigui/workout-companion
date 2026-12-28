import { useState } from 'react'
import { deleteSession, editSession } from '../data/actions'
import { db } from '../data/db'
import { bandOf, FEELS, LIMITS, MEASURES, type Entry, type Session, type SetLog } from '../data/schema'
import { addDays, dayNumber, fullDate, longDate, mediumDate, shortDate, shortDay, today, weekLabel, weekOf, weekStart } from '../logic/dates'
import { doneByMuscle, entryTotal, historyOf, plural, setsByMuscle, setsDone, setsPlanned, setText, SIDE_NAMES, targetText, type Past } from '../logic/workout'
import { go, type AppData } from '../ui/hooks'
import { BackLink, Button, Card, field, Icon, Title, useFeedback } from '../ui/kit'
import { weekCount } from './Today'

const TABS = [['muscles', 'Muscles'], ['exercises', 'Exercises'], ['history', 'History'], ['checkins', 'Check-ins']] as const

export function Progress({ data, tab, id }: { data: AppData; tab: string; id?: string }) {
  const weeks = Array.from({ length: 4 }, (_, i) => weekCount(data, addDays(today(), -7 * (i + 1)))).filter((w) => w.done > 0).length
  return (
    <div className="flex flex-col gap-4">
      <Title sub={data.done.length ? `${plural(data.done.length, 'workout')} logged${weeks ? `. Active in ${weeks} of the last 4 full weeks` : ''}.` : 'Your records build up here after each workout.'}>Progress</Title>
      <nav aria-label="Progress views" className="flex flex-wrap gap-1.5">{TABS.map(([k, n]) => <a key={k} href={`#/progress/${k}`} aria-current={tab === k ? 'page' : undefined} className={`inline-flex min-h-11 flex-auto items-center justify-center rounded-full px-2.5 text-sm font-semibold ${tab === k ? 'bg-accent text-on-accent' : 'border border-edge'}`}>{n}</a>)}</nav>
      {tab === 'exercises' ? <Exercises data={data} id={id} /> : tab === 'history' ? <History data={data} /> : tab === 'checkins' ? <Checkins data={data} /> : <Muscles data={data} />}
    </div>
  )
}

function Muscles({ data }: { data: AppData }) {
  const rows = setsByMuscle(data.routine, data.library), start = weekStart(today())
  const done = doneByMuscle(data.done.filter((s) => s.planDate >= start && s.planDate <= addDays(start, 6)))
  const top = Math.max(1, ...rows.map((r) => Math.max(r.sets, done.get(r.muscle) ?? 0)))
  return (
    <Card title="Sets a week, by main muscle">
      <p className="-mt-1 text-[13px] text-muted">Filled is done this week, outlined is planned. {data.routine.name}.</p>
      <ul className="flex flex-col gap-1">{rows.map(({ muscle, sets }) => {
        const n = done.get(muscle) ?? 0
        return (
          <li key={muscle} className="flex h-8 items-center gap-2.5 text-sm"><span className="w-[86px] shrink-0">{muscle}</span>
            <span aria-hidden="true" className="relative h-3 flex-1"><span className="absolute inset-y-0 left-0 rounded-r border border-edge bg-track/40" style={{ width: `${(sets / top) * 100}%` }} /><span className="absolute inset-y-0 left-0 rounded-r bg-accent" style={{ width: `${(n / top) * 100}%` }} /></span>
            <span className="w-14 shrink-0 text-right"><strong>{n}</strong><span className="text-muted"> of {sets}</span></span></li>
        )
      })}</ul>
      <details className="group border-t border-line pt-1"><summary className="flex min-h-11 items-center justify-between text-sm font-semibold text-accent">How to read this<span className="group-open:rotate-180"><Icon name="down" size={18} /></span></summary>
        <p className="text-[15px] leading-relaxed text-muted">Each set counts once, for its main muscle. Many exercises also train others: push-ups work the triceps, and rows work the biceps. Use this to spot gaps, not as a score to beat.</p></details>
    </Card>
  )
}

function Exercises({ data, id }: { data: AppData; id?: string }) {
  const names = new Map<string, string>()
  for (const s of data.done) for (const e of s.entries) if (!names.has(e.exerciseId) && e.sets.some((x) => x.status === 'done')) names.set(e.exerciseId, data.library.get(e.exerciseId)?.name ?? e.name)
  const chosen = id && names.has(id) ? id : [...names.keys()][0]
  const past = chosen ? historyOf(chosen, data.done) : []
  const [pick, setPick] = useState<[string?, string?]>([])
  if (!chosen) return <Card title="Nothing to compare yet"><p className="text-[15px] leading-relaxed text-muted">Finish a workout, and each exercise gets its own chart here.</p><Button look="outline" small onClick={() => go('/today')}>Go to Today</Button></Card>
  const chart = past.slice(0, 8).reverse(), top = Math.max(1, ...chart.map((p) => entryTotal(p.entry)))
  const key = (p: Past) => `${p.session.id}/${p.entry.id}`
  const a = past.find((p) => key(p) === pick[0]) ?? past[1], b = past.find((p) => key(p) === pick[1]) ?? past[0]!
  const unit = b.entry.unit, delta = past.length > 1 ? entryTotal(past[0]!.entry) - entryTotal(chart[0]!.entry) : 0
  const cell = (p: Past, i: number) => (p.entry.sets[i] ? setText(p.entry.sets[i]!, unit) : '–')
  return (
    <>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Exercise<select value={chosen} onChange={(e) => { setPick([]); go(`/progress/exercises/${e.target.value}`, true) }} className={field}>{[...names].sort((x, y) => x[1].localeCompare(y[1])).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <Card title={past.length < 2 ? 'One workout so far' : delta > 0 ? `${delta} more ${unit}` : delta < 0 ? `${-delta} fewer ${unit}` : 'Holding steady'}>
        <p className="-mt-1 text-[13px] text-muted">Total {unit} each workout{b.entry.side !== 'none' ? ', both sides together' : ''}{past.length > 1 ? `, since ${shortDate(chart[0]!.session.date)}` : ''}</p>
        <ul className="flex h-36 items-end gap-2">{chart.map((p, i) => {
          const n = entryTotal(p.entry)
          return <li key={key(p)} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" aria-label={`${fullDate(p.session.date)}: ${n} ${unit}`}><span aria-hidden="true" className="h-4 text-sm font-bold leading-none">{i === 0 || i === chart.length - 1 || chart.length < 6 ? n : ''}</span><span aria-hidden="true" className="w-6 rounded-t bg-accent" style={{ height: `${(n / top) * 92}px` }} /><span aria-hidden="true" className="whitespace-nowrap text-[11px] text-muted">{shortDate(p.session.date)}</span></li>
        })}</ul>
        <p className="text-sm leading-relaxed text-muted">A thicker band or slower lowering can mean fewer reps, and still be progress.</p>
      </Card>
      {a && <Card title="Compare two workouts">
        <div className="grid grid-cols-2 gap-2">{([[a, 0, 'Earlier'], [b, 1, 'Later']] as const).map(([p, k, n]) => <label key={k} className="flex flex-col gap-1.5 text-sm text-muted">{n}<select value={key(p)} onChange={(e) => setPick(k ? [key(a), e.target.value] : [e.target.value, key(b)])} className={field}>{past.map((x) => <option key={key(x)} value={key(x)}>{mediumDate(x.session.date)}</option>)}</select></label>)}</div>
        <table className="w-full text-left text-sm"><caption className="sr-only">Set by set comparison</caption>
          <thead><tr className="text-muted"><th scope="col" className="py-2 font-normal"><span className="sr-only">Detail</span></th><th scope="col" className="py-2 font-normal">{shortDate(a.session.date)}</th><th scope="col" className="py-2 font-normal">{shortDate(b.session.date)}</th></tr></thead>
          <tbody className="[&_td]:py-2 [&_th]:py-2 [&_th]:font-normal [&_th]:text-muted [&_tr]:border-t [&_tr]:border-line">
            {Array.from({ length: Math.max(a.entry.sets.length, b.entry.sets.length) }, (_, i) => <tr key={i}><th scope="row">Set {i + 1}</th><td>{cell(a, i)}</td><td>{cell(b, i)}</td></tr>)}
            <tr><th scope="row">Total</th><td><strong>{entryTotal(a.entry)}</strong></td><td><strong>{entryTotal(b.entry)}</strong></td></tr>
            {(a.entry.band || b.entry.band) && <tr><th scope="row">Band</th><td>{bandOf(a.entry.band)?.name ?? '–'}</td><td>{bandOf(b.entry.band)?.name ?? '–'}</td></tr>}
            <tr><th scope="row">Felt</th><td>{feltText(a.entry)}</td><td>{feltText(b.entry)}</td></tr>
            {(a.entry.note || b.entry.note) && <tr><th scope="row">Note</th><td>{a.entry.note ?? '–'}</td><td>{b.entry.note ?? '–'}</td></tr>}
          </tbody></table>
      </Card>}
    </>
  )
}
/** The hardest rating given across the sets. */
const feltText = (e: Entry) => [...FEELS].reverse().find((f) => e.sets.some((s) => s.feel === f.id))?.name ?? '–'

function History({ data }: { data: AppData }) {
  const [shown, setShown] = useState(8)
  const marks = [...data.days.values()].filter((d) => d.done).map((d) => d.date).concat(data.done.map((s) => s.planDate)).sort()
  const now = weekStart(today()), first = marks[0] ? weekStart(marks[0]) : now
  const weeks: string[] = []
  for (let w = now; w >= first; w = addDays(w, -7)) weeks.push(w)
  return (
    <>
      {weeks.slice(0, shown).map((w) => {
        const c = weekCount(data, w), list = data.done.filter((s) => weekStart(s.planDate) === w)
        return (
          <Card key={w} title={w === now ? 'This week' : weekLabel(w)} side={`${c.done} of ${c.total}`}>
            <ul className="flex gap-1.5">{weekOf(w).map((d, i) => { const ok = data.days.get(d)?.done; return <li key={d} aria-label={`${longDate(d)}: ${ok ? 'done' : 'not ticked'}`} className={`flex h-14 flex-1 flex-col items-center justify-center rounded-xl text-xs ${ok ? 'bg-accent font-semibold text-on-accent' : 'border border-line text-muted'}`}><span aria-hidden="true">{shortDay(i)}</span><span aria-hidden="true">{ok ? <Icon name="check" size={16} stroke={3} /> : dayNumber(d)}</span></li> })}</ul>
            {list.length > 0 && <ul className="flex flex-col">{list.map((s) => <li key={s.id} className="border-t border-line"><a href={`#/session/${s.id}`} className="flex min-h-14 items-center justify-between gap-3"><span className="flex flex-col"><span className="text-[15px] font-semibold">{s.name}</span><span className="text-sm text-muted">{mediumDate(s.date)}, {setsDone(s)} of {setsPlanned(s)} sets</span></span><Icon name="next" size={20} /></a></li>)}</ul>}
            {!list.length && <p className="text-sm text-muted">No workouts logged.</p>}
          </Card>
        )
      })}
      {weeks.length > shown && <Button look="outline" small onClick={() => setShown(shown + 8)}>Show earlier weeks</Button>}
    </>
  )
}

export function SessionDetail({ data, id }: { data: AppData; id: string }) {
  const s = data.done.find((x) => x.id === id)
  const { ask, say } = useFeedback()
  const [edit, setEdit] = useState(false)
  if (!s) return <div className="flex flex-col gap-4"><BackLink to="/progress/history">History</BackLink><Title sub="It may have been deleted.">Workout not found</Title></div>
  const remove = async () => {
    if (!(await ask({ title: 'Delete this workout?', body: 'It will leave your history and charts. The day stays ticked in your week.', yes: 'Delete workout', danger: true }))) return
    await deleteSession(s.id); say('Workout deleted', () => { void db.sessions.put(s) }); go('/progress/history')
  }
  return (
    <div className="flex flex-col gap-4">
      <BackLink to="/progress/history">History</BackLink>
      <Title sub={<>{longDate(s.date)}, {setsDone(s)} of {setsPlanned(s)} sets{s.finishedAt && s.finishedAt - s.startedAt < 4 * 3_600_000 ? `, ${plural(Math.max(1, Math.round((s.finishedAt - s.startedAt) / 60000)), 'minute')}` : ''}</>}>{s.name}</Title>
      {s.note && <Card title="Note"><p className="text-[15px] leading-relaxed">{s.note}</p></Card>}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">{s.entries.map((e) => (
        <Card key={e.id} title={e.name}><p className="-mt-2 text-sm text-muted">{targetText(e.target, e.unit, e.side)}{e.band && `, ${bandOf(e.band)!.name} band`}</p>
          <ul>{e.sets.map((x, i) => <li key={i} className="flex min-h-11 items-center justify-between gap-3 border-t border-line py-1 text-[15px]"><span>Set {i + 1}</span>{edit ? <EditSet s={s} e={e} i={i} x={x} /> : <span className={x.status === 'done' ? 'text-right font-semibold' : 'text-muted'}>{setText(x, e.unit)}{x.feel && <span className="font-normal text-muted">, {x.feel}</span>}</span>}</li>)}</ul>
          {e.note && <p className="text-[15px] leading-relaxed text-muted">{e.note}</p>}</Card>
      ))}</div>
      <div className="flex flex-col gap-2 lg:max-w-md"><Button look={edit ? 'main' : 'outline'} small onClick={() => { if (edit) say('Changes saved'); setEdit(!edit) }}>{edit ? 'Done' : 'Correct a number'}</Button><Button look="text" small className="!text-warn" onClick={remove}>Delete workout</Button></div>
    </div>
  )
}
function EditSet({ s, e, i, x }: { s: Session; e: Entry; i: number; x: SetLog }) {
  const two = e.side !== 'none'
  const names = two ? SIDE_NAMES[e.side as 'arm'] : [e.unit]
  const [v, setV] = useState((two ? [x.left, x.right] : [x.value]).map((n) => n?.toString() ?? ''))
  const put = (k: number, t: string) => {
    const next = v.map((y, j) => (j === k ? t.replace(/\D/g, '').slice(0, 3) : y))
    setV(next)
    const n = next.map((y) => Math.min(LIMITS.value, Number(y)))
    void editSession(s.id, (y) => {
      const t2 = y.entries.find((z) => z.id === e.id)!
      const feel = t2.sets[i]!.feel
      t2.sets[i] = next.every((z) => z === '') ? { status: 'skipped' } : { status: 'done', ...(two ? { left: n[0]!, right: n[1]! } : { value: n[0]! }), ...(feel ? { feel } : {}) }
    })
  }
  return <span className="flex items-center gap-2">{v.map((y, k) => <input key={k} aria-label={`${e.name}, set ${i + 1}, ${names[k]}`} inputMode="numeric" value={y} onChange={(z) => put(k, z.target.value)} className="h-11 w-16 rounded-xl border border-edge bg-surface text-center text-base" />)}<span className="w-14 text-sm text-muted">{two ? 'L and R' : e.unit}</span></span>
}

function Checkins({ data }: { data: AppData }) {
  const { ask, say } = useFeedback()
  const [now, first] = [data.checkins[0], data.checkins[data.checkins.length - 1]]
  return (
    <>
      <Card title={now ? 'Next check-in' : 'Set your starting point'} side={now ? shortDate(addDays(now.date, 28)) : 'Optional'}>
        <p className="text-[15px] leading-relaxed text-muted">Every four weeks, measure with a tape, take photos in the same light and do one push-up test. Together with your workout records, that is your evidence. It all stays on this device.</p>
        <Button look="outline" small onClick={() => go('/checkin')}>Start check-in</Button></Card>
      {now && first && now !== first && <Card title="Since you started" side={`${shortDate(first.date)} to ${shortDate(now.date)}`}><ul>{MEASURES.filter((m) => first.measures[m.id] && now.measures[m.id]).map((m) => <Change key={m.id} name={m.name} a={first.measures[m.id]!} b={now.measures[m.id]!} unit="cm" />)}{first.pushups !== undefined && now.pushups !== undefined && <Change name="Push-up test" a={first.pushups} b={now.pushups} unit="reps" />}</ul><p className="text-sm leading-relaxed text-muted">A tape can be off by half a centimetre or so from day to day, so look at the trend over several check-ins.</p></Card>}
      {data.checkins.map((c) => (
        <Card key={c.id} title={fullDate(c.date)}>
          <dl className="grid gap-y-2 text-[15px] lg:grid-cols-2 lg:gap-x-8">{MEASURES.filter((m) => c.measures[m.id]).map((m) => <div key={m.id} className="flex justify-between gap-2"><dt className="text-muted">{m.name}</dt><dd className="font-semibold">{c.measures[m.id]} cm</dd></div>)}{c.pushups !== undefined && <div className="flex justify-between gap-2"><dt className="text-muted">Push-up test</dt><dd className="font-semibold">{c.pushups}</dd></div>}</dl>
          {c.photos.length > 0 && <div className="grid grid-cols-3 gap-2">{c.photos.map((p, i) => <img key={i} src={p} alt={`Check-in photo ${i + 1}, ${fullDate(c.date)}`} className="aspect-[3/4] w-full rounded-xl object-cover" />)}</div>}
          {c.note && <p className="text-[15px] leading-relaxed">{c.note}</p>}
          <button type="button" onClick={async () => { if (await ask({ title: 'Delete this check-in?', body: 'Its measurements and photos will be deleted.', yes: 'Delete check-in', danger: true })) { await db.checkins.delete(c.id); say('Check-in deleted', () => { void db.checkins.put(c) }) } }} className="min-h-11 self-start text-sm font-semibold text-warn">Delete</button>
        </Card>
      ))}
    </>
  )
}
const Change = ({ name, a, b, unit }: { name: string; a: number; b: number; unit: string }) => { const d = Math.round((b - a) * 10) / 10; return <li className="flex min-h-11 items-center justify-between border-t border-line text-[15px]"><span>{name}</span><span><span className="text-muted">{a} to {b} {unit}</span> <strong>{d > 0 ? `+${d}` : d === 0 ? 'same' : `−${-d}`}</strong></span></li> }
