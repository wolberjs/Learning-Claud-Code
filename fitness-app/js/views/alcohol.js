import { state, save } from '../store.js';
import { esc, todayStr, addDays, daysBetween, weekStart, fmtLongDate, fmtDate, money, num } from '../util.js';
import { monthCalendar, yearStrip } from '../calendar.js';
import { render as rerender, openModal, closeModal, toast } from '../app.js';
import { milestonesCard } from '../milestones.js';
import { insightsCard } from '../insights.js';

const now = new Date();
let view = { y: now.getFullYear(), m: now.getMonth() };

const PER_DAY_DIVISOR = { day: 1, week: 7, month: 365.25 / 12, year: 365.25 };
const PERIOD_LABEL = { day: 'day', week: 'week', month: 'month', year: 'year' };

const A = () => state.alcohol;

function level(entry) {
  if (!entry) return { cls: '', title: 'Not logged' };
  const d = entry.drinks || 0;
  const cls = d === 0 ? 'af' : d <= 2 ? 'd1' : d <= 4 ? 'd2' : 'd3';
  return { cls, title: d === 0 ? 'Alcohol-free' : `${d} drink${d === 1 ? '' : 's'}` };
}

function dayCost(entry, s) {
  if (!entry) return { cost: 0, unpriced: false };
  if (entry.spent != null) return { cost: entry.spent, unpriced: false };
  if (!entry.drinks) return { cost: 0, unpriced: false };
  if (s.costPerDrink != null) return { cost: entry.drinks * s.costPerDrink, unpriced: false };
  return { cost: 0, unpriced: true };
}

// Money saved = what you used to spend per day x days tracked - what you actually spent.
export function savings(fromDate) {
  const s = A().settings;
  if (!s.amount) return null;
  const today = todayStr();
  const start = [s.startDate || today, fromDate].filter(Boolean).sort().pop();
  if (start > today) return { saved: 0, baseline: 0, spent: 0, days: 0, unpriced: 0, perDay: s.amount / PER_DAY_DIVISOR[s.period] };
  const days = daysBetween(start, today) + 1;
  const perDay = s.amount / PER_DAY_DIVISOR[s.period];
  let spent = 0, unpriced = 0;
  for (const [d, entry] of Object.entries(A().log)) {
    if (d < start || d > today) continue;
    const c = dayCost(entry, s);
    spent += c.cost;
    if (c.unpriced) unpriced++;
  }
  const baseline = perDay * days;
  return { saved: baseline - spent, baseline, spent, days, unpriced, perDay };
}

