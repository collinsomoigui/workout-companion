import { useRef, useState, type ReactNode } from 'react'
import { bringBackExercise, importBackup, makeBackup, newId, readBackup, removeExercise, resetEverything, restoreRoutine, saveExercise, saveSettings } from '../data/actions'
import { db } from '../data/db'
import { BANDS, MUSCLES, type Backup, type Exercise, type Settings } from '../data/schema'
import { ROUTINES } from '../data/routines'
import { DAY_NAMES, fullDate, toKey, today } from '../logic/dates'
import { countSets, plural } from '../logic/workout'
import { chime, go, readySound, type AppData } from '../ui/hooks'
import { BackLink, BandIcon, Button, Card, Choice, Field, field, Icon, Modal, Stepper, Switch, Title, useFeedback } from '../ui/kit'
import { Caution, EQUIPMENT_NAMES, HowTo } from '../ui/exercise'

const Page = ({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) => <div className="mx-auto flex w-full max-w-lg flex-col gap-4 lg:mx-0"><BackLink to="/more">More</BackLink><Title sub={sub}>{title}</Title>{children}</div>
const LINKS = [['equipment', 'Equipment', 'Your bands and backpack'], ['exercises', 'Exercises', 'Instructions, and add your own'], ['routine', 'Routine', 'Switch or restore'], ['backup', 'Backup', 'Export, import and reset'], ['settings', 'Settings', 'Theme, rest timer and protein'], ['safety', 'Train safely', 'Effort, pain and recovery']] as const

export function More({ data }: { data: AppData }) {
  return (
    <div className="flex flex-col gap-5"><Title sub="Your records stay on this device.">More</Title>
      <ul className="grid gap-2 lg:grid-cols-2">{LINKS.map(([k, n, h]) => <li key={k}><a href={`#/more/${k}`} className="flex min-h-[72px] items-center justify-between gap-3 rounded-3xl border border-line bg-card px-[18px] py-3"><span className="flex flex-col gap-0.5"><span className="text-base font-semibold">{n}</span><span className="text-sm text-muted">{k === 'routine' ? data.routine.name : h}</span></span><Icon name="next" size={20} /></a></li>)}</ul></div>
  )
}

export function Equipment({ data }: { data: AppData }) {
  return (
    <Page title="Equipment" sub="Five short loop bands, about 30 cm">
      <Card className="!gap-0 !py-1">{BANDS.map((b, i) => { const used = data.done.reduce((n, s) => n + s.entries.filter((e) => e.band === b.id).reduce((m, e) => m + e.sets.filter((x) => x.status === 'done').length, 0), 0); return <div key={b.id} className={`flex min-h-14 items-center gap-4 ${i ? 'border-t border-line' : ''}`}><BandIcon id={b.id} /><span className="flex-1 text-base font-semibold">{b.name}</span><span className="text-right text-[15px] text-muted">{b.label}{used > 0 && <><br /><span className="text-[13px]">{plural(used, 'set')} logged</span></>}</span></div> })}</Card>
      <Card title="Before you use a band"><ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-relaxed"><li>Look for cracks, thin spots or tears. Throw a damaged band away.</li><li>Never overstretch it, or let go while it is tight.</li><li>Make sure it cannot slip off your foot.</li><li>Stand or kneel on a steady, dry floor.</li></ul></Card>
      <Card><Switch label="Loaded backpack" hint="Turns on heavier rows and squats as options. Use one with strong straps and closed zips." checked={data.settings.backpack} onChange={(backpack) => void saveSettings({ backpack })} /></Card>
    </Page>
  )
}

export function Exercises({ data }: { data: AppData }) {
  const all = [...data.library.values()], shown = all.filter((e) => !e.removed), gone = all.filter((e) => e.removed)
  const { say } = useFeedback()
  return (
    <Page title="Exercises" sub="Edit the instructions, or add your own.">
      <Button look="outline" small onClick={() => go('/more/exercises/new')}><Icon name="plus" size={20} />Add an exercise</Button>
      {MUSCLES.map((m) => { const list = shown.filter((e) => e.muscle === m).sort((a, b) => a.name.localeCompare(b.name)); return list.length > 0 && <Card key={m} title={m} className="!gap-1"><ul>{list.map((e) => <li key={e.id} className="border-t border-line"><a href={`#/more/exercises/${e.id}`} className="flex min-h-14 items-center justify-between gap-3"><span className="flex flex-col"><span className="text-[15px] font-semibold">{e.name}</span><span className="text-sm text-muted">{EQUIPMENT_NAMES[e.equipment]}</span></span><Icon name="next" size={20} /></a></li>)}</ul></Card> })}
      {gone.length > 0 && <Card title="Removed"><ul>{gone.map((e) => <li key={e.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-line"><span className="text-[15px]">{e.name}</span><Button look="text" small onClick={async () => { await bringBackExercise(e.id); say(`${e.name} is back in your library`) }}>Bring back</Button></li>)}</ul></Card>}
    </Page>
  )
}
const BLANK: Exercise = { id: '', name: '', muscle: 'Chest', unit: 'reps', side: 'none', equipment: 'bodyweight', steps: [], custom: true }

export function ExercisePage({ data, id }: { data: AppData; id: string }) {
  const ex = data.library.get(id)
  const [edit, setEdit] = useState(false)
  const { ask, say } = useFeedback()
  if (id === 'new' || (ex && edit)) return <ExerciseForm ex={ex ?? BLANK} onDone={(x) => { if (id === 'new') go(x ? `/more/exercises/${x}` : '/more/exercises', true); else setEdit(false) }} />
  if (!ex) return <Page title="Exercise not found"><Button small onClick={() => go('/more/exercises')}>See all exercises</Button></Page>
  const on = data.routine.days.flatMap((d, i) => (d.items.some((x) => x.exerciseId === id) ? [DAY_NAMES[i]] : []))
  const remove = async () => {
    if (!(await ask({ title: `Remove ${ex.name}?`, body: <>{on.length > 0 && <p className="mb-2 text-ink">It will also leave your routine on {on.join(' and ')}.</p>}<p>Past workouts stay in your history. You can bring it back to the library later.</p></>, yes: 'Remove exercise', danger: true }))) return
    const routines = await db.routines.toArray()
    await removeExercise(id)
    say('Exercise removed', async () => { await db.routines.bulkPut(routines); await db.exercises.put(ex) })
    go('/more/exercises')
  }
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 lg:mx-0"><BackLink to="/more/exercises">Exercises</BackLink>
      <Title sub={`${ex.muscle}, ${EQUIPMENT_NAMES[ex.equipment].toLowerCase()}${on.length ? `. On ${on.join(' and ')}` : ''}`}>{ex.name}</Title>
      <Card><HowTo ex={ex} /></Card>
      <Button look="outline" small onClick={() => setEdit(true)}>Edit exercise</Button>
      <Button look="outline" small onClick={() => go(`/progress/exercises/${id}`)}>See progress</Button>
      {!ex.removed && <Button look="text" small className="!text-warn" onClick={remove}>Remove exercise</Button>}</div>
  )
}
function ExerciseForm({ ex, onDone }: { ex: Exercise; onDone: (id?: string) => void }) {
  const [x, setX] = useState(ex), [steps, setSteps] = useState(ex.steps.join('\n')), [tried, setTried] = useState(false)
  const { say } = useFeedback()
  const name = tried && !x.name.trim() ? 'Give the exercise a name.' : undefined, how = tried && !steps.trim() ? 'Add at least one instruction.' : undefined
  const save = async () => {
    setTried(true)
    const list = steps.split('\n').map((s) => s.trim().slice(0, 400)).filter(Boolean).slice(0, 12)
    if (!x.name.trim() || !list.length) return
    const { setup, safety, ...rest } = x
    const out = { ...rest, id: x.id || newId(), name: x.name.trim(), steps: list, ...(setup?.trim() ? { setup: setup.trim() } : {}), ...(safety?.trim() ? { safety: safety.trim() } : {}) }
    await saveExercise(out); say(ex.id ? 'Exercise updated' : 'Exercise added to your library'); onDone(out.id)
  }
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 lg:mx-0"><Title sub={ex.id ? 'Past workouts keep the old name.' : 'Add it here, then put it on a day in Plan.'}>{ex.id ? 'Edit exercise' : 'New exercise'}</Title>
      <Field label="Name" error={name}>{(p) => <input {...p} value={x.name} maxLength={80} onChange={(e) => setX({ ...x, name: e.target.value })} className={field} />}</Field>
      <Field label="Main muscle">{(p) => <select {...p} value={x.muscle} onChange={(e) => setX({ ...x, muscle: e.target.value as Exercise['muscle'] })} className={field}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select>}</Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Counted in">{(p) => <select {...p} value={x.unit} onChange={(e) => setX({ ...x, unit: e.target.value as Exercise['unit'] })} className={field}><option value="reps">Reps</option><option value="seconds">Seconds</option><option value="steps">Steps</option></select>}</Field>
        <Field label="Left and right">{(p) => <select {...p} value={x.side} onChange={(e) => setX({ ...x, side: e.target.value as Exercise['side'] })} className={field}><option value="none">Together</option><option value="arm">Each arm</option><option value="leg">Each leg</option><option value="side">Each side</option><option value="direction">Each direction</option></select>}</Field></div>
      <Field label="Equipment">{(p) => <select {...p} value={x.equipment} onChange={(e) => setX({ ...x, equipment: e.target.value as Exercise['equipment'] })} className={field}>{Object.entries(EQUIPMENT_NAMES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</Field>
      <Field label="Set up, optional">{(p) => <textarea {...p} rows={2} maxLength={600} value={x.setup ?? ''} onChange={(e) => setX({ ...x, setup: e.target.value })} className={`${field} py-3`} />}</Field>
      <Field label="Instructions, one step on each line" error={how}>{(p) => <textarea {...p} rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} className={`${field} py-3`} />}</Field>
      <Field label="Safety note, optional">{(p) => <textarea {...p} rows={2} maxLength={400} value={x.safety ?? ''} onChange={(e) => setX({ ...x, safety: e.target.value })} className={`${field} py-3`} />}</Field>
      <Button onClick={save}>Save exercise</Button><Button look="text" small onClick={() => onDone()}>Cancel</Button></div>
  )
}

export function RoutinePage({ data }: { data: AppData }) {
  const { ask, say } = useFeedback()
  const now = data.routine.id
  const about = { balanced: 'More work for hamstrings, biceps, outer arms and back. Approved on 28 December 2026.', original: 'The routine from your first brief.' }
  const use = async (id: Settings['routineId'], name: string) => {
    if (!(await ask({ title: `Switch to the ${name.toLowerCase()}?`, body: 'Your workouts change from the next one you start. Your history and any edits to the other routine are kept.', yes: 'Switch routine' }))) return
    await saveSettings({ routineId: id }); say(`${name} is on`, () => saveSettings({ routineId: now }))
  }
  const restore = async () => {
    if (!(await ask({ title: `Restore the ${data.routine.name.toLowerCase()}?`, body: 'Your edits to its exercises, sets and targets will be undone. Your history is kept.', yes: 'Restore it' }))) return
    const before = data.routine
    await restoreRoutine(now); say('Routine restored', () => { void db.routines.put(before) })
  }
  return (
    <Page title="Routine" sub="Only you can change it.">
      {ROUTINES.map((r) => <Card key={r.id} title={r.name} side={r.id === now ? 'In use' : `${r.days.reduce((n, d) => n + countSets(d.items), 0)} sets a week`} className={r.id === now ? '!border-2 !border-accent' : ''}><p className="text-[15px] leading-relaxed text-muted">{about[r.id]}</p>{r.id === now ? <Button look="outline" small onClick={restore}>Restore its starting version</Button> : <Button small onClick={() => use(r.id, r.name)}>Use this routine</Button>}</Card>)}
      <Button look="text" small onClick={() => go('/plan')}>Edit days in Plan</Button>
    </Page>
  )
}

export function BackupPage({ data }: { data: AppData }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<Backup>(), [error, setError] = useState('')
  const { ask, say } = useFeedback()
  const save = async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await makeBackup())], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `workout-backup-${today()}.json` })
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000)
    await saveSettings({ lastExport: Date.now() }); say('Backup saved to your downloads')
  }
  const run = async (mode: 'merge' | 'replace') => {
    const b = file!
    if (mode === 'replace' && !(await ask({ title: 'Replace everything here?', body: `This device's ${plural(data.done.length, 'workout')}, routine and check-ins will be deleted and swapped for the backup.`, yes: 'Replace everything', danger: true }))) return
    try { await importBackup(b, mode); setFile(undefined); setError(''); say(mode === 'merge' ? 'Backup merged' : 'Backup restored') } catch { setFile(undefined); setError('The import did not finish, so nothing was changed. Check that this device has free space, then try again.') }
  }
  const reset = async () => {
    if (!(await ask({ title: 'Delete all your data?', body: `This removes ${plural(data.done.length, 'workout')}, ${plural(data.checkins.length, 'check-in')} and all your edits from this device. It cannot be undone, so export a backup first.`, yes: 'Continue', danger: true }))) return
    if (!(await ask({ title: 'Are you sure?', body: 'There is no other copy unless you exported one.', yes: 'Delete everything', no: 'Keep my data', danger: true }))) return
    await resetEverything(); say('App reset'); go('/today')
  }
  return (
    <Page title="Backup" sub={data.settings.lastExport ? `Last exported ${fullDate(toKey(new Date(data.settings.lastExport)))}` : 'No backup yet'}>
      <Card title="Export"><p className="text-[15px] leading-relaxed text-muted">Saves your workouts, routine, check-ins and photos in one file. Keep it somewhere safe, such as your own cloud drive.</p><Button small onClick={save}>Export a backup</Button></Card>
      <Card title="Import"><p className="text-[15px] leading-relaxed text-muted">Phone and laptop do not sync by themselves. To move your records, export on one and import on the other.</p>
        <input ref={input} type="file" accept=".json,application/json" aria-label="Backup file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = readBackup(await f.text()); if (r.ok) { setError(''); setFile(r.backup) } else setError(r.message) }} />
        {error && <p role="alert" className="text-[15px] font-semibold leading-relaxed text-warn">{error}</p>}
        <Button look="outline" small onClick={() => input.current?.click()}>Choose a backup file</Button></Card>
      <Card title="Reset"><p className="text-[15px] leading-relaxed text-muted">Deletes everything on this device and starts again.</p><Button look="danger" small onClick={reset}>Reset the app</Button></Card>
      {file && <Modal title="Import this backup?" onClose={() => setFile(undefined)}><p className="text-[15px] leading-relaxed text-muted">From {fullDate(toKey(new Date(file.exportedAt)))}, with {plural(file.sessions.filter((s) => s.status === 'done').length, 'workout')} and {plural(file.checkins.length, 'check-in')}.</p>
        <Button onClick={() => run('merge')}>Merge with this device</Button><p className="-mt-2 text-sm text-muted">Adds what is missing. Keeps this device’s routine and settings.</p>
        <Button look="danger" onClick={() => run('replace')}>Replace everything</Button><p className="-mt-2 text-sm text-muted">Swaps all data here for the backup.</p>
        <Button look="text" small onClick={() => setFile(undefined)}>Cancel</Button></Modal>}
    </Page>
  )
}

