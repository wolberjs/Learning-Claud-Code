import { state, save } from '../store.js';
import { sessionMetrics, sortedWorkouts, setText, wUnit, dUnit, liftMax, exName } from '../workouts.js';
import { insightsCard } from '../insights.js';
import { milestonesCard } from '../milestones.js';
import { esc, fmtDate, todayStr, weekStart, addDays, round, fmtSecs } from '../util.js';
import { lineChart, barChart } from '../charts.js';
import { render as rerender, openModal, closeModal, toast } from '../app.js';

let selected = null;
let metric = null;

const METRICS = {
  strength: [
    ['e1rm', 'Est. 1-rep max', () => wUnit()],
    ['topWeight', 'Heaviest set', () => wUnit()],
    ['volume', 'Volume', () => wUnit()],
    ['maxReps', 'Most reps', () => 'reps'],
  ],
  bodyweight: [
    ['maxReps', 'Most reps', () => 'reps'],
    ['totalReps', 'Total reps', () => 'reps'],
  ],
  timed: [
    ['maxSecs', 'Longest set', () => 's'],
    ['totalSecs', 'Total time', () => 's'],
  ],
  cardio: [
    ['distance', 'Distance', () => dUnit()],
    ['minutes', 'Duration', () => 'min'],
    ['pace', 'Pace', () => `min/${dUnit()}`],
  ],
};
METRICS.AMRAP = [['score', 'Rounds', () => 'rounds']];
METRICS['For Time'] = [['time', 'Time', () => '']];
METRICS.EMOM = [['rounds', 'Rounds completed', () => 'rounds']];
const LOWER_IS_BETTER = new Set(['pace', 'time']);

// exerciseId -> [{ date, ex }] oldest first
function history() {
  const map = new Map();
  for (const w of [...sortedWorkouts()].reverse()) {
    for (const ex of w.exercises) {
      if (!map.has(ex.exerciseId)) map.set(ex.exerciseId, { name: ex.name, kind: ex.kind, format: ex.format, sessions: [], lastDate: w.date });
      const h = map.get(ex.exerciseId);
      h.sessions.push({ date: w.date, ex });
      h.lastDate = w.date;
      h.name = ex.name;
    }
  }
  return map;
}

function groupFor(h) {
  if (h.kind === 'metcon') return h.format || 'AMRAP';
  if (h.kind === 'cardio' || h.kind === 'timed') return h.kind;
  const weighted = h.sessions.some((s) => s.ex.sets.some((x) => x.weight));
  return weighted ? 'strength' : 'bodyweight';
}

function fmtVal(key, v) {
  if (v == null) return '—';
  if (key === 'time') return fmtSecs(v);
  if (key === 'pace') return `${fmtSecs(v * 60)} /${dUnit()}`;
  if (key === 'maxSecs' || key === 'totalSecs') return v >= 120 ? fmtSecs(v) : `${v}s`;
  return `${round(v, 1).toLocaleString()}`;
}

export function render() {
  return `${prBoard()}${renderCharts()}${insightsCard()}${milestonesCard('training')}`;
}

// ---------- PR board + percentage calculator ----------

function prBoard() {
  const ids = new Set(Object.keys(state.maxes || {}));
  for (const w of state.workouts) for (const e of w.exercises) if (e.kind === 'strength' && e.sets.some((x) => x.weight)) ids.add(e.exerciseId);
  const rows = [...ids].map((id) => ({ id, name: exName(id, findName(id)), ...liftMax(id) })).filter((r) => r.value).sort((a, b) => a.name.localeCompare(b.name));
  if (!rows.length) return '';
  const row = (r) => `<button class="pr-row" data-action="calc" data-id="${esc(r.id)}"><span>${esc(r.name)}</span><span><b>${r.value}</b> ${wUnit()}<span class="muted small">${r.tested ? ' tested' : ' est.'}</span> ›</span></button>`;
  return `
    <section class="card">
      <div class="row-between"><h3>Personal records</h3><span class="muted small">1-rep max</span></div>
      ${rows.slice(0, 8).map(row).join('')}
      ${rows.length > 8 ? `<details><summary class="link small">Show all ${rows.length} lifts</summary>${rows.slice(8).map(row).join('')}</details>` : ''}
      <p class="muted small">Tap a lift for its percentage chart, or to enter a tested max. "est." is estimated from your best logged set.</p>
    </section>`;
}

