import { state, save } from '../store.js';
import { EXERCISES, PATTERN_LABELS, sessionMinutes } from '../data.js';
import { openTimer } from '../timer.js';
import { renderSession, swapItem } from './plan.js';
import { openCalculator } from './progress.js';
import { exInfo, exName, wUnit, dUnit, lastPerformance, sortedWorkouts, setsSummary, liftMax, e1rm } from '../workouts.js';
import { weekStatus, savings } from './alcohol.js';
import { longestWeekStreak } from '../milestones.js';
import { confetti } from '../fx.js';
import { buildPlan, planKey, raceInfo, racePrepOn, PHASES } from '../hyrox.js';
import { esc, uid, todayStr, num, fmtDate, fmtSecs, weekStart, fmtDuration, addDays, parseDate, daysBetween } from '../util.js';
import { render as rerender, openModal, closeModal, toast, startRest, go } from '../app.js';

let clock = null;
let justDone = null; // 'i-j' of the set just checked, for the pop animation
const lastCache = new Map(); // exercise uid -> last logged performance

// ---------- Starting workouts (also used by History "Repeat" / "Edit") ----------

const FIELDS = ['weight', 'reps', 'secs', 'min', 'dist', 'rounds', 'rpe', 'rx'];
const VALUE_FIELDS = ['weight', 'reps', 'secs', 'min', 'dist', 'rounds'];
function newSet() { return { weight: null, reps: null, secs: null, min: null, dist: null, rounds: null, rpe: null, rx: null, done: false }; }

// Effort rating (RPE): 1 = very easy, 10 = nothing left
const rpeSelect = (val, i, j) => `<select class="rpe" data-change="rpe" data-i="${i}" data-j="${j}" aria-label="Effort 1 to 10"><option value="">–</option>${[5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => `<option value="${v}" ${val == v ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
const noteBox = (ex, i, lastNote) => `<input class="note-input" data-input="note" data-i="${i}" value="${esc(ex.note || '')}" placeholder="${lastNote ? 'Last note: ' + esc(lastNote) : 'Notes for next time…'}">`;

function activeExercise(exerciseId, target) {
  const info = exInfo(exerciseId);
  const kind = info?.kind || 'strength';
  const count = target?.emom ? 3 : target?.sets || (kind === 'cardio' ? 1 : 3);
  return { uid: uid(), exerciseId, name: info?.name || 'Exercise', kind, target: target || null, sets: Array.from({ length: count }, newSet) };
}

export function startWorkout({ name = 'Workout', date = todayStr(), planSession = null, items = [] } = {}) {
  if (state.active && !confirm('You have a workout in progress. Replace it?')) return false;
  state.active = {
    id: uid(), name, date, startedAt: Date.now(), planSession, editingId: null,
    exercises: items.map(fromItem),
  };
  save();
  go('train');
  return true;
}

// Turn a plan item (or a saved exercise, for Repeat) into an exercise in the active workout.
const META = ['format', 'minutes', 'lines', 'stations', 'repsPerRound'];
function fromItem(it) {
  if (it.kind === 'warmup' || it.kind === 'note') {
    return { uid: uid(), kind: it.kind, name: it.title, lines: it.lines, minutes: it.minutes, done: false, sets: [] };
  }
  if (it.kind === 'metcon') {
    const ex = { uid: uid(), exerciseId: it.exerciseId, name: it.name, kind: 'metcon', target: null, sets: [newSet()] };
    for (const k of META) if (it[k] != null) ex[k] = it[k];
    return ex;
  }
  const target = it.kind === 'cardio'
    ? { sets: 1, minutes: it.minutes }
    : { sets: it.sets, reps: it.reps, rest: it.rest, scheme: it.scheme, note: it.note, emom: it.emom };
  return activeExercise(it.exerciseId, target);
}

export function startPlanSession(i) {
  const s = state.plan?.sessions[i];
  if (s) startWorkout({ name: s.name, planSession: i, items: s.items });
}

export function repeatWorkout(w) {
  startWorkout({ name: w.name, items: w.exercises.map((e) => (e.kind === 'metcon' ? e : { exerciseId: e.exerciseId, kind: e.kind, sets: e.sets.length, minutes: e.sets[0]?.min })) });
}

export function editWorkout(w) {
  if (state.active && !confirm('You have a workout in progress. Replace it?')) return;
  state.active = {
    id: uid(), name: w.name, date: w.date, startedAt: w.startedAt || Date.now(), planSession: w.planSession ?? null,
    editingId: w.id, durationMin: w.durationMin, notes: w.notes || '',
    exercises: w.exercises.map((e) => ({ ...e, uid: uid(), target: null, sets: e.sets.map((s) => ({ ...newSet(), ...s, done: true })) })),
  };
  save();
  go('train');
}

// ---------- Rendering ----------

export function render() {
  if (!state.active) refreshRacePlan();
  return state.active ? renderActive() : renderIdle();
}

// During race prep the plan is rebuilt each week (and when race prep is switched on/off)
function refreshRacePlan() {
  if (!state.plan) return;
  const want = planKey(state);
  if ((state.plan.raceKey ?? null) === want) return;
  const before = state.plan.race?.phase;
  state.plan = buildPlan(state);
  state.planCursor = 0;
  save();
  const r = state.plan.race;
  if (r) setTimeout(() => toast(r.phase !== before ? `${PHASES[r.phase].icon} ${PHASES[r.phase].label} phase: plan updated for ${r.name}` : `📅 New week: ${r.weeks} week${r.weeks === 1 ? '' : 's'} to ${r.name}`), 300);
}

export const title = () => (state.active ? (state.active.editingId ? 'Edit workout' : 'Workout') : "Let's train");
export const subtitle = () => (state.active ? 'In progress' : parseDate(todayStr()).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }));

