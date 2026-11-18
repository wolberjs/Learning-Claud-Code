import { state, save } from '../store.js';
import { EQUIPMENT, GOALS, generatePlan, alternativesFor, estimateMinutes } from '../data.js';
import { exName } from '../workouts.js';
import { esc } from '../util.js';
import { render as rerender, toast } from '../app.js';
import { startPlanSession } from './train.js';

const MINUTES = [15, 20, 30, 45, 60, 75, 90, 120];

export function render() {
  const pr = state.profile;
  const p = state.plan;
  const opt = (v, label, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
  return `
    <section class="card">
      <h3>Your goals</h3>
      <label>Main goal
        <select data-change="profile" data-k="goal">${GOALS.map((g) => opt(g.id, g.label, pr.goal)).join('')}</select>
      </label>
      <div class="grid2">
        <label>Days per week
          <select data-change="profile" data-k="days">${[1, 2, 3, 4, 5, 6].map((n) => opt(n, `${n} day${n > 1 ? 's' : ''}`, pr.days)).join('')}</select>
        </label>
        <label>Time per workout
          <select data-change="profile" data-k="minutes">${MINUTES.map((m) => opt(m, `${m} min`, pr.minutes)).join('')}</select>
        </label>
      </div>
      <label>Experience
        <select data-change="profile" data-k="experience">${[['beginner', 'Beginner (under 6 months)'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced (3+ years)']].map(([v, l]) => opt(v, l, pr.experience)).join('')}</select>
      </label>
      <div class="field-label">Equipment you have <span class="muted small">(bodyweight is always included)</span></div>
      <div class="chip-row">
        ${EQUIPMENT.map((e) => `<label class="chip toggle"><input type="checkbox" data-change="equip" value="${e.id}" ${pr.equipment.includes(e.id) ? 'checked' : ''}><span>${esc(e.label)}</span></label>`).join('')}
      </div>
      <button class="btn primary block" data-action="generate">${p ? 'Rebuild my plan' : 'Build my plan'}</button>
    </section>
    ${p ? renderPlan(p) : ''}`;
}

function renderPlan(p) {
  const goal = GOALS.find((g) => g.id === p.goal)?.label || p.goal;
  return `
    <section class="card">
      <div class="eyebrow">Current plan</div>
      <h2>${esc(goal)}</h2>
      <p class="muted small">${p.days} days/week · ${p.minutes} min sessions · built ${new Date(p.createdAt).toLocaleDateString()}</p>
      <p class="note">${esc(p.note)}</p>
      <p class="muted small">Start every session with about 5 minutes of easy movement and lighter warm-up sets. Tap ⟳ to swap an exercise for an alternative that uses your equipment.</p>
    </section>
    ${p.sessions.map((s, i) => `
      <section class="card">
        <div class="row-between">
          <div><div class="eyebrow">${esc(s.day)}</div><h3>${esc(s.name)}</h3></div>
          <span class="pill">~${Math.round(s.items.reduce((a, it) => a + estimateMinutes(it), 0) + (p.minutes <= 20 ? 2 : 5))} min</span>
        </div>
        ${s.note ? `<p class="muted small">${esc(s.note)}</p>` : ''}
        <ol class="plan-list">
          ${s.items.map((it, j) => `
            <li>
              <div><strong>${esc(exName(it.exerciseId))}</strong>
              <div class="muted small">${it.kind === 'cardio' ? `${it.minutes} min` : `${it.sets} sets × ${esc(it.reps)}${it.kind === 'timed' ? '' : ' reps'} · rest ${it.rest}s`}</div></div>
              <button class="icon-btn" data-action="swap" data-i="${i}" data-j="${j}" aria-label="Swap exercise" title="Swap exercise">⟳</button>
            </li>`).join('')}
        </ol>
        <button class="btn block" data-action="start" data-i="${i}">Start this workout</button>
      </section>`).join('')}`;
}

export const actions = {
  generate: () => {
    if (state.plan && !confirm('Replace your current plan with a new one? Your logged workouts are kept.')) return;
    state.plan = generatePlan(state.profile);
    state.planCursor = 0;
    save();
    rerender();
    toast('Plan ready');
    setTimeout(() => document.querySelectorAll('.card')[1]?.scrollIntoView({ behavior: 'smooth' }), 50);
  },
  swap: (el) => {
    const s = state.plan.sessions[el.dataset.i];
    const it = s.items[el.dataset.j];
    const inSession = new Set(s.items.map((x) => x.exerciseId));
    const alts = alternativesFor(it.pattern, state.plan.equipment, it.kind);
    const start = alts.findIndex((a) => a.id === it.exerciseId);
    let next = null;
    for (let k = 1; k <= alts.length; k++) {
      const cand = alts[(start + k) % alts.length];
      if (!inSession.has(cand.id)) { next = cand; break; }
    }
    if (!next) return toast('No other options for your equipment');
    if (next.kind !== it.kind && it.kind !== 'cardio') it.reps = next.kind === 'timed' ? '30-45s' : '10-15';
    it.exerciseId = next.id;
    it.kind = next.kind;
    save();
    rerender();
  },
  start: (el) => startPlanSession(Number(el.dataset.i)),
};

export const changes = {
  profile: (el) => {
    const v = el.value;
    state.profile[el.dataset.k] = ['days', 'minutes'].includes(el.dataset.k) ? Number(v) : v;
    save();
  },
  equip: () => {
    state.profile.equipment = [...document.querySelectorAll('[data-change="equip"]:checked')].map((c) => c.value);
    save();
  },
};
