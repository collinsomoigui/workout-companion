import { useState, type ReactNode } from 'react'
import { saveDayItems, setDay } from '../data/actions'
import { BANDS, LIMITS, type RoutineItem } from '../data/schema'
import { dayIndex, dayNumber, DAY_NAMES, longDate, shortDay, today, weekLabel, weekOf } from '../logic/dates'
import { activeItems, countSets, describeChanges, historyOf, minutes, plural, targetText } from '../logic/workout'
import { go, type AppData } from '../ui/hooks'
import { BackLink, BandIcon, Button, Card, Icon, IconButton, Modal, PlayIcon, Screen, Stepper, Switch, Title, useFeedback, type IconName } from '../ui/kit'
import { BandPicker, Caution, EQUIPMENT_NAMES, HowTo } from '../ui/exercise'
import { hasPicture, pictureUrl } from '../ui/Illustration'
import { DayPicture, useStart, weekCount } from './Today'

export function Plan({ data }: { data: AppData }) {
  const date = today(), week = weekOf(date), count = weekCount(data, date)
  const { say } = useFeedback()
  return (
    <Screen head={<Title sub={`${weekLabel(week[0]!)}. ${count.done} of ${count.total} workouts done.`}>Your week</Title>}>
      <ul className="flex flex-col gap-2">
        {week.map((d, i) => {
          const p = data.routine.days[i]!, done = !!data.days.get(d)?.done, now = d === date
          return (
            <li key={d} className={`flex min-h-[70px] items-center rounded-[22px] pr-2.5 ${now ? 'border-2 border-amber bg-card' : p.type === 'workout' ? 'border border-line bg-card' : 'border-[1.5px] border-dashed border-edge'}`}>
              <a href={`#/day/${i}`} aria-current={now ? 'date' : undefined} className="flex min-w-0 flex-1 items-center gap-3 py-2 pl-3">
                <span className="flex w-8 shrink-0 flex-col items-center"><span className="text-xs text-muted">{shortDay(i)}</span><span className="text-lg font-bold leading-tight">{dayNumber(d)}</span></span>
                {p.type === 'workout' && <DayPicture data={data} index={i} className="h-14 w-16 shrink-0 rounded-2xl" />}
                <span className="flex min-w-0 flex-col gap-0.5"><span className="text-base font-semibold">{p.name}</span><span className="text-[13px] text-muted">{p.type === 'workout' ? `${plural(activeItems(p.items).length, 'exercise')}, ${plural(countSets(p.items), 'set')}` : p.focus}</span></span>
              </a>
              <button type="button" aria-pressed={done} aria-label={`${p.name}, ${DAY_NAMES[i]}: done`} onClick={async () => { await setDay(d, { done: !done }); say(done ? `${DAY_NAMES[i]} unticked` : `${DAY_NAMES[i]} ticked off`, () => setDay(d, { done })) }} className="flex size-11 items-center justify-center">
                <span className={`flex size-7 items-center justify-center rounded-full border-[1.5px] ${done ? 'border-accent bg-accent text-on-accent' : 'border-edge'}`}>{done && <Icon name="check" size={18} stroke={3} />}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <Card title={data.routine.name} side={`${data.routine.days.reduce((n, d) => n + countSets(d.items), 0)} sets a week`}>
        <p className="text-[15px] leading-relaxed text-muted">Open a day to see or edit its exercises. Nothing changes until you confirm it.</p>
        <Button look="outline" small onClick={() => go('/more/routine')}>Switch or restore a routine</Button>
      </Card>
    </Screen>
  )
}

const Fact = ({ icon, label, value }: { icon: IconName; label: string; value: ReactNode }) => (
  <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[18px] border border-line bg-card px-3 py-2.5"><dt className="flex items-center gap-1.5 text-[13px] text-muted"><Icon name={icon} size={16} />{label}</dt><dd className="num text-[22px] leading-tight">{value}</dd></div>
)

/** The bands and backpack for a day: the band set for each exercise, or the one used last time. */
function Needs({ data, items }: { data: AppData; items: RoutineItem[] }) {
  const used = items.flatMap((i) => (data.library.get(i.exerciseId)?.equipment === 'band' ? [i.band ?? historyOf(i.exerciseId, data.done)[0]?.entry.band] : []))
  const bands = BANDS.filter((b) => used.includes(b.id)), pack = items.some((i) => data.library.get(i.exerciseId)?.equipment === 'backpack')
  const box = 'flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-[18px] border border-line bg-card p-2 text-center'
  return (
    <section className="flex flex-col gap-2.5"><h2 className="text-[20px]">You will need</h2>
      {!used.length && !pack ? <p className="text-[15px] text-muted">No equipment. Just some floor space.</p> : <ul className="grid grid-cols-3 gap-2 lg:max-w-md">
        {bands.map((b) => <li key={b.id} className={box}><BandIcon id={b.id} width={44} /><span className="text-sm font-semibold leading-tight">{b.name}</span><span className="text-xs text-muted">{b.label}</span></li>)}
        {used.length > 0 && !bands.length && <li className={`${box} col-span-2`}><BandIcon id="blue" width={44} /><span className="text-sm font-semibold leading-tight">Loop bands</span><span className="text-xs text-muted">Pick one as you go</span></li>}
        {pack && <li className={box}><Icon name="plus" /><span className="text-sm font-semibold leading-tight">Backpack</span><span className="text-xs text-muted">Loaded</span></li>}
      </ul>}
    </section>
  )
}

export function Day({ data, index }: { data: AppData; index: number }) {
  const start = useStart()
  const p = data.routine.days[index]!, date = weekOf(today())[index]!, items = activeItems(p.items), paused = p.items.filter((i) => i.disabled)
  const done = data.days.get(date)?.done, finished = data.done.find((s) => s.planDate === date), running = data.active?.planDate === date
  const cover = items.find((i) => hasPicture(i.exerciseId))?.exerciseId
  if (p.type !== 'workout') return (
    <Screen head={<><BackLink to="/plan">Plan</BackLink><Title sub={<>{longDate(date)}<br />{p.focus}</>}>{p.name}</Title></>}>
      <Card title={p.type === 'rest' ? 'Nothing to do' : 'Keep it light'}><p className="text-[15px] leading-relaxed text-muted">{p.type === 'rest' ? 'Rest is part of the plan. Your muscles recover and grow between sessions.' : 'A gentle walk or some easy mobility is plenty. Skip it if you are tired.'}</p></Card>
    </Screen>
  )
  return (
    <>
      <header className={`relative h-[300px] overflow-hidden text-white lg:h-[340px] ${cover ? 'photo' : 'band'}`}>
        {cover && <img src={pictureUrl(cover, 1)} alt="" width={800} height={640} className="absolute left-1/2 top-1 h-[310px] w-auto max-w-none -translate-x-1/2 lg:left-auto lg:right-16 lg:h-[350px] lg:translate-x-0" />}
        <div className="shade absolute inset-0" />
        <div className="absolute inset-x-4 top-4 flex justify-between text-ink lg:inset-x-10">
          <a href="#/plan" aria-label="Back to Plan" title="Back to Plan" className="flex size-11 items-center justify-center rounded-full bg-card"><Icon name="back" size={20} /></a>
          <a href={`#/day/${index}/edit`} className="flex h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold"><Icon name="edit" size={18} />Edit this day</a>
        </div>
        <div className="absolute inset-x-5 bottom-11 [--head-muted:#ede8e3] lg:inset-x-10"><Title sub={<>{longDate(date)}. {p.focus}</>}>{p.name}</Title></div>
      </header>
      <div className="relative -mt-7 rounded-t-[30px] bg-bg px-4 pt-5 lg:px-10 lg:pt-8"><div className="mx-auto flex max-w-5xl flex-col gap-5">
        <dl className="flex gap-2 lg:max-w-md"><Fact icon="clock" label="About" value={`${minutes(items, data.settings.restSeconds, data.library)} min`} /><Fact icon="list" label="Exercises" value={items.length} /><Fact icon="sets" label="Sets" value={countSets(p.items)} /></dl>
        <Needs data={data} items={items} />
        <Card title="Warm up first" side="5–8 minutes"><p className="text-[15px] leading-relaxed text-muted">March on the spot, circle your arms and hips, then do a few slow, easy reps of your first exercise.</p></Card>
        <section className="flex flex-col gap-2.5"><h2 className="text-[20px]">Exercises</h2>
          <ul className="grid gap-2 lg:grid-cols-2 lg:items-start">
            {items.map((i) => {
              const ex = data.library.get(i.exerciseId)
              return ex && (
                <li key={i.id} className="rounded-3xl border border-line bg-card">
                  <details className="group"><summary className="flex min-h-[76px] items-center gap-3 p-2 pr-4">
                    <span aria-hidden="true" className="photo flex h-[60px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-2xl">{hasPicture(ex.id) && <img src={pictureUrl(ex.id, 0)} alt="" width={800} height={640} className="size-full object-cover" />}</span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="text-base font-semibold leading-snug">{ex.name}</span><span className="text-sm text-muted">{targetText(i, ex.unit, ex.side)}{i.slow && ', slow lowering'}</span></span>
                    <span className="transition-transform group-open:rotate-180"><Icon name="down" size={20} /></span></summary>
                    <div className="border-t border-line p-[18px]"><p className="mb-4 text-sm text-muted">{EQUIPMENT_NAMES[ex.equipment]}, rest {data.settings.restSeconds} seconds</p><HowTo ex={ex} /></div></details>
                </li>
              )
            })}
          </ul></section>
        {paused.length > 0 && <p className="text-sm text-muted">Paused: {paused.map((i) => data.library.get(i.exerciseId)?.name).join(', ')}</p>}
        {index !== dayIndex(today()) && !done && <p className="text-sm leading-relaxed text-muted">Doing this on a different day is fine. The app records the real date and ticks off {DAY_NAMES[index]}.</p>}
        {finished && <Button look="text" small onClick={() => go(`/session/${finished.id}`)}>See what you did</Button>}
        <div className="sticky bottom-0 -mx-4 flex bg-gradient-to-t from-bg from-70% to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6 lg:mx-0 lg:max-w-md lg:px-0">
          {running ? <Button className="flex-1" onClick={() => go('/workout')}><PlayIcon />Resume workout</Button> : <Button className="flex-1" disabled={!items.length} onClick={() => start(data, date)}><PlayIcon />{done ? 'Do it again' : 'Start workout'}</Button>}
        </div>
      </div></div>
    </>
  )
}

export function EditDay({ data, index }: { data: AppData; index: number }) {
  const p = data.routine.days[index]!
  const [items, setItems] = useState(p.items)
  const [open, setOpen] = useState<string>()
  const [picking, setPicking] = useState<string | 'new'>()
  const { ask, say } = useFeedback()
  const name = (id: string) => data.library.get(id)?.name ?? 'Removed exercise'
  const changes = describeChanges(p.items, items, name)
  const put = (id: string, c: Partial<RoutineItem>) => setItems(items.map((x) => (x.id === id ? { ...x, ...c } : x)))
  const move = (i: number, by: number) => { const next = [...items]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x!); setItems(next) }
  const leave = async () => { if (!changes.length || (await ask({ title: 'Leave without saving?', body: 'Your changes to this day will be lost.', yes: 'Leave', no: 'Keep editing' }))) go(`/day/${index}`) }
  const save = async () => {
    const ok = await ask({ title: `Update ${p.name}?`, yes: 'Update my routine', no: 'Keep editing', body: <><ul className="flex list-disc flex-col gap-1 pl-5 text-ink">{changes.map((c) => <li key={c}>{c}</li>)}</ul><p className="mt-3">Past workouts stay as they were.</p></> })
    if (!ok) return
    const before = p.items, routineId = data.routine.id
    await saveDayItems(routineId, index, items)
    say('Routine updated', () => saveDayItems(routineId, index, before))
    go(`/day/${index}`)
  }
  const pick = (exerciseId: string) => {
    if (picking === 'new') {
      const ex = data.library.get(exerciseId)!
      const id = crypto.randomUUID(), [min, max] = ex.unit === 'seconds' ? [20, 30] : [12, 15]
      setItems([...items, { id, exerciseId, sets: 2, min: min!, max: max! }]); setOpen(id)
    } else if (picking) setItems(items.map((x) => { if (x.id !== picking) return x; const { band: _b, slow: _s, ...rest } = x; return { ...rest, exerciseId } }))
    setPicking(undefined)
  }
  return (
    <Screen head={<><button type="button" onClick={leave} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start pr-3 text-[15px] font-semibold"><Icon name="back" size={20} />{p.name}</button>
      <Title sub="Nothing is saved until you review and confirm.">Edit {DAY_NAMES[index]}</Title></>}>
      <ul className="flex flex-col gap-2">
        {items.map((it, i) => {
          const ex = data.library.get(it.exerciseId), isOpen = open === it.id
          return (
            <li key={it.id} className={`rounded-3xl border border-line bg-card ${it.disabled ? 'border-dashed' : ''}`}>
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? undefined : it.id)} className="flex min-h-[68px] w-full items-center justify-between gap-3 px-[18px] py-3 text-left">
                <span className="flex flex-col gap-0.5"><span className="text-base font-semibold">{name(it.exerciseId)}</span><span className="text-sm text-muted">{it.disabled ? 'Paused' : ex ? targetText(it, ex.unit, ex.side) : ''}</span></span><span className={isOpen ? 'rotate-180' : ''}><Icon name="down" size={20} /></span>
              </button>
              {isOpen && ex && (
                <div className="flex flex-col gap-3 border-t border-line p-[18px]">
                  <Stepper label="Sets" value={it.sets} min={1} max={LIMITS.sets} onChange={(sets) => put(it.id, { sets })} />
                  <Stepper label={`Lowest ${ex.unit}`} value={it.min} min={1} max={LIMITS.target} step={ex.unit === 'seconds' ? 5 : 1} onChange={(min) => put(it.id, { min, max: Math.max(min, it.max) })} />
                  <Stepper label={`Target ${ex.unit}`} value={it.max} min={1} max={LIMITS.target} step={ex.unit === 'seconds' ? 5 : 1} onChange={(max) => put(it.id, { max, min: it.min === it.max ? max : Math.min(max, it.min) })} />
                  {ex.unit === 'reps' && it.max > 30 && <Caution>Very high reps mostly build endurance. Slower lowering or a harder version may do more for muscle. It is your choice.</Caution>}
                  {ex.unit === 'reps' && <Switch label="Slow lowering" hint="Take 3 seconds to lower each rep" checked={!!it.slow} onChange={(slow) => put(it.id, { slow })} />}
                  {ex.equipment === 'band' && <><span className="text-[15px]">Usual band</span><BandPicker value={it.band} onChange={(band) => put(it.id, { band })} allowNone="If none is chosen, the app offers the band you used last time." /></>}
                  <Switch label="Pause this exercise" hint="Keeps it here, but leaves it out of workouts" checked={!!it.disabled} onChange={(disabled) => put(it.id, { disabled })} />
                  <div className="flex flex-wrap gap-2">
                    <IconButton icon="up" label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="border border-edge" />
                    <IconButton icon="lowerArrow" label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="border border-edge" />
                    <Button look="outline" small onClick={() => setPicking(it.id)}>Replace</Button>
                    <Button look="danger" small onClick={() => setItems(items.filter((x) => x.id !== it.id))}>Remove</Button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <Button look="outline" small onClick={() => setPicking('new')}><Icon name="plus" size={20} />Add an exercise</Button>
      <div className="flex flex-col gap-2 lg:max-w-md">
        <Button disabled={!changes.length} onClick={save}>{changes.length ? `Review ${plural(changes.length, 'change')}` : 'No changes yet'}</Button>
        {changes.length > 0 && <Button look="text" small onClick={() => setItems(p.items)}>Undo all changes</Button>}
      </div>
      {picking && <ExercisePicker data={data} like={picking === 'new' ? undefined : items.find((x) => x.id === picking)?.exerciseId} title={picking === 'new' ? 'Add an exercise' : 'Replace with'} onPick={pick} onClose={() => setPicking(undefined)} />}
    </Screen>
  )
}

/** Lists the library. Exercises for the same muscle come first when replacing one. */
export function ExercisePicker({ data, like, title, onPick, onClose }: { data: AppData; like?: string; title: string; onPick: (id: string) => void; onClose: () => void }) {
  const from = like ? data.library.get(like) : undefined
  const list = [...data.library.values()].filter((e) => !e.removed && e.id !== like && (e.equipment !== 'backpack' || data.settings.backpack))
    .sort((a, b) => Number(b.muscle === from?.muscle) - Number(a.muscle === from?.muscle) || a.name.localeCompare(b.name))
  return (
    <Modal title={title} onClose={onClose}>
      <ul className="flex flex-col">
        {list.map((e) => <li key={e.id} className="border-t border-line"><button type="button" onClick={() => onPick(e.id)} className="flex min-h-14 w-full flex-col items-start justify-center gap-0.5 py-2 text-left"><span className="text-[15px] font-semibold">{e.name}</span><span className="text-sm text-muted">{e.muscle}, {EQUIPMENT_NAMES[e.equipment].toLowerCase()}{from && e.muscle === from.muscle ? ', same muscle' : ''}</span></button></li>)}
      </ul>
      <Button look="text" small onClick={onClose}>Cancel</Button>
    </Modal>
  )
}
