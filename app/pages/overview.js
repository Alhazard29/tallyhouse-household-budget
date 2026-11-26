// Overview: the month at a glance — what came in, what went out, what is left, and what needs attention.

import { money, percent } from '../scripts/money.js';
import { dayLabel, isoDay, monthName, monthShort } from '../scripts/dates.js';
import { billsFor, categoryRows, groupTotals, incomeReceived, monthSeries, plannedIncome, totalSpent } from '../scripts/budget-math.js';
import { cashFlowChart, ringChart } from '../scripts/charts.js';
import { emptyNote, esc, meter, monthSwitcher, pageHeading, statTile } from '../scripts/page-parts.js';

function statRow(book, month) {
  const income = incomeReceived(book, month);
  const spent = totalSpent(book, month);
  const planned = plannedIncome(book);
  const groups = groupTotals(book, month);
  const setAside = groups.find((group) => group.id === 'future').spent;
  const dayToDay = spent - setAside;
  const left = income - spent;
  return `<section class="stats" aria-label="This month in four figures">
    ${statTile('Money in', money(income), `of ${money(planned)} expected`)}
    ${statTile('Spent on living', money(dayToDay), `${percent(dayToDay, income)}% of what came in`)}
    ${statTile('Saved & paid off', money(setAside), `${percent(setAside, income)}% put toward the future`, 'good')}
    ${statTile('Still unspent', money(left), left < 0 ? 'More has gone out than came in' : 'Left in the account this month', left < 0 ? 'bad' : '')}
  </section>`;
}

function categoryPanel(book, month) {
  const rows = categoryRows(book, month).filter((row) => row.group !== 'future').sort((a, b) => b.planned - a.planned).slice(0, 8);
  if (!rows.length) return emptyNote('No categories yet.', '#/plan', 'Set up your plan');
  const over = categoryRows(book, month).filter((row) => row.over);
  const list = rows.map((row) => `<li>
      <span class="row-name">${esc(row.name)}</span>
      ${meter(row.spent, row.planned)}
      <span class="row-figure ${row.over ? 'bad' : ''}">${money(row.spent)} <small>of ${money(row.planned)}</small></span>
    </li>`).join('');
  const flag = over.length
    ? `<p class="flag bad">Over plan: ${over.map((row) => `${esc(row.name)} by ${money(-row.left)}`).join(', ')}.</p>`
    : '<p class="flag good">Every category is inside its plan so far.</p>';
  return `<ul class="rows">${list}</ul>${flag}`;
}

function billsPanel(book, view) {
  const bills = billsFor(book, view.month, view.today);
  const waiting = bills.filter((bill) => !bill.paid).slice(0, 5);
  const paid = bills.filter((bill) => bill.paid);
  if (!bills.length) return emptyNote('No bills entered.', '#/bills', 'Add your bills');
  const shown = [...waiting, ...paid.slice(-Math.max(0, 6 - waiting.length)).reverse()];
  const row = (bill) => `<li class="${bill.state}"><span class="due-day">${esc(dayLabel(isoDay(view.month, bill.day)))}</span><span>${esc(bill.name)}${bill.paid ? ' <small>✓ paid</small>' : ''}</span><strong>${money(bill.amount)}</strong></li>`;
  const list = `${waiting.length ? '' : '<p class="flag good">Every bill for this month is paid.</p>'}<ul class="duelist">${shown.map(row).join('')}</ul>`;
  return `${list}<p class="quiet">${paid.length} of ${bills.length} bills paid · ${money(paid.reduce((sum, bill) => sum + bill.amount, 0))} gone out.</p>`;
}

function goalsPanel(book) {
  if (!book.goals.length) return emptyNote('No savings goals yet.', '#/goals', 'Start one');
  return `<ul class="rows goals-mini">${book.goals.slice(0, 4).map((goal) => `<li>
      <span class="row-name">${esc(goal.name)}</span>
      ${meter(goal.saved, goal.target)}
      <span class="row-figure">${percent(goal.saved, goal.target)}% <small>of ${money(goal.target)}</small></span>
    </li>`).join('')}</ul>`;
}

function splitPanel(book, month) {
  const groups = groupTotals(book, month);
  const spent = groups.reduce((sum, group) => sum + group.spent, 0);
  const parts = groups.map((group) => ({ label: group.name, value: group.spent, tone: group.id }));
  const key = groups.map((group) => `<li><i class="swatch ${group.id}"></i>${esc(group.name)} <strong>${percent(group.spent, spent)}%</strong> <small>${money(group.spent)}</small></li>`).join('');
  return `<div class="split">${ringChart(parts, money(spent), 'gone out')}<ul class="key">${key}</ul></div>`;
}

export function render(book, view) {
  const series = monthSeries(book, view.month, 6);
  const kept = series.reduce((sum, point) => sum + point.kept, 0);
  return `${pageHeading(book.household, `Your budget for ${esc(monthName(view.month))}, up to date as of ${esc(dayLabel(view.today))}.`, monthSwitcher(view.month))}
  ${book.sample ? '<p class="notice">This is a worked example — the Maple Court household. Change any figure and it becomes your own book, or <a href="#/book">start with a blank one</a>.</p>' : ''}
  ${statRow(book, view.month)}
  <div class="grid two">
    <section class="card"><header><h2>Plan against spending</h2><a href="#/plan">Edit the plan</a></header>${categoryPanel(book, view.month)}</section>
    <section class="card"><header><h2>Six months in and out</h2><a href="#/spending">See every entry</a></header>
      ${cashFlowChart(series, monthShort)}
      <p class="legend"><i class="swatch in"></i>Money in <i class="swatch out"></i>Money out <span>${kept >= 0 ? `${money(kept)} kept over six months` : `${money(-kept)} overspent over six months`}</span></p>
    </section>
  </div>
  <div class="grid three">
    <section class="card"><header><h2>Bills this month</h2><a href="#/bills">Bill calendar</a></header>${billsPanel(book, view)}</section>
    <section class="card"><header><h2>Where it went</h2><a href="#/plan">50 / 30 / 20</a></header>${splitPanel(book, view.month)}</section>
    <section class="card"><header><h2>Savings goals</h2><a href="#/goals">All goals</a></header>${goalsPanel(book)}</section>
  </div>
  <nav class="jump" aria-label="Tools">
    <a href="#/spending"><strong>Add spending</strong><span>Log a receipt in ten seconds</span></a>
    <a href="#/debts"><strong>Plan your debt payoff</strong><span>Snowball or avalanche, with dates</span></a>
    <a href="#/calculators"><strong>Calculators</strong><span>Fair split, safety cushion, yearly costs</span></a>
    <a href="#/guide"><strong>Budget guide</strong><span>Set up, month-end checklist, glossary</span></a>
  </nav>`;
}

export const actions = {};
