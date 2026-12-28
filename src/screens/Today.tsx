import { useState } from 'react'
import { setDay, startWorkout } from '../data/actions'
import type { Session } from '../data/schema'
import { dayIndex, dayNumber, daysBetween, longDate, mediumDate, shortDay, today, weekOf } from '../logic/dates'
import { activeItems, countSets, plural, setsDone, setsPlanned, suggest, type Suggestion } from '../logic/workout'
import { go, readySound, type AppData } from '../ui/hooks'
import { Button, Card, Icon, Loops, PlayIcon, RestLoops, Segments, Title, useFeedback } from '../ui/kit'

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

const SHORT = { recovery: 'Easy', rest: 'Rest' } as const
const shortName = (name: string) => name.split(' ')[0]!.slice(0, 6)

export function Today({ data }: { data: AppData }) {
  const start = useStart()
  const date = today()
  const plan = data.routine.days[dayIndex(date)]!
  const log = data.days.get(date)
  const week = weekCount(data, date)
  const finished = data.done.find((s) => s.planDate === date)
  const next = suggestions(data)
  const lastCheckin = data.checkins[0]
  const checkinDue = plan.type !== 'workout' && (!lastCheckin || daysBetween(lastCheckin.date, date) >= 28)
  const backupDue = data.done.length >= 3 && (!data.settings.lastExport || Date.now() - data.settings.lastExport > 14 * 86_400_000)
  const kind = { workout: 'Workout day', recovery: 'Recovery day', rest: 'Rest day' }[plan.type]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between text-hero-ink">
        <span className="text-base font-semibold">{longDate(date)}</span>
        <span className={`rounded-full border-[1.5px] border-current px-3 py-1 text-[13px] font-semibold ${plan.type === 'workout' ? '' : 'border-dashed'}`}>{kind}</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div className="flex flex-col gap-5">
          {data.active && data.active.planDate !== date && (
            <Card title={`${data.active.name} is not finished`} side={`${setsDone(data.active)} of ${setsPlanned(data.active)} sets`}><Button small onClick={() => go('/workout')}>Resume workout</Button></Card>
          )}
          {plan.type === 'workout' ? (
            <section className="hero-card relative overflow-hidden rounded-[32px] border border-line p-5 text-hero-ink">
              <Loops className="absolute right-0 top-0 w-[348px]" />
              <div className="relative flex flex-col">
                <h1 className="display mb-2 mt-[94px] text-[44px]">{plan.name}</h1>
                <p className="text-base leading-normal text-hero-muted">{plan.focus}<br />{plural(activeItems(plan.items).length, 'exercise')}, {plural(countSets(plan.items), 'set')}</p>
                {data.active?.planDate === date ? (
                  <><Button className="mt-4" onClick={() => go('/workout')}><PlayIcon />Resume workout</Button><p className="mt-2.5 text-center text-sm text-hero-muted">{setsDone(data.active)} of {setsPlanned(data.active)} sets done</p></>
                ) : log?.done ? (
                  <><p className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-full border-[1.5px] border-current text-[17px] font-bold"><Icon name="check" stroke={3} />Done for today</p>
                    <a className="mt-1 inline-flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4" href={finished ? `#/session/${finished.id}` : '#/plan'}>{finished ? 'See what you did' : 'Change this in Plan'}</a></>
                ) : (
                  <><Button className="mt-4" disabled={!activeItems(plan.items).length} onClick={() => start(data, date)}><PlayIcon />Start workout</Button>
                    <a className="mt-1 inline-flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4" href={`#/day/${dayIndex(date)}`}>See the exercises first</a></>
                )}
              </div>
            </section>
          ) : (
            <div className="flex flex-col gap-5 lg:pt-6">
              <RestLoops />
              <Title sub={plan.type === 'rest' ? 'No workout today. Your muscles recover and grow between sessions.' : 'No demanding workout today. A gentle walk or some light mobility is plenty, and doing nothing is fine too.'}>{plan.type === 'rest' ? 'Recover today' : 'Take it easy today'}</Title>
              {plan.type === 'recovery' && (log?.done
                ? <p className="flex items-center gap-2 text-[15px] font-semibold"><Icon name="check" stroke={3} />Recovery day ticked off</p>
                : <Button look="outline" small className="self-start" onClick={() => setDay(date, { done: true })}>Mark recovery as done</Button>)}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between"><h2 className="text-[22px]">This week</h2><span className="text-sm text-muted">{week.done} of {week.total} workouts</span></div>
            <div className="flex gap-1.5">
              {weekOf(date).map((d, i) => {
                const p = data.routine.days[i]!, done = data.days.get(d)?.done, now = d === date
                return (
                  <a key={d} href={`#/day/${i}`} aria-current={now ? 'date' : undefined} aria-label={`${longDate(d)}, ${p.name}${done ? ', done' : ''}`}
                    className={`flex h-[78px] flex-1 flex-col items-center justify-center gap-[3px] rounded-2xl border-[1.5px] ${now ? 'border-accent bg-accent text-on-accent' : p.type === 'workout' ? 'border-edge bg-card' : 'border-dashed border-edge text-muted'}`}>
                    <span className="text-xs">{shortDay(i)}</span><span className="text-[17px] font-bold leading-tight">{done ? <Icon name="check" size={20} stroke={3} /> : dayNumber(d)}</span>
                    <span className="text-[11px]">{p.type === 'workout' ? shortName(p.name) : SHORT[p.type]}</span>
                  </a>
                )
              })}
            </div>
          </section>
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
            <section className="flex flex-col gap-2.5"><div className="flex items-baseline justify-between"><h2 className="text-[22px]">Recent</h2><a href="#/progress/history" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">See all</a></div>
              <div className="grid grid-cols-2 gap-2.5">{data.done.slice(0, 2).map((s) => <Recent key={s.id} s={s} />)}</div>
            </section>
          )}
          {checkinDue && <Card title={lastCheckin ? 'Four-week check-in' : 'Set your starting point'} side="Optional"><p className="text-[15px] leading-relaxed text-muted">Tape measurements, photos and a push-up test. They stay on this device.</p><Button look="outline" small onClick={() => go('/checkin')}>Start check-in</Button></Card>}
          {backupDue && <Card title="Keep a backup"><p className="text-[15px] leading-relaxed text-muted">Your records live only on this device. Saving a copy takes a few seconds.</p><Button look="outline" small onClick={() => go('/more/backup')}>Back up now</Button></Card>}
        </div>
      </div>
    </div>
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