export function alcoholStats() {
  const log = A().log;
  const today = todayStr();
  const month = today.slice(0, 7);
  const wk = weekStart(today);
  let drinksWeek = 0, drinksMonth = 0, afMonth = 0, lastDrink = null;
  for (const [d, e] of Object.entries(log)) {
    if (d > today) continue;
    if (e.drinks > 0 && (!lastDrink || d > lastDrink)) lastDrink = d;
    if (d.startsWith(month)) { drinksMonth += e.drinks || 0; if (!e.drinks) afMonth++; }
    if (d >= wk) drinksWeek += e.drinks || 0;
  }
  // Longest run of logged alcohol-free days
  const dates = Object.keys(log).filter((d) => d <= today).sort();
  let longest = 0, run = 0, prev = null;
  for (const d of dates) {
    if (log[d].drinks) { run = 0; prev = d; continue; }
    run = prev && addDays(prev, 1) === d && !log[prev].drinks ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const firstLog = dates[0];
  const since = lastDrink ? daysBetween(lastDrink, today) : firstLog ? daysBetween(firstLog, today) + (log[firstLog].drinks ? 0 : 1) : null;
  return { drinksWeek, drinksMonth, afMonth, since, longest, lastDrink };
}

function goalBar(saved) {
  const s = A().settings;
  if (!s.goalAmount) return '<button class="link small" data-action="spend-settings">🎯 Add something to save for →</button>';
  const pct = Math.max(0, Math.min(100, (saved / s.goalAmount) * 100));
  const done = saved >= s.goalAmount;
  return `
    <div class="goal-bar">
      <div class="row-between small"><span>🎯 ${esc(s.goalName || 'Savings goal')}</span><span>${money(Math.max(0, saved))} / ${money(s.goalAmount)}</span></div>
      <div class="pbar"><span style="width:${pct}%"></span></div>
      ${done ? '<p class="small up">Goal reached! Treat yourself, then set a new one. 🎉</p>' : `<p class="muted small">${money(s.goalAmount - Math.max(0, saved))} to go</p>`}
    </div>`;
}

// ---------- Weekly goal: drink limit + planned alcohol-free days ----------

export const hasGoal = () => A().settings.weeklyLimit != null || A().settings.dryDays.length > 0;

// Status of the Sunday-starting week that begins on ws
export function weekStatus(ws) {
  const s = A().settings;
  const log = A().log;
  const today = todayStr();
  let drinks = 0, plannedSoFar = 0, kept = 0, broken = 0, logged = 0;
  const cells = Array.from({ length: 7 }, (_, k) => {
    const d = addDays(ws, k);
    const e = log[d];
    const planned = s.dryDays.includes(k);
    const future = d > today;
    if (e) { drinks += e.drinks || 0; logged++; }
    if (planned && !future) { plannedSoFar++; if (e && !e.drinks) kept++; if (e?.drinks) broken++; }
    const cls = future ? 'future' : !e ? 'unlogged' : e.drinks ? (planned ? 'broken' : 'drank') : 'kept';
    return { d, k, planned, cls };
  });
  const limitOk = s.weeklyLimit == null || drinks <= s.weeklyLimit;
  return { ws, cells, drinks, plannedSoFar, kept, broken, logged, limitOk, met: limitOk && broken === 0, complete: addDays(ws, 6) < today };
}

// Completed weeks since the goal was set, counting only weeks with at least 5 days logged
export function goalWeeks() {
  const since = A().settings.goalSince;
  if (!since || !hasGoal()) return [];
  const out = [];
  for (let ws = weekStart(since); addDays(ws, 6) < todayStr(); ws = addDays(ws, 7)) {
    const st = weekStatus(ws);
    if (st.logged >= 5) out.push(st);
  }
  return out;
}

function goalCard() {
  const s = A().settings;
  if (!hasGoal()) {
    return `
      <section class="card">
        <h3>Weekly goal</h3>
        <p class="muted small">Set a weekly drink limit and choose your planned alcohol-free days. The calendar marks those days so you can plan ahead.</p>
        <button class="btn block" data-action="goal-settings">Set a weekly goal</button>
      </section>`;
  }
  const st = weekStatus(weekStart(todayStr()));
  const past = goalWeeks();
  const recent = past.slice(-4);
  const pct = s.weeklyLimit ? Math.min(100, (st.drinks / s.weeklyLimit) * 100) : 0;
  return `
    <section class="card">
      <div class="row-between"><h3>This week's goal</h3><button class="link small" data-action="goal-settings">Edit</button></div>
      ${s.weeklyLimit != null ? `
        <div class="row-between small"><span>Drinks</span><span class="${st.limitOk ? '' : 'down'}"><b>${st.drinks}</b> of ${s.weeklyLimit}</span></div>
        <div class="pbar ${st.limitOk ? '' : 'over'}"><span style="width:${s.weeklyLimit === 0 ? (st.drinks ? 100 : 0) : pct}%"></span></div>` : ''}
      <div class="week-dots">
        ${st.cells.map((c) => `<button class="wd ${c.cls} ${c.planned ? 'planned' : ''}" data-action="day" data-date="${c.d}" ${c.cls === 'future' ? 'disabled' : ''}><span>${'SMTWTFS'[c.k]}</span></button>`).join('')}
      </div>
      <p class="muted small">${s.dryDays.length ? `Planned alcohol-free days kept: <b>${st.kept}</b> of ${st.plannedSoFar} so far${st.broken ? ` · ${st.broken} missed` : ''}.` : 'No planned alcohol-free days set.'} Ringed days are planned alcohol-free.</p>
      ${recent.length ? `<p class="small">Goal met <b>${recent.filter((w) => w.met).length} of the last ${recent.length}</b> week${recent.length === 1 ? '' : 's'}.</p>` : ''}
    </section>`;
}

function openGoalSettings() {
  const s = A().settings;
  let limit = s.weeklyLimit;
  const days = new Set(s.dryDays);
  const paint = () => {
    document.getElementById('g-limit').textContent = limit == null ? 'No limit' : `${limit} drink${limit === 1 ? '' : 's'}`;
  };
  openModal(`
    <div class="sheet-head"><h3>Weekly goal</h3><button class="icon-btn" data-action="close">✕</button></div>
    <div class="field-label">Weekly drink limit</div>
    <div class="stepper big-stepper">
      <button class="icon-btn" data-action="dec">−</button><span id="g-limit" class="small-span"></span><button class="icon-btn" data-action="inc">+</button>
    </div>
    <div class="field-label">Planned alcohol-free days</div>
    <div class="chip-row">
      ${'SMTWTFS'.split('').map((l, k) => `<label class="chip toggle"><input type="checkbox" class="g-day" value="${k}" ${days.has(k) ? 'checked' : ''}><span>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][k]}</span></label>`).join('')}
    </div>
    <p class="muted small">A week counts as "goal met" when you stay within the limit and keep every planned alcohol-free day. Weeks need at least 5 logged days to count.</p>
    <button class="btn primary block" data-action="save">Save goal</button>
    ${hasGoal() ? '<button class="btn block danger-ghost" data-action="clear">Remove goal</button>' : ''}`, {
    close: closeModal,
    dec: () => { limit = limit == null ? null : limit === 0 ? null : limit - 1; paint(); },
    inc: () => { limit = limit == null ? 0 : limit + 1; paint(); },
    save: () => {
      s.weeklyLimit = limit;
      s.dryDays = [...document.querySelectorAll('#modal .g-day:checked')].map((c) => Number(c.value)).sort();
      if (!s.goalSince) s.goalSince = weekStart(todayStr());
      save(); closeModal(); rerender(); toast('Weekly goal saved');
    },
    clear: () => { s.weeklyLimit = null; s.dryDays = []; s.goalSince = null; save(); closeModal(); rerender(); },
  });
  paint();
}

