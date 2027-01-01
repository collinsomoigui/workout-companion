import type { Muscle } from '../data/schema'

/** Which side of the body shows each muscle. The pictures are in public/body: one plain body, and one layer for each muscle. */
const FRONT: Muscle[] = ['Chest', 'Shoulders', 'Biceps', 'Outer arm', 'Core', 'Thighs', 'Outer hips']
const BACK: Muscle[] = ['Back', 'Shoulders', 'Triceps', 'Outer arm', 'Hamstrings', 'Glutes', 'Calves', 'Outer hips']
export const BODY_SIDES = { front: FRONT, back: BACK } as const
const LEGS: Muscle[] = ['Thighs', 'Hamstrings', 'Glutes', 'Outer hips', 'Calves']
export const bodyFile = (layer: string, side: 'front' | 'back') => `body/${layer.toLowerCase().replace(' ', '-')}-${side}.webp`

/** How strongly each muscle is lit, from 0 to 1. */
export type Lit = Map<Muscle, number>
export const litFully = (muscles: Iterable<Muscle>): Lit => new Map([...muscles].map((m) => [m, 1]))
/** Show only the half of the body that is trained, so the muscles are easier to see. */
export const partOf = (muscles: Iterable<Muscle>): 'upper' | 'lower' | 'full' => {
  const list = [...muscles].filter((m) => m !== 'Core')
  return list.every((m) => LEGS.includes(m)) ? 'lower' : list.some((m) => LEGS.includes(m)) ? 'full' : 'upper'
}

/* The box is narrower than the picture, so front and back can stand close together. */
const PIC = 'absolute inset-y-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2'
function Side({ side, lit }: { side: 'front' | 'back'; lit: Lit }) {
  const src = (layer: string) => `${import.meta.env.BASE_URL}${bodyFile(layer, side)}`
  return (
    <span className="relative block h-full shrink-0" style={{ aspectRatio: '560 / 1500' }}>
      <img src={src('base')} alt="" width={760} height={1500} className={PIC} />
      {BODY_SIDES[side].filter((m) => lit.get(m)).map((m) => <img key={m} src={src(m)} alt="" width={760} height={1500} className={PIC} style={{ opacity: 0.35 + 0.65 * Math.min(1, lit.get(m)!) }} />)}
    </span>
  )
}

/** Front and back of a faceless body, with the given muscles lit. It fills the box it is placed in. */
export function Body({ lit, part = 'full', label, only, className = '' }: { lit: Lit; part?: 'upper' | 'lower' | 'full'; label?: string; only?: 'front' | 'back'; className?: string }) {
  const size = { full: { height: '100%', top: 0 }, upper: { height: '178%', top: '2%' }, lower: { height: '200%', top: '-66%' } }[part]
  return (
    <span {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className={`block overflow-hidden ${className}`}>
      <span className="relative flex justify-center" style={size}>{only !== 'back' && <Side side="front" lit={lit} />}{only !== 'front' && <Side side="back" lit={lit} />}</span>
    </span>
  )
}
