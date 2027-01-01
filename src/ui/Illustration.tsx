/** Short captions for the built-in pictures. An exercise that is not listed here has no picture. */
const PICTURES: Record<string, string> = {
  'push-up': '', 'squat': '', 'reverse-lunge': '', 'calf-raise': '', 'plank': '', 'knee-push-up': '', 'backpack-squat': '', 'good-morning': '', 'bridge': '',
  'kneeling-row': 'Band under your front foot. Pull towards your hip.', 'single-row': 'Band under your front foot. Pull towards your hip.',
  'pull-apart': 'Band around your wrists. Arms nearly straight.', 'kneeling-curl': 'Palm up. Elbow stays on your knee. Stop when the band gets tight.',
  'hammer-curl': 'Thumb up. Elbow stays on your knee. Stop when the band gets tight.', 'close-push-up': 'Hands just inside shoulder width.', 'wide-push-up': 'Hands wider than your shoulders.',
  'ham-curl': 'Band around both ankles.', 'band-bridge': 'Band just above your knees.', 'lateral-walk': 'Band just above your knees.', 'pulldown': 'Band around your wrists.',
  'side-raise': 'Band just above both elbows.', 'bent-row': 'Needs a longer band than a 30 cm loop.', 'seated-row': 'Band around both feet.', 'single-rdl': 'One hand on the wall.',
  'long-bridge': 'Feet further away, heels down.', 'self-curl': 'The other hand pushes down on your wrist.', 'pike-push-up': 'Head lowers in front of your hands.',
  'dead-bug': 'Opposite arm and leg.', 'feet-raised-push-up': 'Use a step that cannot slide.', 'backpack-row': 'Free hand on a sturdy chair.',
}
const HOLDS = ['plank']

export const hasPicture = (id: string) => id in PICTURES
/** 0 is the start position and 1 is the end. A hold has one picture. */
export const pictureUrl = (id: string, at: 0 | 1) => `${import.meta.env.BASE_URL}exercises/${id}-${isHold(id) ? 0 : at}.webp`
export const isHold = (id: string) => HOLDS.includes(id)

/** Start and end positions, or one picture for a hold. */
export function Pictures({ id, name }: { id: string; name: string }) {
  const labels = isHold(id) ? ['Hold'] : ['Start', 'End']
  return (
    <span className={`grid gap-2 ${labels.length > 1 ? 'grid-cols-2' : 'mx-auto w-2/3'}`}>
      {labels.map((label, i) => (
        <span key={label} className="flex flex-col items-center overflow-hidden rounded-2xl border border-line bg-bg text-ink pb-2">
          <img src={pictureUrl(id, i as 0 | 1)} alt={`${name}, ${label.toLowerCase()} position`} width={800} height={640} className="h-auto w-full" />
          <span aria-hidden="true" className="text-xs font-semibold text-muted">{label}</span>
        </span>
      ))}
    </span>
  )
}

/** Pictures with their caption, or a labelled placeholder for an exercise someone added themselves. */
export function Illustration({ id, name }: { id: string; name: string }) {
  if (!hasPicture(id)) return <div className="flex min-h-24 items-center justify-center rounded-2xl border-[1.5px] border-dashed border-edge p-4 text-center text-sm text-muted">No picture for {name.toLowerCase()} yet</div>
  return <figure className="flex flex-col gap-2"><Pictures id={id} name={name} />{PICTURES[id] && <figcaption className="text-center text-sm text-muted">{PICTURES[id]}</figcaption>}</figure>
}
