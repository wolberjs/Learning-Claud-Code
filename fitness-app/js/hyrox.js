// HYROX race prep. As race day approaches the weekly plan shifts through phases:
//   Base (13+ weeks out)  → CrossFit plan with HYROX-style metcons + one short running/station session
//   Build (7–12 weeks)    → about half the week is compromised running (run → station) and station strength
//   Peak (3–6 weeks)      → HYROX simulations, intervals at race distances, strength maintenance
//   Taper (2 weeks out)   → less volume, short race-pace openers
//   Race week             → openers, easy aerobic, shakeout
// Every station is written for the equipment you own, with the closest substitute when you don't
// have the real thing (no sled → heavy box step-ups / rows, no SkiErg → row, swings or burpees, etc.).
import { generatePlan, liftAlternatives, liftItem, buildMetcon, FOCUS, SCHEDULE } from './data.js';
import { daysBetween, addDays, todayStr, weekStart } from './util.js';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const rnd = (n, step = 5) => Math.max(step, Math.round(n / step) * step);
const wt = (u, kg, lb) => (u === 'kg' ? `${kg} kg` : `${lb} lb`);

// ---------- Phases ----------

export const PHASES = {
  base: { label: 'Base', icon: '🧱', desc: 'Build strength and engine with CrossFit sessions, plus one short HYROX-style run/station workout each week.' },
  build: { label: 'Build', icon: '📈', desc: 'About half the week becomes HYROX work: compromised running (run straight into a station) and station strength.' },
  peak: { label: 'Peak', icon: '🔥', desc: 'Race-specific: HYROX simulations, 1 km runs into stations at race volume, and strength maintenance.' },
  taper: { label: 'Taper', icon: '🪶', desc: 'Volume drops so you arrive fresh. Short, sharp race-pace openers and light strength.' },
  'race-week': { label: 'Race week', icon: '🏁', desc: 'Stay loose: openers early in the week, easy aerobic work, and a short shakeout the day before.' },
};

export function raceInfo(event, today = todayStr()) {
  if (!event?.date) return null;
  const days = daysBetween(today, event.date);
  if (days < 0) return null;
  const weeks = Math.ceil(days / 7);
  const phase = days <= 7 ? 'race-week' : weeks <= 2 ? 'taper' : weeks <= 6 ? 'peak' : weeks <= 12 ? 'build' : 'base';
  return { days, weeks, phase };
}

// Date ranges for each phase, for the timeline on Edit plan
export function phaseTimeline(date) {
  const at = (w) => addDays(date, -7 * w);
  return [
    { phase: 'base', from: null, to: addDays(at(12), -1) },
    { phase: 'build', from: at(12), to: addDays(at(6), -1) },
    { phase: 'peak', from: at(6), to: addDays(at(2), -1) },
    { phase: 'taper', from: at(2), to: addDays(at(1), -1) },
    { phase: 'race-week', from: at(1), to: date },
  ];
}

export const racePrepOn = (state) => !!state.settings.event?.date && (state.profile.racePrep ?? /hyrox/i.test(state.settings.event.name || ''));

// Phase for a whole Sunday-to-Saturday week, measured from its Sunday so it doesn't change mid-week
export function weekRaceInfo(state, ws) {
  return racePrepOn(state) ? raceInfo(state.settings.event, ws) : null;
}

// Changes every week during race prep, so the plan refreshes as the race gets closer
export function planKey(state, ws = weekStart(todayStr())) {
  const r = weekRaceInfo(state, ws);
  return r ? `${r.phase}-${r.weeks}` : null;
}

// Build the plan for the week starting ws (a Sunday); defaults to this week
export function buildPlan(state, ws = weekStart(todayStr())) {
  const profile = { ...state.profile, units: state.settings.units };
  const r = weekRaceInfo(state, ws);
  if (!r) return { ...generatePlan(profile), raceKey: null };
  return racePlan(profile, r, state.settings.event);
}

