// Plan: give every unit of income a job — income sources, a planned amount per category, and the 50/30/20 check.

import { money, moneyInput, parseMoney, percent } from '../scripts/money.js';
import { addMonths, monthName } from '../scripts/dates.js';
import { GROUPS, categoryRows, groupTotals, leftToAssign, plannedIncome, plannedSpending, spentByCategory } from '../scripts/budget-math.js';
import { sparkColumns } from '../scripts/charts.js';
import { esc, meter, monthSwitcher, pageHeading } from '../scripts/page-parts.js';
import { newId } from '../scripts/store.js';

function assignBanner(book) {
  const left = leftToAssign(book);
  const income = plannedIncome(book);
  const tone = left < 0 ? 'bad' : left === 0 ? 'good' : '';
  const words = left < 0
    ? `You have planned ${money(-left)} more than comes in. Trim a category below.`
    : left === 0
      ? 'Every unit of income has a job. That is a zero-based budget.'
      : `${money(left)} has no job yet. Give it to a goal, a debt or a category.`;
  return `<section class="assign ${tone}" id="assign-banner">
    <div><span class="stat-label">Income each month</span><strong>${money(income)}</strong></div>
    <div><span class="stat-label">Planned</span><strong>${money(plannedSpending(book))}</strong></div>
    <div><span class="stat-label">Left to assign</span><strong id="left-to-assign">${money(left)}</strong></div>
    <p>${words}</p>
  </section>`;
}

function history(book, month, categoryId) {
  const values = [];
  for (let back = 5; back >= 0; back -= 1) values.push(spentByCategory(book, addMonths(month, -back)).get(categoryId) || 0);
  return values;
}

function groupTable(book, month, group, rows) {
  const mine = rows.filter((row) => row.group === group.id);
  const planned = mine.reduce((sum, row) => sum + row.planned, 0);
  const spent = mine.reduce((sum, row) => sum + row.spent, 0);
  const body = mine.map((row) => `<tr>
      <th scope="row">${esc(row.name)}</th>
      <td class="num"><label class="visually-hidden" for="plan-${esc(row.id)}">Planned for ${esc(row.name)}</label><input id="plan-${esc(row.id)}" class="amount" inputmode="decimal" value="${moneyInput(row.planned)}" data-change="setPlanned" data-id="${esc(row.id)}"></td>
      <td class="num">${money(row.spent)}</td>
      <td class="num ${row.over ? 'bad' : ''}">${row.over ? `${money(-row.left)} over` : money(row.left)}</td>
      <td class="wide">${meter(row.spent, row.planned)}</td>
      <td class="wide" title="Last six months against the plan">${sparkColumns(history(book, month, row.id), row.planned)}</td>
      <td><button type="button" class="ghost" data-do="removeCategory" data-id="${esc(row.id)}" aria-label="Remove ${esc(row.name)}">×</button></td>
    </tr>`).join('');
  return `<section class="card plan-group ${group.id}">
    <header><h2><i class="swatch ${group.id}"></i>${esc(group.name)}</h2><span class="quiet">${esc(group.hint)}</span></header>
    <div class="scroll"><table class="ledger plan-table">
      <thead><tr><th scope="col">Category</th><th scope="col" class="num">Planned</th><th scope="col" class="num">Spent</th><th scope="col" class="num">Left</th><th scope="col" class="wide">Used</th><th scope="col" class="wide">6 months</th><th scope="col"><span class="visually-hidden">Remove</span></th></tr></thead>
      <tbody>${body || '<tr><td colspan="7" class="quiet">Nothing here yet — add a category below.</td></tr>'}</tbody>
      <tfoot><tr><th scope="row">${esc(group.name)} total</th><td class="num">${money(planned)}</td><td class="num">${money(spent)}</td><td class="num">${money(planned - spent)}</td><td colspan="3" class="wide"></td></tr></tfoot>
    </table></div>
  </section>`;
}

