// Static game content: exercises, monsters, ranks, badges, shop items.

export const POSITIONS = {
  bed: { id: 'bed', label: "I'm in bed", short: 'Bed', habitat: 'bedroom' },
  sitting: { id: 'sitting', label: "I'm at my desk", short: 'Desk', habitat: 'office' },
  standing: { id: 'standing', label: "I'm standing", short: 'Standing', habitat: 'lounge' },
  // Meeting mode: invisible moves, no sound, music, vibration or mic; catches go to the Office habitat
  // A shared office: small, quiet moves in work clothes. No mic and no sound (reps are taps); catches go to the Office
  calm: { id: 'calm', label: "I'm in a shared office", short: 'Shared office', habitat: 'office', hush: true },
  meeting: { id: 'meeting', label: "I'm in a meeting", short: 'Meeting', habitat: 'office', silent: true },
  // Not on Home's list: a walk is caught afterwards (PF.walkFinish), a rest day has its own button (PF.act('rest'))
  walk: { id: 'walk', label: 'I went outside', short: 'Walk', habitat: 'outdoors', extra: true },
};

// Where a catch happened, for the share card ("Caught with 12 Squats at my desk")
export const PLACES = { bed: 'in bed', sitting: 'at my desk', standing: 'on my feet', meeting: 'in a meeting', calm: 'in a shared office', walk: 'on a lunch walk', rest: 'on a rest day' };
export const HABITAT_POSITION = { bedroom: 'bed', office: 'sitting', lounge: 'standing', outdoors: 'walk', nook: 'rest' };

// Workday streak: weekends never break it (Me → "Weekends off"), Streak Shields cover a missed workday.
// Every 5th streak day earns a shield while you hold fewer than 2; the shop sells them up to 3 held.
export const STREAK = { shieldEvery: 5, maxEarned: 2, maxHeld: 3, price: 150 };

export const HABITATS = {
  bedroom: { id: 'bedroom', name: 'Bedroom', blurb: 'Lurks under duvets. Feeds on snooze buttons.', where: 'Fight in bed to find them.' },
  office: { id: 'office', name: 'Office', blurb: 'Hides in inboxes. Thrives on sitting still.', where: 'Fight at your desk to find them.' },
  lounge: { id: 'lounge', name: 'Lounge', blurb: 'Nests in sofas. Powered by autoplay.', where: 'Fight standing up to find them.' },
  outdoors: { id: 'outdoors', name: 'Outdoors', blurb: 'Never comes inside. Follows walkers home.', where: 'Take a lunch walk to find them.', extra: true },
  nook: { id: 'nook', name: 'Rest nook', blurb: 'Only shows up when nobody is trying.', where: 'Take a rest day to find them.', extra: true },
};
// The three habitats the game started with: "Complete any habitat" and "Capture every monster" are about these
export const CORE_HABITATS = ['bedroom', 'office', 'lounge'];

// Rest counts: a rest day always keeps the streak alive. Up to \`counted\` of them in 7 days also add a streak day and pay out.
export const REST = { counted: 3, pounds: 40, xp: 60 };
export const REST_KINDS = [
  { id: 'rest', name: 'Just rest', desc: 'Nothing to do. Go and be horizontal.' },
  { id: 'breath', name: 'One slow minute', desc: 'Sixty seconds of slow breathing, if you feel like it.' },
  { id: 'stretch', name: 'A gentle stretch', desc: 'Whatever feels stiff, as softly as you like.' },
];
// Walks go by the player's own word, never by location. Two a day bring monsters; more are just nice.
export const WALK = { perDay: 2, minutes: [5, 10, 15, 20] };
// Hits a person can add to the team's boss in one day: enough for a normal day, nothing to gain by overdoing it
export const TEAM_DAILY_HITS = 3;

const NOISE = 'Grunt, clap or say "HUP!" on each rep';

