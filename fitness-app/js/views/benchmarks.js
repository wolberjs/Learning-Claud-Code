import { state } from '../store.js';
import { BENCHMARKS, getBenchmark, hasGear, attempts, benchmarkItem, GENERIC_WARMUP } from '../benchmarks.js';
import { setText } from '../workouts.js';
import { esc, fmtDate } from '../util.js';
import { startWorkout } from './train.js';

const LABELS = { barbell: 'barbell', pullup: 'pull-up bar', kettlebell: 'kettlebell', medball: 'wall ball', jumprope: 'jump rope', rower: 'rower', box: 'box' };

function scoreText(a) {
  return a ? `${setText(a.ex, a.set)} · ${fmtDate(a.date, { month: 'short', day: 'numeric', year: '2-digit' })}` : '—';
}

function card(b, gear) {
  const att = attempts(b.id);
  const lines = b.lines(state.settings.units);
  return `
    <section class="card bm-card">
      <div class="row-between">
        <div><div class="eyebrow">${esc(b.format)}${b.format === 'For Time' ? ` · cap ${b.minutes} min` : ` · ${b.minutes} min`}</div><h3>${esc(b.name)}</h3></div>
        ${att.list.length ? `<span class="pill">${att.list.length} attempt${att.list.length === 1 ? '' : 's'}</span>` : ''}
      </div>
      <ul class="wod">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <p class="muted small">Scaled: ${esc(b.scaled(state.settings.units))}</p>
      ${gear ? '' : `<p class="warn small">Needs: ${b.equip.filter((e) => !state.profile.equipment.includes(e)).map((e) => LABELS[e] || e).join(', ')}</p>`}
      ${att.list.length ? `
        <div class="stats compact two">
          <div class="stat"><b class="small-b">${esc(scoreText(att.bestRx))}</b><span>Best Rx</span></div>
          <div class="stat"><b class="small-b">${esc(scoreText(att.bestScaled))}</b><span>Best Scaled</span></div>
        </div>` : ''}
      <button class="btn ${gear ? 'primary' : ''} block" data-action="start" data-id="${b.id}">Start ${esc(b.name)}</button>
    </section>`;
}

export function render() {
  const eq = state.profile.equipment || [];
  const sorted = [...BENCHMARKS].sort((a, b) => hasGear(b, eq) - hasGear(a, eq));
  const ready = sorted.filter((b) => hasGear(b, eq)).length;
  return `
    <a class="link back-link" href="#/train">‹ Back to Train</a>
    <p class="muted small">Classic CrossFit tests. Repeat one every month or two to measure progress. Your best Rx and Scaled scores are tracked separately. ${ready} of ${BENCHMARKS.length} match your equipment (set it under Train → Edit plan).</p>
    ${sorted.map((b) => card(b, hasGear(b, eq))).join('')}`;
}

export const actions = {
  start: (el) => {
    const b = getBenchmark(el.dataset.id);
    if (b) startWorkout({ name: b.name, items: [GENERIC_WARMUP, benchmarkItem(b)] });
  },
};