const BLOCK_ICON = { warmup: '🔥', strength: '🏋️', metcon: '⚡', accessory: '💪', cooldown: '🧘' };
function blockLine(it) {
  const icon = BLOCK_ICON[it.block] || (it.kind === 'cardio' ? '🏃' : it.kind === 'metcon' ? '⚡' : '🏋️');
  if (it.kind === 'warmup' || it.kind === 'note') return [icon, it.title, `${it.minutes} min`];
  if (it.kind === 'metcon') { const [t, moves] = it.name.split(': '); return [icon, t, moves || `${it.minutes} min`]; }
  if (it.kind === 'cardio') return [icon, exName(it.exerciseId), `${it.minutes} min`];
  return [icon, exName(it.exerciseId), it.scheme ? it.scheme.split(' · ')[0].replace(' min:', ' ·').replace(' reps every minute', ' reps') : `${it.sets}×${it.reps}`];
}

// Concentric activity rings: [{ pct, from, to, track }]
function rings(list) {
  const sizes = [52, 38, 24];
  const defs = list.map((r, k) => `<linearGradient id="rg${k}"><stop offset="0" stop-color="${r.from}"/><stop offset="1" stop-color="${r.to}"/></linearGradient>`).join('');
  const circles = list.map((r, k) => {
    const rad = sizes[k], c = 2 * Math.PI * rad, len = Math.max(0.001, Math.min(1, r.pct)) * c;
    return `<circle cx="60" cy="60" r="${rad}" fill="none" stroke="${r.track}" stroke-width="11"/>
      <circle cx="60" cy="60" r="${rad}" fill="none" stroke="url(#rg${k})" stroke-width="11" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/>`;
  }).join('');
  return `<svg width="116" height="116" viewBox="0 0 120 120" aria-hidden="true"><defs>${defs}</defs>${circles}</svg>`;
}

function currentWeekStreak() {
  const weeks = new Set(state.workouts.map((w) => weekStart(w.date)));
  let wk = weekStart(todayStr());
  if (!weeks.has(wk)) wk = addDays(wk, -7);
  let n = 0;
  while (weeks.has(wk)) { n++; wk = addDays(wk, -7); }
  return n;
}

// Most recent session that beat every earlier estimated 1RM for that lift
function latestPR() {
  const best = {};
  let latest = null;
  for (const w of [...sortedWorkouts()].reverse()) {
    for (const e of w.exercises) {
      if (e.kind !== 'strength') continue;
      const v = Math.max(0, ...e.sets.map((x) => e1rm(x.weight, x.reps)));
      if (!v) continue;
      if (best[e.exerciseId] && v > best[e.exerciseId]) latest = { name: e.name, v: Math.round(v), date: w.date };
      best[e.exerciseId] = Math.max(best[e.exerciseId] || 0, v);
    }
  }
  return latest;
}

