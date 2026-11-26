// Charts drawn as inline SVG strings: no library, colours come from the stylesheet.

import { money } from './money.js';
import { esc } from './page-parts.js';

function niceCeiling(value) {
  if (value <= 0) return 100;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const factor of [1, 1.2, 1.6, 2, 3, 4, 6, 8, 10]) if (value <= factor * step) return factor * step;
  return 10 * step;
}

function gridLines(top, left, right, base, height) {
  let lines = '';
  for (let tick = 0; tick <= 4; tick += 1) {
    const y = base - (height * tick) / 4;
    lines += `<line class="gridline" x1="${left}" x2="${right}" y1="${y}" y2="${y}"/><text class="tick" x="${left - 8}" y="${y + 4}" text-anchor="end">${money((top * tick) / 4)}</text>`;
  }
  return lines;
}

/** Paired columns, money in and money out, one pair per month. */
export function cashFlowChart(series, labelOf) {
  const width = 640, height = 260, left = 62, right = 628, base = 220, plot = 190;
  const top = niceCeiling(Math.max(...series.map((point) => Math.max(point.income, point.spent)), 1));
  const slot = (right - left) / series.length;
  const bar = Math.min(34, slot * 0.32);
  const columns = series.map((point, index) => {
    const x = left + slot * index + slot / 2;
    const inHeight = (point.income / top) * plot;
    const outHeight = (point.spent / top) * plot;
    return `<g><title>${esc(labelOf(point.month))}: in ${money(point.income)}, out ${money(point.spent)}</title>
      <rect class="bar-in" x="${x - bar - 2}" y="${base - inHeight}" width="${bar}" height="${inHeight}" rx="3"/>
      <rect class="bar-out" x="${x + 2}" y="${base - outHeight}" width="${bar}" height="${outHeight}" rx="3"/>
      <text class="axis" x="${x}" y="${base + 20}" text-anchor="middle">${esc(labelOf(point.month))}</text></g>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Money in and money out for the last ${series.length} months">${gridLines(top, left, right, base, plot)}${columns}</svg>`;
}

/** A ring split into parts; `centre` is the big figure in the hole. */
export function ringChart(parts, centre, caption) {
  const total = parts.reduce((sum, part) => sum + part.value, 0) || 1;
  const radius = 54, around = 2 * Math.PI * radius;
  let turned = 0;
  const arcs = parts.map((part) => {
    const length = (part.value / total) * around;
    const arc = `<circle class="ring ${part.tone}" r="${radius}" cx="80" cy="80" stroke-dasharray="${length.toFixed(2)} ${(around - length).toFixed(2)}" stroke-dashoffset="${(-turned).toFixed(2)}"><title>${esc(part.label)}: ${money(part.value)}</title></circle>`;
    turned += length;
    return arc;
  }).join('');
  return `<svg class="ringchart" viewBox="0 0 160 160" role="img" aria-label="${esc(caption)}"><g transform="rotate(-90 80 80)">${arcs}</g><text class="ring-figure" x="80" y="80" text-anchor="middle">${centre}</text><text class="ring-caption" x="80" y="98" text-anchor="middle">${esc(caption)}</text></svg>`;
}

/** Falling balance lines: each line is a list of totals, one per month. */
export function balanceChart(lines, monthLabelAt) {
  const width = 640, height = 270, left = 62, right = 628, base = 228, plot = 198;
  const longest = Math.max(...lines.map((line) => line.points.length), 2);
  const top = niceCeiling(Math.max(...lines.map((line) => line.points[0] || 0), 1));
  const x = (index) => left + ((right - left) * index) / (longest - 1);
  const y = (value) => base - (value / top) * plot;
  const paths = lines.map((line) => {
    const route = line.points.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join(' ');
    const end = line.points.length - 1;
    return `<path class="line ${line.tone}" d="${route}"/><circle class="dot ${line.tone}" cx="${x(end).toFixed(1)}" cy="${y(line.points[end]).toFixed(1)}" r="4"><title>${esc(line.name)}</title></circle>`;
  }).join('');
  let ticks = '';
  const stride = Math.max(1, Math.ceil((longest - 1) / 6));
  for (let index = 0; index < longest; index += stride) ticks += `<text class="axis" x="${x(index).toFixed(1)}" y="${base + 20}" text-anchor="middle">${esc(monthLabelAt(index))}</text>`;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Total owed, month by month">${gridLines(top, left, right, base, plot)}${paths}${ticks}</svg>`;
}

/** A row of small columns for one category's last months, with the plan as a line. */
export function sparkColumns(values, planned) {
  const top = Math.max(...values, planned, 1);
  const columns = values.map((value, index) => {
    const tall = (value / top) * 30;
    return `<rect class="${value > planned ? 'bar-out' : 'bar-in'}" x="${index * 11}" y="${32 - tall}" width="8" height="${tall}" rx="1.5"/>`;
  }).join('');
  const line = 32 - (planned / top) * 30;
  return `<svg class="spark" viewBox="0 0 ${values.length * 11} 34" aria-hidden="true">${columns}<line class="plan-line" x1="0" x2="${values.length * 11}" y1="${line}" y2="${line}"/></svg>`;
}