// type: 'reps' -> target is a rep count; 'hold' -> target is seconds
export const EXERCISES = {
  bed: [
    { id: 'glute-bridge', name: 'Glute Bridges', type: 'reps', target: 12, desc: 'Knees bent, feet flat. Lift your hips, squeeze your glutes at the top, lower slowly.', cue: 'HUP at the top' },
    { id: 'leg-raise', name: 'Leg Raises', type: 'reps', target: 10, desc: 'On your back, lift one straight leg up to vertical, lower it, then the other leg. Each lift counts.', cue: NOISE },
    { id: 'pelvic-tilt', name: 'Pelvic Tilts', type: 'reps', target: 15, desc: 'Flatten your lower back into the mattress by tightening your abs, then release.', cue: 'Huff as you flatten' },
    { id: 'ankle-pump', name: 'Ankle Pumps', type: 'reps', target: 20, desc: 'Point your toes away, then pull them back toward you. Wake those calves up.', cue: 'Click your tongue on each pump' },
    { id: 'scissor', name: 'Scissor Kicks', type: 'reps', target: 16, desc: 'Lift both legs slightly and cross them over and under. Every cross is a rep.', cue: NOISE },
    { id: 'heel-slide', name: 'Heel Slides', type: 'reps', target: 12, desc: 'Slide one heel toward your bum, then slide it back out. Alternate legs.', cue: NOISE },
    { id: 'clamshell', name: 'Clamshells', type: 'reps', target: 12, desc: 'On your side, knees bent. Open your top knee like a clam, keep feet together, close.', cue: 'HUP as the clam opens' },
    { id: 'dead-bug', name: 'Dead Bugs', type: 'reps', target: 10, desc: 'Arms up, knees at 90°. Lower opposite arm and leg toward the bed, return, switch.', cue: NOISE },
    { id: 'pillow-squeeze', name: 'Pillow Squeeze', type: 'reps', target: 12, desc: 'Pillow between your knees. Squeeze hard for a second, release.', cue: 'Grunt on each squeeze' },
    { id: 'bed-bicycle', name: 'Lazy Bicycles', type: 'reps', target: 16, desc: 'Pedal your legs slowly in the air. Every push forward counts.', cue: NOISE },
    { id: 'glute-clench', name: 'Glute Clench', type: 'hold', target: 20, desc: 'Brain off, glutes on. Squeeze your glutes as hard as you can and hold.', cue: 'Just hold. The monster melts.' },
    { id: 'knee-hug', name: 'Knee Hug', type: 'hold', target: 20, desc: 'Pull both knees to your chest and hug them. Breathe into your lower back.', cue: 'Just hold. Breathe.' },
  ],
  sitting: [
    { id: 'seated-march', name: 'Seated Marching', type: 'reps', target: 20, desc: 'Sit tall and lift your knees one at a time like you are marching to a meeting.', cue: NOISE },
    { id: 'leg-extension', name: 'Leg Extensions', type: 'reps', target: 12, desc: 'Straighten one leg out in front, hold a beat, lower. Alternate legs.', cue: 'HUP when the leg is straight' },
    { id: 'seated-calf', name: 'Seated Calf Raises', type: 'reps', target: 20, desc: 'Feet flat, lift your heels as high as they go, lower down.', cue: NOISE },
    { id: 'shoulder-roll', name: 'Shoulder Rolls', type: 'reps', target: 12, desc: 'Big slow circles: shoulders up to ears, back, down. Undo the hunch.', cue: 'Sigh on each roll' },
    { id: 'torso-twist', name: 'Torso Twists', type: 'reps', target: 12, desc: 'Hands behind your head, twist to one side, then the other. Each twist is a rep.', cue: NOISE },
    { id: 'arm-raise', name: 'Overhead Reaches', type: 'reps', target: 12, desc: 'Reach both arms to the ceiling like you just won, lower them.', cue: '"YES!" at the top' },
    { id: 'blade-squeeze', name: 'Shoulder Blade Squeeze', type: 'reps', target: 12, desc: 'Pinch your shoulder blades together like you are holding a pencil between them.', cue: NOISE },
    { id: 'seated-crunch', name: 'Seated Knee Tucks', type: 'reps', target: 10, desc: 'Hold the chair edge, lean back slightly, pull both knees toward your chest.', cue: 'HUP on each tuck' },
    { id: 'desk-press', name: 'Desk Press', type: 'reps', target: 12, desc: 'Palms on the desk edge, press down hard for a second as if pushing it into the floor.', cue: 'Grunt on each press' },
    { id: 'glute-clench-seated', name: 'Secret Glute Squeeze', type: 'reps', target: 15, desc: 'Nobody will know. Squeeze your glutes, hold a second, release.', cue: 'Tiny "hup" if you are in an open office' },
    { id: 'leg-hold', name: 'Hover Legs', type: 'hold', target: 20, desc: 'Straighten both legs and hold them hovering off the floor.', cue: 'Just hold. The monster melts.' },
    { id: 'wall-of-posture', name: 'Posture Lock', type: 'hold', target: 25, desc: 'Sit tall, chin tucked, shoulders back and down, abs braced. Hold it.', cue: 'Just hold. Be a statue.' },
  ],
  standing: [
    { id: 'squat', name: 'Squats', type: 'reps', target: 12, desc: 'Feet shoulder-width, sit back like there is a chair, stand up tall.', cue: 'HUP on the way up' },
    { id: 'calf-raise', name: 'Calf Raises', type: 'reps', target: 20, desc: 'Rise up onto your toes, pause, lower slowly.', cue: NOISE },
    { id: 'desk-pushup', name: 'Desk Push-Ups', type: 'reps', target: 10, desc: 'Hands on a sturdy desk or wall, step back, lower your chest to it, push away.', cue: 'Grunt on each push' },
    { id: 'shadow-box', name: 'Shadow Boxing', type: 'reps', target: 20, desc: 'Fists up. Throw quick punches at the air. Every punch lands on the monster.', cue: 'Huff on every punch' },
    { id: 'march', name: 'High Knees March', type: 'reps', target: 20, desc: 'March on the spot, knees up high, arms pumping.', cue: NOISE },
    { id: 'side-leg', name: 'Side Leg Raises', type: 'reps', target: 12, desc: 'Hold something for balance, lift one leg out to the side, lower. Alternate.', cue: NOISE },
    { id: 'reverse-lunge', name: 'Reverse Lunges', type: 'reps', target: 10, desc: 'Step one foot back and lower your back knee toward the floor. Return, switch.', cue: 'HUP as you step back up' },
    { id: 'good-morning', name: 'Good Mornings', type: 'reps', target: 12, desc: 'Hands on hips, hinge forward with a flat back, then stand tall and squeeze glutes.', cue: '"Good morning!" each time' },
    { id: 'standing-crunch', name: 'Standing Crunches', type: 'reps', target: 12, desc: 'Lift one knee and bring the opposite elbow to meet it. Alternate.', cue: NOISE },
    { id: 'quiet-jacks', name: 'Quiet Jacks', type: 'reps', target: 20, desc: 'Step one foot out while raising your arms, step back in. Jumping jacks, neighbour-friendly.', cue: 'Clap overhead' },
    { id: 'wall-sit', name: 'Wall Sit', type: 'hold', target: 30, desc: 'Back flat against a wall, slide down until your knees bend. Hold.', cue: 'Just hold. The monster melts.' },
    { id: 'statue', name: 'Flamingo Balance', type: 'hold', target: 20, desc: 'Stand on one leg, arms out. Switch legs halfway through.', cue: 'Just hold. Be the flamingo.' },
  ],
  // Meeting mode: moves nobody can see, mostly holds (they melt the monster on their own); reps are silent taps
  meeting: [
    { id: 'meet-glute', name: 'Secret Glute Squeeze', type: 'reps', target: 15, desc: 'Squeeze your glutes hard for a second, then let go. Your face stays in the meeting.', cue: 'Tap once per squeeze. Not a sound.' },
    { id: 'meet-ab-brace', name: 'Ab Brace', type: 'hold', target: 20, desc: 'Tighten your stomach as if someone might poke it. Keep breathing normally.', cue: 'Just hold. Keep nodding.' },
    { id: 'meet-calf', name: 'Under-desk Calf Raises', type: 'reps', target: 20, desc: 'Feet flat under the desk, lift both heels as high as they go, lower slowly.', cue: 'Tap once per raise.' },
    { id: 'meet-toe', name: 'Toe Raises', type: 'reps', target: 20, desc: 'Heels down, lift the front of both feet off the floor, lower them again.', cue: 'Tap once per raise.' },
    { id: 'meet-knee', name: 'Knee Squeeze', type: 'hold', target: 20, desc: 'Press your knees together as hard as you can, as if holding a ball between them.', cue: 'Just hold. Look thoughtful.' },
    { id: 'meet-desk-press', name: 'Desk Press', type: 'hold', target: 15, desc: 'Palms flat on the desk, press down firmly without moving. Shoulders stay relaxed.', cue: 'Just hold. Nobody notices.' },
    { id: 'meet-blade', name: 'Shoulder Blade Squeeze', type: 'hold', target: 20, desc: 'Pinch your shoulder blades together and down, chest proud, as if someone just said your name.', cue: 'Just hold. Sit tall.' },
    { id: 'meet-posture', name: 'Posture Lock', type: 'hold', target: 25, desc: 'Sit tall, chin tucked, shoulders back and down, abs braced. Be the most engaged person on the call.', cue: 'Just hold. Be a statue.' },
    { id: 'meet-hover', name: 'Hover Feet', type: 'hold', target: 15, desc: 'Lift both feet a few centimetres off the floor under the desk and hold them there.', cue: 'Just hold. Under the desk.' },
    { id: 'meet-quad', name: 'Quad Set', type: 'hold', target: 20, desc: 'Tighten the muscles on the front of both thighs so your knees straighten a little. Hold.', cue: 'Just hold. Invisible effort.' },
  ],
  // Shared office: work clothes, no sweat, no noise, nothing above the desk that turns heads
  calm: [
    { id: 'calm-neck', name: 'Slow Neck Turns', type: 'reps', target: 8, desc: 'Look slowly over one shoulder, back to the middle, then the other. Each side is a rep.', cue: 'Tap once per turn.' },
    { id: 'calm-rock', name: 'Foot Rocks', type: 'reps', target: 16, desc: 'Under the desk, rock both feet from heels to toes and back.', cue: 'Tap once per rock.' },
    { id: 'calm-side', name: 'Side Stretch', type: 'reps', target: 8, desc: 'One hand on the chair, lean slowly to the other side until you feel a stretch, come back, change.', cue: 'Tap once per side.' },
    { id: 'calm-chest', name: 'Chest Opener', type: 'reps', target: 10, desc: 'Hands on your thighs. Draw your shoulders back and let your chest open, then relax.', cue: 'Tap each time you open.' },
    { id: 'calm-march', name: 'Whisper March', type: 'reps', target: 16, desc: 'Lift one foot just off the floor, put it down without a sound, then the other.', cue: 'Tap once per step.' },
    { id: 'calm-circles', name: 'Ankle Circles', type: 'hold', target: 20, desc: 'Lift one foot a little and draw slow circles with your toes. Change foot halfway.', cue: 'Just keep circling.' },
    { id: 'calm-shrug', name: 'Shrug and Drop', type: 'reps', target: 10, desc: 'Lift your shoulders towards your ears, then let them drop. That is the whole move.', cue: 'Tap on every drop.' },
    { id: 'calm-knees', name: 'Knee Press', type: 'reps', target: 12, desc: 'Press your knees together for a second under the desk, let go.', cue: 'Tap once per press.' },
    { id: 'calm-straighten', name: 'Slow Leg Stretch', type: 'reps', target: 10, desc: 'Straighten one leg under the desk, pull your toes towards you, lower. Change legs.', cue: 'Tap once per leg.' },
    { id: 'calm-chair', name: 'Armrest Press', type: 'reps', target: 10, desc: 'Hands on the armrests or the seat. Press down for a second without lifting yourself, let go.', cue: 'Tap once per press.' },
    { id: 'calm-brace', name: 'Quiet Brace', type: 'hold', target: 20, desc: 'Tighten your stomach a little and keep it there. Keep breathing and typing.', cue: 'Just hold, and keep breathing.' },
    { id: 'calm-breath', name: 'Slow Breaths', type: 'hold', target: 30, desc: 'In through the nose, a longer breath out. Let your shoulders sink each time.', cue: 'Just breathe. The monster dozes off.' },
  ],
};

