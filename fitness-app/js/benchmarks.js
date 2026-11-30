// Classic CrossFit benchmark workouts, plus helpers to find your best scores.
import { state } from './store.js';
import { sortedWorkouts } from './workouts.js';

const kg = (lb) => Math.round((lb * 0.4536) / 2.5) * 2.5;
const L = (u, m, f) => (u === 'kg' ? `${kg(m)}/${kg(f)} kg` : `${m}/${f} lb`);
const KB = (u) => (u === 'kg' ? '24/16 kg' : '53/35 lb');
const BALL = (u) => (u === 'kg' ? '9/6 kg' : '20/14 lb');
const BOX = (u) => (u === 'kg' ? '60/50 cm' : '24/20 in');

const B = (id, name, format, minutes, equip, lines, scaled, extra = {}) => ({ id: 'bm-' + id, name, format, minutes, equip, lines, scaled, ...extra });

export const BENCHMARKS = [
  B('fran', 'Fran', 'For Time', 10, ['barbell', 'pullup'],
    (u) => ['21-15-9 reps for time of:', `Thrusters (${L(u, 95, 65)})`, 'Pull-Ups'],
    (u) => `${L(u, 65, 45)} thrusters; banded or jumping pull-ups`),
  B('grace', 'Grace', 'For Time', 10, ['barbell'],
    (u) => ['30 reps for time of:', `Clean & Jerks (${L(u, 135, 95)})`],
    (u) => `${L(u, 95, 65)}`),
  B('isabel', 'Isabel', 'For Time', 10, ['barbell'],
    (u) => ['30 reps for time of:', `Snatches (${L(u, 135, 95)})`],
    (u) => `${L(u, 75, 55)} power snatches`),
  B('diane', 'Diane', 'For Time', 12, ['barbell'],
    (u) => ['21-15-9 reps for time of:', `Deadlifts (${L(u, 225, 155)})`, 'Handstand Push-Ups'],
    (u) => `${L(u, 155, 105)} deadlifts; pike or box pike push-ups`),
  B('helen', 'Helen', 'For Time', 15, ['kettlebell', 'pullup'],
    (u) => ['3 rounds for time of:', '400 m Run', `21 Kettlebell Swings (${KB(u)})`, '12 Pull-Ups'],
    () => 'lighter kettlebell; banded pull-ups or ring rows'),
  B('cindy', 'Cindy', 'AMRAP', 20, ['pullup'],
    () => ['As many rounds as possible in 20 minutes of:', '5 Pull-Ups', '10 Push-Ups', '15 Air Squats'],
    () => 'banded or jumping pull-ups; push-ups from the knees or a box', { repsPerRound: 30 }),
  B('mary', 'Mary', 'AMRAP', 20, ['pullup'],
    () => ['As many rounds as possible in 20 minutes of:', '5 Handstand Push-Ups', '10 Alternating Pistols', '15 Pull-Ups'],
    () => 'pike push-ups; box pistols; banded pull-ups', { repsPerRound: 30 }),
  B('annie', 'Annie', 'For Time', 12, ['jumprope'],
    () => ['50-40-30-20-10 reps for time of:', 'Double-Unders', 'Sit-Ups'],
    () => '2× single-unders instead of double-unders'),
  B('karen', 'Karen', 'For Time', 15, ['medball'],
    (u) => ['For time:', `150 Wall Balls (${BALL(u)})`],
    () => 'lighter ball or lower target; 100 reps'),
  B('jackie', 'Jackie', 'For Time', 15, ['rower', 'barbell', 'pullup'],
    (u) => ['For time:', '1,000 m Row', `50 Thrusters (${L(u, 45, 35)})`, '30 Pull-Ups'],
    () => 'empty bar or dumbbells; banded pull-ups'),
  B('nancy', 'Nancy', 'For Time', 20, ['barbell'],
    (u) => ['5 rounds for time of:', '400 m Run', `15 Overhead Squats (${L(u, 95, 65)})`],
    () => 'PVC pipe or empty bar; front squats if overhead mobility is limited'),
  B('kelly', 'Kelly', 'For Time', 40, ['box', 'medball'],
    (u) => ['5 rounds for time of:', '400 m Run', `30 Box Jumps (${BOX(u)})`, `30 Wall Balls (${BALL(u)})`],
    () => 'box step-ups; lighter ball; 3 rounds'),
  B('chelsea', 'Chelsea', 'EMOM', 30, ['pullup'],
    () => ['Every minute on the minute for 30 minutes:', '5 Pull-Ups', '10 Push-Ups', '15 Air Squats'],
    () => 'banded pull-ups; knee push-ups. Score = rounds completed before you miss a minute',
    { stations: ['5 pull-ups · 10 push-ups · 15 air squats'] }),
  B('murph', 'Murph', 'For Time', 60, ['pullup'],
    () => ['For time (20/14 lb vest optional):', '1 mile Run', '100 Pull-Ups', '200 Push-Ups', '300 Air Squats', '1 mile Run'],
    () => 'skip the vest; split the middle into 20 rounds of 5 pull-ups, 10 push-ups, 15 squats'),
];

export const getBenchmark = (id) => BENCHMARKS.find((b) => b.id === id);

export const hasGear = (b, equipment) => b.equip.every((e) => equipment.includes(e));

// Turn a benchmark into a metcon item for startWorkout()
export function benchmarkItem(b, units = state.settings.units) {
  return {
    kind: 'metcon', block: 'metcon', exerciseId: b.id, name: b.name, format: b.format, minutes: b.minutes,
    lines: [...b.lines(units), `Scaled: ${b.scaled(units)}`], stations: b.stations || null, repsPerRound: b.repsPerRound || 0,
  };
}

const scoreValue = (format, x, repsPerRound) => {
  if (format === 'For Time') { const t = (x.min || 0) * 60 + (x.secs || 0); return t ? -t : null; } // higher is better
  if (x.rounds == null) return null;
  return x.rounds + (x.reps || 0) / (repsPerRound || 100);
};

// All logged attempts of a benchmark (or any repeated metcon), with best Rx and Scaled results.
export function attempts(id) {
  const list = [];
  for (const w of sortedWorkouts()) {
    for (const e of w.exercises) {
      if (e.exerciseId !== id || !e.sets[0]) continue;
      const v = scoreValue(e.format, e.sets[0], e.repsPerRound);
      if (v != null) list.push({ date: w.date, ex: e, set: e.sets[0], value: v, rx: e.sets[0].rx === true });
    }
  }
  const best = (rx) => list.filter((a) => a.rx === rx).sort((a, b) => b.value - a.value)[0] || null;
  return { list, bestRx: best(true), bestScaled: best(false), last: list[0] || null };
}

export const GENERIC_WARMUP = {
  kind: 'warmup', block: 'warmup', title: 'Warm-up', minutes: 10,
  lines: ['2–3 easy rounds of:', '• 2 min easy cardio', '• 10 air squats', '• 5 inchworms with a push-up', '• 10 arm circles each way',
    'Then practice each movement, building to your working weight.'],
};
