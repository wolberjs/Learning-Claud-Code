// Exercise library and the rule-based workout plan generator.
// Everything here runs on-device; no network or AI service is needed.

export const EQUIPMENT = [
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'barbell', label: 'Barbell + plates' },
  { id: 'rack', label: 'Squat rack' },
  { id: 'bench', label: 'Bench' },
  { id: 'box', label: 'Plyo / step-up box' },
  { id: 'medball', label: 'Medicine ball (wall ball)' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'bands', label: 'Resistance bands' },
  { id: 'pullup', label: 'Pull-up bar' },
  { id: 'cable', label: 'Cable machine' },
  { id: 'machines', label: 'Gym machines' },
  { id: 'treadmill', label: 'Treadmill' },
  { id: 'bike', label: 'Exercise bike' },
  { id: 'rower', label: 'Rowing machine' },
  { id: 'skierg', label: 'SkiErg' },
  { id: 'sled', label: 'Sled (push/pull)' },
  { id: 'sandbag', label: 'Sandbag' },
  { id: 'jumprope', label: 'Jump rope' },
];

export const GOALS = [
  { id: 'strength', label: 'Build strength' },
  { id: 'muscle', label: 'Build muscle' },
  { id: 'fatloss', label: 'Lose fat' },
  { id: 'endurance', label: 'Improve endurance' },
  { id: 'general', label: 'General fitness' },
];

export const PATTERN_LABELS = {
  squat: 'Legs: squat',
  hinge: 'Legs: hinge',
  lunge: 'Legs: single-leg',
  calves: 'Calves',
  hpush: 'Chest / push',
  vpush: 'Shoulders / press',
  hpull: 'Back: row',
  vpull: 'Back: pull-down',
  delts: 'Shoulders: raises',
  biceps: 'Biceps',
  triceps: 'Triceps',
  core: 'Core',
  olympic: 'Olympic lifts & power',
  cardio: 'Cardio',
  metcon: 'Metcon',
  other: 'Custom',
};

// kind: 'strength' (weight x reps), 'timed' (seconds), 'cardio' (minutes + distance)
// bw: bodyweight movement, weight is optional added load
// equip: list of alternative equipment sets; [[]] means no equipment needed
const X = (id, name, pattern, equip, extra = {}) => ({ id, name, pattern, equip, kind: 'strength', ...extra });

