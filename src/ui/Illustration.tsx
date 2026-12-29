import { ARM, FIGURES, joint, LEG, type P, type Pose } from './figures'

const pts = (...p: P[]) => p.map((x) => x.join()).join(' ')
const along = (a: P, b: P, n: number): P => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + ((b[0] - a[0]) / d) * n, b[1] + ((b[1] - a[1]) / d) * n] }

function Body({ pose: p }: { pose: Pose }) {
  if ('front' in p) {
    const h = p.half ?? 15, y = p.shoulderY
    return (
      <>
        {p.legs?.map(([knee, ankle], i) => <polyline key={i} points={pts([100 + (i ? 7 : -7), p.hipY!], knee, ankle, [ankle[0] + (i ? 4 : -4), 149])} />)}
        {p.hipY ? <path d={`M${100 - h} ${y}H${100 + h}L108 ${p.hipY}H92Z`} fill="var(--accent)" /> : <path d={`M${100 - h} ${y}H${100 + h}L${100 + h - 6} ${y - 9}H${100 - h + 6}Z`} fill="var(--edge)" stroke="var(--edge)" />}
        {p.arms.map(([elbow, hand], i) => <polyline key={i} points={pts([100 + (i ? h : -h), y], elbow, hand)} />)}
        <circle cx="100" cy={p.hipY ? y - 18 : y + 1} r="9.500" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
      </>
    )
  }
  const head = p.head ?? along(p.hip, p.shoulder, 17)
  const limb = (from: P, l: { to: P; toe?: P }, len: number, leg: boolean) => pts(from, joint(from, l, len), l.to, ...(leg ? [l.toe ?? ([l.to[0] + 11, 149] as P)] : []))
  return (
    <>
      <g stroke="var(--edge)"><polyline points={limb(p.hip, p.legs[0], LEG, true)} /><polyline points={limb(p.shoulder, p.arms[0], ARM, false)} strokeWidth="7" /></g>
      <polyline points={limb(p.hip, p.legs[1], LEG, true)} />
      <line x1={p.hip[0]} y1={p.hip[1]} x2={p.shoulder[0]} y2={p.shoulder[1]} strokeWidth="14" />
      <circle cx={head[0]} cy={head[1]} r="9.500" fill="var(--accent)" stroke="none" />
      <polyline points={limb(p.shoulder, p.arms[1], ARM, false)} stroke="var(--card)" strokeWidth="10" /><polyline points={limb(p.shoulder, p.arms[1], ARM, false)} strokeWidth="7" />
    </>
  )
}

/** Start and end positions. Purely visual: the written steps carry the same information. */
export function Illustration({ id, name }: { id: string; name: string }) {
  const f = FIGURES[id]
  if (!f) return null
  return (
    <figure className="flex flex-col gap-2">
      <div className={`grid gap-2 ${f.frames.length > 1 ? 'grid-cols-2' : 'mx-auto w-2/3'}`}>
        {f.frames.map(({ label, pose: p }) => (
          <div key={label} className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-card pb-2">
            <svg role="img" aria-label={`${name}, ${label.toLowerCase()} position`} viewBox="0 -12 200 170" className="w-full" fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 154H194" stroke="var(--line)" strokeWidth="2" />
              {p.wall && <path d={`M${p.wall + 3} 4V153`} stroke="var(--edge)" strokeWidth="3" />}
              {p.box && <rect x={p.box[0]} y={p.box[1]} width={p.box[2]} height={p.box[3]} rx="3" fill="var(--track)" stroke="none" />}
              <Body pose={p} />
              {p.pack && <rect x={p.pack[0] - 11} y={p.pack[1] - 13} width="22" height="28" rx="6" fill="var(--warn)" stroke="none" />}
              {p.band && <polyline points={pts(...p.band)} stroke="var(--warn)" strokeWidth="5" />}
              {p.arrow && <path d={`M${p.arrow[0].join()}L${p.arrow[1].join()}m-7-6l7 6l-7 6`} stroke="var(--ink)" strokeWidth="3" />}
            </svg>
            <span className="text-xs font-semibold text-muted">{label}</span>
          </div>
        ))}
      </div>
      {f.note && <figcaption className="text-center text-sm text-muted">{f.note}</figcaption>}
    </figure>
  )
}
