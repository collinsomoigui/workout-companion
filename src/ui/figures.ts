/*
 * Exercise drawings. Each pose places the hands and feet, and the elbows and knees are worked out
 * from fixed limb lengths, so every figure keeps the same body proportions.
 * Each frame is 200 wide and 160 high, with the floor at 150.
 */
export type P = [x: number, y: number]
type Limb = { to: P; bend?: 1 | -1; mid?: P }
interface SideView { hip: P; shoulder: P; head?: P; arms: [far: Limb, near: Limb]; legs: [far: Limb & { toe?: P }, near: Limb & { toe?: P }] }
interface FrontView { front: true; shoulderY: number; half?: number; hipY?: number; arms: [elbow: P, hand: P][]; legs?: [knee: P, ankle: P][] }
export interface Extras { band?: P[]; wall?: number; box?: [x: number, y: number, w: number, h: number]; pack?: P; arrow?: [P, P] }
export type Pose = (SideView | FrontView) & Extras
export interface Figure { frames: { label: string; pose: Pose }[]; note?: string }

export const ARM = 25, LEG = 36, TORSO = 46
/** Finds the elbow or knee between two points. `bend` picks the side it points to. */
export function joint(a: P, l: Limb, len: number): P {
  if (l.mid) return l.mid
  const dx = l.to[0] - a[0], dy = l.to[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2)) * (l.bend ?? 1)
  return [a[0] + dx / 2 - (dy / d) * h, a[1] + dy / 2 + (dx / d) * h]
}
const at = (a: P, angle: number, n: number): P => [a[0] + n * Math.cos((angle * Math.PI) / 180), a[1] - n * Math.sin((angle * Math.PI) / 180)]
const two = (start: Pose, end: Pose, note?: string): Figure => ({ frames: [{ label: 'Start', pose: start }, { label: 'End', pose: end }], ...(note ? { note } : {}) })

/** A straight body from the ankle (or knee) to the shoulder. */
function straight(foot: P, shoulderY: number, legs: number): { hip: P; shoulder: P } {
  const n = legs + TORSO, dy = foot[1] - shoulderY, dx = Math.sqrt(n * n - dy * dy), k = legs / n
  return { shoulder: [foot[0] + dx, shoulderY], hip: [foot[0] + dx * k, foot[1] - dy * k] }
}
const HAND: P = [144, 148]
const pushUp = (shoulderY: number, foot: P = [30, 139], box?: Extras['box']): Pose => ({
  ...straight(foot, shoulderY, LEG * 2), arms: [{ to: [HAND[0] + 4, HAND[1]], bend: 1 }, { to: HAND, bend: 1 }],
  legs: [{ to: foot, toe: [foot[0] + 2, foot[1] + 10] }, { to: foot, toe: [foot[0] + 2, foot[1] + 10] }], ...(box ? { box } : {}),
})
const kneePushUp = (y: number): Pose => {
  const knee: P = [62, 145], b = straight(knee, y, LEG)
  return { ...b, arms: [{ to: [b0 + 4, 148], bend: 1 }, { to: [b0, 148], bend: 1 }], legs: [{ mid: knee, to: [32, 126], toe: [23, 119] }, { mid: knee, to: [32, 126], toe: [23, 119] }] }
}
const b0 = 131
/** Seen from the front, so the hand position is clear. */
const frontPushUp = (hand: number, down: boolean, elbow: number): Pose => ({
  front: true, shoulderY: down ? 124 : 100, half: 19, arms: ([-1, 1] as const).map((s) => [[100 + s * elbow, down ? 122 : 124], [100 + s * hand, 148]]),
})

const FOOT: P = [122, 146], KNEE: P = [80, 146], KHIP: P = [85, 110]
const kneelLegs: SideView['legs'] = [{ mid: KNEE, to: [46, 146], toe: [38, 149] }, { to: FOOT, bend: -1 }]
const row = (hand: P): Pose => { const shoulder = at(KHIP, 58, TORSO); return { hip: KHIP, shoulder, head: at(shoulder, 50, 17), legs: kneelLegs, arms: [{ to: [117, 107], bend: 1 }, { to: hand, bend: 1 }], band: [hand, [127, 149]] } }
const curl = (hand: P): Pose => { const shoulder = at(KHIP, 33, TORSO); return { hip: KHIP, shoulder, head: at(shoulder, 48, 17), legs: kneelLegs, arms: [{ to: [106, 107], bend: -1 }, { mid: [120, 107], to: hand }], band: [hand, [127, 149]] } }