function findName(id) {
  for (const w of state.workouts) for (const e of w.exercises) if (e.exerciseId === id) return e.name;
  return id;
}

export function openCalculator(id) {
  const u = wUnit();
  const inc = u === 'kg' ? 2.5 : 5;
  const m = liftMax(id);
  const name = exName(id, findName(id));
  const roundTo = (v) => Math.round(v / inc) * inc;
  const table = (max) => {
    if (!max) return '<p class="muted small">Enter your 1-rep max to see the chart.</p>';
    const pcts = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
    const reps = [3, 5, 8, 10];
    return `
      <table class="table pct-table"><thead><tr><th>%</th><th class="right">${u}</th><th>%</th><th class="right">${u}</th></tr></thead><tbody>
        ${pcts.slice(0, 6).map((p, k) => { const q = pcts[k + 6]; return `<tr><td>${p}%</td><td class="right"><b>${roundTo((max * p) / 100)}</b></td>${q ? `<td>${q}%</td><td class="right"><b>${roundTo((max * q) / 100)}</b></td>` : '<td></td><td></td>'}</tr>`; }).join('')}
      </tbody></table>
      <p class="small"><b>Estimated rep maxes:</b> ${reps.map((r) => `${r}RM ${roundTo(max / (1 + r / 30))}`).join(' · ')}</p>`;
  };
  openModal(`
    <div class="sheet-head"><h3>${esc(name)}</h3><button class="icon-btn" data-action="close">✕</button></div>
    <label>1-rep max (${u}) <input id="c-max" type="number" inputmode="decimal" min="0" step="any" value="${m.value ?? ''}"></label>
    <p class="muted small">${m.tested ? `Tested max saved${m.testedDate ? ` on ${esc(fmtDate(m.testedDate))}` : ''}.` : m.est ? `Estimated from your best logged set (heaviest: ${m.heaviest} ${u}).` : 'No sets logged yet. Enter a max to see the chart.'}${m.tested && m.est ? ` Estimate from logs: ${m.est} ${u}.` : ''}</p>
    <div id="c-table">${table(m.value)}</div>
    <p class="muted small">Weights are rounded to the nearest ${inc} ${u}.</p>
    <button class="btn primary block" data-action="save-max">Save as my tested 1RM</button>
    ${m.tested ? '<button class="btn block danger-ghost" data-action="clear-max">Clear tested max</button>' : ''}`, {
    close: closeModal,
    'save-max': () => {
      const v = parseFloat(document.getElementById('c-max').value);
      if (!(v > 0)) return toast('Enter a weight first');
      state.maxes[id] = { weight: v, date: todayStr() };
      save(); closeModal(); rerender(); toast('1RM saved');
    },
    'clear-max': () => { delete state.maxes[id]; save(); closeModal(); rerender(); },
  });
  document.getElementById('c-max').addEventListener('input', (e) => {
    document.getElementById('c-table').innerHTML = table(parseFloat(e.target.value) || 0);
  });
}

