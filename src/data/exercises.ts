import type { Exercise } from './schema'

const FOOT = 'Check the band for damage. Keep your whole front foot flat on it so it cannot slip, and look away from the line of the band.'

/** The starting library. Edits made in the app are kept; this list only fills in what was never edited. */
export const EXERCISES: Exercise[] = [
  {
    id: 'push-up', name: 'Standard push-ups', muscle: 'Chest', unit: 'reps', side: 'none', equipment: 'bodyweight', harder: 'feet-raised-push-up', easier: 'knee-push-up',
    steps: ['Place your hands slightly wider than your shoulders, with your body in one straight line.', 'Lower with control until your chest is just above the floor. Keep your elbows angled back, not straight out.', 'Press back up without letting your hips sag.'],
    safety: 'Stop the set when your hips start to drop.',
  },
  {
    id: 'close-push-up', name: 'Close-grip push-ups', muscle: 'Chest', unit: 'reps', side: 'none', equipment: 'bodyweight', easier: 'knee-push-up',
    steps: ['Place your hands just inside shoulder width.', 'Lower with your elbows close to your sides.', 'Press back up, keeping your body straight.'],
    safety: 'Move your hands a little wider if your wrists or elbows feel strained.',
  },
  {
    id: 'wide-push-up', name: 'Wide push-ups', muscle: 'Chest', unit: 'reps', side: 'none', equipment: 'bodyweight', harder: 'feet-raised-push-up', easier: 'knee-push-up',
    steps: ['Place your hands wider than your shoulders, fingers forward.', 'Lower your chest between your hands with control.', 'Press back up without locking your elbows hard.'],
    safety: 'Bring your hands in if you feel pinching at the front of the shoulder.',
  },
  {
    id: 'feet-raised-push-up', name: 'Feet-raised push-ups', muscle: 'Chest', unit: 'reps', side: 'none', equipment: 'bodyweight', easier: 'push-up',
    setup: 'Rest your feet on a low, sturdy step or chair that cannot slide.',
    steps: ['Set your hands slightly wider than your shoulders.', 'Lower with your body in one straight line.', 'Press back up with control.'],
    safety: 'Start with a low step, and stop if your lower back sags.',
  },
  {
    id: 'knee-push-up', name: 'Knee push-ups', muscle: 'Chest', unit: 'reps', side: 'none', equipment: 'bodyweight', harder: 'push-up',
    steps: ['Kneel with your hands slightly wider than your shoulders and your body straight from knees to head.', 'Lower your chest towards the floor.', 'Press back up.'],
  },
  {
    id: 'pike-push-up', name: 'Pike push-ups', muscle: 'Shoulders', unit: 'reps', side: 'none', equipment: 'bodyweight',
    steps: ['Start in a push-up position and walk your feet in until your hips are high.', 'Bend your elbows and lower the top of your head towards the floor, slightly in front of your hands.', 'Press back up to the high-hips position.'],
    safety: 'Lower slowly and never drop onto your head. Stop if your neck or shoulders hurt.',
  },
  {
    id: 'kneeling-row', name: 'Half-kneeling band row', muscle: 'Back', unit: 'reps', side: 'arm', equipment: 'band', harder: 'backpack-row',
    setup: 'Kneel on one knee. Loop the band under your front foot and hold the other end.',
    steps: ['Lean forward slightly with a flat back.', 'Pull your elbow back close to your body, towards your hip.', 'Pause for a moment, then return slowly.'],
    safety: FOOT, demo: { label: 'Half-kneeling band row on fitbod.me', url: 'https://fitbod.me/exercises/mini-loop-band-kneeling-row' },
  },
  {
    id: 'bent-row', name: 'Bent-over band rows', muscle: 'Back', unit: 'reps', side: 'none', equipment: 'band',
    setup: 'A 30 cm loop is usually too short for this one. The half-kneeling row is a better fit.',
    steps: ['Hinge at your hips with a flat back and the band held under your feet.', 'Pull your elbows back past your sides.', 'Return slowly.'], safety: FOOT,
  },
  {
    id: 'seated-row', name: 'Seated band rows', muscle: 'Back', unit: 'reps', side: 'none', equipment: 'band',
    setup: 'Sit with your knees bent and the band around both feet. A short loop gives a small range.',
    steps: ['Sit tall and hold the band with both hands.', 'Pull your elbows back and squeeze your shoulder blades together.', 'Return slowly.'],
    safety: 'Check the band for damage and keep it on the middle of your feet so it cannot slip off.',
  },
  {
    id: 'single-row', name: 'Single-arm band rows', muscle: 'Back', unit: 'reps', side: 'arm', equipment: 'band',
    setup: 'Kneel on one knee with the band under your front foot.',
    steps: ['Hold the band with one hand and keep your back flat.', 'Pull your elbow back past your side.', 'Return slowly, then swap arms after the set.'], safety: FOOT,
  },
  {
    id: 'backpack-row', name: 'Backpack rows', muscle: 'Back', unit: 'reps', side: 'arm', equipment: 'backpack', easier: 'kneeling-row',
    setup: 'Pack books or water bottles tightly and close every zip. Rest one hand on a sturdy chair.',
    steps: ['Hinge forward with a flat back and hold the backpack by its top handle.', 'Pull your elbow close to your body, towards your hip.', 'Lower slowly until your arm is straight.'],
    safety: 'Start light. Stop if you feel it in your lower back.',
  },
  {
    id: 'pulldown', name: 'Overhead band pulldown', muscle: 'Back', unit: 'reps', side: 'none', equipment: 'band',
    setup: 'Loop a light band around your wrists and raise your hands above your head, palms forward.',
    steps: ['Push your hands apart to tighten the band.', 'Pull out and down, leading with your elbows, with the band in front of your face.', 'Stop when your upper arms are just below shoulder height, then return slowly.'],
    safety: 'Use a light band. Stop if your shoulders pinch.', demo: { label: 'Banded lat pulldown on oxygenmag.com', url: 'https://www.oxygenmag.com/video/banded-lat-pulldown/?scope=anon' },
  },
  {
    id: 'pull-apart', name: 'Band pull-aparts', muscle: 'Shoulders', unit: 'reps', side: 'none', equipment: 'band',
    setup: 'Hold a light band in front of your chest, or loop it around your wrists.',
    steps: ['Keep your arms nearly straight and your shoulders down.', 'Pull your hands apart by squeezing your shoulder blades.', 'Return slowly. The range is small with a short band.'],
    safety: 'Check the band for damage and keep it below your face.',
  },
  {
    id: 'side-raise', name: 'Band side raises', muscle: 'Shoulders', unit: 'reps', side: 'arm', equipment: 'band',
    setup: 'Loop a light band around both arms, just above your elbows.',
    steps: ['Stand tall with your elbows bent to 90 degrees at your sides.', 'Raise one elbow out to shoulder height. Keep the other by your side.', 'Lower slowly.'],
    safety: 'Do not shrug, and stop below shoulder height if it pinches.', demo: { label: 'Alternating side raise on fitbod.me', url: 'https://fitbod.me/exercises/mini-loop-band-alternating-lateral-shoulder-raise' },
  },
  {
    id: 'kneeling-curl', name: 'Kneeling band curl', muscle: 'Biceps', unit: 'reps', side: 'arm', equipment: 'band',
    setup: 'Kneel on one knee with the band under your front foot. Rest your elbow on that knee.',
    steps: ['Hold the band with your palm facing up.', 'Curl your hand towards your shoulder without moving your elbow.', 'Lower slowly, for about two seconds.'],
    safety: FOOT, demo: { label: 'Kneeling band curl on fitbod.me', url: 'https://fitbod.me/exercises/mini-loop-band-kneeling-bicep-curl' },
  },
  {
    id: 'hammer-curl', name: 'Kneeling hammer curl', muscle: 'Outer arm', unit: 'reps', side: 'arm', equipment: 'band',
    setup: 'Use the same position as the kneeling band curl, with the band under your front foot.',
    steps: ['Hold the band with your thumb facing up.', 'Curl towards your shoulder and keep your thumb up the whole way.', 'Lower slowly.'], safety: FOOT,
  },
  {
    id: 'self-curl', name: 'Self-resisted biceps curls', muscle: 'Biceps', unit: 'reps', side: 'arm', equipment: 'bodyweight',
    steps: ['Hold one wrist with your other hand.', 'Curl up while the other hand pushes down with steady pressure.', 'Lower slowly against the same pressure.'],
  },
  {
    id: 'squat', name: 'Bodyweight squats', muscle: 'Thighs', unit: 'reps', side: 'none', equipment: 'bodyweight', harder: 'backpack-squat',
    steps: ['Stand with your feet about shoulder width apart, toes slightly out.', 'Sit back and down, keeping your chest up and your heels on the floor.', 'Push through your whole foot to stand.'],
    safety: 'Keep your knees in line with your toes. Go only as deep as feels comfortable.',
  },
  {
    id: 'backpack-squat', name: 'Backpack squats', muscle: 'Thighs', unit: 'reps', side: 'none', equipment: 'backpack', easier: 'squat',
    setup: 'Wear a tightly packed backpack, or hug it to your chest.',
    steps: ['Stand with your feet about shoulder width apart.', 'Sit back and down with your chest up.', 'Push through your whole foot to stand.'],
    safety: 'Start light and add weight a little at a time.',
  },
  {
    id: 'reverse-lunge', name: 'Reverse lunges', muscle: 'Thighs', unit: 'reps', side: 'leg', equipment: 'bodyweight',
    steps: ['Stand tall and step one foot straight back.', 'Lower until your back knee is just above the floor.', 'Push through your front foot to return.'],
    safety: 'Hold a wall if your balance is shaky.',
  },
  {
    id: 'ham-curl', name: 'Standing band hamstring curl', muscle: 'Hamstrings', unit: 'reps', side: 'leg', equipment: 'band',
    setup: 'Loop the band around both ankles and hold a wall.',
    steps: ['Stand on one leg with that knee slightly bent.', 'Pull the other heel towards your glutes, keeping your hips still.', 'Pause, then lower slowly.'],
    safety: 'Check the band for damage. Keep hold of the wall throughout.', demo: { label: 'Standing mini band hamstring curl on instituteofmotion.com', url: 'https://platform.instituteofmotion.com/library/activity/fiwogayk/' },
  },
  {
    id: 'single-rdl', name: 'Single-leg Romanian deadlift', muscle: 'Hamstrings', unit: 'reps', side: 'leg', equipment: 'bodyweight', easier: 'good-morning',
    setup: 'Stand beside a wall with one hand on it.',
    steps: ['Stand on one leg with that knee slightly bent.', 'Push your hips back and let the other leg rise behind you. Keep your back flat.', 'Stop when you feel a stretch behind your thigh, then stand up.'],
    safety: 'Move slowly, and stop if you feel it in your lower back.',
  },
  {
    id: 'good-morning', name: 'Bodyweight good mornings', muscle: 'Hamstrings', unit: 'reps', side: 'none', equipment: 'bodyweight', harder: 'single-rdl',
    steps: ['Stand with your hands at your chest and your knees slightly bent.', 'Push your hips back with a flat back.', 'Stop at a gentle stretch behind your thighs, then stand up.'],
    safety: 'Keep your back flat rather than going lower.',
  },
  {
    id: 'long-bridge', name: 'Long-lever glute bridge', muscle: 'Hamstrings', unit: 'reps', side: 'none', equipment: 'bodyweight', easier: 'bridge',
    setup: 'Lie on your back with your feet further away than in a normal bridge, heels down.',
    steps: ['Dig your heels in and lift your hips.', 'Pause when your body is straight from shoulders to knees.', 'Lower slowly.'],
    safety: 'Bring your feet closer if your hamstrings cramp.',
  },
  {
    id: 'bridge', name: 'Glute bridges', muscle: 'Glutes', unit: 'reps', side: 'none', equipment: 'bodyweight', harder: 'band-bridge',
    steps: ['Lie on your back with your knees bent and feet flat.', 'Squeeze your glutes and lift your hips.', 'Pause at the top, then lower slowly.'],
    safety: 'Lift with your hips, not by arching your back.',
  },
  {
    id: 'band-bridge', name: 'Banded glute bridges', muscle: 'Glutes', unit: 'reps', side: 'none', equipment: 'band', easier: 'bridge',
    setup: 'Place the band just above your knees.',
    steps: ['Lie on your back with your knees bent and press them gently outwards.', 'Squeeze your glutes and lift your hips.', 'Pause at the top, then lower slowly.'],
    safety: 'Check the band for damage. Do not let your knees fall inwards.',
  },
  {
    id: 'lateral-walk', name: 'Banded lateral walks', muscle: 'Outer hips', unit: 'steps', side: 'direction', equipment: 'band',
    setup: 'Place the band just above your knees.',
    steps: ['Bend your knees slightly and keep your feet hip width apart.', 'Step sideways, keeping the band tight.', 'Follow with the other foot, without letting your feet touch.'],
    safety: 'Check the band for damage. Keep your toes pointing forward.',
  },
  {
    id: 'calf-raise', name: 'Standing calf raises', muscle: 'Calves', unit: 'reps', side: 'none', equipment: 'bodyweight',
    steps: ['Stand tall with your fingertips on a wall.', 'Rise onto the balls of your feet.', 'Pause at the top, then lower slowly.'],
  },
  {
    id: 'plank', name: 'Forearm plank', muscle: 'Core', unit: 'seconds', side: 'none', equipment: 'bodyweight',
    steps: ['Rest on your forearms with your elbows under your shoulders.', 'Tighten your stomach and glutes, with your body in one straight line.', 'Keep breathing.'],
    safety: 'End the hold when your hips drop.',
  },
  {
    id: 'dead-bug', name: 'Dead bugs', muscle: 'Core', unit: 'reps', side: 'side', equipment: 'bodyweight',
    steps: ['Lie on your back with your arms up and knees bent above your hips.', 'Press your lower back into the floor.', 'Slowly lower one arm and the opposite leg, then return.'],
    safety: 'Shorten the movement if your lower back lifts.',
  },
]