const HIP: P = [95, 74.4], TOP: P = [96, 30]
const stand = (x = 95): SideView['legs'] => [{ to: [x + 2, 146], bend: -1 }, { to: [x, 146], bend: -1 }]
const down: SideView['arms'] = [{ to: [99, 79.6], bend: 1 }, { to: [97, 79.8], bend: 1 }]
const standing: SideView = { hip: HIP, shoulder: TOP, arms: down, legs: stand() }
const squat = (pack: boolean): Pose => { const hip: P = [73, 110], shoulder = at(hip, 60, TORSO); return { hip, shoulder, head: at(shoulder, 72, 17), legs: stand(), arms: [{ to: [shoulder[0] + 47, 72] }, { to: [shoulder[0] + 46, 74] }], ...(pack ? { arms: [{ to: [109, 88], bend: 1 }, { to: [107, 90], bend: 1 }], pack: [71, 82] } : {}) } }
const hinge = (hands: P, band?: P[]): Pose => { const hip: P = [78, 80], shoulder = at(hip, 24, TORSO); return { hip, shoulder, head: at(shoulder, 24, 17), legs: stand(), arms: [{ to: [hands[0] + 3, hands[1]], bend: 1 }, { to: hands, bend: 1 }], ...(band ? { band } : {}) } }

const FSH = 46
const front = (elbows: [P, P], hands: [P, P], extras: Extras = {}, feet = 12, knees = 11): Pose => ({
  front: true, shoulderY: FSH, hipY: 86, arms: [[elbows[0], hands[0]], [elbows[1], hands[1]]], legs: [[[100 - knees, 116], [100 - feet, 146]], [[100 + knees, 116], [100 + feet, 146]]], ...extras,
})
const mirror = (e: P, h: P, extras: Extras = {}): Pose => front([[100 - e[0], e[1]], [100 + e[0], e[1]]], [[100 - h[0], h[1]], [100 + h[0], h[1]]], extras)

const lying = (hip: P, ankle: P, toe: P, band?: boolean): Pose => {
  const shoulder: P = [52, 141], knee = joint(hip, { to: ankle, bend: -1 }, LEG)
  return { hip, shoulder, head: [35, 140], legs: [{ to: ankle, bend: -1, toe }, { to: ankle, bend: -1, toe }], arms: [{ mid: [76, 148], to: [100, 148] }, { mid: [76, 148], to: [100, 148] }],
    ...(band ? { band: [[knee[0] - 9, knee[1] + 1], [knee[0] - 2, knee[1] + 11]] } : {}) }
}
const bug = (reach: boolean): Pose => ({
  hip: [106, 142], shoulder: [60, 141], head: [43, 140], arms: [{ to: [64, 92] }, { to: reach ? [15, 124] : [60, 91] }],
  legs: [reach ? { to: [177, 134], bend: -1, toe: [180, 123] } : { mid: [112, 106], to: [148, 107], toe: [151, 96] }, { mid: [109, 106], to: [145, 106], toe: [148, 95] }],
})
const hamCurl = (ankle: P): Pose => ({ ...standing, legs: [{ to: [101, 146], bend: -1 }, { mid: [95, 112], to: ankle, ...(ankle[1] < 130 ? { toe: [ankle[0] - 4, ankle[1] - 11] as P } : {}) }], arms: [{ to: [138, 52], bend: 1 }, { to: [138, 56], bend: 1 }], wall: 141, band: [[101, 142], [ankle[0], ankle[1] - 2]] })
const packRow = (hand: P): Pose => { const hip: P = [72, 84], shoulder = at(hip, 14, TORSO); return { hip, shoulder, head: at(shoulder, 14, 17), legs: [{ to: [92, 146], bend: -1 }, { to: [78, 146], bend: -1 }], arms: [{ to: [146, 110], bend: 1 }, { to: hand, bend: 1 }], pack: [hand[0], hand[1] + 13], box: [134, 112, 34, 38] } }
const seated = (hand: P): Pose => ({ hip: [68, 142], shoulder: [70, 96], legs: [{ to: [118, 144], bend: -1, toe: [122, 133] }, { to: [116, 144], bend: -1, toe: [120, 133] }], arms: [{ to: [hand[0] + 2, hand[1]], bend: 1 }, { to: hand, bend: 1 }], band: [hand, [121, 139]] })

const pikeLegs: SideView['legs'] = [{ to: [55, 141], toe: [60, 149] }, { to: [55, 141], toe: [60, 149] }]

