// Tiny dependency-free SVG charts.
import { fmtDate, parseDate, esc } from './util.js';

function niceTicks(min, max, count = 4) {
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) || step0;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(6));
  return ticks;
}

const fmtTick = (v) => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(+v.toFixed(1)));

// points: [{ date: 'YYYY-MM-DD', value: number, pr?: bool }]
export function lineChart(points, { unit = '', label = '' } = {}) {
  if (!points.length) return '<p class="muted small">No data yet.</p>';
  const W = 340, H = 190, L = 42, R = 14, Tp = 14, B = 28;
  const xs = points.map((p) => parseDate(p.date).getTime());
  const ys = points.map((p) => p.value);
  const xMin = Math.min(...xs), xMax = Math.max(...xs);
  const ticks = niceTicks(Math.min(...ys), Math.max(...ys));
  const yMin = ticks[0], yMax = ticks[ticks.length - 1];
  const sx = (x) => (xMax === xMin ? (L + W - R) / 2 : L + ((x - xMin) / (xMax - xMin)) * (W - L - R));
  const sy = (y) => Tp + (1 - (y - yMin) / (yMax - yMin || 1)) * (H - Tp - B);
  const coords = points.map((p, i) => [sx(xs[i]), sy(ys[i])]);
  const path = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${path} L${coords[coords.length - 1][0].toFixed(1)},${H - B} L${coords[0][0].toFixed(1)},${H - B} Z`;
  const grid = ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}"/><text class="axis" x="${L - 6}" y="${sy(t) + 4}" text-anchor="end">${fmtTick(t)}</text>`).join('');
  const dots = coords.map(([x, y], i) => `<circle class="${points[i].pr ? 'dot pr' : 'dot'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${points[i].pr ? 4.5 : 3}"><title>${esc(fmtDate(points[i].date))}: ${+points[i].value.toFixed(2)} ${esc(unit)}</title></circle>`).join('');
  const first = points[0].date, last = points[points.length - 1].date;
  const xl = `<text class="axis" x="${L}" y="${H - 8}" text-anchor="start">${esc(fmtDate(first))}</text>` +
    (first !== last ? `<text class="axis" x="${W - R}" y="${H - 8}" text-anchor="end">${esc(fmtDate(last))}</text>` : '');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} over time">${grid}<path class="area" d="${area}"/><path class="line" d="${path}"/>${dots}${xl}</svg>`;
}

// values: [{ label, value }]
export function barChart(values, { label = '' } = {}) {
  const W = 340, H = 150, L = 26, R = 6, Tp = 10, B = 24;
  const max = Math.max(1, ...values.map((v) => v.value));
  const ticks = niceTicks(0, max, 3);
  const top = ticks[ticks.length - 1];
  const bw = (W - L - R) / values.length;
  const sy = (y) => Tp + (1 - y / top) * (H - Tp - B);
  const grid = ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}"/><text class="axis" x="${L - 5}" y="${sy(t) + 4}" text-anchor="end">${fmtTick(t)}</text>`).join('');
  const bars = values.map((v, i) => {
    const x = L + i * bw + bw * 0.18;
    const y = sy(v.value);
    const showLabel = values.length <= 8 || (values.length - 1 - i) % 2 === 0;
    const lab = !showLabel ? '' : `<text class="axis" x="${x + bw * 0.32}" y="${H - 8}" text-anchor="middle">${esc(v.label)}</text>`;
    return `<rect class="bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${Math.max(0, H - B - y).toFixed(1)}" rx="2"><title>${esc(v.label)}: ${v.value}</title></rect>${lab}`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${grid}${bars}</svg>`;
}
