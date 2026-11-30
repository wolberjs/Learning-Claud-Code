import { state, save, replaceState, resetState } from '../store.js';
import { esc, todayStr, money } from '../util.js';
import { render as rerender, toast, go, applyTheme } from '../app.js';

export function render() {
  const s = state.alcohol.settings;
  return `
    <section class="card">
      <h3>Appearance</h3>
      <div class="seg">
        ${[['light', '☀️ Light'], ['dark', '🌙 Dark'], ['system', '📱 System']].map(([t, l]) => `<button class="${(state.settings.theme || 'light') === t ? 'on' : ''}" data-action="theme" data-t="${t}">${l}</button>`).join('')}
      </div>
    </section>
    <section class="card">
      <h3>Units</h3>
      <div class="seg">
        ${['lb', 'kg'].map((u) => `<button class="${state.settings.units === u ? 'on' : ''}" data-action="units" data-u="${u}">${u === 'lb' ? 'Pounds / miles' : 'Kilograms / km'}</button>`).join('')}
      </div>
    </section>
    <section class="card">
      <h3>Alcohol spending</h3>
      <p class="muted small">${s.amount ? `Baseline: ${money(s.amount)} per ${esc(s.period)}${s.costPerDrink ? ` · ${money(s.costPerDrink)} per drink` : ''}` : 'Not set yet.'}</p>
      <a class="btn block" href="#/alcohol" data-action="open-spend">Edit on the Alcohol tab</a>
    </section>
    <section class="card">
      <h3>Your data</h3>
      <p class="muted small">Everything is stored only on this device, in this browser. Nothing is uploaded anywhere. Export a backup now and then, especially before switching phones or clearing browser data.</p>
      <p class="small">${state.workouts.length} workouts · ${Object.keys(state.alcohol.log).length} alcohol log days</p>
      <button class="btn block" data-action="export">Export backup (.json)</button>
      <label class="btn block file-btn">Import backup<input type="file" accept="application/json,.json" data-change="import" hidden></label>
      <button class="btn block danger-ghost" data-action="reset">Delete all data</button>
    </section>
    <section class="card">
      <h3>Install on your phone</h3>
      <p class="small"><strong>iPhone (Safari):</strong> tap Share → <em>Add to Home Screen</em>.<br><strong>Android (Chrome):</strong> tap ⋮ → <em>Install app</em> or <em>Add to Home screen</em>.</p>
      <p class="muted small">Once installed, the app opens full-screen and works offline.</p>
    </section>`;
}

export const actions = {
  theme: (el) => { state.settings.theme = el.dataset.t; save(); applyTheme(el.dataset.t); rerender(); },
  units: (el) => { state.settings.units = el.dataset.u; save(); rerender(); },
  'open-spend': () => go('alcohol'),
  export: () => {
    const blob = new Blob([JSON.stringify({ ...state, active: state.active }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fitlog-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  reset: () => {
    if (!confirm('Delete ALL workouts, plans and alcohol logs from this device? This cannot be undone.')) return;
    if (!confirm('Are you absolutely sure? Consider exporting a backup first.')) return;
    resetState();
    rerender();
    toast('All data deleted');
  },
};

export const changes = {
  import: async (el) => {
    const file = el.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.workouts) || typeof data.alcohol !== 'object') throw new Error('This does not look like a backup from this app.');
      if (!confirm(`Replace your current data with this backup (${data.workouts.length} workouts)?`)) return;
      replaceState(data);
      rerender();
      toast('Backup restored');
    } catch (e) {
      alert('Import failed: ' + e.message);
    } finally {
      el.value = '';
    }
  },
};
