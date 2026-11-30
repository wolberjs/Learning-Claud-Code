// Helpers for reading logged workouts and computing progress metrics.
import { state } from './store.js';
import { getExercise } from './data.js';
import { round, fmtSecs } from './util.js';

export const exInfo = (id) => getExercise(id, state.customExercises);
export const exName = (id, fallback) => exInfo(id)?.name || fallback || 'Exercise';
export const wUnit = () => state.settings.units;
export const dUnit = () => (state.settings.units === 'kg' ? 'km' : 'mi');

export function sortedWorkouts() {
  return [...state.workouts].sort((a, b) => b.date.localeCompare(a.date) || (b.startedAt || 0) - (a.startedAt || 0));
}

export function lastPerformance(exerciseId, excludeId) {
  for (const w of sortedWorkouts()) {
    if (w.id === excludeId) continue;
    const e = w.exercises.find((x) => x.exerciseId === exerciseId);
    if (e && e.sets.length) return { date: w.date, sets: e.sets, note: e.note || '' };
  }
  return null;
}

// Epley estimated one-rep max
export const e1rm = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + r / 30));

export function sessionMetrics(ex) {
  const s = ex.sets;
  if (ex.kind === 'metcon') {
    const x = s[0] || {};
    const time = (x.min || 0) * 60 + (x.secs || 0);
    return {
      score: x.rounds != null ? round(x.rounds + (x.reps || 0) / (ex.repsPerRound || 100), 2) : null,
      time: time || null,
      rounds: x.rounds ?? null,
    };
  }
  if (ex.kind === 'cardio') {
    const minutes = s.reduce((a, x) => a + (x.min || 0), 0);
    const distance = s.reduce((a, x) => a + (x.dist || 0), 0);
    return { minutes, distance, pace: minutes && distance ? minutes / distance : null };
  }
  if (ex.kind === 'timed') {
    return {
      maxSecs: Math.max(0, ...s.map((x) => x.secs || 0)),
      totalSecs: s.reduce((a, x) => a + (x.secs || 0), 0),
      topWeight: Math.max(0, ...s.map((x) => x.weight || 0)),
    };
  }
  return {
    topWeight: Math.max(0, ...s.map((x) => x.weight || 0)),
    e1rm: round(Math.max(0, ...s.map((x) => e1rm(x.weight, x.reps))), 1),
    volume: s.reduce((a, x) => a + (x.weight || 0) * (x.reps || 0), 0),
    maxReps: Math.max(0, ...s.map((x) => x.reps || 0)),
    totalReps: s.reduce((a, x) => a + (x.reps || 0), 0),
  };
}

const tag = (x) => (x.rx === true ? ' Rx' : x.rx === false ? ' Scaled' : '');
const effort = (x) => (x.rpe ? ` @${x.rpe}` : '');

export function setText(ex, x) {
  if (ex.kind === 'metcon') {
    if (ex.format === 'AMRAP') return `${x.rounds ?? 0} rounds + ${x.reps ?? 0} reps${tag(x)}`;
    if (ex.format === 'For Time') return fmtSecs((x.min || 0) * 60 + (x.secs || 0)) + tag(x);
    return `${x.rounds ?? 0} rounds${tag(x)}`;
  }
  return baseSetText(ex, x) + effort(x);
}

function baseSetText(ex, x) {
  if (ex.kind === 'cardio') {
    const parts = [];
    if (x.min) parts.push(`${x.min} min`);
    if (x.dist) parts.push(`${x.dist} ${dUnit()}`);
    return parts.join(' · ') || '—';
  }
  if (ex.kind === 'timed') return `${x.secs || 0}s${x.weight ? ` @ ${x.weight}` : ''}`;
  if (x.weight) return `${x.weight}×${x.reps ?? 0}`;
  return `${x.reps ?? 0} reps`;
}

// Tested 1-rep max if you've entered one, otherwise an estimate from your logged sets.
export function liftMax(exerciseId) {
  const tested = state.maxes?.[exerciseId] || null;
  let est = 0, heaviest = 0;
  for (const w of state.workouts) {
    for (const e of w.exercises) {
      if (e.exerciseId !== exerciseId || e.kind !== 'strength') continue;
      for (const x of e.sets) {
        est = Math.max(est, e1rm(x.weight, x.reps));
        heaviest = Math.max(heaviest, x.weight || 0);
      }
    }
  }
  est = est ? Math.round(est) : null;
  return { tested: tested?.weight ?? null, testedDate: tested?.date ?? null, est, heaviest: heaviest || null, value: tested?.weight ?? est };
}

export const setsSummary = (ex) => ex.sets.map((x) => setText(ex, x)).join(', ');

export const workoutVolume = (w) => w.exercises.reduce((a, e) => a + (e.kind === 'strength' ? sessionMetrics(e).volume : 0), 0);