export const FIGURES: Record<string, Figure> = {
  'push-up': two(pushUp(100), pushUp(130)),
  'close-push-up': two(frontPushUp(16, false, 18), frontPushUp(16, true, 21), 'Seen from the front. Hands just inside shoulder width.'),
  'wide-push-up': two(frontPushUp(43, false, 31), frontPushUp(43, true, 42), 'Seen from the front. Hands wider than your shoulders.'),
  'feet-raised-push-up': two(pushUp(100, [30, 108], [14, 119, 30, 31]), pushUp(130, [30, 108], [14, 119, 30, 31])),
  'knee-push-up': two(kneePushUp(100), kneePushUp(130)),
  'pike-push-up': two(
    { hip: [86, 78], shoulder: at([86, 78], -48, TORSO), legs: pikeLegs, arms: [{ to: [150, 148], bend: 1 }, { to: [148, 148], bend: 1 }] },
    { hip: [106, 92], shoulder: at([106, 92], -33, TORSO), head: [160, 131], legs: pikeLegs, arms: [{ mid: [128, 131], to: [150, 148] }, { mid: [126, 131], to: [148, 148] }] },
  ),
  'kneeling-row': two(row([121, 117]), row([102, 97])),
  'single-row': two(row([121, 117]), row([102, 97])),
  'bent-row': two(hinge([122, 108], [[122, 108], [102, 149]]), hinge([104, 86], [[104, 86], [102, 149]])),
  'seated-row': two(seated([112, 116]), seated([88, 114])),
  'backpack-row': two(packRow([114, 116]), packRow([100, 92])),
  pulldown: two(mirror([21, 27], [15, 5], { band: [[85, 8], [115, 8]] }), mirror([38, 56], [36, 32], { band: [[64, 35], [136, 35]] }), 'Seen from the front. Band around your wrists.'),
  'pull-apart': two(mirror([22, 62], [10, 58], { band: [[90, 58], [110, 58]] }), mirror([36, 54], [54, 56], { band: [[46, 56], [154, 56]] }), 'Seen from the front. Arms out in front of you.'),
  'side-raise': two(mirror([21, 69], [15, 73], { band: [[80, 63], [120, 63]] }), front([[79, 69], [140, 49]], [[85, 73], [137, 55]], { band: [[80, 63], [134, 49]] }), 'Seen from the front. Forearms point forward.'),
  'kneeling-curl': two(curl([132, 129]), curl([136, 89]), 'Palm up. Elbow rests on your knee.'),
  'hammer-curl': two(curl([132, 129]), curl([136, 89]), 'Thumb up the whole way.'),
  'self-curl': two({ ...standing, arms: [{ mid: [112, 49], to: [118, 71] }, { mid: [97, 55], to: [115, 73] }] }, { ...standing, arms: [{ mid: [118, 43], to: [115, 35] }, { mid: [97, 55], to: [114, 37] }] }, 'The other hand pushes down on your wrist.'),
  squat: two(standing, squat(false)),
  'backpack-squat': two({ ...standing, arms: [{ to: [107, 46], bend: 1 }, { to: [106, 48], bend: 1 }], pack: [80, 48] }, squat(true)),
  'reverse-lunge': two(standing, { hip: [93, 104], shoulder: [95, 58], legs: [{ mid: [82, 138], to: [48, 143], toe: [51, 150] }, { to: [120, 146], bend: -1 }], arms: [{ to: [99, 104], bend: 1 }, { to: [97, 105], bend: 1 }] }),
  'ham-curl': two(hamCurl([92, 146]), hamCurl([62, 100]), 'Band around both ankles.'),
  'single-rdl': two(standing, { hip: [92, 78], shoulder: at([92, 78], 10, TORSO), head: at(at([92, 78], 10, TORSO), 14, 17), legs: [{ to: [21, 70], bend: 1, toe: [19, 81] }, { to: [97, 146], bend: -1 }], arms: [{ to: [140, 118], bend: 1 }, { to: [137, 119], bend: 1 }] }, 'Rest one hand on a wall beside you.'),
  'good-morning': two({ ...standing, arms: [{ to: [107, 42], bend: 1 }, { to: [106, 44], bend: 1 }] }, hinge([125, 76])),
  'long-bridge': two(lying([98, 143], [156, 146], [161, 136]), lying([93, 121], [156, 146], [161, 136]), 'Feet further away, heels down.'),
  bridge: two(lying([98, 143], [134, 146], [146, 149]), lying([94, 121], [134, 146], [146, 149])),
  'band-bridge': two(lying([98, 143], [134, 146], [146, 149], true), lying([94, 121], [134, 146], [146, 149], true), 'Band just above your knees.'),
  'lateral-walk': two(front([[80, 66], [120, 66]], [[92, 72], [108, 72]], { band: [[86, 108], [114, 108]] }, 14, 13), front([[80, 66], [120, 66]], [[92, 72], [108, 72]], { band: [[76, 108], [124, 108]], arrow: [[148, 132], [168, 132]] }, 32, 24), 'Seen from the front. Step sideways, band tight.'),
  'calf-raise': two({ ...standing, arms: [{ to: [138, 50], bend: 1 }, { to: [138, 54], bend: 1 }], wall: 141 }, { hip: [95, 64.4], shoulder: [96, 20], legs: [{ to: [97, 136], bend: -1, toe: [106, 147] }, { to: [95, 136], bend: -1, toe: [104, 147] }], arms: [{ to: [138, 40], bend: 1 }, { to: [138, 44], bend: 1 }], wall: 141 }),
  plank: { frames: [{ label: 'Hold', pose: { ...straight([28, 139], 122, LEG * 2), arms: [{ mid: [146, 147], to: [170, 148] }, { mid: [145, 147], to: [169, 148] }], legs: [{ to: [28, 139], toe: [30, 149] }, { to: [28, 139], toe: [30, 149] }] } }] },
  'dead-bug': two(bug(false), bug(true), 'Opposite arm and leg. Lower back stays down.'),
}
