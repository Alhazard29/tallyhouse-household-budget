// Small pieces of HTML every page shares. Pages build strings; main.js puts them on the page.

import { money } from './money.js';
import { addMonths, monthName } from './dates.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Make typed text safe to place inside HTML. */
export function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

export function pageHeading(title, lead, aside = '') {
  return `<div class="pagehead"><div><h1>${esc(title)}</h1><p class="lead">${lead}</p></div>${aside}</div>`;
}

/** Previous / next month buttons around the month's name. */
export function monthSwitcher(month) {
  return `<div class="monthswitch" role="group" aria-label="Month">
    <button type="button" data-do="month" data-step="-1" aria-label="${esc(monthName(addMonths(month, -1)))}">‹</button>
    <strong id="month-name">${esc(monthName(month))}</strong>
    <button type="button" data-do="month" data-step="1" aria-label="${esc(monthName(addMonths(month, 1)))}">›</button>
  </div>`;
}

export function statTile(label, value, note, tone = '') {
  return `<div class="stat ${tone}"><span class="stat-label">${esc(label)}</span><strong class="stat-value">${value}</strong><span class="stat-note">${note}</span></div>`;
}

/** A filled bar: how much of `whole` is used. Turns red once it goes over. */
export function meter(used, whole, label = '') {
  const share = whole > 0 ? Math.min(100, (used / whole) * 100) : used > 0 ? 100 : 0;
  const tone = used > whole ? 'over' : share >= 85 && used < whole ? 'near' : '';
  return `<span class="meter ${tone}" role="img" aria-label="${esc(label || `${money(used)} of ${money(whole)}`)}"><span style="width:${share.toFixed(1)}%"></span></span>`;
}

export function emptyNote(text, linkHref = '', linkText = '') {
  const link = linkHref ? ` <a href="${linkHref}">${esc(linkText)}</a>` : '';
  return `<p class="empty">${esc(text)}${link}</p>`;
}

export function categoryOptions(book, selected, withIncome = false) {
  const groups = [['needs', 'Needs'], ['wants', 'Wants'], ['future', 'Savings & debt']];
  const income = withIncome ? `<option value="income"${selected === 'income' ? ' selected' : ''}>Income</option>` : '';
  return income + groups.map(([id, name]) => {
    const options = book.categories.filter((category) => category.group === id)
      .map((category) => `<option value="${esc(category.id)}"${category.id === selected ? ' selected' : ''}>${esc(category.name)}</option>`).join('');
    return options ? `<optgroup label="${name}">${options}</optgroup>` : '';
  }).join('');
}