export function SettingsPage({ data }: { data: AppData }) {
  const s = data.settings
  return (
    <Page title="Settings" sub="Changes save by themselves.">
      <Card title="Theme"><Choice label="Theme" value={s.theme} onChange={(theme) => void saveSettings({ theme })} options={[{ id: 'system', name: 'Match my device' }, { id: 'dark', name: 'Dark' }, { id: 'light', name: 'Light' }]} /></Card>
      <Card title="Rest timer"><Stepper label="Rest between sets, seconds" value={s.restSeconds} min={15} max={300} step={5} onChange={(restSeconds) => void saveSettings({ restSeconds })} /><p className="text-sm text-muted">60–90 seconds suits most sets.</p>
        <Switch label="Start by itself" hint="Begins after each completed set" checked={s.autoRest} onChange={(autoRest) => void saveSettings({ autoRest })} />
        <Switch label="Sound and vibration" hint="Plays when rest is over. The app must be open." checked={s.sound} onChange={(sound) => { void saveSettings({ sound }); if (sound) { readySound(); chime() } }} /></Card>
      <Card title="Protein"><Stepper label="Protein meals a day" value={s.proteinMeals} min={0} max={8} onChange={(proteinMeals) => void saveSettings({ proteinMeals })} /><p className="text-sm text-muted">Set it to 0 to hide it from Today.</p></Card>
    </Page>
  )
}