function renderIdle() {
  const p = state.plan;
  const today = todayStr();
  const ws = weekStart(today);
  const log = state.alcohol.log;

  // Week strip: blue dot = workout, green = alcohol-free, amber = drinks
  const strip = Array.from({ length: 7 }, (_, k) => {
    const d = addDays(ws, k);
    const trained = state.workouts.some((w) => w.date === d);
    const a = log[d];
    return `<div class="wday ${d === today ? 'today' : ''}"><b>${'SMTWTFS'[k]}</b><span>${Number(d.slice(8))}</span><div class="dots">${trained ? '<i class="w"></i>' : ''}${a ? `<i class="${a.drinks ? 'x' : 'a'}"></i>` : ''}</div></div>`;
  }).join('');

  let hero;
  if (p?.sessions.length) {
    const i = (state.planCursor || 0) % p.sessions.length;
    const s = p.sessions[i];
    hero = `
      ${p.style !== 'crossfit' ? '<p class="warn small card">Your plan uses the old format. Tap <b>Edit plan</b> and then “Rebuild my plan” to get CrossFit-style workouts.</p>' : ''}
      <section class="card hero">
        <div class="eyebrow">${s.day ? `${esc(s.day)} · ` : ''}~${sessionMinutes(s)} min</div>
        <h2>${esc(s.name.replace(/^Day \d+: /, ''))}</h2>
        <div class="blocks">${s.items.map((it) => { const [ic, t, em] = blockLine(it); return `<div class="blk"><span class="ic">${ic}</span><span class="t">${esc(t)}</span><em>${esc(em)}</em></div>`; }).join('')}</div>
        <button class="btn white block" data-action="start-plan" data-i="${i}">▶ Start workout</button>
        <details class="more"><summary>Details & swaps ▾</summary>${renderSession(s, i)}</details>
      </section>`;
  } else {
    hero = `
      <section class="card hero">
        <div class="eyebrow">Get started</div>
        <h2>Build your plan</h2>
        <p class="muted">Tell the app your goal, time and equipment, and it builds CrossFit-style workouts for your week.</p>
        <a class="btn white block" href="#/plan">Create my plan</a>
      </section>`;
  }

  // Rings: workouts this week, alcohol-free days, savings goal
  const target = p?.days || 3;
  const thisWeek = state.workouts.filter((w) => weekStart(w.date) === ws).length;
  const st = weekStatus(ws);
  const planned = state.alcohol.settings.dryDays.length;
  const elapsed = st.cells.filter((c) => c.cls !== 'future').length;
  const afDays = st.cells.filter((c) => c.cls === 'kept').length;
  const dry = planned ? { n: st.kept, of: planned, label: 'Dry days' } : { n: afDays, of: elapsed, label: 'Alcohol-free' };
  const sv = savings();
  const goal = state.alcohol.settings.goalAmount;
  const ringList = [
    { pct: thisWeek / target, from: '#1D4ED8', to: '#38BDF8', track: 'var(--blue-soft)' },
    { pct: dry.of ? dry.n / dry.of : 0, from: '#10B981', to: '#34D399', track: 'var(--mint-soft)' },
  ];
  if (goal && sv) ringList.push({ pct: Math.max(0, sv.saved) / goal, from: '#F59E0B', to: '#FBBF24', track: 'var(--amber-soft)' });
  const streak = currentWeekStreak();
  const pr = latestPR();

  return `
    <div class="weekstrip">${strip}</div>
    ${hero}
    ${countdownCard()}
    <div class="bento">
      <a class="tile rings" href="#/progress">
        ${rings(ringList)}
        <div class="ring-legend">
          <span><i style="background:#2563EB"></i>Workouts ${thisWeek}/${target}</span>
          <span><i style="background:#10B981"></i>${dry.label} ${dry.n}/${dry.of}</span>
          ${goal && sv ? `<span><i style="background:#F59E0B"></i>${esc(state.alcohol.settings.goalName || 'Goal')} ${Math.round(Math.max(0, sv.saved) / goal * 100)}%</span>` : ''}
        </div>
      </a>
      <a class="tile" href="#/history"><span class="emoji">🔥</span><div class="lbl">Week streak</div><div class="big">${streak}</div><div class="sub">Best ever ${Math.max(streak, longestWeekStreak())}</div></a>
      <a class="tile" href="#/progress">${pr
        ? `<span class="emoji">🏆</span><div class="lbl">Latest PR</div><div class="big" style="font-size:1.45rem">${pr.v} ${wUnit()}</div><div class="sub">${esc(pr.name)} · est. 1RM</div>`
        : `<span class="emoji">🏆</span><div class="lbl">PRs</div><div class="big" style="font-size:1.45rem">—</div><div class="sub">Your first PR is coming</div>`}</a>
      <a class="tile" href="#/benchmarks"><div class="tile-icon" style="background:var(--coral-soft)">⏱️</div><div class="lbl" style="margin-top:10px">Benchmark WODs</div><div class="sub">Fran, Cindy, Murph…</div></a>
      <a class="tile" href="#/plan"><div class="tile-icon" style="background:var(--blue-soft)">⚙️</div><div class="lbl" style="margin-top:10px">Edit plan</div><div class="sub">Goals & equipment</div></a>
      <button class="tile wide" data-action="start-empty"><div class="tile-icon" style="background:var(--surface-2)">＋</div><div><div class="lbl" style="color:var(--text);font-size:.95rem">Empty workout</div><div class="sub">Log anything, like your gym's WOD</div></div></button>
    </div>
    ${p?.sessions.length > 1 ? `
      <section class="card">
        <h3>Rest of this week</h3>
        ${p.sessions.map((s2, j) => [s2, j]).filter(([, j]) => j !== (state.planCursor || 0) % p.sessions.length).map(([s2, j]) => `
          <details class="session">
            <summary><div><div class="eyebrow">${esc(s2.day || '')}</div><strong>${esc(s2.name.replace(/^Day \d+: /, ''))}</strong></div><span class="muted small nowrap">~${sessionMinutes(s2)} min ▾</span></summary>
            ${renderSession(s2, j)}
            <button class="btn block" data-action="start-plan" data-i="${j}">Start this workout instead</button>
          </details>`).join('')}
      </section>` : ''}`;
}

