import { useState } from 'react'
import { setDay, startWorkout } from '../data/actions'
import type { Session } from '../data/schema'
import { DAY_NAMES, dayIndex, dayNumber, daysBetween, longDate, mediumDate, shortDay, today, weekOf } from '../logic/dates'
import { activeItems, countSets, dayMuscles, minutes, plural, setsDone, setsPlanned, suggest, type Suggestion } from '../logic/workout'
import { go, readySound, type AppData } from '../ui/hooks'
import { Body, litFully, partOf } from '../ui/Body'
import { Button, Card, Icon, PlayIcon, RestLoops, Ring, Screen, Segments, useFeedback } from '../ui/kit'

export function useStart() {
  const { ask } = useFeedback()
  return async (data: AppData, planDate: string) => {
    readySound()
    void navigator.storage?.persist?.()
    if (data.active && data.active.planDate !== planDate) {
      const resume = await ask({ title: 'You have a workout in progress', body: `${data.active.name} is not finished yet. Finish it first, or open it and discard it.`, yes: 'Open it' })
      if (resume) go('/workout')
      return
    }
    await startWorkout(planDate, dayIndex(planDate))
    go('/workout')
  }
}

export function suggestions(data: AppData): Suggestion[] {
  const seen = new Set<string>()
  return data.routine.days.flatMap((d) => activeItems(d.items)).flatMap((item) => {
    if (seen.has(item.exerciseId)) return []
    seen.add(item.exerciseId)
    const ex = data.library.get(item.exerciseId)
    const s = ex && suggest(ex, item, data.done, data.library)
    return s && data.settings.answered[s.exerciseId] !== s.sessionId ? [s] : []
  })
}
export const weekCount = (data: AppData, date: string) => {
  const planned = weekOf(date).filter((_, i) => data.routine.days[i]!.type === 'workout')
  return { done: planned.filter((d) => data.days.get(d)?.done).length, total: planned.length }
}

/** The body with a day's main muscles lit. */
export function DayPicture({ data, index, className = '', both }: { data: AppData; index: number; className?: string; both?: boolean }) {
  const muscles = dayMuscles(data.routine.days[index]!.items, data.library), part = partOf(muscles)
  return <span className={`photo relative block overflow-hidden ${className}`}><Body lit={litFully(muscles)} part={part} only={both ? undefined : 'front'} className="h-full" label={both ? `Muscles trained: ${[...muscles].join(', ').toLowerCase()}` : undefined} /></span>
}

/** Seven days in the black header. Each opens its workout. */
function Week({ data, date }: { data: AppData; date: string }) {
  return (
    <nav aria-label="This week" className="-mx-1 flex lg:max-w-lg lg:flex-1">
      {weekOf(date).map((d, i) => {
        const p = data.routine.days[i]!, done = data.days.get(d)?.done, now = d === date
        return (
          <a key={d} href={`#/day/${i}`} aria-current={now ? 'date' : undefined} aria-label={`${longDate(d)}, ${p.name}${done ? ', done' : ''}`} className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl py-1">
            <span className="text-xs text-head-muted">{shortDay(i)}</span>
            <span className={`flex size-[34px] items-center justify-center rounded-full text-base font-bold ${now ? 'bg-amber text-on-amber' : p.type === 'workout' ? '' : 'text-head-muted'}`}>{dayNumber(d)}</span>
            {done ? <span className="flex h-3.5 items-center text-amber"><Icon name="check" size={14} stroke={3.5} /></span> : <span className={`text-[11px] leading-[14px] ${p.type === 'workout' ? '' : 'text-head-muted'}`}>{p.type === 'workout' ? p.name.split(' ')[0]!.slice(0, 6) : p.type === 'rest' ? 'Rest' : 'Easy'}</span>}
          </a>
        )
      })}
    </nav>
  )
}