export function Safety() {
  return (
    <Page title="Train safely" sub="You do not need pain to build muscle.">
      <Card title="How hard is enough?"><p className="text-[15px] leading-relaxed">Stop each set with <strong>1–3 good reps left</strong>. The set should feel challenging, but your form should still look like your first rep.</p><p className="text-[15px] leading-relaxed text-muted">In an eight-week study, stopping 1–2 reps short grew the thigh muscles about as much as going to failure, with less fatigue.</p><a href="https://pubmed.ncbi.nlm.nih.gov/38393985/" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 self-start text-[15px] font-semibold text-accent underline underline-offset-4">Read the study<Icon name="external" size={18} /><span className="sr-only">(opens a new tab)</span></a></Card>
      <Card title="Stop straight away if"><ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-relaxed"><li>you feel sharp or unusual pain</li><li>you feel dizzy, faint or sick</li><li>you have chest pain or trouble breathing</li></ul><Caution>If it does not pass quickly, get medical help. This app cannot tell you what is wrong.</Caution></Card>
      <Card title="Progress slowly"><p className="text-[15px] leading-relaxed">Change one thing at a time. The app may suggest a next step after two comfortable sessions, but nothing changes until you confirm it.</p></Card>
      <Card title="Recover well"><p className="text-[15px] leading-relaxed">Muscles recover and grow between workouts. Keep your rest days, sleep well, and eat enough protein. Good technique matters more than speed.</p></Card>
    </Page>
  )
}
