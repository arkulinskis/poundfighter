// Everyone's version: every exercise in data.js also comes seated, standing and low impact. All versions have the same
// target and earn the same monsters, pounds, XP and badges. The exercise as written in data.js is one of the three
// already (bed moves are neither), so it is only listed here for the other two.
//   VERSIONS[exercise id] = { seated|standing|low: [name, motion for figure.js, how to do it] }
//   MOTION[exercise id]   = the figure for the exercise as written in data.js
// Words: say what to do and what to hold on to. Never call one version easier or lesser than another.

export const VERSION_LIST = [
  { id: 'shown', name: 'As shown' },
  { id: 'seated', name: 'Seated' },
  { id: 'standing', name: 'Standing' },
  { id: 'low', name: 'Low impact' },
];

export const MOTION = {
  'glute-bridge': 'bridge', 'leg-raise': 'legraise', 'pelvic-tilt': 'lieglow', 'ankle-pump': 'liepump', scissor: 'scissor', 'heel-slide': 'heelslide',
  clamshell: 'clam', 'dead-bug': 'deadbug', 'pillow-squeeze': 'liesqueeze', 'bed-bicycle': 'bicycle', 'glute-clench': 'lieglow', 'knee-hug': 'kneehug',
  'seated-march': 'sitmarch', 'leg-extension': 'legext', 'seated-calf': 'sitcalf', 'shoulder-roll': 'sitshrug', 'torso-twist': 'sittwist', 'arm-raise': 'sitreach',
  'blade-squeeze': 'sitblade', 'seated-crunch': 'sittuck', 'desk-press': 'sitpress', 'glute-clench-seated': 'sitglute', 'leg-hold': 'sithover', 'wall-of-posture': 'sittall',
  squat: 'squat', 'calf-raise': 'calf', 'desk-pushup': 'pushup', 'shadow-box': 'punch', march: 'march', 'side-leg': 'sideleg', 'reverse-lunge': 'lunge',
  'good-morning': 'hinge', 'standing-crunch': 'crunch', 'quiet-jacks': 'jacks', 'wall-sit': 'wallsit', statue: 'flamingo',
  'meet-glute': 'sitglute', 'meet-ab-brace': 'sitbrace', 'meet-calf': 'sitcalf', 'meet-toe': 'sittoe', 'meet-knee': 'sitknees', 'meet-desk-press': 'sitpress',
  'meet-blade': 'sitblade', 'meet-posture': 'sittall', 'meet-hover': 'sitfeet', 'meet-quad': 'sitquad',
  'calm-neck': 'sitneck', 'calm-rock': 'sitrock', 'calm-side': 'sitside', 'calm-chest': 'sitblade', 'calm-march': 'sitmarch', 'calm-circles': 'sitcircle',
  'calm-shrug': 'sitshrug', 'calm-knees': 'sitknees', 'calm-straighten': 'legext', 'calm-chair': 'sitarms', 'calm-brace': 'sitbrace', 'calm-breath': 'sitbreath',
};