export const EXERCISES = [
  // Squat
  X('back-squat', 'Barbell Back Squat', 'squat', [['barbell', 'rack']]),
  X('front-squat', 'Front Squat', 'squat', [['barbell', 'rack']]),
  X('leg-press', 'Leg Press', 'squat', [['machines']]),
  X('db-front-squat', 'Dumbbell Front Squat', 'squat', [['dumbbells']]),
  X('goblet-squat', 'Goblet Squat', 'squat', [['dumbbells'], ['kettlebell']]),
  X('box-pistol', 'Box Pistol Squat', 'squat', [['box']], { bw: true }),
  X('band-squat', 'Banded Squat', 'squat', [['bands']]),
  X('bw-squat', 'Bodyweight Squat', 'squat', [[]], { bw: true }),
  // Hinge
  X('deadlift', 'Deadlift', 'hinge', [['barbell']]),
  X('rdl', 'Romanian Deadlift', 'hinge', [['barbell']]),
  X('db-deadlift', 'Dumbbell Deadlift', 'hinge', [['dumbbells']]),
  X('kb-deadlift', 'Kettlebell Deadlift', 'hinge', [['kettlebell']]),
  X('db-rdl', 'Dumbbell Romanian Deadlift', 'hinge', [['dumbbells']]),
  X('kb-swing', 'Kettlebell Swing', 'hinge', [['kettlebell']]),
  X('hip-thrust', 'Barbell Hip Thrust', 'hinge', [['barbell', 'bench']]),
  X('leg-curl', 'Leg Curl Machine', 'hinge', [['machines']]),
  X('band-gm', 'Banded Good Morning', 'hinge', [['bands']]),
  X('glute-bridge', 'Glute Bridge', 'hinge', [[]], { bw: true }),
  X('sl-rdl', 'Single-Leg RDL', 'hinge', [[]], { bw: true }),
  // Single leg
  X('bss', 'Bulgarian Split Squat', 'lunge', [['bench']], { bw: true }),
  X('db-lunge', 'Dumbbell Walking Lunge', 'lunge', [['dumbbells']]),
  X('step-up', 'Step-Up', 'lunge', [['bench'], ['box']], { bw: true }),
  X('rev-lunge', 'Reverse Lunge', 'lunge', [[]], { bw: true }),
  // Horizontal push
  X('bench-press', 'Barbell Bench Press', 'hpush', [['barbell', 'bench']]),
  X('db-bench', 'Dumbbell Bench Press', 'hpush', [['dumbbells', 'bench']]),
  X('incline-db', 'Incline Dumbbell Press', 'hpush', [['dumbbells', 'bench']]),
  X('machine-chest', 'Machine Chest Press', 'hpush', [['machines']]),
  X('cable-fly', 'Cable Chest Fly', 'hpush', [['cable']]),
  X('db-floor', 'Dumbbell Floor Press', 'hpush', [['dumbbells']]),
  X('band-press', 'Banded Chest Press', 'hpush', [['bands']]),
  X('push-up', 'Push-Up', 'hpush', [[]], { bw: true }),
  // Vertical push
  X('ohp', 'Strict Press', 'vpush', [['barbell']]),
  X('push-press', 'Push Press', 'vpush', [['barbell']]),
  X('db-push-press', 'Dumbbell Push Press', 'vpush', [['dumbbells']]),
  X('box-pike-pu', 'Box Pike Push-Up', 'vpush', [['box']], { bw: true }),
  X('db-ohp', 'Dumbbell Shoulder Press', 'vpush', [['dumbbells']]),
  X('kb-press', 'Kettlebell Press', 'vpush', [['kettlebell']]),
  X('machine-shoulder', 'Machine Shoulder Press', 'vpush', [['machines']]),
  X('band-ohp', 'Banded Overhead Press', 'vpush', [['bands']]),
  X('pike-pu', 'Pike Push-Up', 'vpush', [[]], { bw: true }),
  // Horizontal pull
  X('bb-row', 'Barbell Row', 'hpull', [['barbell']]),
  X('db-row', 'One-Arm Dumbbell Row', 'hpull', [['dumbbells']]),
  X('cable-row', 'Seated Cable Row', 'hpull', [['cable']]),
  X('kb-row', 'Kettlebell Row', 'hpull', [['kettlebell']]),
  X('inv-row', 'Inverted Row', 'hpull', [['barbell', 'rack']], { bw: true }),
  X('band-row', 'Banded Row', 'hpull', [['bands']]),
  X('ytw', 'Prone Y-T-W Raise', 'hpull', [[]], { bw: true }),
  // Vertical pull
  X('pull-up', 'Pull-Up', 'vpull', [['pullup']], { bw: true }),
  X('lat-pulldown', 'Lat Pulldown', 'vpull', [['cable'], ['machines']]),
  X('chin-up', 'Chin-Up', 'vpull', [['pullup']], { bw: true }),
  X('db-pullover', 'Dumbbell Pullover', 'vpull', [['dumbbells', 'bench']]),
  X('band-pulldown', 'Banded Lat Pulldown', 'vpull', [['bands']]),
  // Shoulders
  X('lat-raise', 'Dumbbell Lateral Raise', 'delts', [['dumbbells']]),
  X('face-pull', 'Face Pull', 'delts', [['cable'], ['bands']]),
  X('cable-lat-raise', 'Cable Lateral Raise', 'delts', [['cable']]),
  X('rear-fly', 'Rear Delt Fly', 'delts', [['dumbbells']]),
  X('band-lat-raise', 'Banded Lateral Raise', 'delts', [['bands']]),
  // Arms
  X('db-curl', 'Dumbbell Curl', 'biceps', [['dumbbells']]),
  X('bb-curl', 'Barbell Curl', 'biceps', [['barbell']]),
  X('hammer-curl', 'Hammer Curl', 'biceps', [['dumbbells']]),
  X('cable-curl', 'Cable Curl', 'biceps', [['cable']]),
  X('band-curl', 'Banded Curl', 'biceps', [['bands']]),
  X('pushdown', 'Cable Triceps Pushdown', 'triceps', [['cable']]),
  X('oh-ext', 'Overhead Dumbbell Extension', 'triceps', [['dumbbells']]),
  X('cg-bench', 'Close-Grip Bench Press', 'triceps', [['barbell', 'bench']]),
  X('bench-dip', 'Bench Dip', 'triceps', [['bench']], { bw: true }),
  X('band-pushdown', 'Banded Triceps Pushdown', 'triceps', [['bands']]),
  X('diamond-pu', 'Diamond Push-Up', 'triceps', [[]], { bw: true }),
  // Calves
  X('calf-raise', 'Standing Calf Raise', 'calves', [[]], { bw: true }),
  X('db-calf', 'Dumbbell Calf Raise', 'calves', [['dumbbells']]),
  X('machine-calf', 'Machine Calf Raise', 'calves', [['machines']]),
  // Core
  X('plank', 'Plank', 'core', [[]], { kind: 'timed' }),
  X('hanging-knee', 'Hanging Knee Raise', 'core', [['pullup']], { bw: true }),
  X('dead-bug', 'Dead Bug', 'core', [[]], { bw: true }),
  X('pallof', 'Pallof Press', 'core', [['cable'], ['bands']]),
  X('farmer', "Farmer's Carry", 'core', [['dumbbells'], ['kettlebell']], { kind: 'timed', loaded: true }),
  X('side-plank', 'Side Plank', 'core', [[]], { kind: 'timed' }),
  X('cable-crunch', 'Cable Crunch', 'core', [['cable']]),
  X('hollow', 'Hollow Hold', 'core', [[]], { kind: 'timed' }),
  X('russian-twist', 'Russian Twist', 'core', [[]], { bw: true }),
  // Olympic lifts & power
  X('power-clean', 'Power Clean', 'olympic', [['barbell']]),
  X('hang-power-clean', 'Hang Power Clean', 'olympic', [['barbell']]),
  X('clean-jerk', 'Clean & Jerk', 'olympic', [['barbell']]),
  X('power-snatch', 'Power Snatch', 'olympic', [['barbell']]),
  X('hang-power-snatch', 'Hang Power Snatch', 'olympic', [['barbell']]),
  X('db-hang-clean', 'Dumbbell Hang Power Clean', 'olympic', [['dumbbells']]),
  X('db-snatch', 'Dumbbell Snatch', 'olympic', [['dumbbells']]),
  X('kb-clean', 'Kettlebell Clean', 'olympic', [['kettlebell']]),
  X('kb-snatch', 'Kettlebell Snatch', 'olympic', [['kettlebell']]),
  X('box-jump', 'Box Jump (max effort)', 'olympic', [['box']], { bw: true }),
  X('broad-jump', 'Broad Jump', 'olympic', [[]], { bw: true }),
  // Cardio
  X('run', 'Run', 'cardio', [[]], { kind: 'cardio' }),
  X('treadmill', 'Treadmill', 'cardio', [['treadmill']], { kind: 'cardio' }),
  X('bike', 'Stationary Bike', 'cardio', [['bike']], { kind: 'cardio' }),
  X('row-erg', 'Rowing Machine', 'cardio', [['rower']], { kind: 'cardio' }),
  X('jump-rope', 'Jump Rope', 'cardio', [['jumprope']], { kind: 'cardio' }),
  X('hiit', 'HIIT Circuit (burpees, climbers, jacks)', 'cardio', [[]], { kind: 'cardio' }),
  X('walk', 'Brisk Walk', 'cardio', [[]], { kind: 'cardio' }),
  X('cycling', 'Outdoor Cycling', 'cardio', [[]], { kind: 'cardio' }),
  X('swim', 'Swim', 'cardio', [[]], { kind: 'cardio' }),
];

const BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export function getExercise(id, custom = []) {
  return BY_ID[id] || custom.find((c) => c.id === id) || null;
}

export function isAvailable(ex, have) {
  return ex.equip.some((set) => set.every((e) => have.has(e)));
}

export function alternativesFor(pattern, equipment, kind) {
  const have = new Set(equipment);
  return EXERCISES.filter((e) => e.pattern === pattern && isAvailable(e, have) && (!kind || kindGroup(e.kind) === kindGroup(kind)));
}
const kindGroup = (k) => (k === 'cardio' ? 'cardio' : 'lift');


// ---------- CrossFit-style plan generator ----------
// Every session: warm-up -> strength or Olympic lift -> 15-25 min metcon (AMRAP / EMOM / For Time)
// -> optional accessory/core work and cool-down when there is extra time.

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Main lift for each day. 'oly' lifts are programmed as an EMOM, 'heavy' lifts as sets x reps.
export const FOCUS = {
  squat: { label: 'Squat', type: 'heavy', options: ['back-squat', 'front-squat', 'db-front-squat', 'goblet-squat', 'leg-press', 'box-pistol', 'bw-squat'] },
  clean: { label: 'Olympic: clean', type: 'oly', options: ['power-clean', 'hang-power-clean', 'clean-jerk', 'db-hang-clean', 'kb-clean', 'box-jump', 'broad-jump'] },
  press: { label: 'Press', type: 'heavy', options: ['ohp', 'push-press', 'bench-press', 'db-ohp', 'db-push-press', 'kb-press', 'box-pike-pu', 'pike-pu', 'push-up'] },
  hinge: { label: 'Deadlift', type: 'heavy', options: ['deadlift', 'rdl', 'db-deadlift', 'kb-deadlift', 'db-rdl', 'sl-rdl'] },
  snatch: { label: 'Olympic: snatch', type: 'oly', options: ['power-snatch', 'hang-power-snatch', 'db-snatch', 'kb-snatch', 'box-jump', 'broad-jump'] },
  pull: { label: 'Pull', type: 'heavy', options: ['pull-up', 'chin-up', 'bb-row', 'db-row', 'inv-row', 'band-row', 'ytw'] },
};
const FOCUS_ORDER = ['squat', 'clean', 'press', 'hinge', 'snatch', 'pull'];