function renderCharts() {
  const hist = history();
  const today = todayStr();
  const thisWeek = weekStart(today);
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(thisWeek, -7 * (11 - i)));
  const counts = weeks.map((wk) => ({ label: fmtDate(wk, { month: 'numeric', day: 'numeric' }), value: state.workouts.filter((w) => weekStart(w.date) === wk).length }));

  if (!hist.size) {
    return `<section class="card"><h3>Workouts per week</h3>${barChart(counts, { label: 'Workouts per week' })}</section>
      <section class="card center"><p class="muted">Log a few workouts and your progress for each lift and activity will appear here.</p><a class="btn primary" href="#/train">Start training</a></section>`;
  }

  const ids = [...hist.keys()].sort((a, b) => hist.get(b).lastDate.localeCompare(hist.get(a).lastDate));
  if (!hist.has(selected)) selected = ids[0];
  const h = hist.get(selected);
  const group = groupFor(h);
  const metrics = METRICS[group];
  if (!metrics.some(([k]) => k === metric)) metric = metrics[0][0];
  const [, mLabel, mUnit] = metrics.find(([k]) => k === metric);

  const lowerBetter = LOWER_IS_BETTER.has(metric);
  let best = null;
  const points = [];
  for (const s of h.sessions) {
    const v = sessionMetrics(s.ex)[metric];
    if (v == null || (v === 0 && metric !== 'volume')) continue;
    const pr = best == null || (lowerBetter ? v < best : v > best);
    if (pr) best = v;
    points.push({ date: s.date, value: v, pr });
  }
  const first = points[0]?.value, last = points[points.length - 1]?.value;
  const change = points.length > 1 ? last - first : null;
  const pct = change != null && first ? (change / first) * 100 : null;
  const improving = change != null && (lowerBetter ? change < 0 : change > 0);

  return `
    <section class="card">
      <label>Exercise
        <select data-change="pick">${ids.map((id) => `<option value="${esc(id)}" ${id === selected ? 'selected' : ''}>${esc(hist.get(id).name)} (${hist.get(id).sessions.length})</option>`).join('')}</select>
      </label>
      <div class="chip-row">${metrics.map(([k, l]) => `<button class="chip ${k === metric ? 'on' : ''}" data-action="metric" data-k="${k}">${esc(l)}</button>`).join('')}</div>
      ${lineChart(points, { unit: mUnit(), label: mLabel })}
      <div class="stats compact">
        <div class="stat"><b>${fmtVal(metric, best)}</b><span>Best ${metric === 'pace' ? '' : esc(mUnit())}</span></div>
        <div class="stat"><b>${fmtVal(metric, last)}</b><span>Latest</span></div>
        <div class="stat"><b class="${change == null ? '' : improving ? 'up' : 'down'}">${change == null ? '—' : `${change > 0 ? '+' : ''}${metric === 'pace' ? round(change, 2) : round(change, 1)}`}</b><span>${pct != null ? `${pct > 0 ? '+' : ''}${round(pct, 0)}% ` : ''}since first</span></div>
      </div>
      ${h.kind === 'metcon' ? `<p class="muted small">Metcon charts fill in when you repeat the same workout (use <b>Repeat</b> in History).</p>` : ''}
      <p class="muted small">● Larger dots mark a new personal record.${group === 'strength' ? ' Est. 1-rep max uses the Epley formula, so it compares sets with different rep counts.' : ''}</p>
    </section>
    <section class="card">
      <h3>Sessions</h3>
      <table class="table">
        <thead><tr><th>Date</th><th>Sets</th><th class="right">${esc(mLabel)}</th></tr></thead>
        <tbody>
          ${[...h.sessions].reverse().map((s) => `<tr><td>${esc(fmtDate(s.date))}</td><td class="small">${esc(s.ex.sets.map((x) => setText(s.ex, x)).join(', '))}</td><td class="right">${fmtVal(metric, sessionMetrics(s.ex)[metric])}</td></tr>`).join('')}
        </tbody>
      </table>
    </section>
    <section class="card">
      <h3>Workouts per week</h3>
      ${barChart(counts, { label: 'Workouts per week' })}
    </section>`;
}

export const actions = {
  calc: (el) => openCalculator(el.dataset.id),
  metric: (el) => { metric = el.dataset.k; rerender(); },
};
export const changes = {
  pick: (el) => { selected = el.value; metric = null; rerender(); },
};