function placeholder(ex, j) {
  const last = lastCache.get(ex.uid);
  const ls = last ? last.sets[Math.min(j, last.sets.length - 1)] : null;
  // Chain from the set above (its typed value, or what it would pre-fill) before falling back to last session
  const above = j > 0 ? { ...placeholder(ex, j - 1), ...Object.fromEntries(Object.entries(ex.sets[j - 1]).filter(([, v]) => v != null)) } : null;
  const prev = above;
  const targetReps = ex.target?.reps ? parseInt(ex.target.reps, 10) : null;
  const targetSecs = ex.target?.reps && /s$/.test(ex.target.reps) ? parseInt(ex.target.reps, 10) : null;
  return {
    weight: prev?.weight ?? ls?.weight ?? null,
    reps: prev?.reps ?? ls?.reps ?? (Number.isFinite(targetReps) ? targetReps : null),
    secs: prev?.secs ?? ls?.secs ?? targetSecs ?? null,
    min: prev?.min ?? ls?.min ?? ex.target?.minutes ?? null,
    dist: ls?.dist ?? null,
  };
}

function fieldsFor(ex) {
  if (ex.kind === 'metcon') {
    if (ex.format === 'AMRAP') return [['rounds', 'Rounds'], ['reps', '+ Reps']];
    if (ex.format === 'For Time') return [['min', 'Min'], ['secs', 'Sec']];
    return [['rounds', 'Rounds done']];
  }
  const info = exInfo(ex.exerciseId);
  if (ex.kind === 'cardio') return [['min', 'Min'], ['dist', dUnit()]];
  if (ex.kind === 'timed') return info?.loaded ? [['weight', wUnit()], ['secs', 'Secs']] : [['secs', 'Secs']];
  return [['weight', info?.bw ? `+${wUnit()}` : wUnit()], ['reps', 'Reps']];
}

function renderActive() {
  const a = state.active;
  const elapsed = (Date.now() - a.startedAt) / 1000;
  return `
    <section class="card active-head">
      <input class="title-input" data-input="name" value="${esc(a.name)}" aria-label="Workout name">
      <div class="row-between">
        <label class="small muted">Date <input type="date" data-input="date" value="${esc(a.date)}" max="${todayStr()}"></label>
        ${a.editingId ? '<span class="pill">Editing</span>' : `<span class="clock" id="clock">${fmtSecs(elapsed)}</span>`}
      </div>
    </section>
    ${a.exercises.map((ex, i) => renderExercise(ex, i)).join('')}
    <button class="btn block dashed" data-action="add-exercise">+ Add exercise</button>
    <div class="finish-row">
      <button class="btn danger-ghost" data-action="discard">${a.editingId ? 'Cancel edit' : 'Discard'}</button>
      <button class="btn primary" data-action="finish">${a.editingId ? 'Save changes' : 'Finish workout'}</button>
    </div>`;
}

function renderBlock(ex, i) {
  return `
    <section class="card block-card ${ex.done ? 'done' : ''}">
      <div class="row-between">
        <div><div class="eyebrow">${esc(ex.name)} · ${ex.minutes} min</div></div>
        <button class="check small-check" data-action="toggle-block" data-i="${i}" aria-label="Mark ${esc(ex.name)} done">✓</button>
      </div>
      <ul class="wod">${ex.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    </section>`;
}

// ---------- Race countdown ----------