function savingsCard() {
  const s = A().settings;
  if (!s.amount) {
    return `
      <section class="card hero">
        <div class="eyebrow">Money saved</div>
        <h2>See how much you're saving</h2>
        <p class="muted small">Enter what you used to spend on alcohol on average. The app compares that with what you actually spend from your start date.</p>
        <button class="btn primary block" data-action="spend-settings">Add my average spending</button>
      </section>`;
  }
  const all = savings();
  const monthStart = todayStr().slice(0, 8) + '01';
  const month = savings(monthStart);
  const yearly = all.days >= 7 ? (all.saved / all.days) * 365 : null;
  return `
    <section class="card hero savings">
      <div class="row-between"><div class="eyebrow">Money saved</div><button class="link small" data-action="spend-settings">Edit</button></div>
      <div class="big ${all.saved < 0 ? 'down' : ''}">${money(all.saved)}</div>
      <p class="muted small">Since ${esc(fmtDate(s.startDate || todayStr(), { month: 'short', day: 'numeric', year: 'numeric' }))} · ${all.days} day${all.days === 1 ? '' : 's'} · based on ${money(s.amount)}/${PERIOD_LABEL[s.period]} before</p>
      <div class="stats compact">
        <div class="stat"><b>${money(month.saved)}</b><span>This month</span></div>
        <div class="stat"><b>${money(all.spent)}</b><span>Spent since start</span></div>
        <div class="stat"><b>${yearly != null ? money(yearly) : '—'}</b><span>Yearly pace</span></div>
      </div>
      ${goalBar(all.saved)}
      ${all.unpriced ? `<p class="warn small">${all.unpriced} drinking day${all.unpriced === 1 ? ' has' : 's have'} no cost entered. Add a cost per drink in <button class="link small" data-action="spend-settings">settings</button> or enter the amount spent on that day.</p>` : ''}
    </section>`;
}

