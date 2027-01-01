import { hasPicture, isHold, pictureUrl } from '../ui/Illustration'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { deleteSession, editSession, finishWorkout } from '../data/actions'
import { FEELS, LIMITS, type Entry, type Feel, type Session, type SetLog } from '../data/schema'
import { mediumDate } from '../logic/dates'
import { amount, clock, entryClosed, entryTotal, historyOf, makeEntry, plural, setsDone, setsPlanned, setText, SIDE_NAMES, timeLeft } from '../logic/workout'
import { chime, go, readySound, useNow, useWakeLock, type AppData } from '../ui/hooks'
import { Button, Card, Icon, Modal, Screen, Segments, Title, useFeedback } from '../ui/kit'
import { BandPicker, Caution, HowTo } from '../ui/exercise'
import { ExercisePicker } from './Plan'
import { weekCount } from './Today'

export function Workout({ data, session: s }: { data: AppData; session: Session }) {
  useWakeLock()
  const { ask, say } = useFeedback()
  const [list, setList] = useState(false)
  const discard = async () => {
    setList(false)
    if (!(await ask({ title: 'Discard this workout?', body: `The ${plural(setsDone(s), 'set')} you logged will be deleted.`, yes: 'Discard it', no: 'Keep it', danger: true }))) return
    await deleteSession(s.id); say('Workout discarded'); go('/today')
  }
  const exit = () => { say('Saved. You can resume any time.'); go('/today') }

  if (!s.warmedUp) return (
    <main><Screen narrow head={<><TextLink icon="close" onClick={exit}>Save and exit</TextLink>
      <Title sub="Take 5–8 minutes. Warm muscles move better and are less likely to be strained.">Warm up first</Title></>}>
      <Card><ol className="flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-relaxed marker:font-semibold marker:text-accent">
        <li>March or walk on the spot for 2 minutes.</li><li>Circle your arms and hips, 10 times each way.</li><li>Do 10 slow squats with your arms reaching up.</li><li>Do a few easy reps of {s.entries[0]?.name.toLowerCase()}.</li>
      </ol></Card>
      <Caution>Stop if you feel pain, dizziness or unusual discomfort. You do not need to train to your limit to build muscle.</Caution>
      <Button onClick={() => { readySound(); void editSession(s.id, (x) => { x.warmedUp = true }) }}>I am warmed up</Button>
      <Button look="text" small onClick={discard}>Discard this workout</Button>
    </Screen></main>
  )

  const at = Math.min(s.current, s.entries.length - 1), e = s.entries[at]!
  const open = (i: number) => { setList(false); void editSession(s.id, (x) => { x.current = i }); window.scrollTo(0, 0) }
  return (
    <main className="min-h-dvh bg-bg">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col lg:grid lg:min-h-0 lg:grid-cols-2 lg:items-start lg:gap-8 lg:p-8">
        <EntryPhoto key={e.id} data={data} e={e}>
          <Segments total={s.entries.length} on={s.entries.filter(entryClosed).length} height={5} light label={`${s.entries.filter(entryClosed).length} of ${s.entries.length} exercises finished`} />
          <div className="flex justify-between gap-2 text-ink"><button type="button" onClick={exit} className={PILL}><Icon name="close" size={18} />Save and exit</button>
            <button type="button" aria-label={`Exercise ${at + 1} of ${s.entries.length}. See all`} onClick={() => setList(true)} className={PILL}><Icon name="list" size={18} />{at + 1} of {s.entries.length}</button></div>
        </EntryPhoto>
        <EntrySets key={`${e.id}-sets`} data={data} s={s} e={e} at={at} open={open} />
      </div>
      {s.timer && <RestBar s={s} data={data} />}
      {list && <Modal title={s.name} onClose={() => setList(false)}>
        <ul className="flex flex-col">{s.entries.map((x, i) => (
          <li key={x.id} className="border-t border-line"><button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => open(i)} className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left"><span className="text-[15px] font-semibold">{x.name}</span><span className="shrink-0 text-sm text-muted">{x.sets.filter((y) => y.status === 'done').length} of {x.sets.length}</span></button></li>
        ))}</ul>
        <Button small onClick={() => go(`/summary/${s.id}`)}>Finish workout</Button>
        <Button look="text" small onClick={discard}>Discard this workout</Button>
      </Modal>}
    </main>
  )
}
const TextLink = ({ icon, onClick, children }: { icon: 'close' | 'back'; onClick: () => void; children: string }) => <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center gap-1.5 self-start text-[15px] font-semibold"><Icon name={icon} size={20} />{children}</button>