// ---------- Stations, written for your equipment ----------
// f = fraction of race volume. Each returns the text for one station effort.

export const STATIONS = {
  ski: { name: 'SkiErg', est: 4.5, line: (f, h) =>
    h.has('skierg') ? `${rnd(1000 * f, 50)} m SkiErg`
    : h.has('rower') ? `${rnd(1000 * f, 50)} m Row (SkiErg sub)`
    : h.has('bands') ? `${rnd(60 * f)} Banded Ski Pulls (SkiErg sub)`
    : h.has('kettlebell') ? `${rnd(50 * f)} KB Swings (SkiErg sub)`
    : h.has('dumbbells') ? `${rnd(50 * f)} DB Swings (SkiErg sub)`
    : `${rnd(30 * f)} Burpees (SkiErg sub)` },
  push: { name: 'Sled Push', est: 3, line: (f, h, u) =>
    h.has('sled') ? `${rnd(50 * f, 5)} m Sled Push (${wt(u, '152/102', '335/225')} incl. sled)`
    : h.has('treadmill') ? `${rnd(50 * f, 5)} m Treadmill Push, motor off (sled sub)`
    : h.has('box') && h.has('dumbbells') ? `${rnd(30 * f, 2)} Heavy DB Box Step-Ups (sled push sub)`
    : h.has('box') ? `${rnd(40 * f, 2)} Fast Box Step-Ups (sled push sub)`
    : `${Math.max(2, Math.round(6 * f))} × 20 s Wall-Drive Sprints (sled push sub)` },
  pull: { name: 'Sled Pull', est: 4, line: (f, h, u) =>
    h.has('sled') ? `${rnd(50 * f, 5)} m Sled Pull (${wt(u, '103/78', '227/172')} incl. sled)`
    : h.has('barbell') ? `${rnd(30 * f)} Barbell Rows (sled pull sub)`
    : h.has('dumbbells') ? `${rnd(30 * f)} DB Bent-Over Rows (sled pull sub)`
    : h.has('kettlebell') ? `${rnd(30 * f)} KB Rows (sled pull sub)`
    : h.has('bands') ? `${rnd(40 * f)} Banded Rows (sled pull sub)`
    : h.has('pullup') ? `${rnd(15 * f)} Pull-Ups (sled pull sub)`
    : `${rnd(20 * f)} Prone Y-T-W Raises (sled pull sub)` },
  bbj: { name: 'Burpee Broad Jumps', est: 4, line: (f) => `${rnd(80 * f, 5)} m Burpee Broad Jumps` },
  row: { name: 'Row', est: 4.5, line: (f, h) =>
    h.has('rower') ? `${rnd(1000 * f, 50)} m Row`
    : h.has('skierg') ? `${rnd(1000 * f, 50)} m SkiErg (row sub)`
    : h.has('bike') ? `${rnd(55 * f)} cal Bike (row sub)`
    : h.has('jumprope') ? `${rnd(300 * f, 10)} Jump Rope Skips (row sub)`
    : `${rnd(800 * f, 50)} m Run (row sub)` },
  farmers: { name: 'Farmers Carry', est: 2, line: (f, h, u) =>
    h.has('dumbbells') ? `${rnd(200 * f, 10)} m DB Farmers Carry (${wt(u, '2×24/2×16', '2×53/2×35')})`
    : h.has('kettlebell') ? `${rnd(200 * f, 10)} m KB Farmers Carry (heaviest bells)`
    : `${rnd(200 * f, 10)} m Carry (loaded backpack or water jugs)` },
  lunges: { name: 'Sandbag Lunges', est: 4, line: (f, h, u) =>
    h.has('sandbag') ? `${rnd(100 * f, 5)} m Sandbag Lunges (${wt(u, '20/10', '44/22')})`
    : h.has('dumbbells') ? `${rnd(100 * f, 5)} m DB Front-Rack Walking Lunges (${wt(u, '2×10/2×5', '2×20/2×10')})`
    : h.has('kettlebell') ? `${rnd(100 * f, 5)} m KB Goblet Walking Lunges`
    : `${rnd(100 * f, 5)} m Walking Lunges (loaded backpack)` },
  wb: { name: 'Wall Balls', est: 5, line: (f, h, u) =>
    h.has('medball') ? `${rnd(100 * f)} Wall Balls (${wt(u, '6/4', '14/9')})`
    : h.has('dumbbells') ? `${rnd(100 * f)} DB Thrusters (wall ball sub, ${wt(u, '2×7.5/2×5', '2×15/2×10')})`
    : h.has('kettlebell') ? `${rnd(100 * f)} KB Thrusters (wall ball sub)`
    : `${rnd(100 * f)} Squat + Overhead Reach, jump at the top (wall ball sub)` },
};
export const ORDER = ['ski', 'push', 'pull', 'bbj', 'row', 'farmers', 'lunges', 'wb'];