export function liftAlternatives(focus, equipment) {
  const have = new Set(equipment);
  return (FOCUS[focus]?.options || []).map((id) => BY_ID[id]).filter((e) => e && isAvailable(e, have));
}

// Metcon movements. reps = standard reps in a round, secs = rough seconds per rep (for timing),
// type: mono (cardio), gym (bodyweight), wl (loaded). load = [men, women] in lb.
const MV = (id, name, equip, reps, secs, type, extra = {}) => ({ id, name, equip, reps, secs, type, ...extra });
const MOVES = [
  MV('run', 'Run', [[]], 200, 0.3, 'mono', { unit: 'm', short: 'Run', hx: true }),
  MV('treadmill-run', 'Treadmill Run', [['treadmill']], 200, 0.3, 'mono', { unit: 'm', short: 'Run', hx: true }),
  MV('row', 'Row', [['rower']], 12, 4.5, 'mono', { unit: 'cal', fem: 10, hx: true }),
  MV('bike', 'Bike', [['bike']], 12, 4, 'mono', { unit: 'cal', fem: 9, hx: true }),
  MV('du', 'Double-Unders', [['jumprope']], 30, 1, 'mono', { note: 'or 2× singles', hx: true }),
  MV('box-jump', 'Box Jumps', [['box']], 10, 3, 'gym', { box: true, family: 'jump', hx: true }),
  MV('box-step', 'Alternating Box Step-Ups', [['box']], 16, 2.5, 'gym', { box: true, family: 'step', short: 'Step-Ups', hx: true }),
  MV('bbjo', 'Burpee Box Jump-Overs', [['box']], 8, 6, 'gym', { box: true, family: 'burpee', short: 'BBJOs', hx: true }),
  MV('db-box-step', 'DB Box Step-Overs', [['box', 'dumbbells']], 10, 4, 'wl', { box: true, family: 'step', load: [35, 25], perHand: true, short: 'DB Step-Overs', hx: true }),
  MV('burpee', 'Burpees', [[]], 10, 4, 'gym', { family: 'burpee', hx: true }),
  MV('air-squat', 'Air Squats', [[]], 20, 1.8, 'gym', { family: 'squat' }),
  MV('push-up', 'Push-Ups', [[]], 12, 2.2, 'gym'),
  MV('sit-up', 'Sit-Ups', [[]], 15, 2, 'gym'),
  MV('lunge', 'Walking Lunge Steps', [[]], 20, 2, 'gym', { family: 'step', short: 'Lunges', hx: true }),
  MV('jj', 'Jumping Jacks', [[]], 40, 0.8, 'mono', { filler: true }),
  MV('pull-up', 'Pull-Ups', [['pullup']], 8, 2.5, 'gym'),
  MV('t2b', 'Toes-to-Bar', [['pullup']], 10, 2.5, 'gym'),
  MV('kb-swing', 'Kettlebell Swings', [['kettlebell']], 15, 1.8, 'wl', { load: [53, 35], kb: true, short: 'KB Swings', hx: true }),
  MV('kb-goblet', 'KB Goblet Squats', [['kettlebell']], 12, 2.5, 'wl', { load: [53, 35], kb: true, family: 'squat', short: 'Goblet Squats' }),
  MV('db-snatch', 'Alternating DB Snatches', [['dumbbells']], 12, 2.5, 'wl', { load: [50, 35], short: 'DB Snatches' }),
  MV('db-thruster', 'DB Thrusters', [['dumbbells']], 10, 3, 'wl', { load: [35, 25], perHand: true, hx: true }),
  MV('devil-press', 'Devil Press', [['dumbbells']], 6, 6, 'wl', { load: [35, 25], perHand: true }),
  MV('db-hpc', 'DB Hang Power Cleans', [['dumbbells']], 12, 2.5, 'wl', { load: [35, 25], perHand: true, short: 'DB Cleans' }),
  MV('thruster', 'Thrusters', [['barbell']], 10, 3, 'wl', { load: [95, 65] }),
  MV('power-clean', 'Power Cleans', [['barbell']], 6, 4, 'wl', { load: [135, 95] }),
  MV('deadlift', 'Deadlifts', [['barbell']], 10, 2.5, 'wl', { load: [155, 105] }),
  MV('push-press', 'Push Press', [['barbell']], 10, 2.5, 'wl', { load: [95, 65] }),
  MV('hps', 'Hang Power Snatches', [['barbell']], 8, 3.5, 'wl', { load: [75, 55], short: 'Hang Snatches' }),
  MV('wall-ball', 'Wall Balls', [['medball']], 15, 2.5, 'wl', { load: [20, 14], ball: true, hx: true }),
  MV('mb-slam', 'Med Ball Slams', [['medball']], 12, 2, 'wl', { load: [20, 14], ball: true, short: 'Ball Slams' }),
];