const PILL = 'inline-flex h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold'

/** The large picture behind the top of the screen. Start and End switch between the two positions. */
function EntryPhoto({ data, e, children }: { data: AppData; e: Entry; children: ReactNode }) {
  const [how, setHow] = useState(false)
  const [end, setEnd] = useState<0 | 1>(0)
  const ex = data.library.get(e.exerciseId), has = !!ex && hasPicture(ex.id), hold = !!ex && isHold(ex.id)
  return (
    <div className={`relative shrink-0 overflow-hidden lg:sticky lg:top-8 lg:h-[min(560px,80dvh)] lg:rounded-[32px] ${has ? 'photo h-[290px]' : 'band h-44'}`}>
      {has && (hold ? [0] as const : [0, 1] as const).map((n) => <img key={n} src={pictureUrl(ex.id, n)} alt={end === n || hold ? `${e.name}, ${hold ? 'hold' : n ? 'end' : 'start'} position` : ''} aria-hidden={end !== n && !hold} width={800} height={640} className={`absolute left-1/2 top-12 h-[222px] w-auto max-w-none -translate-x-1/2 lg:top-auto lg:bottom-0 lg:h-auto lg:w-full ${end === n || hold ? '' : 'invisible'}`} />)}
      <div className="absolute inset-x-0 top-0 flex flex-col gap-3 bg-gradient-to-b from-black/60 to-transparent px-4 pb-8 pt-3.5">{children}</div>
      <div className="absolute inset-x-4 bottom-10 flex items-center justify-between gap-2 text-ink lg:bottom-5">
        {has && !hold ? <div role="group" aria-label="Position shown" className="flex rounded-full bg-card p-[3px]">{(['Start', 'End'] as const).map((n, i) => <button key={n} type="button" aria-pressed={end === i} onClick={() => setEnd(i as 0 | 1)} className={`h-11 rounded-full px-4 text-sm font-semibold ${end === i ? 'bg-accent text-on-accent' : 'text-muted'}`}>{n}</button>)}</div> : <span className="text-sm text-head-muted">{!has && 'No picture yet'}</span>}
        {ex && <button type="button" onClick={() => setHow(true)} className={PILL}><Icon name="info" size={18} />How to do it</button>}
      </div>
      {how && ex && <Modal title={e.name} onClose={() => setHow(false)}><HowTo ex={ex} /><Button small onClick={() => setHow(false)}>Back to workout</Button></Modal>}
    </div>
  )
}