export const title = () => 'Alcohol';
export const subtitle = () => {
  const st = alcoholStats();
  return st.since ? `${st.since} day${st.since === 1 ? '' : 's'} alcohol-free 🌱` : 'One day at a time';
};

export function render() {
  const today = todayStr();
  const t = A().log[today];
  const st = alcoholStats();
  return `
    ${savingsCard()}
    <div class="quick">
      <button class="btn-af ${t && !t.drinks ? 'on' : ''}" data-action="af-today"><i>✓</i>${t && !t.drinks ? 'Alcohol-free today!' : 'Alcohol-free today'}</button>
      <div class="stepper">
        <button class="icon-btn" data-action="drink" data-d="-1" aria-label="One fewer drink">−</button>
        <span>${t?.drinks ?? 0}</span>
        <button class="icon-btn" data-action="drink" data-d="1" aria-label="One more drink">+</button>
      </div>
    </div>
    <p class="center" style="margin:-4px 0 14px"><button class="link small" data-action="day" data-date="${today}">${t ? (t.drinks ? `${t.drinks} drink${t.drinks === 1 ? '' : 's'} today · ` : '') : ''}Add amount spent or edit today →</button></p>
    ${goalCard()}
    <section class="stats">
      <div class="stat"><b>${st.since ?? '—'}</b><span>Days since last drink</span></div>
      <div class="stat"><b>${st.longest}</b><span>Longest alcohol-free run</span></div>
      <div class="stat"><b>${st.afMonth}</b><span>Alcohol-free days this month</span></div>
      <div class="stat"><b>${st.drinksWeek}</b><span>Drinks this week</span></div>
    </section>
    <section class="card">
      ${monthCalendar({ year: view.y, month: view.m, levelFor: (d) => level(A().log[d]), markFor: plannedMark, action: 'day', navAction: 'nav' })}
      <div class="legend"><span class="cal-cell"></span>Not logged <span class="cal-cell af"></span>Alcohol-free <span class="cal-cell d1"></span>1–2 <span class="cal-cell d2"></span>3–4 <span class="cal-cell d3"></span>5+${A().settings.dryDays.length ? ' <span class="cal-cell planned"></span>Planned dry' : ''}</div>
      <p class="muted small center">Tap any day to log or change it.</p>
    </section>
    <section class="card">
      <h3>Last 6 months</h3>
      ${yearStrip({ weeks: 26, levelFor: (d) => level(A().log[d]), action: 'day' })}
      <p class="muted small">${st.drinksMonth} drink${st.drinksMonth === 1 ? '' : 's'} this month${st.lastDrink ? ` · last drink ${esc(fmtDate(st.lastDrink))}` : ''}</p>
    </section>
    ${milestonesCard('alcohol')}
    ${insightsCard({ compact: true })}`;
}

// Ring planned alcohol-free days on the calendar (from the week the goal started)
function plannedMark(d) {
  const s = A().settings;
  if (!s.goalSince || d < s.goalSince) return '';
  return s.dryDays.includes(new Date(d + 'T12:00').getDay()) ? 'planned' : '';
}

function setDay(date, drinks, spent) {
  const prev = A().log[date];
  A().log[date] = { drinks: Math.max(0, drinks), spent: spent === undefined ? prev?.spent ?? null : spent };
  if (!A().settings.startDate) A().settings.startDate = date < todayStr() ? date : todayStr();
  save();
}

