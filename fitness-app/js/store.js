// All app data lives in this browser's localStorage, on your device only.

const KEY = 'fitlog.v1';

export const defaults = () => ({
  version: 1,
  settings: { units: 'lb', theme: 'light', event: { name: 'HYROX', date: '2027-03-27' } }, // event: race countdown on Train (null = hidden)
  profile: { goal: 'general', days: 3, minutes: 45, experience: 'intermediate', equipment: ['dumbbells', 'bench'] },
  plan: null,
  planCursor: 0,
  workouts: [],
  active: null,
  customExercises: [],
  maxes: {}, // exerciseId -> { weight, date } tested 1-rep maxes
  milestones: null, // ids of milestones already celebrated
  alcohol: {
    log: {}, // 'YYYY-MM-DD' -> { drinks: number, spent: number|null }
    settings: { amount: null, period: 'week', startDate: null, costPerDrink: null, weeklyLimit: null, dryDays: [], goalSince: null, goalName: '', goalAmount: null },
  },
});

function merge(base, saved) {
  const out = { ...base, ...saved };
  out.settings = { ...base.settings, ...(saved.settings || {}) };
  out.profile = { ...base.profile, ...(saved.profile || {}) };
  out.alcohol = {
    log: { ...(saved.alcohol?.log || {}) },
    settings: { ...base.alcohol.settings, ...(saved.alcohol?.settings || {}) },
  };
  if (!Array.isArray(out.workouts)) out.workouts = [];
  if (!Array.isArray(out.customExercises)) out.customExercises = [];
  if (!out.maxes || typeof out.maxes !== 'object') out.maxes = {};
  if (!Array.isArray(out.alcohol.settings.dryDays)) out.alcohol.settings.dryDays = [];
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) {
    console.error('Could not load saved data', e);
  }
  return defaults();
}

export let state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    alert('Could not save your data: ' + e.message);
  }
}

export function replaceState(obj) {
  state = merge(defaults(), obj);
  save();
}

export function resetState() {
  state = defaults();
  save();
}

// Ask the browser not to evict our storage when space runs low.
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
