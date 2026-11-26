// Debts: list what is owed, choose snowball or avalanche, slide the extra payment, and see the debt-free date.

import { money, moneyInput, parseMoney } from '../scripts/money.js';
import { addMonths, monthName, monthOf, monthShort } from '../scripts/dates.js';
import { attackOrder, payoffPlan } from '../scripts/debt-math.js';
import { balanceChart } from '../scripts/charts.js';
import { esc, pageHeading, statTile } from '../scripts/page-parts.js';
import { newId } from '../scripts/store.js';

function years(months) {
  const whole = Math.floor(months / 12);
  const rest = months % 12;
  if (!whole) return `${rest} ${rest === 1 ? 'month' : 'months'}`;
  return `${whole} ${whole === 1 ? 'year' : 'years'}${rest ? ` ${rest} mo` : ''}`;
}

/** The part that changes while the slider moves: figures, chart and payoff order. */
function outcome(book, thisMonth) {
  const owed = book.debts.reduce((sum, debt) => sum + debt.balance, 0);
  if (!owed) return '<p class="flag good">Nothing owed. Send what used to be debt payments to your goals.</p>';
  const plan = payoffPlan(book.debts, book.extraDebtPayment, book.payoffOrder);
  const slow = payoffPlan(book.debts, 0, book.payoffOrder);
  if (plan.stuck) return '<p class="flag bad">At these payments the interest outruns you: the balance never clears. Raise a minimum or add an extra payment.</p>';
  const saved = slow.stuck ? null : slow.interest - plan.interest;
  const sooner = slow.stuck ? null : slow.months - plan.months;
  const label = (index) => { const month = addMonths(thisMonth, index); return `${monthShort(month)} ${month.slice(2, 4)}`; };
  const lines = [{ name: 'With your extra payment', tone: 'plan', points: plan.balances }];
  if (!slow.stuck && book.extraDebtPayment > 0) lines.unshift({ name: 'Minimums only', tone: 'slow', points: slow.balances });
  const steps = plan.cleared.map((done, index) => `<li><span class="step">${index + 1}</span><span><strong>${esc(done.name)}</strong> cleared in ${esc(monthName(addMonths(thisMonth, done.month)))}</span><small>${years(done.month)}</small></li>`).join('');
  return `<section class="stats">
      ${statTile('Total owed', money(owed), `${book.debts.filter((debt) => debt.balance > 0).length} debts`)}
      ${statTile('Debt-free in', esc(monthName(addMonths(thisMonth, plan.months))), years(plan.months), 'good')}
      ${statTile('Interest you will pay', money(plan.interest), `paying ${money(plan.budget)} a month`)}
      ${statTile('Saved by the extra', saved === null ? '—' : money(saved), sooner === null ? 'minimums alone never clear it' : `and done ${years(sooner)} sooner`, 'good')}
    </section>
    <div class="grid two">
      <section class="card"><header><h2>Total owed, month by month</h2></header>${balanceChart(lines, label)}
        <p class="legend"><i class="swatch plan"></i>Your plan${lines.length > 1 ? ' <i class="swatch slow"></i>Minimums only' : ''}</p></section>
      <section class="card"><header><h2>Order of attack</h2><span class="quiet">${book.payoffOrder === 'snowball' ? 'Smallest balance first' : 'Highest interest first'}</span></header>
        <ol class="steps">${steps}</ol>
        <p class="quiet">When one debt clears, its payment rolls onto the next, so the monthly total stays at ${money(plan.budget)}.</p></section>
    </div>`;
}