export const RARITIES = {
  common: { id: 'common', name: 'Common', weight: 62, bonusReps: 0, pounds: 10, xp: 20 },
  rare: { id: 'rare', name: 'Rare', weight: 25, bonusReps: 0, pounds: 25, xp: 40 },
  epic: { id: 'epic', name: 'Epic', weight: 10, bonusReps: 2, pounds: 60, xp: 80 },
  legendary: { id: 'legendary', name: 'Legendary', weight: 3, bonusReps: 4, pounds: 150, xp: 200 },
};
export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

const m = (id, name, habitat, rarity, flavor) => ({ id, name, habitat, rarity, flavor });

export const MONSTERS = [
  // Bedroom
  m('snooze-goblin', 'Snooze Goblin', 'bedroom', 'common', 'Hits snooze for you. Nine times.'),
  m('pillow-imp', 'Pillow Imp', 'bedroom', 'common', 'Whispers "just five more" into your ear.'),
  m('sock-mimic', 'Sock Mimic', 'bedroom', 'common', 'Disguises itself as the sock you cannot find.'),
  m('lint-bunny', 'Lint Bunny', 'bedroom', 'common', 'Breeds under the bed at an alarming rate.'),
  m('drool-sprite', 'Drool Sprite', 'bedroom', 'common', 'Leaves a damp patch as a calling card.'),
  m('blanket-slug', 'Blanket Slug', 'bedroom', 'common', 'Moves 2cm per hour. Proud of it.'),
  m('duvet-dragonling', 'Duvet Dragonling', 'bedroom', 'rare', 'Hoards warmth. Breathes cozy.'),
  m('alarm-gremlin', 'Alarm Gremlin', 'bedroom', 'rare', 'Turns off alarms and then forgets it did.'),
  m('midnight-snackrat', 'Midnight Snackrat', 'bedroom', 'rare', 'Leaves crumbs in your sheets. Never apologises.'),
  m('five-more-minutes', 'The Five-More-Minutes', 'bedroom', 'epic', 'A time-bending horror. Five minutes is never five minutes.'),
  m('doomscroll-wraith', 'Doomscroll Wraith', 'bedroom', 'epic', 'Glows blue at 1am. Feeds on thumbs.'),
  m('king-hibernus', 'King Hibernus', 'bedroom', 'legendary', 'Ruler of the Long Lie-In. Has not stood up since 2019.'),
  // Office
  m('desk-slug', 'Desk Slug', 'office', 'common', 'Fuses with your chair after 3 hours.'),
  m('stapler-crab', 'Stapler Crab', 'office', 'common', 'Pinches paperwork. And fingers.'),
  m('cable-snake', 'Cable Snake', 'office', 'common', 'Ties itself into knots you cannot undo.'),
  m('coffee-drip', 'Coffee Drip', 'office', 'common', 'Jittery. Lukewarm. Always there.'),
  m('postit-moth', 'Post-it Moth', 'office', 'common', 'Flutters around reminding you of nothing.'),
  m('inbox-blob', 'Inbox Blob', 'office', 'common', 'Grows by one every time you look away.'),
  m('spreadsheet-spider', 'Spreadsheet Spider', 'office', 'rare', 'Weaves pivot tables. Nobody knows how they work.'),
  m('printer-poltergeist', 'Printer Poltergeist', 'office', 'rare', 'PC LOAD LETTER. Forever.'),
  m('swivel-djinn', 'Swivel Chair Djinn', 'office', 'rare', 'Grants three spins. Then you have to work.'),
  m('meeting-kraken', 'Meeting Kraken', 'office', 'epic', 'Every tentacle is a recurring calendar invite.'),
  m('reply-all-hydra', 'Reply-All Hydra', 'office', 'epic', 'Cut off one thread, two more appear.'),
  m('the-deadline', 'The Deadline', 'office', 'legendary', 'It was always closer than it appeared.'),
  // Lounge
  m('couch-potato', 'Couch Potato', 'lounge', 'common', 'The original. Starchy. Unbothered.'),
  m('remote-gremlin', 'Remote Gremlin', 'lounge', 'common', 'Hides the remote, then watches you search.'),
  m('crumb-mite', 'Crumb Mite', 'lounge', 'common', 'Lives in the sofa cracks. Eats well.'),
  m('dust-bunny', 'Dust Bunny', 'lounge', 'common', 'Cute until it unionises.'),
  m('cushion-toad', 'Cushion Toad', 'lounge', 'common', 'Squishy. Sticky. Hard to get off.'),
  m('phantom-sub', 'Phantom Subscription', 'lounge', 'common', 'You forgot it existed. It did not forget you.'),
  m('snack-goblin', 'Snack Goblin', 'lounge', 'rare', 'Opens the fridge just to look. Again.'),
  m('autoplay-phantom', 'Autoplay Phantom', 'lounge', 'rare', 'Next episode in 5... 4... 3...'),
  m('recliner-troll', 'Recliner Troll', 'lounge', 'rare', 'Demands a toll of one whole afternoon.'),
  m('binge-beast', 'Binge Beast', 'lounge', 'epic', 'Ate eight seasons in one sitting. Still hungry.'),
  m('takeaway-titan', 'Takeaway Titan', 'lounge', 'epic', 'Summoned by three taps and a weak moment.'),
  m('sofa-king', 'The Sofa King', 'lounge', 'legendary', 'Sofa king comfortable. Sofa king hard to beat.'),
  // Outdoors: caught after a lunch walk
  m('puddle-imp', 'Puddle Imp', 'outdoors', 'common', 'Always deeper than it looks.'),
  m('leaf-gremlin', 'Leaf Gremlin', 'outdoors', 'common', 'Rides into the office on your shoe.'),
  m('bench-lurker', 'Bench Lurker', 'outdoors', 'common', 'Keeps your seat warm. Suspiciously warm.'),
  m('umbrella-bat', 'Umbrella Bat', 'outdoors', 'common', 'Turns itself inside out at the worst moment.'),
  m('pigeon-baron', 'Pigeon Baron', 'outdoors', 'rare', 'Owns every crumb within forty metres.'),
  m('drizzle-wisp', 'Drizzle Wisp', 'outdoors', 'rare', 'Not quite rain. Not quite leaving.'),
  m('lamppost-lurch', 'Lamppost Lurch', 'outdoors', 'epic', 'Has been waiting at that corner since 1974.'),
  m('noon-colossus', 'The Noon Colossus', 'outdoors', 'legendary', 'Casts no shadow. Takes a full hour for lunch.'),
  // Rest nook: visits on rest days
  m('nap-mole', 'Nap Mole', 'nook', 'common', 'Digs exactly one hole, then lies in it.'),
  m('tea-ghost', 'Tea Ghost', 'nook', 'common', 'The cup you made and forgot. It forgives you.'),
  m('hammock-sloth', 'Hammock Sloth', 'nook', 'rare', 'Will get back to you. Probably in spring.'),
  m('sunday-whale', 'Sunday Whale', 'nook', 'epic', 'Drifts by when the to-do list is under water.'),
];
export const CORE_MONSTERS = MONSTERS.filter((x) => CORE_HABITATS.includes(x.habitat));

