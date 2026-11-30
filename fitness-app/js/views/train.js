import { state, save } from '../store.js';
import { EXERCISES, PATTERN_LABELS, sessionMinutes } from '../data.js';
import { openTimer } from '../timer.js';
import { renderSession, swapItem } from './plan.js';
import { openCalculator } from './progress.js';
import { exInfo, exName, wUnit, dUnit, lastPerformance, sortedWorkouts, setsSummary, liftMax } from '../workouts.js';
import { esc, uid, todayStr, num, fmtDate, fmtSecs, weekStart, fmtDuration } from '../util.js';
import { render as rerender, openModal, closeModal, toast, startRest, go } from '../app.js';

let clock = null;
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
  return state.active ? renderActive() : renderIdle();
}

function renderIdle() {
  const p = state.plan;
  const thisWeek = state.workouts.filter((w) => weekStart(w.date) === weekStart(todayStr())).length;
  const recent = sortedWorkouts().slice(0, 3);
  let next = '';
  if (p?.sessions.length) {
    const i = (state.planCursor || 0) % p.sessions.length;
    const s = p.sessions[i];
    const others = p.sessions.map((s2, j) => [s2, j]).filter(([, j]) => j !== i);
    next = `
      ${p.style !== 'crossfit' ? '<p class="warn small card">Your plan uses the old format. Tap <b>Edit plan</b> below and then “Rebuild my plan” to get CrossFit-style workouts.</p>' : ''}
      <section class="card hero">
        <div class="row-between"><div class="eyebrow">Up next${s.day ? ` · ${esc(s.day)}` : ''}</div><span class="pill">~${sessionMinutes(s)} min</span></div>
        <h2>${esc(s.name)}</h2>
        ${renderSession(s, i)}
        <button class="btn primary block" data-action="start-plan" data-i="${i}">Start workout</button>
      </section>
      ${others.length ? `
      <section class="card">
        <h3>Rest of this week</h3>
        ${others.map(([s2, j]) => `
          <details class="session">
            <summary><div><div class="eyebrow">${esc(s2.day || '')}</div><strong>${esc(s2.name)}</strong></div><span class="muted small nowrap">~${sessionMinutes(s2)} min ▾</span></summary>
            ${renderSession(s2, j)}
            <button class="btn block" data-action="start-plan" data-i="${j}">Start this workout instead</button>
          </details>`).join('')}
      </section>` : ''}
      <p class="muted small center">Tap ⟳ to swap a lift or get a new metcon.</p>`;
  } else {
    next = `
      <section class="card hero">
        <h2>Get a personalized plan</h2>
        <p class="muted">Tell the app your goal, how much time you have and what equipment you can use, and it will build a weekly plan for you.</p>
        <a class="btn primary block" href="#/plan">Create my plan</a>
      </section>`;
  }
  return `
    ${next}
    <section class="card two-btns">
      <a class="btn span2" href="#/benchmarks">🏆 Benchmark WODs</a>
      ${p ? '<a class="btn" href="#/plan">⚙︎ Edit plan</a>' : ''}
      <button class="btn ${p ? '' : 'span2'}" data-action="start-empty">Empty workout</button>
    </section>
    <section class="card">
      <div class="row-between"><h3>This week</h3><span class="pill">${thisWeek} workout${thisWeek === 1 ? '' : 's'}</span></div>
      ${recent.length ? recent.map((w) => `<div class="list-item"><div><strong>${esc(w.name)}</strong><div class="muted small">${esc(fmtDate(w.date, { weekday: 'short', month: 'short', day: 'numeric' }))} · ${fmtDuration(w.durationMin)} · ${w.exercises.length} exercises</div></div></div>`).join('') : '<p class="muted small">No workouts logged yet. Your first one is waiting!</p>'}
      ${recent.length ? '<a class="link small" href="#/history">See full history →</a>' : ''}
    </section>`;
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

function renderMetcon(ex, i) {
  const last = lastPerformance(ex.exerciseId, state.active.editingId);
  const fields = fieldsFor(ex);
  const s = ex.sets[0];
  return `
    <section class="card ex-card metcon-card">
      <div class="row-between"><div><div class="eyebrow">${ex.exerciseId.startsWith('bm-') ? 'Benchmark' : 'Metcon'} · ${esc(ex.format)} · ${ex.minutes} min</div><h3>${esc(metconTitle(ex))}</h3></div><button class="icon-btn" data-action="remove-ex" data-i="${i}" aria-label="Remove metcon">✕</button></div>
      <ul class="wod">${(ex.lines || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <button class="btn primary block" data-action="timer" data-i="${i}">▶ Start ${esc(ex.format)} timer</button>
      ${last ? `<div class="last small">Last time (${esc(fmtDate(last.date))}): ${esc(setsSummary({ ...ex, sets: last.sets }))}</div>` : ''}
      <div class="field-label" style="margin-top:12px">Your score</div>
      <div class="set-row head" style="--cols:${fields.length}"><span></span>${fields.map(([, l]) => `<span>${esc(l)}</span>`).join('')}<span></span></div>
      <div class="set-row ${s.done ? 'done' : ''}" style="--cols:${fields.length}">
        <span class="set-n">🏁</span>
        ${fields.map(([f]) => `<input type="number" inputmode="numeric" step="any" min="0" data-input="set" data-i="${i}" data-j="0" data-f="${f}" value="${s[f] ?? ''}" aria-label="${f}">`).join('')}
        <button class="check" data-action="toggle-set" data-i="${i}" data-j="0" aria-label="Mark score done">✓</button>
      </div>
      <div class="score-meta">
        <div class="seg small-seg">
          <button class="${s.rx === true ? 'on' : ''}" data-action="rx" data-i="${i}" data-v="1">Rx</button>
          <button class="${s.rx === false ? 'on' : ''}" data-action="rx" data-i="${i}" data-v="0">Scaled</button>
        </div>
        <label class="inline-label">Effort ${rpeSelect(s.rpe, i, 0)}</label>
      </div>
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
    return `<div class="set-row with-rpe ${s.done ? 'done' : ''}" style="--cols:${fields.length}">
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
  toast(edited ? 'Workout updated' : 'Workout saved 💪');
  go(edited ? 'history' : 'train');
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