function openSpendSettings() {
  const s = A().settings;
  openModal(`
    <div class="sheet-head"><h3>Alcohol spending</h3><button class="icon-btn" data-action="close">✕</button></div>
    <p class="muted small">Enter what you used to spend on average. Savings are counted from the start date.</p>
    <div class="grid2">
      <label>Average spend ($) <input id="s-amount" type="number" inputmode="decimal" min="0" step="any" value="${s.amount ?? 100}" placeholder="e.g. 100" autofocus></label>
      <label>Per <select id="s-period">${Object.keys(PERIOD_LABEL).map((p) => `<option value="${p}" ${p === (s.amount ? s.period : 'month') ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    </div>
    <label>Start counting from <input id="s-start" type="date" max="${todayStr()}" value="${esc(s.startDate || todayStr())}"></label>
    <label>Typical cost per drink ($), optional <input id="s-cpd" type="number" inputmode="decimal" min="0" step="any" value="${s.costPerDrink ?? ''}" placeholder="e.g. 8"></label>
    <p class="muted small">On days you drink, the app subtracts the amount you entered for that day. If you didn't enter one, it uses drinks × cost per drink.</p>
    <div class="field-label">🎯 Saving for something? (optional)</div>
    <div class="grid2">
      <label>What <input id="s-goal-name" value="${esc(s.goalName || '')}" placeholder="e.g. New shoes"></label>
      <label>Cost ($) <input id="s-goal-amt" type="number" inputmode="decimal" min="0" step="any" value="${s.goalAmount ?? ''}" placeholder="e.g. 150"></label>
    </div>
    <button class="btn primary block" data-action="save">Save</button>`, {
    close: closeModal,
    save: () => {
      s.amount = num(document.getElementById('s-amount').value);
      s.period = document.getElementById('s-period').value;
      s.startDate = document.getElementById('s-start').value || todayStr();
      s.costPerDrink = num(document.getElementById('s-cpd').value);
      s.goalName = document.getElementById('s-goal-name').value.trim();
      s.goalAmount = num(document.getElementById('s-goal-amt').value);
      save(); closeModal(); rerender(); toast('Spending saved');
    },
  });
}

export const actions = {
  nav: (el) => {
    const d = new Date(view.y, view.m + Number(el.dataset.dir), 1);
    view = { y: d.getFullYear(), m: d.getMonth() };
    rerender();
  },
  'af-today': () => { setDay(todayStr(), 0, null); rerender(); toast('Alcohol-free day logged 🎉'); },
  drink: (el) => {
    const t = A().log[todayStr()];
    if (!t && Number(el.dataset.d) < 0) return;
    setDay(todayStr(), (t?.drinks || 0) + Number(el.dataset.d));
    rerender();
  },
  'spend-settings': openSpendSettings,
  'goal-settings': openGoalSettings,
  day: (el) => {
    const date = el.dataset.date;
    const e = A().log[date];
    let drinks = e?.drinks ?? 0;
    openModal(`
      <div class="sheet-head"><h3>${esc(fmtLongDate(date))}</h3><button class="icon-btn" data-action="close">✕</button></div>
      <div class="field-label">Drinks</div>
      <div class="stepper big-stepper">
        <button class="icon-btn" data-action="dec">−</button><span id="d-count">${drinks}</span><button class="icon-btn" data-action="inc">+</button>
      </div>
      <label>Amount spent ($), optional <input id="d-spent" type="number" inputmode="decimal" min="0" step="any" value="${e?.spent ?? ''}" placeholder="Leave blank to estimate"></label>
      <button class="btn primary block" data-action="save">Save</button>
      ${e ? '<button class="btn block danger-ghost" data-action="clear">Remove entry</button>' : ''}`, {
      close: closeModal,
      dec: () => { drinks = Math.max(0, drinks - 1); document.getElementById('d-count').textContent = drinks; },
      inc: () => { drinks += 1; document.getElementById('d-count').textContent = drinks; },
      save: () => { setDay(date, drinks, num(document.getElementById('d-spent').value)); closeModal(); rerender(); },
      clear: () => { delete A().log[date]; save(); closeModal(); rerender(); },
    });
  },
};
