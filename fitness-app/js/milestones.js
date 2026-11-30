// Milestones (badges) for alcohol-free streaks, money saved, weekly goals, workouts and benchmarks.
import { state, save } from './store.js';
import { alcoholStats, savings, goalWeeks } from './views/alcohol.js';
import { BENCHMARKS } from './benchmarks.js';
import { confetti } from './fx.js';
import { weekStart, addDays, todayStr, esc, money } from './util.js';

export function longestWeekStreak() {
  const weeks = [...new Set(state.workouts.map((w) => weekStart(w.date)))].sort();
  let best = 0, run = 0, prev = null;
  for (const wk of weeks) {
    run = prev && addDays(prev, 7) === wk ? run + 1 : 1;
    best = Math.max(best, run);
    prev = wk;
  }
  return best;
}

const benchmarksDone = () => new Set(state.workouts.flatMap((w) => w.exercises.map((e) => e.exerciseId)).filter((id) => id?.startsWith('bm-'))).size;

const SERIES = [
  { id: 'af', group: 'alcohol', icon: '🌱', steps: [1, 3, 7, 14, 30, 60, 90, 180, 365],
    value: () => { const st = alcoholStats(); return Math.max(st.longest, st.since ?? 0); },
    label: (n) => `${n} day${n === 1 ? '' : 's'} alcohol-free` },
  { id: 'saved', group: 'alcohol', icon: '💰', steps: [25, 50, 100, 250, 500, 1000, 2500, 5000],
    value: () => Math.max(0, savings()?.saved ?? 0), label: (n) => `${money(n)} saved`, fmt: (v) => money(v) },
  { id: 'goal', group: 'alcohol', icon: '🎯', steps: [1, 4, 8, 12, 26, 52],
    value: () => goalWeeks().filter((w) => w.met).length, label: (n) => `Weekly goal met ${n}×` },
  { id: 'workouts', group: 'training', icon: '🏋️', steps: [1, 10, 25, 50, 100, 200, 365, 500],
    value: () => state.workouts.length, label: (n) => `${n} workout${n === 1 ? '' : 's'}` },
  { id: 'weeks', group: 'training', icon: '🔥', steps: [2, 4, 8, 12, 26, 52],
    value: longestWeekStreak, label: (n) => `${n}-week training streak` },
  { id: 'bench', group: 'training', icon: '🏆', steps: [1, 5, 10, BENCHMARKS.length],
    value: benchmarksDone, label: (n) => (n === BENCHMARKS.length ? 'Every benchmark done' : `${n} benchmark${n === 1 ? '' : 's'} done`) },
];

export function computeMilestones(group) {
  return SERIES.filter((s) => !group || s.group === group).map((s) => {
    const v = s.value();
    return { ...s, v, earned: s.steps.filter((t) => v >= t), next: s.steps.find((t) => v < t) ?? null };
  });
}

export function milestonesCard(group) {
  const list = computeMilestones(group);
  const total = list.reduce((a, s) => a + s.earned.length, 0);
  return `
    <section class="card">
      <div class="row-between"><h3>Milestones</h3><span class="pill">${total} earned</span></div>
      ${list.map((s) => {
        const top = s.earned[s.earned.length - 1];
        const prevStep = top ?? 0;
        const pct = s.next ? Math.max(0, Math.min(100, ((s.v - prevStep) / (s.next - prevStep)) * 100)) : 100;
        return `
          <div class="ms-row">
            <div class="ms-icon ${top ? '' : 'locked'}">${s.icon}</div>
            <div class="ms-body">
              <div class="row-between"><strong>${top ? esc(s.label(top)) : 'Not yet earned'}</strong><span class="muted small">${s.earned.length}/${s.steps.length}</span></div>
              ${s.next ? `<div class="pbar thin"><span style="width:${pct}%"></span></div><div class="muted small">Next: ${esc(s.label(s.next))} · ${s.fmt ? s.fmt(s.v) : Math.floor(s.v)}/${s.fmt ? s.fmt(s.next) : s.next}</div>` : '<div class="small up">All earned!</div>'}
            </div>
          </div>`;
      }).join('')}
    </section>`;
}

// Celebrate newly earned milestones with a toast. The first run records what's already earned silently.
export function checkNewMilestones(toast) {
  try {
    const all = computeMilestones();
    const ids = all.flatMap((s) => s.earned.map((t) => `${s.id}:${t}`));
    if (!Array.isArray(state.milestones)) { state.milestones = ids; save(); return; }
    const seen = new Set(state.milestones);
    const fresh = all.flatMap((s) => s.earned.filter((t) => !seen.has(`${s.id}:${t}`)).map((t) => `${s.icon} Milestone: ${s.label(t)}!`));
    if (!fresh.length) return;
    state.milestones = [...seen, ...ids.filter((id) => !seen.has(id))];
    save();
    setTimeout(() => { toast(fresh[fresh.length - 1]); confetti(); }, 900);
  } catch (e) {
    console.warn('milestones', e);
  }
}

