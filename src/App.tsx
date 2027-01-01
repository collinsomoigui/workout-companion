import { useEffect, type ReactNode } from 'react'
import { db } from './data/db'
import { go, useAppData, useRoute } from './ui/hooks'
import { FeedbackProvider, Icon, type IconName } from './ui/kit'
import { Today } from './screens/Today'
import { Day, EditDay, Plan } from './screens/Plan'
import { Progress, SessionDetail } from './screens/Progress'
import { Summary, Workout } from './screens/Workout'
import { CheckinForm, NextStep } from './screens/Extra'
import { BackupPage, Equipment, ExercisePage, Exercises, More, RoutinePage, Safety, SettingsPage } from './screens/More'

const TABS: [string, string, IconName][] = [['today', 'Today', 'today'], ['plan', 'Plan', 'plan'], ['progress', 'Progress', 'progress'], ['more', 'More', 'more']]
const TAB_OF: Record<string, string> = { day: 'plan', next: 'today', session: 'progress', checkin: 'progress' }

function Frame({ tab, bare, children }: { tab: string; bare?: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-60">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-on-accent">Skip to content</a>
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <nav aria-label="Main" className={`fixed inset-x-5 bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-md gap-0.5 rounded-[34px] border border-line bg-card p-[5px] shadow-[0_8px_24px_rgb(0_0_0/0.18)] lg:inset-y-0 lg:left-0 lg:right-auto lg:mx-0 lg:flex lg:w-60 lg:flex-col lg:gap-2 lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-head-track lg:bg-head lg:p-5 lg:pt-9 lg:text-head-ink lg:shadow-none ${bare ? 'hidden' : 'flex'}`}>
        <span className="hidden px-4 pb-5 text-xl font-extrabold tracking-tight lg:block">Workout companion</span>
        {TABS.map(([k, n, i]) => <a key={k} href={`#/${k}`} aria-current={tab === k ? 'page' : undefined} className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-5 lg:text-base ${tab === k ? 'bg-accent text-on-accent lg:bg-amber lg:text-on-amber' : 'text-muted lg:text-head-muted'}`}><Icon name={i} size={22} />{n}</a>)}
      </nav>
    </div>
  )
}

function Screens() {
  const data = useAppData(), route = useRoute()
  const theme = data?.settings.theme
  useEffect(() => {
    if (!theme) return
    const root = document.documentElement
    root.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])
  useEffect(() => { window.scrollTo(0, 0) }, [route])

  const [page = 'today', a, b] = route.split('/').filter(Boolean).map(decodeURIComponent)
  const lost = page === 'workout' && data && !data.active
  // A workout that has just started may not have reached this screen yet, so check storage before leaving.
  useEffect(() => { if (lost) void db.sessions.where('status').equals('active').count().then((n) => { if (!n) go('/today', true) }) }, [lost])
  if (!data || lost) return <div className="band min-h-dvh" />

  if (page === 'workout' && data.active) return <Workout data={data} session={data.active} />
  if (page === 'summary') { const s = data.sessions.find((x) => x.id === a); if (s) return <Summary data={data} session={s} /> }
  const index = Math.min(6, Math.max(0, Number(a) || 0))
  const screen = (): ReactNode => {
    switch (page) {
      case 'plan': return <Plan data={data} />
      case 'day': return b === 'edit' ? <EditDay data={data} index={index} /> : <Day data={data} index={index} />
      case 'progress': return <Progress data={data} tab={a ?? 'muscles'} id={b} />
      case 'session': return <SessionDetail data={data} id={a ?? ''} />
      case 'next': return <NextStep data={data} id={a ?? ''} />
      case 'checkin': return <CheckinForm data={data} />
      case 'more': switch (a) {
        case 'equipment': return <Equipment data={data} />
        case 'exercises': return b ? <ExercisePage data={data} id={b} /> : <Exercises data={data} />
        case 'routine': return <RoutinePage data={data} />
        case 'backup': return <BackupPage data={data} />
        case 'settings': return <SettingsPage data={data} />
        case 'safety': return <Safety />
        default: return <More data={data} />
      }
      default: return <Today data={data} />
    }
  }
  const key = page === 'progress' ? 'progress' : route
  return <Frame tab={TAB_OF[page] ?? (TABS.some(([k]) => k === page) ? page : 'today')} bare={page === 'day' && b !== 'edit'}><div key={key} className="enter">{screen()}</div></Frame>
}
export const App = () => <FeedbackProvider><Screens /></FeedbackProvider>
