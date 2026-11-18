// Exercise library and the rule-based workout plan generator.
// Everything here runs on-device; no network or AI service is needed.

export const EQUIPMENT = [
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'barbell', label: 'Barbell + plates' },
  { id: 'rack', label: 'Squat rack' },
  { id: 'bench', label: 'Bench' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'bands', label: 'Resistance bands' },
  { id: 'pullup', label: 'Pull-up bar' },
  { id: 'cable', label: 'Cable machine' },
  { id: 'machines', label: 'Gym machines' },
  { id: 'treadmill', label: 'Treadmill' },
  { id: 'bike', label: 'Exercise bike' },
  { id: 'rower', label: 'Rowing machine' },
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
  cardio: 'Cardio',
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
  X('goblet-squat', 'Goblet Squat', 'squat', [['dumbbells'], ['kettlebell']]),
  X('band-squat', 'Banded Squat', 'squat', [['bands']]),
  X('bw-squat', 'Bodyweight Squat', 'squat', [[]], { bw: true }),
  // Hinge
  X('deadlift', 'Deadlift', 'hinge', [['barbell']]),
  X('rdl', 'Romanian Deadlift', 'hinge', [['barbell']]),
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
  X('step-up', 'Step-Up', 'lunge', [['bench']], { bw: true }),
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
  X('ohp', 'Overhead Press', 'vpush', [['barbell']]),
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

// ---------- Plan generator ----------

const COMPOUND = new Set(['squat', 'hinge', 'lunge', 'hpush', 'vpush', 'hpull', 'vpull']);

const SCHEMES = {
  strength: { compound: { sets: 5, reps: '3-5', rest: 180 }, accessory: { sets: 3, reps: '8-10', rest: 90 }, timed: { sets: 3, reps: '30-45s', rest: 60 }, cardioShare: 0 },
  muscle: { compound: { sets: 4, reps: '6-10', rest: 120 }, accessory: { sets: 3, reps: '10-15', rest: 60 }, timed: { sets: 3, reps: '30-45s', rest: 45 }, cardioShare: 0 },
  fatloss: { compound: { sets: 3, reps: '10-12', rest: 60 }, accessory: { sets: 3, reps: '12-15', rest: 45 }, timed: { sets: 3, reps: '30-45s', rest: 30 }, cardioShare: 0.25, cardioMin: 10 },
  endurance: { compound: { sets: 3, reps: '15-20', rest: 45 }, accessory: { sets: 2, reps: '15-20', rest: 30 }, timed: { sets: 3, reps: '45-60s', rest: 30 }, cardioShare: 0.4, cardioMin: 15 },
  general: { compound: { sets: 3, reps: '8-12', rest: 90 }, accessory: { sets: 3, reps: '10-15', rest: 60 }, timed: { sets: 3, reps: '30-45s', rest: 45 }, cardioShare: 0.15, cardioMin: 10 },
};

const NOTES = {
  strength: 'Rest fully between heavy sets. When you complete every set at the top of the rep range, add 5 lb (2.5 kg) to upper-body lifts or 10 lb (5 kg) to lower-body lifts next time.',
  muscle: 'Take sets close to failure (1–2 reps left in the tank). When you hit the top of the rep range on all sets, increase the weight slightly.',
  fatloss: 'Keep rest short and the pace brisk. Pair training with a modest calorie deficit and daily walking for best results.',
  endurance: 'Keep cardio mostly at a conversational pace, and add 5–10% more time or distance each week.',
  general: 'Aim for steady progress: add a rep or a little weight each week, and keep 1–2 reps in reserve.',
};

const T = (name, slots) => ({ name, slots });
const FA = ['squat', 'hpush', 'hpull', 'hinge', 'vpush', 'vpull', 'lunge', 'core', 'delts', 'biceps', 'triceps', 'calves'];
const FB = ['hinge', 'vpush', 'vpull', 'lunge', 'hpush', 'hpull', 'squat', 'core', 'triceps', 'biceps', 'delts', 'calves'];
const FC = ['lunge', 'hpush', 'vpull', 'hinge', 'vpush', 'hpull', 'squat', 'core', 'delts', 'biceps', 'triceps'];
const UA = ['hpush', 'hpull', 'vpush', 'vpull', 'delts', 'biceps', 'triceps', 'core'];
const UB = ['vpush', 'vpull', 'hpush', 'hpull', 'triceps', 'biceps', 'delts', 'core'];
const LA = ['squat', 'hinge', 'lunge', 'calves', 'core', 'hinge'];
const LB = ['hinge', 'squat', 'lunge', 'core', 'calves', 'squat'];
const PUSH = ['hpush', 'vpush', 'hpush', 'delts', 'triceps', 'triceps', 'core'];
const PULL = ['vpull', 'hpull', 'vpull', 'delts', 'biceps', 'hpull', 'core'];
const LEGS = ['squat', 'hinge', 'lunge', 'calves', 'core', 'hinge'];
const CARDIO = { name: 'Cardio', cardio: true, slots: ['core'] };

