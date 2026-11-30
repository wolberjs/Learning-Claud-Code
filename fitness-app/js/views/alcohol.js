import { state, save } from '../store.js';
import { esc, todayStr, addDays, daysBetween, weekStart, fmtLongDate, fmtDate, money, num } from '../util.js';
import { monthCalendar, yearStrip } from '../calendar.js';
import { render as rerender, openModal, closeModal, toast } from '../app.js';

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

function stats() {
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
      ${all.unpriced ? `<p class="warn small">${all.unpriced} drinking day${all.unpriced === 1 ? ' has' : 's have'} no cost entered. Add a cost per drink in <button class="link small" data-action="spend-settings">settings</button> or enter the amount spent on that day.</p>` : ''}
    </section>`;
}

export function render() {
  const today = todayStr();
  const t = A().log[today];
  const st = stats();
  return `
    ${savingsCard()}
    <section class="card">
      <div class="row-between"><h3>Today</h3><span class="pill ${t ? (t.drinks ? 'pill-warn' : 'pill-good') : ''}">${t ? (t.drinks ? `${t.drinks} drink${t.drinks === 1 ? '' : 's'}` : 'Alcohol-free') : 'Not logged'}</span></div>
      <div class="today-row">
        <button class="btn good" data-action="af-today">✓ Alcohol-free</button>
        <div class="stepper">
          <button class="icon-btn" data-action="drink" data-d="-1" aria-label="One fewer drink">−</button>
          <span>${t?.drinks ?? 0}</span>
          <button class="icon-btn" data-action="drink" data-d="1" aria-label="One more drink">+</button>
        </div>
      </div>
      <button class="link small" data-action="day" data-date="${today}">Add amount spent or edit today →</button>
    </section>
    <section class="stats">
      <div class="stat"><b>${st.since ?? '—'}</b><span>Days since last drink</span></div>
      <div class="stat"><b>${st.longest}</b><span>Longest alcohol-free run</span></div>
      <div class="stat"><b>${st.afMonth}</b><span>Alcohol-free days this month</span></div>
      <div class="stat"><b>${st.drinksWeek}</b><span>Drinks this week</span></div>
    </section>
    <section class="card">
      ${monthCalendar({ year: view.y, month: view.m, levelFor: (d) => level(A().log[d]), action: 'day', navAction: 'nav' })}
      <div class="legend"><span class="cal-cell"></span>Not logged <span class="cal-cell af"></span>Alcohol-free <span class="cal-cell d1"></span>1–2 <span class="cal-cell d2"></span>3–4 <span class="cal-cell d3"></span>5+</div>
      <p class="muted small center">Tap any day to log or change it.</p>
    </section>
    <section class="card">
      <h3>Last 6 months</h3>
      ${yearStrip({ weeks: 26, levelFor: (d) => level(A().log[d]), action: 'day' })}
      <p class="muted small">${st.drinksMonth} drink${st.drinksMonth === 1 ? '' : 's'} this month${st.lastDrink ? ` · last drink ${esc(fmtDate(st.lastDrink))}` : ''}</p>
    </section>`;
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
    <button class="btn primary block" data-action="save">Save</button>`, {
    close: closeModal,
    save: () => {
      s.amount = num(document.getElementById('s-amount').value);
      s.period = document.getElementById('s-period').value;
      s.startDate = document.getElementById('s-start').value || todayStr();
      s.costPerDrink = num(document.getElementById('s-cpd').value);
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
