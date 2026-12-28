import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { BANDS, type BandId } from '../data/schema'

/* The design system in code: every screen is built from these parts. */

const PATHS = {
  today: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  plan: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M9 3v4M15 3v4',
  progress: 'M5 20v-7M12 20V5M19 20v-10',
  more: 'M5 7h14M5 12h14M5 17h14',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  minus: 'M6 12h12',
  plus: 'M6 12h12M12 6v12',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  skip: 'M7 12h10',
  up: 'M12 19V5M6 11l6-6 6 6',
  lowerArrow: 'M12 5v14M6 13l6 6 6-6',
  pause: 'M9 6v12M15 6v12',
  external: 'M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4',
} as const
export type IconName = keyof typeof PATHS
export const Icon = ({ name, size = 24, stroke = 2 }: { name: IconName; size?: number; stroke?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={PATHS[name]} /></svg>
)
export const PlayIcon = () => <svg aria-hidden="true" width="16" height="18" viewBox="0 0 16 18" className="shrink-0"><path d="M1 1.8v14.4a1 1 0 0 0 1.5.9l12.4-7.2a1 1 0 0 0 0-1.8L2.5.9A1 1 0 0 0 1 1.8z" fill="currentColor" /></svg>

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { look?: 'main' | 'outline' | 'text' | 'danger'; small?: boolean }
const LOOKS = {
  main: 'bg-accent text-on-accent font-bold',
  outline: 'border-[1.5px] border-edge text-ink font-semibold',
  text: 'text-ink font-semibold',
  danger: 'border-[1.5px] border-warn text-warn font-semibold',
}
export const Button = ({ look = 'main', small, className = '', ...p }: BtnProps) => (
  <button type="button" {...p} className={`inline-flex items-center justify-center gap-2 rounded-full transition-transform active:scale-[0.98] ${small ? 'min-h-11 px-4 text-[15px]' : 'min-h-14 px-6 text-[17px]'} ${LOOKS[look]} ${className}`} />
)
export const IconButton = ({ icon, label, className = '', ...p }: Omit<BtnProps, 'look' | 'small'> & { icon: IconName; label: string }) => (
  <button type="button" aria-label={label} title={label} {...p} className={`inline-flex size-11 items-center justify-center rounded-full ${className}`}><Icon name={icon} size={22} /></button>
)

export const Card = ({ title, side, children, className = '' }: { title?: ReactNode; side?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`flex flex-col gap-3 rounded-3xl border border-line bg-card p-[18px] ${className}`}>
    {title && <div className="flex items-baseline justify-between gap-3"><h2 className="text-[22px] leading-tight">{title}</h2>{side && <span className="shrink-0 text-sm text-muted">{side}</span>}</div>}
    {children}
  </section>
)

export const Segments = ({ total, on, height = 8, label }: { total: number; on: number; height?: number; label?: string }) => (
  <div {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className="flex gap-1" style={{ height }}>
    {Array.from({ length: total }, (_, i) => <span key={i} className={`flex-1 rounded ${i < on ? 'bg-accent' : 'bg-track'}`} />)}
  </div>
)

export const Loops = ({ className = '' }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 348 210" fill="none" className={className}><g transform="rotate(-24 262 62)" stroke="var(--accent)">
    <ellipse cx="262" cy="62" rx="126" ry="54" strokeWidth="20" opacity="0.22" /><ellipse cx="262" cy="62" rx="90" ry="32" strokeWidth="13" opacity="0.4" /><ellipse cx="262" cy="62" rx="58" ry="15" strokeWidth="7" opacity="0.75" />
  </g></svg>
)
export const RestLoops = () => (
  <svg aria-hidden="true" viewBox="0 0 350 96" fill="none" className="w-full max-w-[350px]"><g stroke="var(--accent)">
    <ellipse cx="175" cy="70" rx="160" ry="20" strokeWidth="16" opacity="0.22" /><ellipse cx="175" cy="58" rx="116" ry="14" strokeWidth="11" opacity="0.4" /><ellipse cx="175" cy="48" rx="76" ry="9" strokeWidth="7" opacity="0.75" />
  </g></svg>
)
export const BandIcon = ({ id, width = 56 }: { id: BandId; width?: number }) => {
  const b = BANDS.find((x) => x.id === id)!
  return <svg aria-hidden="true" width={width} viewBox="0 0 56 32" fill="none" className="shrink-0"><ellipse cx="28" cy="16" rx="23" ry="11" stroke="var(--edge)" strokeWidth={b.thickness + 2} /><ellipse cx="28" cy="16" rx="23" ry="11" stroke={b.colour} strokeWidth={b.thickness} /></svg>
}

/** A screen title. It takes focus when the screen opens, so screen readers announce where you are. */
export const Title = ({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) => {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  return (
    <div className="flex items-start justify-between gap-4 text-hero-ink">
      <div className="flex min-w-0 flex-col gap-1.5"><h1 ref={ref} tabIndex={-1} className="display text-[38px]">{children}</h1>{sub && <p className="text-[15px] leading-normal text-hero-muted">{sub}</p>}</div>
      {action}
    </div>
  )
}
export const BackLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <a href={`#${to}`} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start pr-3 text-[15px] font-semibold text-hero-ink"><Icon name="back" size={20} />{children}</a>
)

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left">
      <span className="flex flex-col gap-0.5"><span className="text-base font-semibold">{label}</span>{hint && <span className="text-sm text-muted">{hint}</span>}</span>
      <span aria-hidden="true" className={`flex h-8 w-14 shrink-0 items-center rounded-full border-[1.5px] p-1 transition-colors ${checked ? 'justify-end border-accent bg-accent' : 'justify-start border-edge'}`}><span className={`size-5 rounded-full ${checked ? 'bg-on-accent' : 'bg-edge'}`} /></span>
    </button>
  )
}
export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T | undefined; options: { id: T; name: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ${value === o.id ? 'border-2 border-accent bg-raised' : 'border border-edge'}`}>{o.name}</button>)}
    </div>
  )
}

export const field = 'min-h-12 w-full rounded-2xl border border-edge bg-card px-3.5 text-base text-ink placeholder:text-muted'
export function Field({ label, error, children }: { label: string; error?: string; children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5"><label htmlFor={id} className="text-sm text-muted">{label}</label>
      {children({ id, ...(error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-e` } : {}) })}
      {error && <p id={`${id}-e`} className="text-sm font-semibold text-warn">{error}</p>}
    </div>
  )
}
/** A whole-number box with minus and plus buttons. */
export function Stepper({ label, value, onChange, min = 0, max = 200, step = 1 }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const put = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n))))
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3">
      <span className="text-[15px]">{label}</span>
      <div className="flex items-center gap-1">
        <IconButton icon="minus" label={`${label}: less`} disabled={value <= min} onClick={() => put(value - step)} className="border border-edge" />
        <input aria-label={label} inputMode="numeric" value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={() => (text === '' ? setText(String(value)) : (put(Number(text)), setText(String(Math.min(max, Math.max(min, Number(text)))))))} className="num h-11 w-14 rounded-xl bg-transparent text-center text-2xl" />
        <IconButton icon="plus" label={`${label}: more`} disabled={value >= max} onClick={() => put(value + step)} className="border border-edge" />
      </div>
    </div>
  )
}