export const MONSTER_BY_ID = Object.fromEntries(MONSTERS.map((x) => [x.id, x]));

// Card tiers by how many times a monster has been caught
export const CARD_TIERS = [
  { min: 15, id: 'gold', name: 'Gold' },
  { min: 7, id: 'silver', name: 'Silver' },
  { min: 3, id: 'bronze', name: 'Bronze' },
  { min: 1, id: 'base', name: '' },
];
export const tierFor = (count) => CARD_TIERS.find((t) => count >= t.min) || null;

export const RANKS = [
  { level: 1, name: 'Couch Potato' },
  { level: 3, name: 'Desk Dabbler' },
  { level: 5, name: 'Stair Taker' },
  { level: 8, name: 'Office Brawler' },
  { level: 12, name: 'Cubicle Gladiator' },
  { level: 16, name: 'Pound Hunter' },
  { level: 20, name: 'Iron Intern' },
  { level: 25, name: 'Boardroom Beast' },
  { level: 30, name: 'PoundFighter Legend' },
];

export const SESSION_LENGTHS = [
  { id: 1, name: 'Quick hit', fights: 1, hint: '~1 min' },
  { id: 3, name: 'Coffee break', fights: 3, hint: '~3 min' },
  { id: 5, name: 'Lunch brawl', fights: 5, hint: '~5 min' },
];

