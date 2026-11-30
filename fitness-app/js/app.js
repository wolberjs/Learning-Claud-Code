import * as train from './views/train.js';
import * as plan from './views/plan.js';
import * as history from './views/history.js';
import * as progress from './views/progress.js';
import * as alcohol from './views/alcohol.js';
import * as settings from './views/settings.js';
import * as benchmarks from './views/benchmarks.js';
import { checkNewMilestones } from './milestones.js';
import { fmtSecs } from './util.js';
import { state } from './store.js';

const VIEWS = { train, plan, history, progress, alcohol, settings, benchmarks };
const TITLES = { train: 'Train', plan: 'Edit plan', benchmarks: 'Benchmarks', history: 'History', progress: 'Progress', alcohol: 'Alcohol', settings: 'Settings' };

const $view = document.getElementById('view');
const $title = document.getElementById('title');
const $subtitle = document.getElementById('subtitle');
const $modal = document.getElementById('modal');
let current = null;

export function currentRoute() {
  const r = location.hash.replace(/^#\/?/, '').split('?')[0];
  return VIEWS[r] ? r : 'train';
}

export function go(route) {
  if (currentRoute() === route) render();
  else location.hash = '#/' + route;
}

export function render({ keepScroll = true } = {}) {
  const route = currentRoute();
  const view = VIEWS[route];
  if (current && current !== view) current.unmount?.();
  const scroll = window.scrollY;
  const changed = current !== view;
  current = view;
  $title.textContent = view.title?.() || TITLES[route];
  $subtitle.textContent = view.subtitle?.() || '';
  const area = route === 'alcohol' ? 'alcohol' : route === 'progress' ? 'progress' : route === 'train' && state.active ? 'workout' : 'train';
  document.body.classList.remove('area-train', 'area-alcohol', 'area-progress', 'area-workout');
  document.body.classList.add('area-' + area);
  $view.innerHTML = view.render();
  const tab = route === 'plan' || route === 'benchmarks' ? 'train' : route; // these screens live under Train
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.route === tab));
  view.mount?.();
  checkNewMilestones(toast);
  window.scrollTo(0, changed || !keepScroll ? 0 : scroll);
}

// ---------- Theme ----------
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme || 'light';
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0B1020' : '#F6F7FB');
}
applyTheme(state.settings.theme || 'light');

// ---------- Modal ----------
let modalActions = {};
export function openModal(html, actions = {}) {
  modalActions = actions;
  $modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  $modal.hidden = false;
  document.body.classList.add('modal-open');
  const first = $modal.querySelector('[autofocus]');
  if (first) setTimeout(() => first.focus(), 50);
}
export function closeModal() {
  $modal.hidden = true;
  $modal.innerHTML = '';
  modalActions = {};
  document.body.classList.remove('modal-open');
}
$modal.addEventListener('click', (e) => { if (e.target === $modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$modal.hidden) closeModal(); });

// ---------- Toast ----------
let toastTimer;
export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2200);
}

// ---------- Rest timer ----------
const $rest = document.getElementById('rest');
let restEnd = 0, restTimer = null;
export function startRest(seconds) {
  if (!seconds) return;
  restEnd = Date.now() + seconds * 1000;
  showRest(true);
  tickRest();
  clearInterval(restTimer);
  restTimer = setInterval(tickRest, 250);
}
function showRest(on) {
  $rest.hidden = !on;
  document.documentElement.classList.toggle('resting', on);
}
function tickRest() {
  const left = (restEnd - Date.now()) / 1000;
  if (left <= 0) {
    clearInterval(restTimer);
    $rest.querySelector('.rest-time').textContent = 'Go!';
    navigator.vibrate?.([200, 100, 200]);
    setTimeout(() => { if (Date.now() >= restEnd) showRest(false); }, 2500);
    return;
  }
  $rest.querySelector('.rest-time').textContent = fmtSecs(left);
}
$rest.addEventListener('click', (e) => {
  const a = e.target.closest('[data-rest]')?.dataset.rest;
  if (a === 'add') { restEnd = Math.max(restEnd, Date.now()) + 15000; tickRest(); clearInterval(restTimer); restTimer = setInterval(tickRest, 250); }
  if (a === 'skip') { clearInterval(restTimer); showRest(false); }
});

// ---------- Event delegation ----------
function handler(kind, el, e) {
  const name = el.dataset[kind];
  const inModal = $modal.contains(el);
  const fn = (inModal && modalActions[name]) || current?.[kind === 'action' ? 'actions' : kind === 'input' ? 'inputs' : 'changes']?.[name];
  if (fn) fn(el, e);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (el) { e.preventDefault(); handler('action', el, e); }
});
document.addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (el) handler('input', el, e); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el) handler('change', el, e); });
document.addEventListener('submit', (e) => e.preventDefault());

window.addEventListener('hashchange', () => { closeModal(); render({ keepScroll: false }); });
document.getElementById('settings-btn').addEventListener('click', () => go('settings'));

render({ keepScroll: false });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW registration failed', e));
}