function countdownCard() {
  const ev = state.settings.event;
  if (!ev?.date) return '';
  const days = daysBetween(todayStr(), ev.date);
  if (days < -7) return ''; // hide a week after the race
  const when = parseDate(ev.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  let big, sub;
  if (days > 0) {
    big = `${days}<small> day${days === 1 ? '' : 's'}</small>`;
    const w = Math.floor(days / 7), d = days % 7;
    sub = days >= 7 ? `${w} week${w === 1 ? '' : 's'}${d ? `, ${d} day${d === 1 ? '' : 's'}` : ''} to go` : 'Final week. Taper and rest up!';
  } else if (days === 0) {
    big = 'Race day!'; sub = 'You did the work. Go get it. 💪';
  } else {
    big = 'Done! 🎉'; sub = `${-days} day${days === -1 ? '' : 's'} ago. Log your result as a workout.`;
  }
  const r = racePrepOn(state) ? raceInfo(ev) : null;
  if (r && days > 0) sub = `${PHASES[r.phase].icon} ${PHASES[r.phase].label} phase · ${sub}`;
  return `
    <button class="card countdown" data-action="edit-event">
      <div class="cd-left">
        <div class="eyebrow">🏁 ${esc(ev.name || 'Race')} · ${esc(when)}</div>
        <div class="cd-big">${big}</div>
        <div class="cd-sub">${esc(sub)}</div>
      </div>
      <span class="cd-edit" aria-hidden="true">✎</span>
    </button>`;
}

export function openEventEditor() {
  const ev = state.settings.event || { name: '', date: '' };
  openModal(`
    <div class="sheet-head"><h3>Race countdown</h3><button class="icon-btn" data-action="close">✕</button></div>
    <label>Event name <input id="ev-name" value="${esc(ev.name)}" placeholder="e.g. HYROX"></label>
    <label>Date <input id="ev-date" type="date" value="${esc(ev.date)}" min="${todayStr()}"></label>
    <button class="btn primary block" data-action="save">Save</button>
    ${state.settings.event ? '<button class="btn block danger-ghost" data-action="remove">Remove countdown</button>' : ''}`, {
    close: closeModal,
    save: () => {
      const date = document.getElementById('ev-date').value;
      if (!date) return toast('Pick a date');
      state.settings.event = { name: document.getElementById('ev-name').value.trim() || 'Race', date };
      save(); closeModal(); rerender(); toast('Countdown saved');
    },
    remove: () => { state.settings.event = null; save(); closeModal(); rerender(); },
  });
}

const EFFORT_COLORS = { 5: '#22C55E', 6: '#84CC16', 7: '#EAB308', 8: '#F59E0B', 9: '#F97316', 10: '#EF4444' };

function moveItem(line, k) {
  if (k === 0 && /:$/.test(line)) return `<li class="intro">${esc(line)}</li>`;
  if (/^Scaled:/.test(line)) return `<li class="scaled">${esc(line)}</li>`;
  let m = line.match(/^R(\d+): (.*)$/);
  if (m) return `<li><span class="n">R${m[1]}</span>${esc(m[2])}</li>`;
  m = line.match(/^Min (\d+): (.*)$/);
  if (m) return `<li><span class="n">M${m[1]}</span>${esc(m[2])}</li>`;
  m = line.match(/^([\d][\d,./]*(?: cal| m)?) (.*)$/);
  if (m) return `<li><span class="n">${esc(m[1])}</span>${esc(m[2])}</li>`;
  return `<li><span class="n">•</span>${esc(line)}</li>`;
}

function renderMetcon(ex, i) {
  const last = lastPerformance(ex.exerciseId, state.active.editingId);
  const fields = fieldsFor(ex);
  const s = ex.sets[0];
  return `
    <section class="card hero metcon-hero">
      <div class="row-between">
        <div><div class="eyebrow">${ex.exerciseId.startsWith('bm-') ? 'Benchmark' : 'Metcon'} · ${ex.format === 'For Time' ? `cap ${ex.minutes}` : ex.minutes} min</div><h3>${esc(metconTitle(ex))}</h3></div>
        <button class="icon-btn" data-action="remove-ex" data-i="${i}" aria-label="Remove metcon">✕</button>
      </div>
      <ul class="moves">${(ex.lines || []).map(moveItem).join('')}</ul>
      <button class="btn white block" data-action="timer" data-i="${i}">▶ Start ${esc(ex.format)} timer</button>
    </section>
    <section class="card score-card ${s.done ? 'is-done' : ''}">
      <div class="row-between"><div class="eyebrow">Your score</div>${last ? `<span class="pill">Last: ${esc(setsSummary({ ...ex, sets: last.sets }))}</span>` : ''}</div>
      <div class="set-row head" style="--cols:${fields.length}"><span></span>${fields.map(([, l]) => `<span>${esc(l)}</span>`).join('')}<span></span></div>
      <div class="set-row ${s.done ? 'done' : ''} ${justDone === `${i}-0` ? 'pop' : ''}" style="--cols:${fields.length}">
        <span class="set-n">🏁</span>
        ${fields.map(([f]) => `<input type="number" inputmode="numeric" step="any" min="0" data-input="set" data-i="${i}" data-j="0" data-f="${f}" value="${s[f] ?? ''}" aria-label="${f}">`).join('')}
        <button class="check" data-action="toggle-set" data-i="${i}" data-j="0" aria-label="Mark score done">✓</button>
      </div>
      <div class="seg small-seg" style="margin-top:12px">
        <button class="${s.rx === true ? 'on' : ''}" data-action="rx" data-i="${i}" data-v="1">Rx</button>
        <button class="${s.rx === false ? 'on' : ''}" data-action="rx" data-i="${i}" data-v="0">Scaled</button>
      </div>
      <div class="eyebrow" style="margin-top:14px">Effort</div>
      <div class="effort-tiles">${[5, 6, 7, 8, 9, 10].map((v) => `<button class="${s.rpe === v ? 'on' : ''}" style="background:${EFFORT_COLORS[v]}" data-action="effort" data-i="${i}" data-v="${v}" aria-label="Effort ${v}">${v}</button>`).join('')}</div>
      ${noteBox(ex, i, last?.note)}
    </section>`;
}

const metconTitle = (ex) => (ex.exerciseId?.startsWith('bm-') ? ex.name : ex.format === 'For Time' ? ex.name.split(':')[0] : `${ex.format} ${ex.minutes}`);

function renderExercise(ex, i) {
  if (ex.kind === 'warmup' || ex.kind === 'note') return renderBlock(ex, i);
  if (ex.kind === 'metcon') return renderMetcon(ex, i);
  const a = state.active;
  const last = lastPerformance(ex.exerciseId, a.editingId);
  lastCache.set(ex.uid, last);
  const fields = fieldsFor(ex);
  const t = ex.target;
  const targetText = t ? (ex.kind === 'cardio' ? `Target: ${t.minutes} min` : t.scheme ? esc(t.scheme) : `Target: ${t.sets} × ${esc(t.reps)}${t.rest ? ` · rest ${t.rest}s` : ''}`) : '';
  const lastText = last ? `Last (${esc(fmtDate(last.date))}): ${esc(setsSummary({ kind: ex.kind, sets: last.sets }))}` : '';
  const lm = ex.kind === 'strength' ? liftMax(ex.exerciseId) : {};
  const max = lm.value;
  const rows = ex.sets.map((s, j) => {
    const ph = placeholder(ex, j);
    return `<div class="set-row with-rpe ${s.done ? 'done' : ''} ${justDone === `${i}-${j}` ? 'pop' : ''}" style="--cols:${fields.length}">
      <span class="set-n">${j + 1}</span>
      ${fields.map(([f]) => `<input type="number" inputmode="decimal" step="any" min="0" data-input="set" data-i="${i}" data-j="${j}" data-f="${f}" value="${s[f] ?? ''}" placeholder="${ph[f] ?? ''}" aria-label="${f}">`).join('')}
      ${rpeSelect(s.rpe, i, j)}
      <button class="check" data-action="toggle-set" data-i="${i}" data-j="${j}" aria-label="Mark set done">✓</button>
    </div>`;
  }).join('');
  return `
    <section class="card ex-card">
      <div class="row-between"><h3>${esc(ex.name)}</h3><button class="icon-btn" data-action="remove-ex" data-i="${i}" aria-label="Remove exercise">✕</button></div>
      ${targetText ? `<div class="target small">${targetText}</div>` : ''}
      ${t?.note ? `<div class="muted small">${esc(t.note)}</div>` : ''}
      ${t?.emom ? `<button class="btn small" data-action="timer" data-i="${i}" style="margin-top:8px">▶ EMOM ${t.emom} timer</button>` : ''}
      ${t?.emom ? '<div class="muted small">Log your heaviest working sets below.</div>' : ''}
      ${lastText ? `<div class="last small">${lastText}</div>` : ''}
      ${max ? `<button class="link small" data-action="calc" data-id="${esc(ex.exerciseId)}">1RM ${max} ${wUnit()}${lm.tested ? '' : ' (est.)'} · % chart ›</button>` : ''}
      <div class="set-row with-rpe head" style="--cols:${fields.length}"><span>Set</span>${fields.map(([, l]) => `<span>${esc(l)}</span>`).join('')}<span>Effort</span><span></span></div>
      ${rows}
      <div class="ex-actions">
        <button class="btn small" data-action="add-set" data-i="${i}">+ Set</button>
        ${ex.sets.length > 1 ? `<button class="btn small ghost" data-action="remove-set" data-i="${i}">− Set</button>` : ''}
      </div>
      ${noteBox(ex, i, last?.note)}
    </section>`;
}

export function mount() {
  justDone = null;
  clearInterval(clock);
  if (state.active && !state.active.editingId) {
    clock = setInterval(() => {
      const el = document.getElementById('clock');
      if (!el || !state.active) return clearInterval(clock);
      el.textContent = fmtSecs((Date.now() - state.active.startedAt) / 1000);
    }, 1000);
  }
}
export function unmount() { clearInterval(clock); }

// ---------- Exercise picker ----------

function openPicker() {
  const items = [...EXERCISES, ...state.customExercises];
  const groups = {};
  for (const e of items) (groups[e.pattern] ||= []).push(e);
  const list = Object.entries(groups).map(([p, es]) => `
    <div class="pick-group"><div class="eyebrow">${esc(PATTERN_LABELS[p] || p)}</div>
    ${es.map((e) => `<button class="pick-item" data-action="pick" data-id="${esc(e.id)}" data-name="${esc(e.name.toLowerCase())}">${esc(e.name)}</button>`).join('')}</div>`).join('');
  openModal(`
    <div class="sheet-head"><h3>Add exercise</h3><button class="icon-btn" data-action="close">✕</button></div>
    <input type="search" class="search" placeholder="Search exercises…" data-input="search" autofocus>
    <div class="pick-list">${list}</div>
    <details class="custom"><summary>Create a custom exercise</summary>
      <input id="custom-name" placeholder="Exercise name (e.g. Hill Sprints)">
      <select id="custom-kind">
        <option value="strength">Weight × reps</option>
        <option value="bw">Bodyweight reps (optional added weight)</option>
        <option value="timed">Timed hold (seconds)</option>
        <option value="cardio">Cardio (minutes + distance)</option>
      </select>
      <button class="btn primary block" data-action="create-custom">Create and add</button>
    </details>`, {
    close: closeModal,
    pick: (el) => { addExercise(el.dataset.id); closeModal(); },
    'create-custom': () => {
      const name = document.getElementById('custom-name').value.trim();
      const k = document.getElementById('custom-kind').value;
      if (!name) return toast('Enter a name first');
      const ex = { id: 'c-' + uid(), name, pattern: k === 'cardio' ? 'cardio' : 'other', equip: [[]], kind: k === 'bw' ? 'strength' : k, bw: k === 'bw', custom: true };
      state.customExercises.push(ex);
      addExercise(ex.id);
      closeModal();
    },
  });
  document.querySelector('#modal [data-input="search"]').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#modal .pick-item').forEach((b) => (b.hidden = q && !b.dataset.name.includes(q)));
    document.querySelectorAll('#modal .pick-group').forEach((g) => (g.hidden = ![...g.querySelectorAll('.pick-item')].some((b) => !b.hidden)));
  });
}