export const VERSIONS = {
  // ---- in bed
  'glute-bridge': {
    seated: ['Seated Glute Squeeze', 'sitglute', 'Sit tall near the front of the chair. Squeeze your glutes until you rise a little, then let go.'],
    standing: ['Standing Hip Press', 'standglute', 'Hands on a desk or wall, feet under your hips. Squeeze your glutes and press your hips gently forward, then release.'],
    low: ['Small Bridges', 'bridge', 'Knees bent, feet flat. Press through your heels and lift your hips only a hand’s width. Lower slowly.'] },
  'leg-raise': {
    seated: ['Seated Leg Lifts', 'legext', 'Sit tall, straighten one leg in front, lift it a little higher, lower. Change legs each time.'],
    standing: ['Standing Leg Lifts', 'standlegfwd', 'Hold a desk or wall. Lift one straight leg in front of you as far as it is comfortable, lower. Change legs.'],
    low: ['Bent-Knee Lifts', 'heelslide', 'On your back, both knees bent. Lift one foot off the mattress, lower it, then the other.'] },
  'pelvic-tilt': {
    seated: ['Seated Pelvic Tilts', 'sitbrace', 'Sit near the front of the chair. Round your lower back a little, then sit tall again. One tilt is a rep.'],
    standing: ['Wall Pelvic Tilts', 'standbrace', 'Back against a wall, knees soft. Press your lower back towards the wall, then release.'],
    low: ['Slow Pelvic Tilts', 'lieglow', 'Knees bent. Breathe out and press your lower back softly down, breathe in and let go. Small is fine.'] },
  'ankle-pump': {
    seated: ['Seated Ankle Pumps', 'sittoe', 'Feet on the floor or a little above it. Point your toes away, then pull them towards you.'],
    standing: ['Heel-to-Toe Rocks', 'calf', 'Hold a desk or wall. Rock up onto your toes, then back onto your heels. Each rock is a rep.'],
    low: ['One Foot at a Time', 'liepump', 'Point and pull back one foot, then the other, as slowly as you like.'] },
  scissor: {
    seated: ['Seated Heel Taps', 'legext', 'Sit tall. Tap one heel out in front, bring it back, then the other. Every tap is a rep.'],
    standing: ['Standing Cross Taps', 'march', 'Hold a desk or wall. Tap one foot across the other, bring it back, change sides.'],
    low: ['Supported Crosses', 'heelslide', 'Heels resting on the mattress. Slide one leg a little across the other, then change.'] },
  'heel-slide': {
    seated: ['Seated Heel Slides', 'legext', 'Slide one heel out along the floor, then back under your knee. Change legs.'],
    standing: ['Standing Heel Curls', 'heelcurl', 'Hold a desk or wall. Bend one knee and bring that heel up behind you, lower. Change legs.'],
    low: ['Short Heel Slides', 'heelslide', 'Slide one heel only as far as it glides without effort, then back. Change legs.'] },
  clamshell: {
    seated: ['Seated Clams', 'sitopen', 'Feet together, knees bent. Open your knees apart, then bring them back together.'],
    standing: ['Standing Side Lifts', 'sideleg', 'Hold a desk or wall. Move one leg out to the side, bring it back. Change legs.'],
    low: ['Small Clams', 'clam', 'On your side with a pillow between your knees. Open the top knee a little, close.'] },
  'dead-bug': {
    seated: ['Seated Opposites', 'sitcrunch', 'Sit tall. Lift one knee and the opposite arm together, lower, change sides.'],
    standing: ['Standing Opposites', 'crunch', 'Lift one knee and reach the opposite arm up, lower, change sides. Keep a wall near you.'],
    low: ['Heel Tap Bug', 'heelslide', 'Knees bent, arms resting. Lift one foot and tap it down again, then the other.'] },
  'pillow-squeeze': {
    seated: ['Seated Knee Squeeze', 'sitknees', 'Cushion, jumper or fist between your knees. Squeeze for a second, release.'],
    standing: ['Standing Inner Squeeze', 'standglute', 'Feet hip-width. Without moving them, pull both feet towards each other for a second, release.'],
    low: ['Soft Pillow Squeeze', 'liesqueeze', 'Pillow between your knees. Squeeze at half strength, release slowly.'] },
  'bed-bicycle': {
    seated: ['Seated Pedalling', 'sitmarch', 'Hold the chair. Pedal your feet in small circles in front of you. Every push counts.'],
    standing: ['Slow March', 'march', 'March on the spot at a stroll. Every knee lift counts.'],
    low: ['One-Leg Pedals', 'heelslide', 'One foot stays on the mattress while the other pedals slowly. Change halfway.'] },
  'glute-clench': {
    seated: ['Seated Clench', 'sitglute', 'Sit tall and squeeze your glutes. Keep breathing and hold.'],
    standing: ['Standing Clench', 'standglute', 'Stand tall, knees soft. Squeeze your glutes and hold. Keep breathing.'],
    low: ['Half Clench', 'lieglow', 'Squeeze at half strength and let your breath run. Rest for a second whenever you like.'] },
  'knee-hug': {
    seated: ['Seated Knee Hug', 'sithug', 'Hug one knee towards your chest. Change legs halfway.'],
    standing: ['Standing Back Release', 'hinge', 'Hands on a desk, step back and fold forward until your back feels long. Breathe.'],
    low: ['One Knee at a Time', 'kneehug', 'Pull one knee in, as close as it is comfortable. Change halfway.'] },
  // ---- at a desk (already seated)
  'seated-march': {
    standing: ['Standing March', 'march', 'March on the spot, one hand on the desk if you like. Each knee lift counts.'],
    low: ['Heel-Lift March', 'sitcalf', 'Toes stay on the floor. Lift one heel, then the other, as if walking on the spot.'] },
  'leg-extension': {
    standing: ['Standing Kicks', 'standlegfwd', 'Hold the desk. Swing one foot gently forward until the leg is straight, back. Change legs.'],
    low: ['Heel Slides Out', 'legext', 'Keep your heel on the floor and slide it forward until the leg is nearly straight, then back.'] },
  'seated-calf': {
    standing: ['Standing Calf Raises', 'calf', 'Hold the desk. Rise onto your toes, lower slowly.'],
    low: ['One Heel at a Time', 'sitcalf', 'Lift one heel, lower it, then the other. Each lift counts.'] },
  'shoulder-roll': {
    standing: ['Standing Shoulder Rolls', 'standshrug', 'Stand with soft knees. Shoulders up, back and down in a slow circle.'],
    low: ['Tiny Shoulder Circles', 'sitshrug', 'Let your arms hang. Draw small circles with your shoulders, no wider than is comfortable.'] },
  'torso-twist': {
    standing: ['Standing Twists', 'standtwist', 'Feet hip-width, arms crossed on your chest. Turn to one side, then the other.'],
    low: ['Look-Round Twists', 'sittwist', 'Hands on your thighs. Turn your chest a little to one side as if to look round, then the other.'] },
  'arm-raise': {
    standing: ['Standing Reaches', 'standreach', 'Reach both arms up as far as it is comfortable, lower them slowly.'],
    low: ['Shoulder-High Reaches', 'sitfwd', 'Reach both arms forward to shoulder height, lower them. One arm at a time works too.'] },
  'blade-squeeze': {
    standing: ['Standing Blade Squeeze', 'standblade', 'Stand tall, elbows bent. Draw your elbows back until your shoulder blades meet, release.'],
    low: ['Soft Blade Squeeze', 'sitblade', 'Hands in your lap. Slide your shoulder blades gently together and down, release.'] },
  'seated-crunch': {
    standing: ['Standing Knee Lifts', 'crunch', 'Hold the desk. Lift one knee towards your chest, lower. Change legs.'],
    low: ['Lean-Back Holds', 'sitbrace', 'Hands on the chair, feet on the floor. Lean back a little, feel your stomach work, sit up again.'] },
  'desk-press': {
    standing: ['Standing Desk Press', 'standpress', 'Stand at the desk, palms flat. Press down for a second, release.'],
    low: ['Palm Press', 'palms', 'Press your palms together in front of your chest for a second, release.'] },
  'glute-clench-seated': {
    standing: ['Standing Squeeze', 'standglute', 'Stand tall. Squeeze your glutes for a second, release. Still a secret.'],
    low: ['Left and Right', 'sitglute', 'Squeeze one side softly, then the other. Each squeeze counts.'] },
  'leg-hold': {
    standing: ['One-Leg Hover', 'flamingo', 'Hold the desk. Lift one foot just off the floor. Change halfway.'],
    low: ['Resting Heels', 'sitquad', 'Legs out, heels resting on the floor. Tighten your thighs and hold.'] },
  'wall-of-posture': {
    standing: ['Standing Tall', 'standtall', 'Feet under your hips, shoulders back and down, abs gently braced. Hold it.'],
    low: ['Supported Posture', 'sittall', 'Lean on the backrest. Grow tall through the top of your head and breathe.'] },
  // ---- standing (already standing)
  squat: {
    seated: ['Seat Presses', 'sitlean', 'Lean forward and press your feet into the floor as if you were about to stand, then sit back.'],
    low: ['Sit-to-Stands', 'sitstand', 'Use a chair. Stand up and sit down again slowly, hands on the armrests if you like.'] },
  'calf-raise': {
    seated: ['Seated Calf Raises', 'sitcalf', 'Feet flat, lift both heels as high as they go, lower slowly.'],
    low: ['Held Calf Raises', 'calf', 'Both hands on a wall or desk. Rise a little, lower slowly. Each rise counts.'] },
  'desk-pushup': {
    seated: ['Seated Desk Push', 'sitpress', 'Palms on the desk edge. Push away as if moving the desk, release.'],
    low: ['Wall Push-Ups', 'pushup', 'Hands on a wall at chest height, feet close to it. Bend your elbows a little, push away.'] },
  'shadow-box': {
    seated: ['Seated Boxing', 'sitpunch', 'Sit tall, fists up. Throw punches at the air. Every punch lands on the monster.'],
    low: ['Slow-Motion Boxing', 'punch', 'Feet planted. Punch in slow motion and stop before your elbow is straight.'] },
  march: {
    seated: ['Seated March', 'sitmarch', 'Sit tall, lift one knee, then the other. Swing your arms if there is room.'],
    low: ['Low March', 'march', 'Lift your feet only a little, at a stroll. One hand on a wall works well.'] },
  'side-leg': {
    seated: ['Seated Side Taps', 'sitopen', 'Slide or tap one foot out to the side, bring it back, then the other.'],
    low: ['Side Toe Taps', 'sideleg', 'Hold something steady. Tap one foot out to the side without lifting high, bring it back.'] },
  'reverse-lunge': {
    seated: ['Seated Leg Drives', 'sitmarch', 'Press one foot down hard for a second, release, then the other. Each press counts.'],
    low: ['Step-Backs', 'stepback', 'Hold a desk. Step one foot back, keep both legs long, return. Change legs.'] },
  'good-morning': {
    seated: ['Seated Good Mornings', 'sitlean', 'Hands on hips. Lean forward from the hips with a long back, sit tall again.'],
    low: ['Half Good Mornings', 'hinge', 'Hands on your thighs. Tip forward a little with a long back, stand tall.'] },
  'standing-crunch': {
    seated: ['Seated Cross Crunch', 'sitcrunch', 'Lift one knee and bring the opposite elbow towards it. Change sides.'],
    low: ['Hand-to-Knee Taps', 'crunch', 'Lift one knee a little and tap it with the opposite hand. Change sides.'] },
  'quiet-jacks': {
    seated: ['Seated Jacks', 'sitjacks', 'Open your arms and feet out to the sides together, bring them back in.'],
    low: ['Side Steps', 'jacks', 'Step one foot out and raise your arms to shoulder height, step in. Change sides.'] },
  'wall-sit': {
    seated: ['Foot Press', 'sitquad', 'Sit tall and press both feet into the floor, thighs tight. Hold and breathe.'],
    low: ['High Wall Lean', 'standtall', 'Back against a wall, knees only a little bent. Hold and breathe.'] },
  statue: {
    seated: ['Seated Balance', 'sitfeet', 'Sit away from the backrest, arms out, one foot off the floor. Change halfway.'],
    low: ['Toe-Down Flamingo', 'flamingo', 'One hand on a wall, one foot resting on its toes. Change halfway.'] },
  // ---- in a meeting (already seated, nobody can see)
  'meet-glute': {
    standing: ['Secret Standing Squeeze', 'standglute', 'At the back of the room: squeeze your glutes for a second, let go.'],
    low: ['Soft Squeeze', 'sitglute', 'Squeeze at half strength, let go slowly. Your face stays in the meeting.'] },
  'meet-ab-brace': {
    standing: ['Standing Brace', 'standbrace', 'Stand tall and tighten your stomach a little. Keep breathing normally.'],
    low: ['Quarter Brace', 'sitbrace', 'Tighten your stomach just enough to notice it. Breathe and nod.'] },
  'meet-calf': {
    standing: ['Back-Row Calf Raises', 'calf', 'Rise slowly onto your toes, lower. One hand on a chair back.'],
    low: ['Heel by Heel', 'sitcalf', 'Lift one heel, lower it, then the other. Tap once per lift.'] },
  'meet-toe': {
    standing: ['Standing Toe Lifts', 'standtoe', 'Weight on your heels, lift your toes inside your shoes, lower.'],
    low: ['Toe Curls', 'sittoe', 'Curl your toes inside your shoes, then spread them. Tap once per curl.'] },
  'meet-knee': {
    standing: ['Standing Inner Press', 'standglute', 'Feet still, pull them towards each other without moving. Hold.'],
    low: ['Light Knee Press', 'sitknees', 'Rest your knees against each other and press lightly. Hold.'] },
  'meet-desk-press': {
    standing: ['Standing Table Press', 'standpress', 'Fingertips or palms on the table, press down lightly. Hold.'],
    low: ['Hands-on-Thighs Press', 'sitarms', 'Palms on your thighs, press down gently. Hold.'] },
  'meet-blade': {
    standing: ['Standing Blade Squeeze', 'standblade', 'Hands by your sides, slide your shoulder blades together and down. Hold.'],
    low: ['Shoulders Down', 'sitshrug', 'Let your shoulders sink away from your ears and stay there. Hold.'] },
  'meet-posture': {
    standing: ['Attentive Standing', 'standtall', 'Stand tall with your weight on both feet. Hold.'],
    low: ['Tall on the Backrest', 'sittall', 'Keep your back on the chair and grow a little taller. Hold.'] },
  'meet-hover': {
    standing: ['One Light Foot', 'flamingo', 'Shift your weight onto one foot, the other only touches. Change halfway.'],
    low: ['Light Feet', 'sitfeet', 'Feet stay down. Take almost all their weight off the floor and hold.'] },
  'meet-quad': {
    standing: ['Standing Thigh Set', 'standtall', 'Stand tall and draw your kneecaps up. Keep your knees soft. Hold.'],
    low: ['One Thigh at a Time', 'sitquad', 'Tighten one thigh. Change halfway.'] },
  // ---- shared office, no sweat (already seated)
  'calm-neck': {
    standing: ['Standing Neck Turns', 'standneck', 'Stand tall. Look slowly over one shoulder, back to the middle, then the other.'],
    low: ['Eyes-First Turns', 'sitneck', 'Let your eyes move first and your head follow only a little. Each side counts.'] },
  'calm-rock': {
    standing: ['Standing Foot Rocks', 'calf', 'One hand on the desk. Rock from your heels to your toes and back, slowly.'],
    low: ['One-Foot Rocks', 'sitrock', 'Rock one foot from heel to toe, then the other.'] },
  'calm-side': {
    standing: ['Standing Side Stretch', 'standside', 'One hand on your hip or the desk. Lean over to one side, come back, change.'],
    low: ['Small Side Leans', 'sitside', 'Both hands on the chair. Lean a little to one side, then the other.'] },
  'calm-chest': {
    standing: ['Standing Chest Opener', 'standblade', 'Hands by your sides, palms forward. Open your chest, then relax.'],
    low: ['Breathing Chest Opener', 'sitblade', 'Breathe in and let your chest rise, breathe out and let it go. No arms needed.'] },
  'calm-march': {
    standing: ['Quiet Standing March', 'march', 'Lift one foot just off the carpet, then the other. No sound at all.'],
    low: ['Quiet Heel Lifts', 'sitcalf', 'Toes stay down. Lift one heel, then the other.'] },
  'calm-circles': {
    standing: ['Toe Circles', 'standcircle', 'Hold the desk. Put one toe on the floor and draw circles with your heel. Change halfway.'],
    low: ['Small Ankle Circles', 'sitcircle', 'Heel on the floor, draw little circles with your toes. Change halfway.'] },
  'calm-shrug': {
    standing: ['Standing Shrugs', 'standshrug', 'Lift your shoulders towards your ears, let them drop.'],
    low: ['Half Shrugs', 'sitshrug', 'Lift your shoulders halfway, let them melt down.'] },
  'calm-knees': {
    standing: ['Standing Inner Press', 'standglute', 'Feet still, pull them towards each other for a second, release.'],
    low: ['Light Knee Press', 'sitknees', 'Rest your knees together, press lightly, release.'] },
  'calm-straighten': {
    standing: ['Slow Heel Curls', 'heelcurl', 'Hold the desk. Bring one heel up behind you, lower. Change legs.'],
    low: ['Under-Desk Slides', 'legext', 'Slide one foot forward along the floor, then back. Change legs.'] },
  'calm-chair': {
    standing: ['Standing Desk Lean', 'standpress', 'Palms on the desk, lean your weight into your arms for a second, ease off.'],
    low: ['Thigh Press', 'sitarms', 'Palms on your thighs. Press down for a second, release.'] },
  'calm-brace': {
    standing: ['Standing Brace', 'standbrace', 'Stand tall and gently tighten your stomach. Breathe as usual.'],
    low: ['Gentle Brace', 'sitbrace', 'Tighten your stomach a little on each breath out, soften on each breath in.'] },
  'calm-breath': {
    standing: ['Standing Slow Breaths', 'standtall', 'Stand with soft knees. In through the nose, longer out through the mouth.'],
    low: ['Eyes-Closed Breaths', 'sitbreath', 'Lean back, close your eyes if you like, and let each breath out take its time.'] },
};

// The place each exercise list is written for: that version needs no entry above
export const BASE_VERSION = { sitting: 'seated', meeting: 'seated', calm: 'seated', standing: 'standing', bed: 'shown' };

// One exercise in the version the player likes. The id, type and target never change, so every reward stays the same.
export function versionOf(ex, pos, want) {
  const base = { ...ex, version: 'shown', motion: MOTION[ex.id] || 'standtall' };
  const v = (VERSIONS[ex.id] || {})[want];
  if (!v) return base;
  return { ...ex, name: v[0], motion: v[1], desc: v[2], version: want, cue: ex.type === 'hold' ? 'Just hold, and keep breathing.' : ex.cue };
}

// The choices to show for one exercise in one place
export function versionsFor(ex, pos) {
  const own = BASE_VERSION[pos];
  return VERSION_LIST.filter((v) => v.id === 'shown' || (v.id !== own && (VERSIONS[ex.id] || {})[v.id]))
    .map((v) => (v.id === 'shown' && own !== 'shown' ? { id: 'shown', name: own === 'seated' ? 'Seated' : 'Standing' } : v));
}