function splitFor(goal, days) {
  if (goal === 'endurance') {
    const seq = [T('Full Body A', FA), CARDIO, T('Full Body B', FB), { ...CARDIO, name: 'Cardio B' }, T('Full Body C', FC), { ...CARDIO, name: 'Cardio C' }];
    if (days === 1) return [T('Full Body', FA)];
    if (days === 2) return [T('Full Body A', FA), T('Full Body B', FB)];
    return seq.slice(0, days);
  }
  switch (days) {
    case 1: return [T('Full Body', FA)];
    case 2: return [T('Full Body A', FA), T('Full Body B', FB)];
    case 3: return [T('Full Body A', FA), T('Full Body B', FB), T('Full Body C', FC)];
    case 4: return [T('Upper A', UA), T('Lower A', LA), T('Upper B', UB), T('Lower B', LB)];
    case 5: return [T('Upper', UA), T('Lower', LA), T('Push', PUSH), T('Pull', PULL), T('Legs', LEGS)];
    default: return [T('Push A', PUSH), T('Pull A', PULL), T('Legs A', LEGS), T('Push B', PUSH), T('Pull B', PULL), T('Legs B', LEGS)];
  }
}

const SCHEDULE = {
  1: ['Mon'], 2: ['Mon', 'Thu'], 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Fri'],
  5: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'], 6: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const FALLBACK = { vpull: 'hpull', hpull: 'vpull', delts: 'vpush', biceps: 'hpull', triceps: 'hpush', calves: 'lunge' };

export function estimateMinutes(item) {
  if (item.kind === 'cardio') return item.minutes || 0;
  return (item.sets * (40 + item.rest)) / 60 + 1;
}

export function generatePlan(profile) {
  const goal = SCHEMES[profile.goal] ? profile.goal : 'general';
  const scheme = SCHEMES[goal];
  const days = Math.min(6, Math.max(1, Number(profile.days) || 3));
  const minutes = Math.max(15, Number(profile.minutes) || 45);
  const have = new Set(profile.equipment || []);
  const circuit = minutes <= 20;
  const warmup = circuit ? 2 : 5;
  const budget = minutes - warmup;
  const expAdj = profile.experience === 'beginner' ? -1 : profile.experience === 'advanced' ? 1 : 0;
  const usage = {};

  const pick = (pattern, used, depth = 0) => {
    const cands = EXERCISES.filter((e) => e.pattern === pattern && isAvailable(e, have) && !used.has(e.id));
    if (!cands.length) return depth === 0 && FALLBACK[pattern] ? pick(FALLBACK[pattern], used, 1) : null;
    const n = usage[pattern] || 0;
    usage[pattern] = n + 1;
    const pool = goal === 'strength' && COMPOUND.has(pattern) ? cands.slice(0, 2) : cands.slice(0, 3);
    return pool[n % pool.length];
  };

  const makeItem = (ex, pattern) => {
    const base = ex.kind === 'timed' ? scheme.timed : COMPOUND.has(pattern) ? scheme.compound : scheme.accessory;
    let sets = base.sets + (COMPOUND.has(pattern) || expAdj < 0 ? expAdj : 0);
    sets = Math.max(2, sets);
    return { exerciseId: ex.id, pattern: ex.pattern, kind: ex.kind, sets, reps: base.reps, rest: circuit ? 20 : base.rest };
  };

  const cardioPick = (used) => pick('cardio', used);

  const planDays = splitFor(goal, days).map((tpl, i) => {
    const used = new Set();
    const items = [];
    if (tpl.cardio) {
      const main = cardioPick(used);
      const coreTime = budget >= 25 ? 6 : 0;
      if (main) { used.add(main.id); items.push({ exerciseId: main.id, pattern: 'cardio', kind: 'cardio', minutes: Math.max(10, round5(budget - coreTime)) }); }
      if (coreTime) {
        const core = pick('core', used);
        if (core) items.push({ ...makeItem(core, 'core'), sets: 2 });
      }
      return { name: tpl.name, day: SCHEDULE[days][i], focus: 'Cardio', items, note: 'Keep most of this session at a pace where you could still hold a conversation.' };
    }

    let cardioMin = 0;
    if (scheme.cardioShare && (goal !== 'general' || minutes >= 40)) {
      cardioMin = Math.min(Math.round(budget * 0.5), Math.max(scheme.cardioMin, round5(budget * scheme.cardioShare)));
    }
    let remaining = budget - cardioMin;
    for (const pattern of tpl.slots) {
      const ex = pick(pattern, used);
      if (!ex) continue;
      const item = makeItem(ex, pattern);
      let cost = estimateMinutes(item);
      while (cost > remaining && item.sets > 2 && items.length < 3) { item.sets -= 1; cost = estimateMinutes(item); }
      if (cost > remaining) {
        if (items.length === 0) { item.sets = 2; items.push(item); used.add(ex.id); }
        break;
      }
      items.push(item);
      used.add(ex.id);
      remaining -= cost;
    }
    if (cardioMin) {
      const c = cardioPick(used);
      if (c) items.push({ exerciseId: c.id, pattern: 'cardio', kind: 'cardio', minutes: cardioMin });
    }
    const note = circuit ? 'Circuit: do one set of each exercise back-to-back, resting about 20 seconds between moves, then repeat.' : '';
    return { name: tpl.name, day: SCHEDULE[days][i], items, note };
  });

  return {
    createdAt: Date.now(),
    goal,
    days,
    minutes,
    equipment: [...have],
    experience: profile.experience,
    note: NOTES[goal],
    sessions: planDays,
  };
}

function round5(n) { return Math.max(5, Math.round(n / 5) * 5); }