function addExercise(id) {
  state.active.exercises.push(activeExercise(id, null));
  save();
  rerender();
  setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 30);
}

// ---------- Finishing ----------

function openFinish() {
  const a = state.active;
  const elapsed = Math.max(1, Math.round((Date.now() - a.startedAt) / 60000));
  const dur = a.editingId ? a.durationMin ?? elapsed : elapsed;
  openModal(`
    <div class="sheet-head"><h3>${a.editingId ? 'Save changes' : 'Finish workout'}</h3><button class="icon-btn" data-action="close">✕</button></div>
    <label>Name <input id="f-name" value="${esc(a.name)}"></label>
    <div class="grid2">
      <label>Date <input id="f-date" type="date" value="${esc(a.date)}" max="${todayStr()}"></label>
      <label>Duration (min) <input id="f-dur" type="number" inputmode="numeric" min="1" value="${dur}"></label>
    </div>
    <label>Notes <textarea id="f-notes" rows="2" placeholder="How did it feel?">${esc(a.notes || '')}</textarea></label>
    <button class="btn primary block" data-action="save">Save workout</button>`, {
    close: closeModal,
    save: () => {
      a.name = document.getElementById('f-name').value.trim() || 'Workout';
      a.date = document.getElementById('f-date').value || todayStr();
      a.durationMin = num(document.getElementById('f-dur').value) || elapsed;
      a.notes = document.getElementById('f-notes').value.trim();
      saveWorkout();
    },
  });
}