export function Today({ data }: { data: AppData }) {
  const start = useStart()
  const date = today(), index = dayIndex(date)
  const plan = data.routine.days[index]!
  const log = data.days.get(date)
  const week = weekCount(data, date)
  const finished = data.done.find((s) => s.planDate === date), active = data.active?.planDate === date ? data.active : undefined
  const next = suggestions(data)
  const lastCheckin = data.checkins[0]
  const checkinDue = plan.type !== 'workout' && (!lastCheckin || daysBetween(lastCheckin.date, date) >= 28)
  const backupDue = data.done.length >= 3 && (!data.settings.lastExport || Date.now() - data.settings.lastExport > 14 * 86_400_000)
  const session = active ?? finished
  const upcoming = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ n, i: (index + n) % 7 })).find(({ i }) => data.routine.days[i]!.type === 'workout')
  const [weekday, ...rest] = longDate(date).split(' ')

  return (
    <Screen head={<>
      <div className="flex items-baseline justify-between"><h1 className="display text-[28px]">{weekday}</h1><span className="text-sm font-semibold text-head-muted">{rest.join(' ')}</span></div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10"><Week data={data} date={date} />
      <div className="flex gap-2 pb-1 lg:w-80">
        {plan.type === 'workout' && <Ring icon="sets" label="Sets today" done={session ? setsDone(session) : 0} total={session ? setsPlanned(session) : countSets(plan.items)} />}
        <Ring icon="check" label="Workouts" done={week.done} total={week.total} />
        {data.settings.proteinMeals > 0 && <Ring icon="meal" label="Protein meals" done={log?.protein ?? 0} total={data.settings.proteinMeals} />}
      </div></div></>}>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div className="flex flex-col gap-5">
          {data.active && !active && (
            <Card title={`${data.active.name} is not finished`} side={`${setsDone(data.active)} of ${setsPlanned(data.active)} sets`}><Button small onClick={() => go('/workout')}>Resume workout</Button></Card>
          )}
          {plan.type === 'workout' ? (
            <section className="photo relative h-[326px] overflow-hidden rounded-[28px] text-white lg:h-[420px]">
              <Body lit={litFully(dayMuscles(plan.items, data.library))} part={partOf(dayMuscles(plan.items, data.library))} label={`Muscles trained today: ${[...dayMuscles(plan.items, data.library)].join(', ').toLowerCase()}`} className="absolute inset-x-0 top-2 h-[232px] lg:h-[320px]" />
              <div className="shade absolute inset-0" />
              <div className="absolute inset-x-5 bottom-[18px] flex flex-col gap-3">
                <div className="flex flex-col gap-1"><h2 className="display text-[32px]">{plan.name}</h2>
                  <p className="text-[15px] text-[#ede8e3]">{active ? `${setsDone(active)} of ${setsPlanned(active)} sets done` : `${plural(activeItems(plan.items).length, 'exercise')}, ${plural(countSets(plan.items), 'set')}, about ${minutes(plan.items, data.settings.restSeconds, data.library)} min`}</p></div>
                {active ? <Button look="amber" className="!min-h-[52px]" onClick={() => go('/workout')}><PlayIcon />Resume workout</Button>
                  : log?.done ? <div className="flex items-center gap-2.5"><p className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] border-white text-base font-bold"><Icon name="check" stroke={3} />Done for today</p>
                    <a className="inline-flex min-h-[52px] items-center px-2 text-[15px] font-semibold underline underline-offset-4" href={finished ? `#/session/${finished.id}` : '#/plan'}>{finished ? 'See what you did' : 'Change in Plan'}</a></div>
                    : <div className="flex gap-2.5"><Button look="amber" className="!min-h-[52px] flex-1 !px-4 !text-base" disabled={!activeItems(plan.items).length} onClick={() => start(data, date)}><PlayIcon />Start workout</Button>
                      <a className="inline-flex min-h-[52px] items-center rounded-full border-[1.5px] border-white px-5 text-[15px] font-semibold" href={`#/day/${index}`}>Preview</a></div>}
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-4 rounded-[28px] border border-line bg-card p-5">
              <RestLoops />
              <div className="flex flex-col gap-1.5"><h2 className="display text-[32px]">{plan.type === 'rest' ? 'Recover today' : 'Take it easy today'}</h2><p className="text-[15px] leading-relaxed text-muted">{plan.type === 'rest' ? 'No workout today. Your muscles recover and grow between sessions.' : 'No demanding workout today. A gentle walk or some light mobility is plenty, and doing nothing is fine too.'}</p></div>
              {plan.type === 'recovery' && (log?.done
                ? <p className="flex items-center gap-2 text-[15px] font-semibold"><Icon name="check" stroke={3} />Recovery day ticked off</p>
                : <Button look="outline" small className="self-start" onClick={() => setDay(date, { done: true })}>Mark recovery as done</Button>)}
            </section>
          )}
          {upcoming && <NextUp data={data} index={upcoming.i} days={upcoming.n} thisWeek={index + upcoming.n < 7} />}
        </div>

        <div className="flex flex-col gap-5">
          {next.length > 0 && (
            <Card title="Ready to adjust?" side={plural(next.length, 'suggestion')}>
              {next.slice(0, 3).map((s) => (
                <a key={s.exerciseId} href={`#/next/${s.exerciseId}`} className="flex min-h-12 items-center justify-between gap-3 border-t border-line pt-2 text-[15px]">
                  <span><strong>{data.library.get(s.exerciseId)!.name}</strong><br /><span className="text-sm text-muted">{s.direction === 'up' ? 'Felt comfortable twice in a row' : 'Short of target or uncomfortable twice'}</span></span><Icon name="next" size={20} />
                </a>
              ))}
            </Card>
          )}
          {data.settings.proteinMeals > 0 && <Protein eaten={log?.protein ?? 0} goal={data.settings.proteinMeals} date={date} />}
          {data.done.length > 0 && (
            <section className="flex flex-col gap-2.5"><div className="flex items-baseline justify-between"><h2 className="text-[20px]">Recent</h2><a href="#/progress/history" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">See all</a></div>
              <div className="grid grid-cols-2 gap-2.5">{data.done.slice(0, 2).map((s) => <Recent key={s.id} s={s} />)}</div>
            </section>
          )}
          {checkinDue && <Card title={lastCheckin ? 'Four-week check-in' : 'Set your starting point'} side="Optional"><p className="text-[15px] leading-relaxed text-muted">Tape measurements, photos and a push-up test. They stay on this device.</p><Button look="outline" small onClick={() => go('/checkin')}>Start check-in</Button></Card>}
          {backupDue && <Card title="Keep a backup"><p className="text-[15px] leading-relaxed text-muted">Your records live only on this device. Saving a copy takes a few seconds.</p><Button look="outline" small onClick={() => go('/more/backup')}>Back up now</Button></Card>}
        </div>
      </div>
    </Screen>
  )
}