// Which stations are substituted for this equipment, for the plan summary
export function substitutions(equipment, units) {
  const h = new Set(equipment);
  return ORDER.map((k) => ({ name: STATIONS[k].name, line: STATIONS[k].line(1, h, units) })).filter((x) => /sub\b|sub\)|sub,/.test(x.line) || /backpack|water jugs|heaviest/.test(x.line));
}

// ---------- Session building blocks ----------

const warmup = (h, minutes = 8) => ({
  kind: 'warmup', block: 'warmup', title: 'Warm-up', minutes,
  lines: ['Easy, building pace:', `• ${h.has('rower') ? '4 min easy row' : h.has('bike') ? '4 min easy bike' : '5 min easy jog'}`,
    '• 10 leg swings per leg, 10 walking lunges', '• 10 air squats, 5 inchworms with a push-up', '• 3 × 100 m strides, building to race pace'],
});

// Compromised running: run, then straight into a station, repeated
function intervals(phase, budget, offset, h, u) {
  const runM = phase === 'base' ? 500 : phase === 'build' ? 800 : 1000;
  const f = phase === 'base' ? 0.25 : phase === 'build' ? 0.35 : 0.5;
  const runMin = (runM / 1000) * 5.5;
  const avgStation = ORDER.reduce((a, k) => a + STATIONS[k].est, 0) / ORDER.length;
  const rounds = clamp(Math.floor(budget / (runMin + avgStation * f + 0.5)), 3, phase === 'base' ? 6 : 8);
  const keys = Array.from({ length: rounds }, (_, k) => ORDER[(offset + k) % ORDER.length]);
  return {
    kind: 'metcon', block: 'metcon', format: 'For Time', minutes: budget, stations: null, repsPerRound: 0,
    exerciseId: `hx-int-${phase}-${offset % 8}-${rounds}`,
    name: `HYROX Intervals: ${rounds} × ${runM} m + station`,
    lines: [`${rounds} rounds for time (cap ${budget} min). Run, then go straight into the station:`,
      ...keys.map((k, r) => `R${r + 1}: ${runM} m Run → ${STATIONS[k].line(f, h, u)}`)],
  };
}

function simulation(kind, h, u) {
  const keys = kind === 'full' ? ORDER : kind === 'half-a' ? ORDER.slice(0, 4) : ORDER.slice(4);
  const cap = kind === 'full' ? 120 : 55;
  return {
    kind: 'metcon', block: 'metcon', format: 'For Time', minutes: cap, stations: null, repsPerRound: 0,
    exerciseId: `hx-sim-${kind}`,
    name: kind === 'full' ? 'HYROX Simulation: all 8 stations' : `HYROX Half Sim: ${keys.map((k) => STATIONS[k].name).join(' / ')}`,
    lines: [`For time at goal race pace (cap ${cap} min). 1 km run before each station:`,
      ...keys.map((k, r) => `R${r + 1}: 1 km Run → ${STATIONS[k].line(1, h, u)}`)],
  };
}

