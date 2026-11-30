import { state, save } from '../store.js';
import { sortedWorkouts, setsSummary, workoutVolume, wUnit } from '../workouts.js';
import { esc, todayStr, weekStart, addDays, fmtLongDate, fmtDuration } from '../util.js';
import { monthCalendar, yearStrip } from '../calendar.js';
import { render as rerender, openModal, closeModal, toast } from '../app.js';
import { startWorkout, repeatWorkout, editWorkout } from './train.js';

const now = new Date();
let view = { y: now.getFullYear(), m: now.getMonth() };

function byDate() {
  const map = {};
  for (const w of state.workouts) (map[w.date] ||= []).push(w);
  return map;
}

function level(ws) {
  if (!ws?.length) return { cls: '', title: '' };
  const min = ws.reduce((a, w) => a + (w.durationMin || 0), 0);
  const cls = min >= 60 ? 'w4' : min >= 45 ? 'w3' : min >= 25 ? 'w2' : 'w1';
  return { cls, title: `${ws.map((w) => w.name).join(', ')} · ${fmtDuration(min)}` };
}

function weekStreak(map) {
  const weeks = new Set(Object.keys(map).map(weekStart));
  let wk = weekStart(todayStr());
  if (!weeks.has(wk)) wk = addDays(wk, -7);
  let n = 0;
  while (weeks.has(wk)) { n++; wk = addDays(wk, -7); }
  return n;
}

function workoutCard(w) {
  const vol = workoutVolume(w);
  return `
    <details class="card workout">
      <summary>
        <div><strong>${esc(w.name)}</strong><div class="muted small">${esc(fmtLongDate(w.date))}</div></div>
        <div class="muted small right">${fmtDuration(w.durationMin)}<br>${w.exercises.length} exercise${w.exercises.length === 1 ? '' : 's'}</div>
      </summary>
      <ul class="plain detail">
        ${w.exercises.map((e) => `<li><strong>${esc(e.name)}</strong><div class="${e.kind === 'metcon' ? 'score' : 'muted'} small">${e.kind === 'metcon' ? 'Score: ' : ''}${esc(setsSummary(e))}</div>${e.lines ? `<div class="muted small">${e.lines.slice(1).map(esc).join(' · ')}</div>` : ''}${e.note ? `<div class="small note-line">📝 ${esc(e.note)}</div>` : ''}</li>`).join('')}
      </ul>
      ${vol ? `<p class="muted small">Total volume: ${Math.round(vol).toLocaleString()} ${wUnit()}</p>` : ''}
      ${w.notes ? `<p class="note small">${esc(w.notes)}</p>` : ''}
      <div class="ex-actions">
        <button class="btn small" data-action="repeat" data-id="${w.id}">Repeat</button>
        <button class="btn small" data-action="edit" data-id="${w.id}">Edit</button>
        <button class="btn small danger-ghost" data-action="delete" data-id="${w.id}">Delete</button>
      </div>
    </details>`;
}

export function render() {
  const map = byDate();
  const today = todayStr();
  const thisMonth = today.slice(0, 7);
  const all = sortedWorkouts();
  const monthCount = all.filter((w) => w.date.startsWith(thisMonth)).length;
  const weekCount = all.filter((w) => weekStart(w.date) === weekStart(today)).length;
  const daysTrained = Object.keys(map).length;
  const totalMin = all.reduce((a, w) => a + (w.durationMin || 0), 0);
  return `
    <section class="stats">
      <div class="stat"><b>${weekCount}</b><span>This week</span></div>
      <div class="stat"><b>${monthCount}</b><span>This month</span></div>
      <div class="stat"><b>${weekStreak(map)}</b><span>Week streak</span></div>
      <div class="stat"><b>${daysTrained}</b><span>Days trained</span></div>
    </section>
    <section class="card">
      ${monthCalendar({ year: view.y, month: view.m, levelFor: (d) => level(map[d]), action: 'day', navAction: 'nav' })}
      <div class="legend"><span class="cal-cell"></span>Rest <span class="cal-cell w1"></span><span class="cal-cell w2"></span><span class="cal-cell w3"></span><span class="cal-cell w4"></span>Longer workout</div>
    </section>
    <section class="card">
      <h3>Last 6 months</h3>
      ${yearStrip({ weeks: 26, levelFor: (d) => level(map[d]), action: 'day' })}
      <p class="muted small">${all.length} workouts · ${fmtDuration(totalMin)} total training time</p>
    </section>
    <h3 class="section-title">All workouts</h3>
    ${all.length ? all.map(workoutCard).join('') : '<p class="muted center">No workouts logged yet.</p>'}`;
}

const find = (id) => state.workouts.find((w) => w.id === id);

export const actions = {
  nav: (el) => {
    const d = new Date(view.y, view.m + Number(el.dataset.dir), 1);
    view = { y: d.getFullYear(), m: d.getMonth() };
    rerender();
  },
  day: (el) => {
    const date = el.dataset.date;
    const ws = state.workouts.filter((w) => w.date === date);
    openModal(`
      <div class="sheet-head"><h3>${esc(fmtLongDate(date))}</h3><button class="icon-btn" data-action="close">✕</button></div>
      ${ws.length ? ws.map(workoutCard).join('') : '<p class="muted">No workout logged on this day.</p>'}
      <button class="btn primary block" data-action="log">Log a workout on this day</button>`, {
      close: closeModal,
      log: () => { closeModal(); startWorkout({ name: 'Workout', date }); },
      repeat: actions.repeat, edit: actions.edit, delete: actions.delete,
    });
  },
  repeat: (el) => { closeModal(); repeatWorkout(find(el.dataset.id)); },
  edit: (el) => { closeModal(); editWorkout(find(el.dataset.id)); },
  delete: (el) => {
    const w = find(el.dataset.id);
    if (!w || !confirm(`Delete "${w.name}" from ${fmtLongDate(w.date)}?`)) return;
    state.workouts = state.workouts.filter((x) => x.id !== w.id);
    save();
    closeModal();
    rerender();
    toast('Workout deleted');
  },
};