function saveWorkout() {
  const a = state.active;
  const exercises = a.exercises.filter((ex) => ex.exerciseId).map((ex) => {
    const out = {
      exerciseId: ex.exerciseId, name: ex.name, kind: ex.kind,
      sets: ex.sets
        .filter((s) => s.done || VALUE_FIELDS.some((f) => s[f] != null))
        .map((s) => clean(Object.fromEntries(FIELDS.map((f) => [f, s[f]])))),
    };
    if (ex.kind === 'metcon') for (const k of META) if (ex[k] != null) out[k] = ex[k];
    if (ex.note?.trim()) out.note = ex.note.trim();
    return out;
  }).filter((ex) => ex.sets.length);
  if (!exercises.length) {
    toast('Log at least one set before saving');
    return;
  }
  const prs = newPRs(exercises, a.editingId);
  const record = { id: a.editingId || a.id, name: a.name, date: a.date, startedAt: a.startedAt, durationMin: a.durationMin, notes: a.notes, planSession: a.planSession, exercises };
  if (a.editingId) {
    const idx = state.workouts.findIndex((w) => w.id === a.editingId);
    if (idx >= 0) state.workouts[idx] = record; else state.workouts.push(record);
  } else {
    state.workouts.push(record);
    if (a.planSession != null && state.plan?.sessions.length) state.planCursor = (a.planSession + 1) % state.plan.sessions.length;
  }
  const edited = !!a.editingId;
  state.active = null;
  save();
  closeModal();
  if (prs.length) { toast(`🏆 New PR: ${prs[0]}`); confetti(); }
  else toast(edited ? 'Workout updated' : 'Workout saved 💪');
  go(edited ? 'history' : 'train');
}

