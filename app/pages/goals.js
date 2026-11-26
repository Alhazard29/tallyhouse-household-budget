// Goals: savings targets and sinking funds — how far along, when they land, and what it takes to hit a date.

import { money, moneyInput, parseMoney, percent } from '../scripts/money.js';
import { addMonths, monthName, monthOf, monthsBetween } from '../scripts/dates.js';
import { esc, meter, pageHeading, statTile } from '../scripts/page-parts.js';
import { newId } from '../scripts/store.js';

/** When the goal lands at its monthly amount, and what a due date would need. */
export function goalOutlook(goal, thisMonth) {
  const left = Math.max(0, goal.target - goal.saved);
  const monthsAtPace = goal.monthly > 0 ? Math.ceil(left / goal.monthly) : null;
  const landing = monthsAtPace === null ? '' : addMonths(thisMonth, monthsAtPace);
  const monthsToDue = goal.due ? Math.max(1, monthsBetween(thisMonth, goal.due)) : null;
  const needed = monthsToDue ? Math.ceil(left / monthsToDue / 100) * 100 : null;
  return { left, monthsAtPace, landing, needed, late: Boolean(goal.due && landing && landing > goal.due) };
}

function goalCard(goal, thisMonth) {
  const outlook = goalOutlook(goal, thisMonth);
  const done = outlook.left === 0;
  let verdict;
  if (done) verdict = '<p class="flag good">Reached. Move its monthly amount to the next goal.</p>';
  else if (outlook.monthsAtPace === null) verdict = '<p class="flag bad">No monthly amount set, so there is no finish date yet.</p>';
  else if (outlook.late) verdict = `<p class="flag bad">At ${money(goal.monthly)} a month this lands in ${esc(monthName(outlook.landing))}, after the date you set. It needs ${money(outlook.needed)} a month.</p>`;
  else verdict = `<p class="flag good">On course: reached in ${esc(monthName(outlook.landing))}${goal.due ? `, ahead of ${esc(monthName(goal.due))}` : ''} — ${outlook.monthsAtPace} more ${outlook.monthsAtPace === 1 ? 'month' : 'months'}.</p>`;
  return `<article class="card goal" id="${esc(goal.id)}">
    <header><h2>${esc(goal.name)}</h2><button type="button" class="ghost" data-do="removeGoal" data-id="${esc(goal.id)}" aria-label="Remove ${esc(goal.name)}">×</button></header>
    <p class="goal-figure"><strong>${money(goal.saved)}</strong> of ${money(goal.target)} <span class="badge">${percent(goal.saved, goal.target)}%</span></p>
    ${meter(goal.saved, goal.target + 1)}
    ${verdict}
    <div class="goal-controls">
      <label>Each month<input id="monthly-${esc(goal.id)}" class="amount" inputmode="decimal" value="${moneyInput(goal.monthly)}" data-change="setMonthly" data-id="${esc(goal.id)}"></label>
      <label>Target<input id="target-${esc(goal.id)}" class="amount" inputmode="decimal" value="${moneyInput(goal.target)}" data-change="setTarget" data-id="${esc(goal.id)}"></label>
      <label>Needed by<input id="due-${esc(goal.id)}" type="month" value="${esc(goal.due)}" data-change="setDue" data-id="${esc(goal.id)}"></label>
    </div>
    <div class="goal-add">
      <button type="button" data-do="contribute" data-id="${esc(goal.id)}" data-amount="2500">+ ${money(2500)}</button>
      <button type="button" data-do="contribute" data-id="${esc(goal.id)}" data-amount="10000">+ ${money(10000)}</button>
      <button type="button" class="secondary" data-do="contribute" data-id="${esc(goal.id)}" data-amount="${goal.monthly}">+ this month’s ${money(goal.monthly)}</button>
      <button type="button" class="secondary" data-do="contribute" data-id="${esc(goal.id)}" data-amount="-2500">Take out ${money(2500)}</button>
    </div>
  </article>`;
}

export function render(book, view) {
  const thisMonth = monthOf(view.today);
  const saved = book.goals.reduce((sum, goal) => sum + goal.saved, 0);
  const target = book.goals.reduce((sum, goal) => sum + goal.target, 0);
  const monthly = book.goals.reduce((sum, goal) => sum + (goal.saved < goal.target ? goal.monthly : 0), 0);
  return `${pageHeading('Savings goals', 'Name what you are saving for, set a monthly amount, and see the month each goal is reached. Sinking funds for yearly costs live here too.')}
  <section class="stats three">
    ${statTile('Saved so far', money(saved), `${percent(saved, target)}% of all targets`, 'good')}
    ${statTile('Still to save', money(Math.max(0, target - saved)), `across ${book.goals.length} goals`)}
    ${statTile('Going in each month', money(monthly), 'toward unfinished goals')}
  </section>
  <div class="grid two goals">${book.goals.map((goal) => goalCard(goal, thisMonth)).join('') || '<p class="empty">No goals yet. Add the first below — an emergency cushion is the usual place to start.</p>'}</div>
  <section class="card"><header><h2>Start a new goal</h2></header>
    <form class="inline" data-submit="addGoal">
      <label class="grow">Saving for<input name="name" placeholder="e.g. School trip" required></label>
      <label>Target<input name="target" class="amount" inputmode="decimal" placeholder="0" required></label>
      <label>Already saved<input name="saved" class="amount" inputmode="decimal" placeholder="0"></label>
      <label>Each month<input name="monthly" class="amount" inputmode="decimal" placeholder="0"></label>
      <label>Needed by<input name="due" type="month"></label>
      <button type="submit">Add goal</button>
    </form></section>`;
}

const find = (book, element) => book.goals.find((goal) => goal.id === element.dataset.id);

export const actions = {
  contribute(button, book, view) {
    const goal = find(book, button);
    const amount = Number(button.dataset.amount);
    if (!goal || !amount) return undefined;
    const before = goal.saved;
    goal.saved = Math.max(0, goal.saved + amount);
    const moved = goal.saved - before;
    if (moved > 0 && goal.category) book.entries.push({ id: newId('entry'), date: view.today, payee: `Saved toward ${goal.name}`, category: goal.category, amount: moved, kind: 'out' });
    return true;
  },
  setMonthly(input, book) {
    const goal = find(book, input);
    if (!goal) return undefined;
    goal.monthly = parseMoney(input.value);
    return true;
  },
  setTarget(input, book) {
    const goal = find(book, input);
    if (!goal) return undefined;
    goal.target = parseMoney(input.value);
    return true;
  },
  setDue(input, book) {
    const goal = find(book, input);
    if (!goal) return undefined;
    goal.due = /^\d{4}-\d{2}$/.test(input.value) ? input.value : '';
    return true;
  },
  removeGoal(button, book) {
    book.goals = book.goals.filter((goal) => goal.id !== button.dataset.id);
    return true;
  },
  addGoal(form, book) {
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const target = parseMoney(data.get('target'));
    if (!name || target <= 0) return undefined;
    const due = String(data.get('due') || '');
    book.goals.push({ id: newId('goal'), name, target, saved: parseMoney(data.get('saved')), monthly: parseMoney(data.get('monthly')), due: /^\d{4}-\d{2}$/.test(due) ? due : '', category: '' });
    return true;
  },
};