/* Dialogs and short messages, shared by the whole app. */
interface Ask { title: string; body?: ReactNode; yes: string; no?: string; danger?: boolean }
interface Say { text: string; undo?: () => void }
const Feedback = createContext<{ ask: (a: Ask) => Promise<boolean>; say: (text: string, undo?: () => void) => void }>(null!)
export const useFeedback = () => useContext(Feedback)

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}
      className="m-auto mb-4 max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-[28px] border border-line bg-surface p-0 text-ink sm:mb-auto">
      <div className="flex flex-col gap-4 p-6"><h2 id={id} className="display text-[26px]">{title}</h2>{children}</div>
    </dialog>
  )
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [asking, setAsking] = useState<(Ask & { done: (v: boolean) => void }) | null>(null)
  const [saying, setSaying] = useState<(Say & { key: number }) | null>(null)
  const ask = useCallback((a: Ask) => new Promise<boolean>((done) => setAsking({ ...a, done })), [])
  const say = useCallback((text: string, undo?: () => void) => setSaying({ text, undo, key: Date.now() }), [])
  useEffect(() => { if (!saying) return; const t = setTimeout(() => setSaying(null), saying.undo ? 8000 : 4000); return () => clearTimeout(t) }, [saying])
  const answer = (v: boolean) => { asking?.done(v); setAsking(null) }
  return (
    <Feedback.Provider value={{ ask, say }}>
      {children}
      {asking && <Modal title={asking.title} onClose={() => answer(false)}>
        {asking.body && <div className="text-[15px] leading-relaxed text-muted">{asking.body}</div>}
        <div className="flex flex-col gap-2"><Button look={asking.danger ? 'danger' : 'main'} onClick={() => answer(true)}>{asking.yes}</Button><Button look="text" small onClick={() => answer(false)}>{asking.no ?? 'Cancel'}</Button></div>
      </Modal>}
      <div role="status" className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center">
        {saying && <div key={saying.key} className="enter pointer-events-auto flex min-h-12 items-center gap-3 rounded-full border border-edge bg-raised py-1 pl-5 pr-5 text-[15px] font-semibold shadow-lg">{saying.text}{saying.undo && <button type="button" onClick={() => { saying.undo!(); setSaying(null) }} className="min-h-11 px-2 text-accent">Undo</button>}</div>}
      </div>
    </Feedback.Provider>
  )
}