function EntrySets({ data, s, e, at, open }: { data: AppData; s: Session; e: Entry; at: number; open: (i: number) => void }) {
  const firstTodo = e.sets.findIndex((x) => x.status === 'todo')
  const [editing, setEditing] = useState<number>()
  const [note, setNote] = useState(e.note ?? '')
  const [noting, setNoting] = useState(!!e.note)
  const [swap, setSwap] = useState(false)
  const { say } = useFeedback()
  const current = editing ?? firstTodo
  const last = historyOf(e.exerciseId, data.done)[0]
  const nextOpen = s.entries.findIndex((x, i) => i > at && !entryClosed(x))
  const others = nextOpen >= 0 ? nextOpen : s.entries.findIndex((x, i) => i !== at && !entryClosed(x))
  const change = (f: (x: Entry) => void) => editSession(s.id, (x) => { const t = x.entries.find((y) => y.id === e.id); if (t) f(t) })
  const log = async (i: number, set: SetLog) => {
    readySound()
    const wasEdit = editing !== undefined
    const isLast = e.sets.every((x, j) => j === i || x.status !== 'todo') && others < 0
    await editSession(s.id, (x) => {
      x.entries.find((y) => y.id === e.id)!.sets[i] = set
      if (!wasEdit && set.status === 'done') {
        if (data.settings.autoRest && !isLast) { const total = data.settings.restSeconds; x.timer = { total, left: total, endAt: Date.now() + total * 1000 } } else delete x.timer
      }
    })
    setEditing(undefined)
  }
  const hurt = e.sets.some((x) => x.feel === 'uncomfortable') && !entryClosed(e)
  return (
    <div className={`enter relative -mt-7 flex flex-1 flex-col gap-2 rounded-t-[30px] bg-bg px-5 pt-5 lg:mt-0 lg:rounded-none lg:px-0 lg:pt-0 ${s.timer ? 'pb-36' : 'pb-6'}`}>
      <div className="flex flex-col gap-1"><Title small>{e.name}</Title>{e.target.slow && <p className="text-[15px] font-semibold">Take 3 seconds to lower each rep.</p>}</div>
      {e.equipment === 'band' && <details className="group" open={!e.band}><summary className="flex min-h-11 items-center justify-between text-[15px]"><span>{e.band ? <><span className="text-muted">Band: </span><strong className="capitalize">{e.band}</strong></> : <strong>Which band are you using?</strong>}</span><span className="group-open:rotate-180"><Icon name="down" size={18} /></span></summary>
        <div className="pb-2 pt-1"><BandPicker value={e.band} onChange={(band) => change((x) => { x.band = band })} /></div></details>}
      <ol className="flex flex-col">
        {e.sets.map((set, i) => i === current
          ? <li key={i} className={i ? 'border-t border-line py-3' : 'pb-3'}><SetForm e={e} i={i} set={set} last={last?.entry.sets[i]} before={e.sets[i - 1]} onLog={(x) => log(i, x)} onCancel={editing !== undefined ? () => setEditing(undefined) : undefined} /></li>
          : (
            <li key={i} className={`flex min-h-14 items-center gap-3 ${i ? 'border-t border-line' : ''}`}>
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${set.status === 'done' ? 'bg-accent text-on-accent' : 'border-[1.5px] border-edge text-muted'}`}>{set.status !== 'todo' && <Icon name={set.status === 'done' ? 'check' : 'skip'} size={18} stroke={3} />}</span>
              <span className={`flex-1 text-base ${set.status === 'todo' ? 'text-muted' : 'font-semibold'}`}>Set {i + 1}</span>
              <span className={`text-base ${set.status === 'done' ? '' : 'text-muted'}`}>{set.status === 'todo' ? `Target ${amount(e.target)}` : setText(set, e.unit)}</span>
              {set.status !== 'todo' && <button type="button" aria-label={`Edit set ${i + 1}`} onClick={() => setEditing(i)} className="min-h-11 pl-2 text-[15px] font-semibold text-accent">Edit</button>}
            </li>
          ))}
      </ol>
      {hurt && <div className="flex flex-col gap-2 rounded-2xl border border-warn p-4"><p className="text-[15px] leading-relaxed"><strong>That set felt uncomfortable.</strong> Pain is a reason to stop, not to push on.</p>
        <Button look="outline" small onClick={() => setSwap(true)}>Do something else today</Button>
        <Button look="outline" small onClick={() => change((x) => { x.sets = x.sets.map((y) => (y.status === 'todo' ? { status: 'skipped' } : y)) })}>Skip the sets that are left</Button></div>}
      {noting ? <label className="flex flex-col gap-1.5 text-sm text-muted">Note, optional<textarea value={note} maxLength={500} rows={2} onChange={(x) => { setNote(x.target.value); const v = x.target.value; void change((y) => { if (v.trim()) y.note = v; else delete y.note }) }} className="rounded-2xl border border-edge bg-card p-3 text-base text-ink" /></label>
        : <div className="flex justify-between"><button type="button" onClick={() => setNoting(true)} className="min-h-11 text-[15px] font-semibold text-accent">Add note</button>
          {!e.sets.some((x) => x.status === 'done') && <button type="button" onClick={() => setSwap(true)} className="min-h-11 text-[15px] font-semibold text-accent">Swap for today</button>}</div>}
      {current < 0 && <Button onClick={() => (others >= 0 ? open(others) : go(`/summary/${s.id}`))}>{others >= 0 ? `Next: ${s.entries[others]!.name}` : 'Finish workout'}</Button>}
      <div className="flex justify-between text-[15px] font-semibold">
        {at > 0 ? <button type="button" className="inline-flex min-h-11 items-center gap-1" onClick={() => open(at - 1)}><Icon name="back" size={18} />Previous</button> : <span />}
        {at < s.entries.length - 1 && current >= 0 && <button type="button" className="inline-flex min-h-11 items-center gap-1" onClick={() => open(at + 1)}>Next exercise<Icon name="next" size={18} /></button>}
      </div>
      {swap && <ExercisePicker data={data} like={e.exerciseId} title="Swap for today" onClose={() => setSwap(false)} onPick={async (id) => {
        const ex = data.library.get(id)!
        const fresh = makeEntry(ex, { id: crypto.randomUUID(), exerciseId: id, sets: Math.max(1, e.sets.filter((x) => x.status === 'todo').length), min: e.unit === ex.unit ? e.target.min : ex.unit === 'seconds' ? 20 : 12, max: e.unit === ex.unit ? e.target.max : ex.unit === 'seconds' ? 30 : 15 }, historyOf(id, data.done)[0]?.entry.band)
        setSwap(false)
        await editSession(s.id, (x) => {
          const i = x.entries.findIndex((y) => y.id === e.id), old = x.entries[i]!
          const kept = old.sets.filter((y) => y.status !== 'todo')
          if (kept.length) { old.sets = kept; x.entries.splice(i + 1, 0, fresh); x.current = i + 1 } else x.entries[i] = fresh
        })
        say('Swapped for today only')
      }} />}
    </div>
  )
}

const parse = (t: string) => (t === '' ? undefined : Math.min(LIMITS.value, Number(t)))

function SetForm({ e, i, set, last, before, onLog, onCancel }: { e: Entry; i: number; set: SetLog; last?: SetLog; before?: SetLog; onLog: (s: SetLog) => void; onCancel?: () => void }) {
  const two = e.side !== 'none'
  const [v, setV] = useState<string[]>(two ? [set.left?.toString() ?? '', set.right?.toString() ?? ''] : [set.value?.toString() ?? ''])
  const [feel, setFeel] = useState<Feel | undefined>(set.feel)
  const [error, setError] = useState('')
  const full = v.every((x) => x !== '')
  const names = two ? SIDE_NAMES[e.side as Exclude<typeof e.side, 'none'>] : [e.unit === 'seconds' ? 'Seconds held' : e.unit === 'steps' ? 'Steps' : 'Reps']
  const put = (k: number, t: string) => { setError(''); setV(v.map((x, j) => (j === k ? t : x))) }
  const start = (k: number) => (before?.status === 'done' ? ((two ? (k ? before.right : before.left) : before.value) ?? e.target.max) : e.target.max)
  const nudge = (k: number, by: number) => put(k, String(Math.min(LIMITS.value, Math.max(0, v[k] === '' ? start(k) + (by < 0 ? by : 0) : Number(v[k]) + by))))
  const done = () => {
    if (!full) { setError(two ? 'Enter a number for both sides, or skip the set.' : `Enter the ${e.unit} you did, or skip the set.`); return }
    const [a, b] = v.map(parse)
    onLog({ status: 'done', ...(two ? { left: a!, right: b! } : { value: a! }), ...(feel ? { feel } : {}) })
  }
  return (
    <form noValidate onSubmit={(x) => { x.preventDefault(); done() }} className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3"><h2 className="text-xl">Set {i + 1} of {e.sets.length}</h2><span className="text-right text-sm text-muted">Target {amount(e.target)}{last && last.status === 'done' ? `, last time ${last.value ?? `L ${last.left}, R ${last.right}`}` : ''}</span></div>
      {v.map((x, k) => (
        <div key={k} className="flex items-center justify-between gap-2">
          {two && <span className="w-20 text-[15px]">{names[k]}</span>}
          <button type="button" aria-label={`${names[k]}: one fewer`} onClick={() => nudge(k, -1)} className="flex size-14 shrink-0 items-center justify-center rounded-full border-[1.5px] border-edge"><Icon name="minus" /></button>
          <span className="flex flex-col items-center"><input aria-label={`${names[k]}, set ${i + 1}`} aria-invalid={error && x === '' ? true : undefined} aria-describedby={error ? 'set-error' : undefined} inputMode="numeric" autoComplete="off" placeholder="–" value={x} onChange={(y) => put(k, y.target.value.replace(/\D/g, '').slice(0, 3))}
            className={`num w-28 border-b-2 border-edge bg-transparent text-center leading-none placeholder:text-edge ${two ? 'text-[44px]' : 'text-[60px]'}`} />{!two && <span className="mt-1 text-sm text-muted">{e.unit}</span>}</span>
          <button type="button" aria-label={`${names[k]}: one more`} onClick={() => nudge(k, 1)} className="flex size-14 shrink-0 items-center justify-center rounded-full border-[1.5px] border-edge"><Icon name="plus" /></button>
        </div>
      ))}
      {e.unit === 'seconds' && <Hold onStop={(n) => put(0, String(n))} />}
      {!full && <button type="button" onClick={() => { setError(''); setV(v.map(() => String(e.target.max))) }} className="min-h-11 self-center rounded-full border border-accent px-5 text-sm font-semibold text-accent">I did {e.target.max}{two ? ' on both' : ''}</button>}
      {error && <p id="set-error" role="alert" className="text-center text-sm font-semibold text-warn">{error}</p>}
      <fieldset className="flex flex-col gap-2"><legend className="mb-2 text-sm text-muted">How did it feel? Optional</legend>
        <div className="grid grid-cols-2 gap-2">{FEELS.map((f) => (
          <button key={f.id} type="button" aria-pressed={feel === f.id} onClick={() => setFeel(feel === f.id ? undefined : f.id)} className={`min-h-[52px] rounded-[26px] text-sm font-semibold leading-tight ${feel === f.id ? 'border-2 border-accent bg-raised' : 'border border-edge'} ${f.id === 'uncomfortable' ? 'text-warn' : ''}`}>{f.name}<br /><span className="text-xs font-normal text-muted">{e.unit === 'seconds' && f.id !== 'uncomfortable' ? { comfortable: 'Plenty left', manageable: 'A little left', challenging: 'Almost none left' }[f.id] : f.hint}</span></button>))}</div>
      </fieldset>
      <div className="flex gap-2"><Button type="submit" className="flex-1">{onCancel ? 'Save set' : 'Complete set'}</Button>
        {onCancel ? <Button look="text" className="!px-3 !text-[15px]" onClick={onCancel}>Cancel</Button> : <Button look="text" className="!px-3 !text-[15px]" onClick={() => onLog({ status: 'skipped' })}>Skip set</Button>}</div>
      {onCancel && set.status === 'done' && <Button look="text" small onClick={() => onLog({ status: 'skipped' })}>Mark as skipped instead</Button>}
    </form>
  )
}

function Hold({ onStop }: { onStop: (n: number) => void }) {
  const [from, setFrom] = useState<number>()
  const now = useNow(200, from !== undefined)
  const n = from === undefined ? 0 : Math.max(0, Math.floor((now - from) / 1000))
  return <Button look="outline" small onClick={() => { if (from === undefined) setFrom(Date.now()); else { onStop(Math.floor((Date.now() - from) / 1000)); setFrom(undefined) } }}>{from === undefined ? 'Time my hold' : `Stop at ${n} seconds`}</Button>
}

function RestBar({ s, data }: { s: Session; data: AppData }) {
  const t = s.timer!
  const running = t.endAt !== null
  const now = useNow(250, running)
  const left = timeLeft(t, now)
  const rang = useRef(left === 0)
  const set = (f: (x: NonNullable<Session['timer']>) => void) => { readySound(); return editSession(s.id, (x) => { if (x.timer) f(x.timer) }) }
  useEffect(() => { if (left > 0) rang.current = false; else if (!rang.current) { rang.current = true; if (data.settings.sound) chime() } }, [left, data.settings.sound])
  const adjust = (by: number) => set((x) => { const n = Math.max(0, timeLeft(x, Date.now()) + by); x.left = n; x.total = Math.max(x.total, n); if (x.endAt !== null) x.endAt = Date.now() + n * 1000 })
  const skip = () => editSession(s.id, (x) => { delete x.timer })
  return (
    <div role="group" aria-label="Rest timer" className="band fixed inset-x-0 bottom-0 z-10 rounded-t-[26px] pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
      <div className="mx-auto flex max-w-lg flex-col gap-2 px-4">
        <Segments total={25} on={Math.ceil((left / t.total) * 25)} height={10} light />
        {left === 0 ? (
          <div className="flex items-center justify-between gap-3"><span role="status" className="num text-2xl">Rest done</span><Button look="amber" small onClick={skip}>Start next set</Button></div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-3 min-[385px]:justify-between min-[385px]:gap-x-0">
            <div className="flex items-center"><button type="button" aria-label="15 seconds less" onClick={() => adjust(-15)} className="min-h-12 min-w-11 text-[15px] font-semibold">−15</button>
            <span role="timer" aria-label="Rest left" className="num min-w-16 text-center text-[32px] leading-none">{clock(left)}</span>
            <button type="button" aria-label="15 seconds more" onClick={() => adjust(15)} className="min-h-12 min-w-11 text-[15px] font-semibold">+15</button></div>
            <div className="flex items-center">
            <button type="button" onClick={() => set((x) => { x.left = x.total; x.endAt = x.endAt === null ? null : Date.now() + x.total * 1000 })} className="min-h-12 px-1 text-[15px] font-semibold">Reset</button>
            <button type="button" onClick={skip} className="min-h-12 whitespace-nowrap px-1 text-[15px] font-semibold">Skip rest</button>
            <button type="button" onClick={() => set((x) => { const n = timeLeft(x, Date.now()); x.left = n; x.endAt = x.endAt === null ? Date.now() + n * 1000 : null })} className="ml-1 min-h-12 min-w-[70px] rounded-full bg-amber px-2 text-[15px] font-bold text-on-amber">{running ? 'Pause' : 'Resume'}</button></div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Compares with the last time, only when the same number of sets were done. */
export function compare(e: Entry, before?: Entry): string {
  const n = entryTotal(e), unit = e.side === 'none' ? e.unit : `${e.unit}, both sides`
  const base = n ? `${n} ${unit}` : 'Not done'
  const count = (x: Entry) => x.sets.filter((y) => y.status === 'done').length
  if (!n || !before || count(e) !== count(before)) return base
  const d = n - entryTotal(before)
  return e.band !== before.band && e.band ? `${base}, different band` : d ? `${base}, ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}` : `${base}, same as last time`
}

export function Summary({ data, session: s }: { data: AppData; session: Session }) {
  const [note, setNote] = useState(s.note ?? '')
  const { say } = useFeedback()
  const done = setsDone(s), total = setsPlanned(s), week = weekCount(data, s.planDate)
  const counts = week.done + (data.days.get(s.planDate)?.done ? 0 : 1)
  const undone = s.entries.reduce((n, e) => n + e.sets.filter((x) => x.status === 'todo').length, 0)
  return (
    <main><Screen narrow head={<Title sub={`${mediumDate(s.date)}, ${undone ? 'not finished yet' : 'all sets logged'}`}>{s.name}</Title>}>
      <div className="grid grid-cols-2 gap-2.5">
        <Card><div className="flex items-baseline gap-1.5"><span className="num text-[40px] leading-none">{done}</span><span className="text-sm text-muted">of {total} sets</span></div><Segments total={total} on={done} /></Card>
        <Card><div className="flex items-baseline gap-1.5"><span className="num text-[40px] leading-none">{Math.min(counts, week.total)}</span><span className="text-sm text-muted">of {week.total} this week</span></div><Segments total={week.total} on={counts} /></Card>
      </div>
      {undone > 0 && <Card><p className="text-[15px] leading-relaxed"><strong>{plural(undone, 'set')} not done.</strong> You can go back, or save what you did. A shorter workout still counts.</p></Card>}
      <Card title="What you did"><ul className="flex flex-col">{s.entries.map((e) => <li key={e.id} className="flex flex-col gap-0.5 border-t border-line py-2.5"><span className="text-[15px] font-semibold">{e.name}</span><span className="text-sm text-muted">{compare(e, historyOf(e.exerciseId, data.done)[0]?.entry)}{e.band && entryTotal(e) > 0 && <span className="capitalize">, {e.band}</span>}</span></li>)}</ul></Card>
      <label className="flex flex-col gap-2 text-sm text-muted">Note for next time, optional<textarea value={note} rows={2} maxLength={1000} onChange={(x) => setNote(x.target.value)} className="rounded-2xl border border-edge bg-card p-3.5 text-base text-ink" /></label>
      <Button disabled={!done} onClick={async () => { await finishWorkout(s.id, note); say('Workout saved'); go('/today', true) }}>Save workout</Button>
      {!done && <p className="text-center text-sm text-muted">Log at least one set to save this workout.</p>}
      <Button look="text" small onClick={() => go('/workout')}>Go back and edit</Button>
    </Screen></main>
  )
}