function loadText(mv, units) {
  const parts = [];
  if (mv.load) {
    let [m, f] = mv.load;
    let u = 'lb';
    if (units === 'kg') {
      u = 'kg';
      if (mv.kb) [m, f] = [24, 16];
      else if (mv.ball) [m, f] = [9, 6];
      else [m, f] = [m, f].map((x) => Math.round((x * 0.4536) / 2.5) * 2.5);
    }
    parts.push(`${mv.perHand ? '2×' : ''}${m}/${f} ${u}`);
  }
  if (mv.box) parts.push(units === 'kg' ? '60/50 cm box' : '24/20 in box');
  if (mv.note) parts.push(mv.note);
  return parts.length ? ` (${parts.join(', ')})` : '';
}

function moveText(mv, reps, units) {
  const amount = mv.unit === 'cal' ? `${reps}${mv.fem ? '/' + Math.round((reps * mv.fem) / mv.reps) : ''} cal` : mv.unit === 'm' ? `${reps} m` : `${reps}`;
  return `${amount} ${mv.name}${loadText(mv, units)}`;
}

const hash = (str) => { let h = 5381; for (const c of str) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(36); };

// Pick a varied triplet: one cardio, one loaded, one bodyweight when possible.
function pickMoves(have, used, count = 3, prefer = false) {
  let avail = MOVES.filter((m) => isAvailable(m, have));
  // HYROX bias: stick to running/rowing, wall balls, lunges, burpees, carries-style moves when there are enough
  if (prefer) { const hx = avail.filter((m) => m.hx); if (new Set(hx.map((m) => m.type)).size >= Math.min(3, count)) avail = hx; }
  // Jumping jacks only when there's no other cardio option besides running
  if (avail.some((m) => m.type === 'mono' && !m.filler && m.id !== 'run')) avail = avail.filter((m) => !m.filler);
  const clash = (m) => chosen.some((c) => c === m || (m.family && c.family === m.family));
  const chosen = [];
  const least = (list) => {
    const min = Math.min(...list.map((m) => used[m.id] || 0));
    return pickRandom(list.filter((m) => (used[m.id] || 0) === min));
  };
  for (const type of shuffle(['mono', 'wl', 'gym']).slice(0, count)) {
    const list = avail.filter((m) => m.type === type && !clash(m));
    if (list.length) chosen.push(least(list));
  }
  while (chosen.length < count) {
    const list = avail.filter((m) => !clash(m));
    if (!list.length) break;
    chosen.push(least(list));
  }
  chosen.forEach((m) => (used[m.id] = (used[m.id] || 0) + 1));
  // cardio first reads best
  return chosen.sort((a, b) => (a.type === 'mono' ? -1 : b.type === 'mono' ? 1 : 0));
}

