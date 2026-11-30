// Patterns between your alcohol log and your training. These are correlations in your own
// logs, not proof of cause and effect, and each one only appears once there's enough data.
import { state } from './store.js';
import { sessionMetrics } from './workouts.js';
import { addDays, todayStr, weekStart, round, esc } from './util.js';

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const pctDiff = (v) => { const p = round(v * 100, Math.abs(v) < 0.1 ? 1 : 0); return `${p > 0 ? '+' : p < 0 ? '−' : '±'}${Math.abs(p)}%`; };
const DAY = 86400000;
const near = (a, b, days) => Math.abs(new Date(a) - new Date(b)) <= days * DAY;

// 'wet' if you drank the day before, 'dry' if you logged an alcohol-free day before, else null
function dayBefore(date) {
  const prev = state.alcohol.log[addDays(date, -1)];
  if (!prev) return null;
  return prev.drinks > 0 ? 'wet' : 'dry';
}

export function computeInsights() {
  const log = state.alcohol.log;
  const today = todayStr();
  const byDate = {};
  for (const w of state.workouts) (byDate[w.date] ||= []).push(w);
  const items = [];
  const pending = [];

  // 1. How often you train after drinking vs after an alcohol-free day
  const days = Object.keys(log).sort();
  const rate = { dry: { n: 0, t: 0 }, wet: { n: 0, t: 0 } };
  if (days.length) {
    for (let d = addDays(days[0], 1); d <= today; d = addDays(d, 1)) {
      const g = dayBefore(d);
      if (!g || (d === today && !byDate[d])) continue;
      rate[g].n++;
      if (byDate[d]) rate[g].t++;
    }
  }
  if (rate.dry.n >= 5 && rate.wet.n >= 3) {
    const a = Math.round((rate.dry.t / rate.dry.n) * 100), b = Math.round((rate.wet.t / rate.wet.n) * 100);
    items.push({ icon: '📅', good: a >= b, text: `You worked out on <b>${a}%</b> of days after an alcohol-free day, and <b>${b}%</b> of days after drinking.` });
  } else pending.push('training days');

  // 2. Lift strength: each session's estimated 1RM vs. your other sessions of that lift within ±3 weeks
  //    (comparing with nearby sessions keeps long-term strength gains from skewing the result)
  const lifts = {};
  for (const w of state.workouts) for (const e of w.exercises) {
    if (e.kind !== 'strength') continue;
    const v = sessionMetrics(e).e1rm;
    if (v) (lifts[e.exerciseId] ||= []).push({ date: w.date, v });
  }
  const strength = { dry: [], wet: [] };
  for (const sessions of Object.values(lifts)) {
    for (const s of sessions) {
      const g = dayBefore(s.date);
      const others = sessions.filter((o) => o !== s && near(o.date, s.date, 21));
      if (g && others.length >= 2) strength[g].push(s.v / avg(others.map((o) => o.v)) - 1);
    }
  }
  if (strength.dry.length >= 3 && strength.wet.length >= 3) {
    const a = avg(strength.dry), b = avg(strength.wet);
    items.push(Math.abs(a - b) < 0.01
      ? { icon: '🏋️', good: true, text: 'Your lift strength looks about the same after drinking as after alcohol-free days.' }
      : { icon: '🏋️', good: a >= b, text: `After drinking, your lifts were <b>${pctDiff(b)}</b> vs. your nearby sessions, compared with <b>${pctDiff(a)}</b> after alcohol-free days.` });
  } else pending.push('lift sessions');

  // 3. Metcons you've repeated: score vs. your average for that metcon
  const metcons = {};
  for (const w of state.workouts) for (const e of w.exercises) {
    if (e.kind !== 'metcon' || !e.sets[0]) continue;
    const m = sessionMetrics(e);
    const v = e.format === 'For Time' ? (m.time ? 1 / m.time : null) : e.format === 'AMRAP' ? m.score : m.rounds;
    if (v) (metcons[e.exerciseId] ||= []).push({ date: w.date, v });
  }
  const cond = { dry: [], wet: [] };
  for (const list of Object.values(metcons)) {
    if (list.length < 2) continue;
    const mean = avg(list.map((s) => s.v));
    for (const s of list) { const g = dayBefore(s.date); if (g) cond[g].push(s.v / mean - 1); }
  }
  if (cond.dry.length >= 2 && cond.wet.length >= 2) {
    const a = avg(cond.dry), b = avg(cond.wet);
    items.push({ icon: '⏱️', good: a >= b, text: `On repeated metcons, you scored <b>${pctDiff(b)}</b> vs. your average after drinking, and <b>${pctDiff(a)}</b> after alcohol-free days.` });
  } else pending.push('repeated metcons');

  // 4. How hard workouts felt (average effort rating)
  const effort = { dry: [], wet: [] };
  for (const w of state.workouts) {
    const r = w.exercises.flatMap((e) => e.sets.map((x) => x.rpe)).filter(Boolean);
    const g = dayBefore(w.date);
    if (r.length && g) effort[g].push(avg(r));
  }
  if (effort.dry.length >= 3 && effort.wet.length >= 3) {
    const a = round(avg(effort.dry), 1), b = round(avg(effort.wet), 1);
    items.push({ icon: '💢', good: b >= a, text: `Workouts after drinking felt ${b > a ? 'harder' : b < a ? 'easier' : 'about the same'}: average effort <b>${b}</b> vs. <b>${a}</b> after alcohol-free days.` });
  } else pending.push('effort ratings');

  // 5. Workouts per week in lighter vs. heavier drinking weeks
  const limit = state.alcohol.settings.weeklyLimit ?? 3;
  const weeks = { light: [], heavy: [] };
  if (days.length) {
    for (let ws = weekStart(days[0]); addDays(ws, 6) < today; ws = addDays(ws, 7)) {
      let drinks = 0, logged = 0;
      for (let k = 0; k < 7; k++) { const e = log[addDays(ws, k)]; if (e) { logged++; drinks += e.drinks || 0; } }
      if (logged < 5) continue;
      const n = state.workouts.filter((w) => weekStart(w.date) === ws).length;
      weeks[drinks <= limit ? 'light' : 'heavy'].push(n);
    }
  }
  if (weeks.light.length >= 2 && weeks.heavy.length >= 2) {
    const a = round(avg(weeks.light), 1), b = round(avg(weeks.heavy), 1);
    items.push({ icon: '📈', good: a >= b, text: `In weeks with ${limit} or fewer drinks you averaged <b>${a}</b> workouts, vs. <b>${b}</b> in weeks with more.` });
  } else pending.push('full weeks');

  return { items, pending };
}

export function insightsCard({ compact = false } = {}) {
  const { items, pending } = computeInsights();
  const shown = compact ? items.slice(0, 2) : items;
  return `
    <section class="card insights">
      <h3>Alcohol & training</h3>
      ${shown.length ? `<ul class="plain insight-list">${shown.map((i) => `<li><span class="ins-icon">${i.icon}</span><span>${i.text}</span></li>`).join('')}</ul>` : ''}
      ${!items.length ? '<p class="muted small">Keep logging both your workouts and your drinks (including alcohol-free days). Insights appear after about 2 weeks of data.</p>' : ''}
      ${!compact && pending.length && items.length ? `<p class="muted small">More insights unlock as you log more ${esc(pending.join(', '))}.</p>` : ''}
      ${compact && items.length > shown.length ? '<a class="link small" href="#/progress">See all insights on Progress →</a>' : ''}
      <p class="muted small">These are patterns in your own logs, not proof that one causes the other.</p>
    </section>`;
}