function stationEmom(minutes, offset, h, u) {
  const keys = Array.from({ length: 4 }, (_, k) => ORDER[(offset + k * 2) % ORDER.length]);
  const mins = Math.max(8, Math.round(minutes / 4) * 4);
  const stations = keys.map((k, i) => `Min ${i + 1}: ${STATIONS[k].line(0.15, h, u)}`);
  return {
    kind: 'metcon', block: 'metcon', format: 'EMOM', minutes: mins, repsPerRound: 0, stations,
    exerciseId: `hx-emom-${keys.join('-')}-${mins}`,
    name: `EMOM ${mins}: ${keys.map((k) => STATIONS[k].name).join(' / ')}`,
    lines: [`Every minute on the minute for ${mins} minutes (${mins / 4} rounds), rotate through:`, ...stations],
  };
}

function openers(h, u) {
  const keys = ['wb', 'lunges', 'ski', 'bbj'];
  return {
    kind: 'metcon', block: 'metcon', format: 'For Time', minutes: 25, stations: null, repsPerRound: 0,
    exerciseId: 'hx-openers',
    name: 'Race-Pace Openers: 4 × 400 m + quarter stations',
    lines: ['4 rounds, resting 90 s between rounds. Smooth and fast, not all-out:',
      ...keys.map((k, r) => `R${r + 1}: 400 m Run at race pace → ${STATIONS[k].line(0.25, h, u)}`)],
  };
}

function strength(focus, h, profile, minutes, light) {
  const lift = liftAlternatives(focus, [...h])[0];
  if (!lift) return null;
  const item = liftItem(lift, focus, 'general', minutes, profile.experience);
  if (light) Object.assign(item, { sets: 3, reps: '3', emom: undefined, rest: 120, minutes: 10, scheme: '3×3 · moderate weight, crisp and fast', note: 'Stay well short of your max. The goal is to feel sharp, not tired.' });
  return item;
}

const STR_FOCUS = ['squat', 'hinge', 'pull'];

// ---------- Weekly structure per phase ----------

const MIX = {
  base: [['cf'], ['cf', 'int'], ['cf', 'int', 'cf'], ['cf', 'int', 'cf', 'cf'], ['cf', 'int', 'cf', 'str', 'cf'], ['cf', 'int', 'cf', 'str', 'cf', 'cf']],
  build: [['int'], ['cf', 'int'], ['cf', 'int', 'str'], ['cf', 'int', 'cf', 'str'], ['cf', 'int', 'cf', 'str', 'int'], ['cf', 'int', 'cf', 'str', 'int', 'cf']],
  peak: [['sim'], ['str', 'sim'], ['int', 'str', 'sim'], ['int', 'cf', 'str', 'sim'], ['int', 'cf', 'str', 'int', 'sim'], ['int', 'cf', 'str', 'int', 'cf', 'sim']],
  taper: [['open'], ['strl', 'open'], ['open', 'strl', 'cfl'], ['open', 'strl', 'cfl', 'easy']],
  'race-week': [['shake'], ['open', 'shake'], ['open', 'easy', 'shake']],
};
const RACE_WEEK_DAYS = { open: 'Tue', easy: 'Wed', shake: 'Day before' };