export function buildMetcon({ format, minutes, equipment, units = 'lb', used = {}, prefer = false }) {
  const have = new Set(equipment);
  const moves = pickMoves(have, used, format === 'EMOM' && minutes % 4 === 0 ? 4 : 3, prefer);
  const names = moves.map((m) => m.short || m.name).join(' / ');
  let title, lines, mins = minutes, repsPerRound = 0, stations = null;
  if (format === 'AMRAP') {
    title = `AMRAP ${mins}`;
    lines = moves.map((m) => moveText(m, m.reps, units));
    repsPerRound = moves.reduce((a, m) => a + (m.unit === 'm' ? 1 : m.reps), 0);
    lines.unshift(`As many rounds + reps as possible in ${mins} minutes of:`);
  } else if (format === 'EMOM') {
    const n = moves.length;
    mins = Math.max(n * 4, Math.round(mins / n) * n);
    title = `EMOM ${mins}`;
    stations = moves.map((m, i) => {
      let reps = Math.min(m.reps, Math.round(40 / m.secs));
      if (m.unit === 'm') reps = Math.max(100, Math.round(reps / 50) * 50);
      return `Min ${i + 1}: ${moveText(m, reps, units)}`;
    });
    lines = [`Every minute on the minute for ${mins} minutes (${mins / n} rounds), rotate through:`, ...stations];
  } else {
    const roundSecs = moves.reduce((a, m) => a + m.reps * m.secs + 10, 0);
    const rounds = clamp(Math.round((mins * 60 * 0.8) / roundSecs), 3, 10);
    title = `${rounds} Rounds For Time`;
    lines = [`${rounds} rounds for time (cap ${mins} min) of:`, ...moves.map((m) => moveText(m, m.reps, units))];
  }
  const name = `${title}: ${names}`;
  return { kind: 'metcon', block: 'metcon', exerciseId: 'metcon-' + hash(name + lines.join('|')), name, format, minutes: mins, lines, stations, repsPerRound };
}

