// Shared month-calendar and year-strip heat maps.
import { dateStr, todayStr, MONTHS, addDays, weekStart, esc, fmtDate } from './util.js';

// levelFor(dateString) -> { cls: string, title: string } ; cls '' = no data
export function monthCalendar({ year, month, levelFor, markFor, action, navAction }) {
  const first = new Date(year, month, 1);
  const lead = first.getDay(); // Sunday first
  const daysIn = new Date(year, month + 1, 0).getDate();
  const today = todayStr();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span class="cal-cell empty"></span>');
  for (let d = 1; d <= daysIn; d++) {
    const ds = dateStr(new Date(year, month, d));
    const future = ds > today;
    const { cls = '', title = '' } = future ? {} : levelFor(ds);
    const mark = markFor ? markFor(ds) : '';
    cells.push(`<button class="cal-cell ${cls} ${mark} ${ds === today ? 'today' : ''} ${future ? 'future' : ''}" ${future ? 'disabled' : `data-action="${action}" data-date="${ds}"`} title="${esc(title)}"><span>${d}</span></button>`);
  }
  const now = new Date();
  const atCurrent = year === now.getFullYear() && month === now.getMonth();
  return `
    <div class="cal-nav">
      <button class="icon-btn" data-action="${navAction}" data-dir="-1" aria-label="Previous month">‹</button>
      <strong>${MONTHS[month]} ${year}</strong>
      <button class="icon-btn" data-action="${navAction}" data-dir="1" aria-label="Next month" ${atCurrent ? 'disabled' : ''}>›</button>
    </div>
    <div class="cal-grid">
      ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span class="cal-dow">${d}</span>`).join('')}
      ${cells.join('')}
    </div>`;
}

// GitHub-style strip of the last N weeks (columns = weeks, rows = Sun..Sat)
export function yearStrip({ weeks = 26, levelFor, action }) {
  const today = todayStr();
  const start = addDays(weekStart(today), -7 * (weeks - 1));
  const cols = [];
  let monthLabels = '';
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) {
    const colStart = addDays(start, w * 7);
    const m = Number(colStart.slice(5, 7)) - 1;
    if (m !== lastMonth) { monthLabels += `<span style="grid-column:${w + 1}">${MONTHS[m].slice(0, 3)}</span>`; lastMonth = m; }
    let col = '';
    for (let d = 0; d < 7; d++) {
      const ds = addDays(colStart, d);
      if (ds > today) { col += '<span class="ys-cell future"></span>'; continue; }
      const { cls = '', title = '' } = levelFor(ds);
      col += `<span class="ys-cell ${cls}" ${action ? `data-action="${action}" data-date="${ds}"` : ''} title="${esc(fmtDate(ds) + (title ? ': ' + title : ''))}"></span>`;
    }
    cols.push(`<div class="ys-col">${col}</div>`);
  }
  return `<div class="ys-wrap" style="--weeks:${weeks}"><div class="ys-months">${monthLabels}</div><div class="ys-grid">${cols.join('')}</div></div>`;
}