// Lifts where this session's estimated 1RM beats every earlier session
function newPRs(exercises, excludeId) {
  const out = [];
  for (const e of exercises) {
    if (e.kind !== 'strength') continue;
    const cur = Math.max(0, ...e.sets.map((x) => e1rm(x.weight, x.reps)));
    if (!cur) continue;
    let prev = 0;
    for (const w of state.workouts) {
      if (w.id === excludeId) continue;
      for (const x of w.exercises) if (x.exerciseId === e.exerciseId) for (const st of x.sets) prev = Math.max(prev, e1rm(st.weight, st.reps));
    }
    if (prev && cur > prev) out.push(`${e.name} · est. 1RM ${Math.round(cur)} ${wUnit()}`);
  }
  return out;
}

function clean(o) {
  const out = {};
  for (const [k, v] of Object.entries(o)) if (v != null) out[k] = v;
  return out;
}

// ---------- Actions ----------

export const actions = {
  'start-plan': (el) => startPlanSession(Number(el.dataset.i)),
  'start-empty': () => startWorkout({ name: 'Workout' }),
  'edit-event': openEventEditor,
  swap: swapItem,
  'add-exercise': openPicker,
  'remove-ex': (el) => {
    const ex = state.active.exercises[el.dataset.i];
    if (ex.sets.some((s) => s.done) && !confirm(`Remove ${ex.name} and its logged sets?`)) return;
    state.active.exercises.splice(el.dataset.i, 1);
    save(); rerender();
  },
  'add-set': (el) => {
    const ex = state.active.exercises[el.dataset.i];
    ex.sets.push(newSet());
    save(); rerender();
  },
  'remove-set': (el) => {
    state.active.exercises[el.dataset.i].sets.pop();
    save(); rerender();
  },
  'toggle-set': (el) => {
    const ex = state.active.exercises[el.dataset.i];
    const j = Number(el.dataset.j);
    const s = ex.sets[j];
    if (!s.done) {
      const ph = placeholder(ex, j);
      if (ex.kind !== 'metcon') for (const [f] of fieldsFor(ex)) if (s[f] == null && ph[f] != null) s[f] = ph[f];
      s.done = true;
      justDone = `${el.dataset.i}-${j}`;
      navigator.vibrate?.(15);
      if (!['cardio', 'metcon'].includes(ex.kind) && !ex.target?.emom && j < ex.sets.length - 1) startRest(ex.target?.rest ?? 90);
    } else {
      s.done = false;
    }
    save(); rerender();
  },
  rx: (el) => {
    const s = state.active.exercises[el.dataset.i].sets[0];
    const v = el.dataset.v === '1';
    s.rx = s.rx === v ? null : v;
    save(); rerender();
  },
  calc: (el) => openCalculator(el.dataset.id),
  effort: (el) => {
    const s = state.active.exercises[el.dataset.i].sets[0];
    const v = Number(el.dataset.v);
    s.rpe = s.rpe === v ? null : v;
    save(); rerender();
  },
  'toggle-block': (el) => {
    const ex = state.active.exercises[el.dataset.i];
    ex.done = !ex.done;
    save(); rerender();
  },
  timer: (el) => {
    const i = Number(el.dataset.i);
    const ex = state.active.exercises[i];
    if (ex.kind === 'metcon') {
      openTimer({
        format: ex.format, minutes: ex.minutes, title: metconTitle(ex),
        lines: ex.format === 'EMOM' ? [] : ex.lines, stations: ex.stations,
        onFinish: (secs) => {
          const s = state.active?.exercises[i]?.sets[0];
          if (!s) return;
          s.min = Math.floor(secs / 60); s.secs = secs % 60; s.done = true;
          save(); rerender();
        },
      });
    } else if (ex.target?.emom) {
      openTimer({ format: 'EMOM', minutes: ex.target.emom, title: `${ex.name} EMOM`, stations: [`${ex.target.reps} reps`] });
    }
  },
  finish: openFinish,
  discard: () => {
    const editing = state.active.editingId;
    if (!editing && !confirm('Discard this workout? Logged sets will be lost.')) return;
    state.active = null;
    save();
    go(editing ? 'history' : 'train');
  },
};

export const changes = {
  rpe: (el) => {
    const s = state.active.exercises[el.dataset.i].sets[el.dataset.j];
    s.rpe = num(el.value);
    save();
  },
};

export const inputs = {
  note: (el) => { state.active.exercises[el.dataset.i].note = el.value; save(); },
  name: (el) => { state.active.name = el.value; save(); },
  date: (el) => { if (el.value) { state.active.date = el.value; save(); } },
  set: (el) => {
    const s = state.active.exercises[el.dataset.i].sets[el.dataset.j];
    s[el.dataset.f] = num(el.value);
    save();
  },
};