const METCON_PREF = { strength: 15, muscle: 15, general: 20, fatloss: 22, endurance: 25 };
const FORMATS = ['AMRAP', 'EMOM', 'For Time'];

export function liftItem(ex, focus, goal, strMin, experience) {
  if (FOCUS[focus].type === 'oly') {
    const m = clamp(Math.round(strMin), 8, 16);
    const reps = goal === 'strength' ? '1-2' : goal === 'fatloss' || goal === 'endurance' ? '3' : '2';
    return {
      kind: ex.kind, block: 'strength', exerciseId: ex.id, pattern: ex.pattern, focus, emom: m, sets: m, reps, rest: 0, minutes: m,
      scheme: `EMOM ${m} min: ${reps} reps every minute`,
      note: 'Start light and build across the EMOM. Every rep should be fast and crisp, so stay at a weight you can move cleanly.',
    };
  }
  let sets = clamp(Math.floor(strMin / 2.5), 3, 6) - (experience === 'beginner' ? 1 : 0);
  sets = Math.max(3, sets);
  const reps = ex.bw ? (goal === 'strength' ? '3-5' : '5-8') : { strength: '3', muscle: '8', fatloss: '6', endurance: '10', general: '5' }[goal];
  const rest = goal === 'strength' ? 150 : goal === 'muscle' ? 90 : 120;
  return {
    kind: ex.kind, block: 'strength', exerciseId: ex.id, pattern: ex.pattern, focus, sets, reps, rest, minutes: strMin,
    scheme: `${sets}×${reps} · rest ${rest >= 120 ? `${rest / 60} min` : `${rest}s`}`,
    note: ex.bw ? 'Add weight (vest or dumbbell) or slow the tempo when the reps get easy.' : 'Do 2–3 warm-up sets, then work at a weight that leaves 1–2 good reps in reserve. Add a little weight when every set feels solid.',
  };
}

const WARM_MOBILITY = [
  ['10 air squats', []], ['5 inchworms with a push-up', []], ['10 glute bridges', []], ['3/side world’s greatest stretch', []],
  ['10 hip swings per leg', []], ['10 walking lunges', []], ['10 band pull-aparts', ['bands']], ['5 scap pull-ups', ['pullup']],
  ['10 box step-ups', ['box']], ['10 light KB deadlifts', ['kettlebell']], ['10 arm circles each way', []],
];

function warmupItem(minutes, lift, metcon, have) {
  const cardio = have.has('rower') ? 'Row 250 m easy' : have.has('bike') ? 'Bike 1 min easy' : have.has('jumprope') ? '1 min easy jump rope' : '200 m jog (or 1 min jumping jacks)';
  const mob = shuffle(WARM_MOBILITY.filter(([, eq]) => eq.every((e) => have.has(e)))).slice(0, 3).map(([t]) => t);
  return {
    kind: 'warmup', block: 'warmup', title: 'Warm-up', minutes,
    lines: [
      '2–3 easy rounds of:', `• ${cardio}`, ...mob.map((t) => `• ${t}`),
      `Then 3–4 build-up sets of ${lift.name}, light → working weight.`,
      `Finally, 1 slow practice round of the metcon movements.`,
    ],
  };
}

const ACCESSORY_PATTERNS = { squat: ['hpull', 'core'], clean: ['hpush', 'core'], press: ['hpull', 'core'], hinge: ['vpull', 'core'], snatch: ['lunge', 'core'], pull: ['hpush', 'core'] };