export const BADGES = [
  { id: 'first-blood', name: 'First Blood', desc: 'Land your first rep.' },
  { id: 'centurion', name: 'Centurion', desc: '100 reps, all time.' },
  { id: 'thousand', name: 'Thousand Pounder', desc: '1,000 reps, all time.' },
  { id: 'loud', name: 'Loud & Proud', desc: '100 reps counted by voice.' },
  { id: 'collector', name: 'Collector', desc: 'Capture 10 different monsters.' },
  { id: 'habitat-hero', name: 'Habitat Hero', desc: 'Complete the Bedroom, the Office or the Lounge.' },
  { id: 'all', name: "Gotta Pound 'Em All", desc: 'Capture all 36 bedroom, office and lounge monsters.' },
  { id: 'legend', name: 'Legend Slayer', desc: 'Capture a Legendary.' },
  { id: 'week', name: 'Week Warrior', desc: 'Reach a 7-day streak.' },
  { id: 'full-card', name: 'Full Card', desc: 'Fill all 8 punches in one day.' },
  { id: 'combo', name: 'Combo King', desc: 'Hit a 15× combo.' },
  { id: 'early', name: 'Early Bird', desc: 'Fight before 8am.' },
  { id: 'owl', name: 'Night Owl', desc: 'Fight after 10pm.' },
  { id: 'gold-card', name: 'Gold Standard', desc: 'Get any monster card to Gold (15 catches).' },
  { id: 'ninja', name: 'Silent Partner', desc: 'Finish 10 sessions in meeting mode.' },
  { id: 'show-off', name: 'Show-Off', desc: 'Share a monster card.' },
  { id: 'my-way', name: 'My Way', desc: 'Finish 5 sessions in your own version: seated, standing or low impact.' },
  { id: 'cool', name: 'Cool Customer', desc: 'Finish 10 no-sweat sessions in a shared office.' },
  { id: 'rested', name: 'Well Rested', desc: 'Take 5 rest days. Yes, this is an achievement.' },
  { id: 'fresh-air', name: 'Fresh Air', desc: 'Come back from 5 lunch walks.' },
  { id: 'boss', name: 'Team Player', desc: 'Wear down a team boss together.' },
];