function ruleOfThumb(book, month) {
  const groups = groupTotals(book, month);
  const bars = groups.map((group) => {
    const share = Math.round(group.share);
    const verdict = group.id === 'future'
      ? (share >= group.guide ? 'on or above the guide' : `${group.guide - share} points under the guide`)
      : (share <= group.guide ? 'inside the guide' : `${share - group.guide} points over the guide`);
    return `<li><span class="row-name"><i class="swatch ${group.id}"></i>${esc(group.name)}</span>
      <span class="guidebar"><span class="fill ${group.id}" style="width:${Math.min(100, share)}%"></span><span class="mark" style="left:${group.guide}%" title="Guide: ${group.guide}%"></span></span>
      <span class="row-figure">${share}% <small>guide ${group.guide}% · ${verdict}</small></span></li>`;
  }).join('');
  return `<section class="card"><header><h2>The 50 / 30 / 20 check</h2><a href="#/guide">What is this?</a></header>
    <p class="quiet">Your planned amounts as a share of ${money(plannedIncome(book))} income. The tick on each bar is the rule-of-thumb share.</p>
    <ul class="rows thumb">${bars}</ul></section>`;
}

function incomeCard(book) {
  const rows = book.incomes.map((income) => `<li>
      <label class="visually-hidden" for="income-name-${esc(income.id)}">Income source</label>
      <input id="income-name-${esc(income.id)}" value="${esc(income.name)}" data-change="renameIncome" data-id="${esc(income.id)}">
      <label class="visually-hidden" for="income-${esc(income.id)}">Amount each month</label>
      <input id="income-${esc(income.id)}" class="amount" inputmode="decimal" value="${moneyInput(income.amount)}" data-change="setIncome" data-id="${esc(income.id)}">
      <button type="button" class="ghost" data-do="removeIncome" data-id="${esc(income.id)}" aria-label="Remove ${esc(income.name)}">×</button>
    </li>`).join('');
  return `<section class="card"><header><h2>Income each month</h2><span class="quiet">Take-home pay, after tax</span></header>
    <ul class="editlist">${rows}</ul>
    <form class="inline" data-submit="addIncome">
      <label>Source<input name="name" placeholder="e.g. Weekend shifts" required></label>
      <label>Each month<input name="amount" class="amount" inputmode="decimal" placeholder="0" required></label>
      <button type="submit">Add income</button>
    </form></section>`;
}

export function render(book, view) {
  const rows = categoryRows(book, view.month);
  return `${pageHeading('Monthly plan', `Give every unit of income a job, then watch ${esc(monthName(view.month))} against it. Change any planned amount and the totals follow.`, monthSwitcher(view.month))}
  ${assignBanner(book)}
  <div class="grid two">${incomeCard(book)}${ruleOfThumb(book, view.month)}</div>
  ${GROUPS.map((group) => groupTable(book, view.month, group, rows)).join('')}
  <section class="card"><header><h2>Add a category</h2></header>
    <form class="inline" data-submit="addCategory">
      <label>Name<input name="name" placeholder="e.g. Pet food" required></label>
      <label>Group<select name="group">${GROUPS.map((group) => `<option value="${group.id}">${esc(group.name)}</option>`).join('')}</select></label>
      <label>Planned each month<input name="planned" class="amount" inputmode="decimal" placeholder="0" required></label>
      <button type="submit">Add category</button>
    </form>
    <p class="quiet">${percent(plannedSpending(book), plannedIncome(book))}% of income is planned across ${book.categories.length} categories.</p>
  </section>`;
}

export const actions = {
  setPlanned(input, book) {
    const category = book.categories.find((item) => item.id === input.dataset.id);
    if (!category) return undefined;
    category.planned = parseMoney(input.value);
    return true;
  },
  removeCategory(button, book) {
    book.categories = book.categories.filter((item) => item.id !== button.dataset.id);
    return true;
  },
  addCategory(form, book) {
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    if (!name) return undefined;
    book.categories.push({ id: newId('cat'), name, group: String(data.get('group')), planned: parseMoney(data.get('planned')) });
    return true;
  },
  setIncome(input, book) {
    const income = book.incomes.find((item) => item.id === input.dataset.id);
    if (!income) return undefined;
    income.amount = parseMoney(input.value);
    return true;
  },
  renameIncome(input, book) {
    const income = book.incomes.find((item) => item.id === input.dataset.id);
    if (!income || !input.value.trim()) return false;
    income.name = input.value.trim();
    return true;
  },
  removeIncome(button, book) {
    book.incomes = book.incomes.filter((item) => item.id !== button.dataset.id);
    return true;
  },
  addIncome(form, book) {
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    if (!name) return undefined;
    book.incomes.push({ id: newId('inc'), name, amount: parseMoney(data.get('amount')) });
    return true;
  },
};