/** The next workout. It opens when it is in this week, because the day screens show this week only. */
function NextUp({ data, index, days, thisWeek }: { data: AppData; index: number; days: number; thisWeek: boolean }) {
  const p = data.routine.days[index]!, box = 'flex items-center gap-3.5 rounded-[22px] border border-line bg-card p-2 pr-4'
  const inside = <><DayPicture data={data} index={index} className="h-[76px] w-[84px] shrink-0 rounded-2xl" /><span className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="text-base font-semibold leading-snug">{p.name}</span><span className="text-sm text-muted">{days === 1 ? 'Tomorrow' : DAY_NAMES[index]}, {plural(countSets(p.items), 'set')}</span></span></>
  return (
    <section className="flex flex-col gap-2.5"><div className="flex items-baseline justify-between gap-3"><h2 className="text-[20px]">Next up</h2><span className="text-sm text-muted">{data.routine.name}</span></div>
      {thisWeek ? <a href={`#/day/${index}`} className={box}>{inside}<Icon name="next" size={20} /></a> : <div className={box}>{inside}</div>}
    </section>
  )
}

function Recent({ s }: { s: Session }) {
  const done = setsDone(s), total = setsPlanned(s)
  return (
    <a href={`#/session/${s.id}`} className="flex flex-col gap-2.5 rounded-3xl border border-line bg-card px-4 pb-4 pt-3.5">
      <span className="flex min-w-0 flex-col gap-0.5"><span className="truncate text-sm font-semibold">{s.name}</span><span className="text-[13px] text-muted">{mediumDate(s.date)}</span></span>
      <span className="mt-auto flex items-baseline gap-1.5"><span className="num text-[32px] leading-none">{done}</span><span className="text-[13px] text-muted">of {total} sets</span></span>
      <Segments total={total} on={done} />
    </a>
  )
}

function Protein({ eaten, goal, date }: { eaten: number; goal: number; date: string }) {
  const [help, setHelp] = useState(false)
  return (
    <Card title="Protein today" side={`${eaten} of ${plural(goal, 'meal')}`}>
      <Segments total={goal} on={Math.min(eaten, goal)} height={12} />
      <div className="flex gap-2">
        <Button look="outline" small className="flex-1" disabled={eaten >= 12} onClick={() => setDay(date, { protein: eaten + 1 })}>Add a protein meal</Button>
        {eaten > 0 && <Button look="text" small onClick={() => setDay(date, { protein: eaten - 1 })}>Undo</Button>}
      </div>
      <button type="button" aria-expanded={help} onClick={() => setHelp(!help)} className="min-h-11 self-start text-sm font-semibold text-accent">{help ? 'Hide' : 'What counts?'}</button>
      {help && <p className="text-[15px] leading-relaxed text-muted">Any meal with a real source of protein, such as eggs, fish, chicken, beef, beans, milk or yoghurt. There is no calorie counting here. You can change the number of meals, or turn this off, in Settings.</p>}
    </Card>
  )
}
