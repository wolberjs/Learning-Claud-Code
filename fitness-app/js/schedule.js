// Turns the plan into a real calendar: each week (Sunday–Saturday) gets its own generated workouts,
// pinned to dates, from a couple of weeks back to HORIZON days ahead.
// - Weeks are generated once and then kept, so what you see for next Tuesday stays put.
// - Rebuilding the plan (or changing race prep) bumps plan.rev, which regenerates this week and future weeks.
// - Past weeks keep what was planned, so you can see what you did or skipped.
// - During HYROX prep each week uses its own phase (Base/Build/Peak/Taper/Race week).
import { state, save } from './store.js';
import { buildPlan, planKey } from './hyrox.js';
import { addDays, weekStart, todayStr } from './util.js';

export const HORIZON = 14; // days ahead you can look
export const PAST_WEEKS = 2; // weeks back the strip shows
const DAY_IDX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const keyFor = (ws) => `${state.plan?.rev || 0}|${planKey(state, ws) ?? ''}`;

function assignDates(sessions, ws) {
  const used = new Set();
  return sessions.map((s, i) => {
    let date;
    if (s.day === 'Day before' && state.settings.event?.date) date = addDays(state.settings.event.date, -1);
    else if (DAY_IDX[s.day] != null) date = addDays(ws, DAY_IDX[s.day]);
    // Fallback: spread across the week, skipping taken days
    if (!date || date < ws || date > addDays(ws, 6) || used.has(date)) {
      for (let k = 1 + (i * 2) % 7, n = 0; n < 7; k = (k + 1) % 7, n++) { const d = addDays(ws, k); if (!used.has(d)) { date = d; break; } }
    }
    used.add(date);
    return { ...s, date, idx: i };
  });
}

// The plan for the week starting ws, generating it if needed. Returns { key, ws, sessions } or null.
export function weekPlan(ws) {
  if (!state.plan) return null;
  state.schedule ||= {};
  const thisWs = weekStart(todayStr());
  const stored = state.schedule[ws];
  if (ws < thisWs) return stored || null; // the past stays as it was
  if (ws > weekStart(addDays(todayStr(), HORIZON))) return null;
  const key = keyFor(ws);
  if (stored && stored.key === key) return stored;
  // This week reuses the plan already on screen when it matches, so nothing jumps after an update
  const source = ws === thisWs && (state.plan.raceKey ?? null) === (planKey(state, ws) ?? null) && state.plan.sessions?.length
    ? state.plan : buildPlan(state, ws);
  const entry = { key, ws, sessions: assignDates(source.sessions || [], ws) };
  state.schedule[ws] = entry;
  // keep storage small: drop weeks more than 8 weeks old
  const cutoff = addDays(thisWs, -56);
  for (const k of Object.keys(state.schedule)) if (k < cutoff) delete state.schedule[k];
  save();
  return entry;
}

export const sessionsOn = (date) => (weekPlan(weekStart(date))?.sessions || []).filter((s) => s.date === date);

export const workoutsOn = (date) => state.workouts.filter((w) => w.date === date);

// The next planned session from `from` (inclusive) that hasn't been done yet
export function nextSession(from = todayStr()) {
  for (let d = from; d <= addDays(todayStr(), HORIZON); d = addDays(d, 1)) {
    const s = sessionsOn(d).find((x) => !isDone(x));
    if (s) return s;
  }
  return null;
}

// A planned session counts as done when a workout was logged for it (or anything was logged that day)
export const isDone = (s) => state.workouts.some((w) => w.planDate === s.date || (!w.planDate && w.date === s.date));

// Call after rebuilding the plan: regenerate this week and future weeks
export function resetFuture() {
  const thisWs = weekStart(todayStr());
  for (const k of Object.keys(state.schedule || {})) if (k >= thisWs) delete state.schedule[k];
}