function debtTable(book) {
  const order = attackOrder(book.debts, book.payoffOrder).map((debt) => debt.id);
  const rows = book.debts.map((debt) => `<tr>
      <th scope="row"><label class="visually-hidden" for="debt-name-${esc(debt.id)}">Name</label><input id="debt-name-${esc(debt.id)}" value="${esc(debt.name)}" data-change="setField" data-field="name" data-id="${esc(debt.id)}"></th>
      <td class="num"><label class="visually-hidden" for="debt-balance-${esc(debt.id)}">Balance</label><input id="debt-balance-${esc(debt.id)}" class="amount" inputmode="decimal" value="${moneyInput(debt.balance)}" data-change="setField" data-field="balance" data-id="${esc(debt.id)}"></td>
      <td class="num"><label class="visually-hidden" for="debt-rate-${esc(debt.id)}">Interest rate</label><input id="debt-rate-${esc(debt.id)}" class="amount short" inputmode="decimal" value="${debt.rate}" data-change="setField" data-field="rate" data-id="${esc(debt.id)}"> %</td>
      <td class="num"><label class="visually-hidden" for="debt-min-${esc(debt.id)}">Minimum payment</label><input id="debt-min-${esc(debt.id)}" class="amount" inputmode="decimal" value="${moneyInput(debt.minimum)}" data-change="setField" data-field="minimum" data-id="${esc(debt.id)}"></td>
      <td class="num">${order.indexOf(debt.id) + 1 || '—'}</td>
      <td><button type="button" class="ghost" data-do="removeDebt" data-id="${esc(debt.id)}" aria-label="Remove ${esc(debt.name)}">×</button></td>
    </tr>`).join('');
  return `<div class="scroll"><table class="ledger">
    <thead><tr><th scope="col">Debt</th><th scope="col" class="num">Balance</th><th scope="col" class="num">Rate a year</th><th scope="col" class="num">Minimum</th><th scope="col" class="num">Pay off</th><th scope="col"><span class="visually-hidden">Remove</span></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="6" class="quiet">No debts listed.</td></tr>'}</tbody></table></div>`;
}

export function render(book, view) {
  const thisMonth = monthOf(view.today);
  return `${pageHeading('Debt payoff planner', 'List what you owe, pick an order of attack and an extra monthly payment. The date you are debt-free and the interest you save update as you go.')}
  <section class="card controls"><header><h2>Your plan</h2></header>
    <div class="controls-body"><div class="choice" role="group" aria-label="Order of attack">
      <button type="button" data-do="setOrder" data-order="avalanche" aria-pressed="${book.payoffOrder !== 'snowball'}"><strong>Avalanche</strong><span>Highest interest first — costs least</span></button>
      <button type="button" data-do="setOrder" data-order="snowball" aria-pressed="${book.payoffOrder === 'snowball'}"><strong>Snowball</strong><span>Smallest balance first — quick wins</span></button>
    </div>
    <label class="slider" for="extra-payment">Extra payment each month <output id="extra-figure">${money(book.extraDebtPayment)}</output>
      <input id="extra-payment" type="range" min="0" max="800" step="10" value="${Math.round(book.extraDebtPayment / 100)}" data-input="setExtra"></label></div>
  </section>
  <div id="payoff-outcome">${outcome(book, thisMonth)}</div>
  <section class="card"><header><h2>What you owe</h2><span class="quiet">Edit any figure; the plan above recalculates</span></header>${debtTable(book)}
    <form class="inline" data-submit="addDebt">
      <label class="grow">Debt<input name="name" placeholder="e.g. Overdraft" required></label>
      <label>Balance<input name="balance" class="amount" inputmode="decimal" placeholder="0" required></label>
      <label>Rate % a year<input name="rate" class="amount short" inputmode="decimal" placeholder="0"></label>
      <label>Minimum<input name="minimum" class="amount" inputmode="decimal" placeholder="0" required></label>
      <button type="submit">Add debt</button>
    </form></section>`;
}

export const actions = {
  setOrder(button, book) {
    book.payoffOrder = button.dataset.order;
    return true;
  },
  /** The slider redraws only the outcome, so it can be dragged without losing hold. */
  setExtra(input, book, view) {
    book.extraDebtPayment = Number(input.value) * 100;
    document.getElementById('extra-figure').textContent = money(book.extraDebtPayment);
    document.getElementById('payoff-outcome').innerHTML = outcome(book, monthOf(view.today));
    return 'saved';
  },
  setField(input, book) {
    const debt = book.debts.find((item) => item.id === input.dataset.id);
    if (!debt) return undefined;
    const field = input.dataset.field;
    if (field === 'name') debt.name = input.value.trim() || debt.name;
    else if (field === 'rate') debt.rate = Math.max(0, Number.parseFloat(input.value) || 0);
    else debt[field] = parseMoney(input.value);
    return true;
  },
  removeDebt(button, book) {
    book.debts = book.debts.filter((item) => item.id !== button.dataset.id);
    return true;
  },
  addDebt(form, book) {
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const balance = parseMoney(data.get('balance'));
    if (!name || balance <= 0) return undefined;
    book.debts.push({ id: newId('debt'), name, balance, rate: Math.max(0, Number.parseFloat(String(data.get('rate'))) || 0), minimum: parseMoney(data.get('minimum')) });
    return true;
  },
};