export const LURES = [
  { id: 'lure-rare', name: 'Rare Lure', rarity: 'rare', price: 60, desc: 'Your next monster is Rare or better.' },
  { id: 'lure-epic', name: 'Epic Lure', rarity: 'epic', price: 160, desc: 'Your next monster is Epic or better.' },
  { id: 'lure-legendary', name: 'Legendary Lure', rarity: 'legendary', price: 420, desc: 'Your next monster is Legendary.' },
];

export const ARENAS = [
  { id: 'dojo', name: 'Rust Dojo', price: 0 },
  { id: 'neon', name: 'Neon Office', price: 120 },
  { id: 'sunset', name: 'Sunset Rooftop', price: 220 },
  { id: 'space', name: 'Deep Space', price: 380 },
  { id: 'gold', name: 'Golden Colosseum', price: 650 },
  // Fighter Pack (one payment): free in pounds once you own the pack
  { id: 'aurora', name: 'Northern Lights', price: 0, pack: true },
  { id: 'reef', name: 'Office Aquarium', price: 0, pack: true },
  { id: 'arcade', name: 'After-Hours Arcade', price: 0, pack: true },
];

// How the 3D desk on Home looks (theme/assets/pf-nd.js draws them)
export const LOOKS = [
  { id: '', name: 'Evening office' },
  { id: 'loft', name: 'Brick loft', pack: true },
  { id: 'greenhouse', name: 'Greenhouse', pack: true },
  { id: 'cabin', name: 'Snowed-in cabin', pack: true },
  { id: 'neon', name: 'Neon nights', pack: true },
];