export function generatePlan(profile) {
  const goal = METCON_PREF[profile.goal] ? profile.goal : 'general';
  const days = clamp(Number(profile.days) || 3, 1, 6);
  const M = Math.max(30, Number(profile.minutes) || 45);
  const have = new Set(profile.equipment || []);
  const units = profile.units || 'lb';
  const used = {};

  const warm = M >= 50 ? 10 : M >= 40 ? 8 : 6;
  const cool = M >= 50 ? 5 : 0;
  let met = Math.min(clamp(METCON_PREF[goal], 15, 25), Math.max(15, M - warm - cool - 10));
  let str = clamp(M - warm - cool - met - 2, 10, 20);
  const leftover = M - warm - cool - met - str - 2;

  const sessions = [];
  for (let i = 0; i < days; i++) {
    const focus = FOCUS_ORDER[i % FOCUS_ORDER.length];
    const lift = liftAlternatives(focus, [...have])[0] || BY_ID['bw-squat'];
    const metcon = buildMetcon({ format: FORMATS[i % FORMATS.length], minutes: met, equipment: [...have], units, used, prefer: !!profile.hyroxBias });
    const items = [warmupItem(warm, lift, metcon, have), liftItem(lift, focus, goal, str, profile.experience), metcon];
    if (leftover >= 8) {
      const usedIds = new Set([lift.id]);
      const patterns = ACCESSORY_PATTERNS[focus].slice(leftover >= 16 ? 0 : 1);
      for (const p of patterns) {
        const opts = alternativesFor(p, [...have]).filter((e) => !usedIds.has(e.id));
        const ex = opts[i % Math.max(1, opts.length)];
        if (!ex) continue;
        usedIds.add(ex.id);
        items.push({ kind: ex.kind, block: 'accessory', exerciseId: ex.id, pattern: ex.pattern, sets: 3, reps: ex.kind === 'timed' ? '30-45s' : '10-15', rest: 60 });
      }
    }
    if (cool) items.push({ kind: 'note', block: 'cooldown', title: 'Cool-down', minutes: cool, lines: ['3 min easy walk, bike or row', 'Stretch hips, hamstrings and shoulders'] });
    sessions.push({ name: `Day ${i + 1}: ${FOCUS[focus].label}`, day: SCHEDULE[days][i], focus, items });
  }

  return {
    createdAt: Date.now(), style: 'crossfit', goal, days, minutes: M, equipment: [...have], units, experience: profile.experience,
    note: `Each session: warm-up → ${goal === 'strength' ? 'heavy' : 'strength'} or Olympic lift → ${met}-minute metcon. Weights are written as men's/women's standard (e.g. 53/35 lb). Scale loads, reps and box height so you can keep moving, and record your score to track progress.`,
    sessions,
  };
}

export const SCHEDULE = {
  1: ['Mon'], 2: ['Mon', 'Thu'], 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Fri'],
  5: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'], 6: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

export function estimateMinutes(item) {
  if (item.minutes) return item.minutes;
  if (item.kind === 'cardio') return 0;
  return (item.sets * (40 + (item.rest || 0))) / 60 + 1;
}

export const sessionMinutes = (s) => Math.round(s.items.reduce((a, it) => a + estimateMinutes(it), 0) + (s.items.some((it) => it.kind === 'warmup') ? 0 : 5));

// One-line summary used on the Train and Plan screens: [title, detail]
export function itemSummary(it, nameOf) {
  if (it.kind === 'warmup' || it.kind === 'note') return [it.title, `${it.minutes} min`];
  if (it.kind === 'metcon') return [it.name, `${it.minutes} min`];
  if (it.kind === 'cardio') return [nameOf(it.exerciseId), `${it.minutes} min`];
  return [nameOf(it.exerciseId), it.scheme || `${it.sets} × ${it.reps}`];
}
