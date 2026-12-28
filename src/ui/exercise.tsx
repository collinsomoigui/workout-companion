import type { ReactNode } from 'react'
import { BANDS, type BandId, type Exercise } from '../data/schema'
import { BandIcon, Icon } from './kit'

export const EQUIPMENT_NAMES = { bodyweight: 'Bodyweight', band: 'Loop band', backpack: 'Loaded backpack' }

/** How to do it: picture placeholder, set-up, steps and safety. */
export function HowTo({ ex }: { ex: Exercise }) {
  return (
    <div className="flex flex-col gap-4 text-[15px] leading-relaxed">
      <div className="flex min-h-24 items-center justify-center rounded-2xl border-[1.5px] border-dashed border-edge p-4 text-center text-sm text-muted">Illustration to come: {ex.name.toLowerCase()}, start and end</div>
      {ex.demo && <a href={ex.demo.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline underline-offset-4">{ex.demo.label}<Icon name="external" size={18} /><span className="sr-only">(opens a new tab)</span></a>}
      {ex.setup && <p><strong>Set up.</strong> {ex.setup}</p>}
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 marker:font-semibold marker:text-accent">{ex.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      {ex.safety && <Caution>{ex.safety}</Caution>}
    </div>
  )
}
export const Caution = ({ children }: { children: ReactNode }) => <p className="border-l-[3px] border-warn pl-3 text-[15px] leading-relaxed">{children}</p>

export function BandPicker({ value, onChange, allowNone }: { value?: BandId; onChange: (b: BandId | undefined) => void; allowNone?: string }) {
  return (
    <div role="group" aria-label="Band" className="grid grid-cols-5 gap-1.5">
      {BANDS.map((b) => (
        <button key={b.id} type="button" aria-pressed={value === b.id} aria-label={`${b.name}, ${b.label}`} onClick={() => onChange(allowNone && value === b.id ? undefined : b.id)}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl ${value === b.id ? 'border-2 border-accent bg-raised' : 'border border-line'}`}>
          <BandIcon id={b.id} width={34} /><span className="text-xs font-semibold">{b.name}</span>
        </button>
      ))}
      {allowNone && <p className="col-span-5 text-sm text-muted">{allowNone}</p>}
    </div>
  )
}