// Daily quest templates. `metric` reads from today's day-record.
export const QUEST_TEMPLATES = [
  { type: 'reps', metric: 'reps', targets: [30, 50, 80], text: (n) => `Pound out ${n} reps`, reward: 40 },
  { type: 'captures', metric: 'captures', targets: [3, 5, 8], text: (n) => `Capture ${n} monsters`, reward: 40 },
  { type: 'punches', metric: 'punches', targets: [2, 3, 4], text: (n) => `Punch the card in ${n} different hours`, reward: 60 },
  { type: 'micReps', metric: 'micReps', targets: [20, 40], text: (n) => `Land ${n} reps by voice`, reward: 40 },
  { type: 'rare', metric: 'rareCaptures', targets: [1], text: () => 'Capture a Rare or better', reward: 50 },
  { type: 'combo', metric: 'maxCombo', targets: [6, 10], text: (n) => `Hit a ${n}× combo`, reward: 40 },
  { type: 'habitat-bedroom', metric: 'cap:bedroom', targets: [2], text: (n) => `Capture ${n} Bedroom monsters`, reward: 40 },
  { type: 'habitat-office', metric: 'cap:office', targets: [2], text: (n) => `Capture ${n} Office monsters`, reward: 40 },
  { type: 'habitat-lounge', metric: 'cap:lounge', targets: [2], text: (n) => `Capture ${n} Lounge monsters`, reward: 40 },
];

export const PUNCH_SLOTS = 8;
export const CHESTS = [
  { at: 4, pounds: 50, xp: 60, lure: null, name: 'Half-card chest' },
  { at: 8, pounds: 150, xp: 200, lure: 'lure-epic', name: 'Full-card chest' },
];