function racePlan(profile, r, event) {
  const h = new Set(profile.equipment || []);
  const u = profile.units;
  const M = Math.max(30, Number(profile.minutes) || 45);
  const mixes = MIX[r.phase];
  const days = clamp(Number(profile.days) || 3, 1, 6);
  const mix = mixes[Math.min(days, mixes.length) - 1];
  // CrossFit sessions come from the normal generator, with HYROX-style metcons
  const cf = generatePlan({ ...profile, days: Math.max(1, mix.filter((m) => m === 'cf' || m === 'cfl').length), hyroxBias: true }).sessions;
  let cfIdx = 0, strIdx = 0, intIdx = r.weeks * 3; // rotate stations week to week
  const budget = M - 10;
  const fullSimWeek = r.phase === 'peak' && r.weeks === 4 && M >= 75;
  let simIdx = r.weeks;

  const sessions = mix.map((type, i) => {
    let name, items;
    if (type === 'cf' || type === 'cfl') {
      const s = cf[cfIdx++ % cf.length];
      name = s.name.replace(/^Day \d+: /, '');
      items = s.items.map((it) => ({ ...it }));
      if (type === 'cfl') {
        const lift = items.find((it) => it.block === 'strength');
        if (lift) Object.assign(lift, { sets: 3, reps: '3', emom: undefined, rest: 120, minutes: 10, scheme: '3×3 · moderate weight', note: 'Light and crisp. You are tapering.' });
        const mi = items.findIndex((it) => it.kind === 'metcon');
        if (mi >= 0) items[mi] = buildMetcon({ format: 'AMRAP', minutes: 12, equipment: [...h], units: u, prefer: true });
        items = items.filter((it) => it.block !== 'accessory');
        name += ' (light)';
      }
    } else if (type === 'int') {
      name = 'HYROX Intervals';
      items = [warmup(h), intervals(r.phase, budget, intIdx, h, u)];
      intIdx += 3;
    } else if (type === 'str' || type === 'strl') {
      const focus = STR_FOCUS[strIdx++ % STR_FOCUS.length];
      const light = type === 'strl';
      const lift = strength(focus, h, profile, light ? 10 : 15, light);
      name = `HYROX Strength: ${FOCUS[focus].label}${light ? ' (light)' : ''}`;
      const left = light ? 12 : Math.max(8, budget - (lift?.minutes || 0) - 2);
      items = [warmup(h), ...(lift ? [lift] : []), stationEmom(Math.min(16, left), strIdx + r.weeks, h, u)];
    } else if (type === 'sim') {
      const kind = fullSimWeek ? 'full' : simIdx++ % 2 ? 'half-b' : 'half-a';
      name = kind === 'full' ? 'HYROX Simulation' : 'HYROX Half Simulation';
      items = [warmup(h, 10), simulation(kind, h, u)];
    } else if (type === 'open') {
      name = 'Race-Pace Openers';
      items = [warmup(h), openers(h, u)];
    } else if (type === 'easy') {
      name = 'Easy Aerobic';
      items = [{ kind: 'cardio', block: 'cardio', exerciseId: h.has('rower') ? 'row-erg' : 'run', minutes: 30 },
        { kind: 'note', block: 'cooldown', title: 'Keep it easy', minutes: 5, lines: ['Conversational pace the whole time', 'Finish with 5 min of hip and calf mobility'] }];
    } else {
      name = 'Shakeout';
      items = [{ kind: 'cardio', block: 'cardio', exerciseId: 'run', minutes: 15 },
        { kind: 'note', block: 'cooldown', title: 'Strides & mobility', minutes: 10, lines: ['4 × 20 s strides at race pace, full rest between', 'Light mobility, then rest. Lay out your race kit tonight!'] }];
    }
    const day = r.phase === 'race-week' ? RACE_WEEK_DAYS[type] : SCHEDULE[mix.length]?.[i];
    return { name: `Day ${i + 1}: ${name}`, day, items };
  });

  const ph = PHASES[r.phase];
  return {
    createdAt: Date.now(), style: 'crossfit', goal: profile.goal, days: mix.length, minutes: M, equipment: [...h], units: u, experience: profile.experience,
    raceKey: `${r.phase}-${r.weeks}`,
    race: { name: event.name, date: event.date, phase: r.phase, weeks: r.weeks },
    note: `${ph.icon} ${ph.label} phase, ${r.weeks} week${r.weeks === 1 ? '' : 's'} to ${event.name}. ${ph.desc} The plan refreshes itself each week as the race gets closer.`,
    subs: substitutions([...h], u),
    sessions,
  };
}
