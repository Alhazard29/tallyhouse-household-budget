// Bills: every regular bill on a month calendar, with one tap to mark it paid (which logs it in the ledger).

import { money, moneyInput, parseMoney } from '../scripts/money.js';
import { dayOf, daysIn, firstWeekday, isoDay, monthName, monthOf, ordinal } from '../scripts/dates.js';
import { billsFor, monthlyBillTotal, plannedIncome } from '../scripts/budget-math.js';
import { categoryOptions, esc, monthSwitcher, pageHeading, statTile } from '../scripts/page-parts.js';
import { categoryById, newId } from '../scripts/store.js';

const STATE_WORDS = { paid: 'Paid', soon: 'Due this week', overdue: 'Overdue', due: 'Coming up' };

function calendar(bills, view) {
  const blanks = firstWeekday(view.month);
  const today = monthOf(view.today) === view.month ? dayOf(view.today) : 0;
  let cells = '';
  for (let blank = 0; blank < blanks; blank += 1) cells += '<div class="day blank"></div>';
  for (let day = 1; day <= daysIn(view.month); day += 1) {
    const due = bills.filter((bill) => Math.min(bill.day, daysIn(view.month)) === day);
    cells += `<div class="day${day === today ? ' today' : ''}${due.length ? ' has' : ''}"><span class="daynum">${day}</span>${due.map((bill) => `<span class="pill ${bill.state}" title="${esc(bill.name)} — ${money(bill.amount)}"><i>${esc(bill.name)}</i><b>${money(bill.amount)}</b></span>`).join('')}</div>`;
  }
  return `<div class="calendar" role="img" aria-label="Bills by due date in ${esc(monthName(view.month))}">
    ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => `<div class="weekday">${name}</div>`).join('')}${cells}</div>`;
}

function billList(bills) {
  if (!bills.length) return '<p class="empty">No bills yet. Add the first one below — rent or mortgage is a good start.</p>';
  return `<div class="scroll"><table class="ledger">
    <thead><tr><th scope="col">Due</th><th scope="col">Bill</th><th scope="col">Category</th><th scope="col" class="num">Amount</th><th scope="col">Status</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
    <tbody>${bills.map((bill) => `<tr class="${bill.state}">
      <td class="date">${ordinal(bill.day)}</td>
      <th scope="row">${esc(bill.name)}</th>
      <td>${esc(categoryById(bill.category)?.name || '—')}</td>
      <td class="num"><label class="visually-hidden" for="bill-${esc(bill.id)}">Amount for ${esc(bill.name)}</label><input id="bill-${esc(bill.id)}" class="amount" inputmode="decimal" value="${moneyInput(bill.amount)}" data-change="setAmount" data-id="${esc(bill.id)}"></td>
      <td><button type="button" class="toggle ${bill.state}" data-do="togglePaid" data-id="${esc(bill.id)}" aria-pressed="${bill.paid}">${bill.paid ? '✓ Paid' : STATE_WORDS[bill.state]}</button></td>
      <td><button type="button" class="ghost" data-do="removeBill" data-id="${esc(bill.id)}" aria-label="Remove ${esc(bill.name)}">×</button></td>
    </tr>`).join('')}</tbody></table></div>`;
}

export function render(book, view) {
  const bills = billsFor(book, view.month, view.today);
  const total = monthlyBillTotal(book);
  const paid = bills.filter((bill) => bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  const overdue = bills.filter((bill) => bill.state === 'overdue');
  const income = plannedIncome(book);
  return `${pageHeading('Bill calendar', `What is due and when in ${esc(monthName(view.month))}. Mark a bill paid and it lands in the spending ledger for you.`, monthSwitcher(view.month))}
  <section class="stats">
    ${statTile('Bills each month', money(total), `${book.bills.length} regular bills`)}
    ${statTile('Paid so far', money(paid), `${bills.filter((bill) => bill.paid).length} of ${bills.length} done`, 'good')}
    ${statTile('Still to pay', money(total - paid), overdue.length ? `${overdue.length} overdue — check below` : 'nothing overdue', overdue.length ? 'bad' : '')}
    ${statTile('Share of income', `${income > 0 ? Math.round((total / income) * 100) : 0}%`, 'of take-home pay is committed')}
  </section>
  <section class="card"><header><h2>${esc(monthName(view.month))}</h2>
    <p class="legend"><i class="swatch paid"></i>Paid <i class="swatch soon"></i>Due this week <i class="swatch overdue"></i>Overdue <i class="swatch due"></i>Coming up</p></header>
    ${calendar(bills, view)}</section>
  <section class="card"><header><h2>All regular bills</h2><span class="quiet">Tap the status to mark a bill paid or unpaid</span></header>${billList(bills)}</section>
  <section class="card"><header><h2>Add a bill</h2></header>
    <form class="inline" data-submit="addBill">
      <label class="grow">Bill<input name="name" placeholder="e.g. Council tax" required></label>
      <label>Amount<input name="amount" class="amount" inputmode="decimal" placeholder="0" required></label>
      <label>Due on day<input name="day" type="number" min="1" max="31" value="1" required></label>
      <label>Category<select name="category">${categoryOptions(book, book.categories[0]?.id)}</select></label>
      <button type="submit">Add bill</button>
    </form></section>`;
}

export const actions = {
  togglePaid(button, book, view) {
    const bill = book.bills.find((item) => item.id === button.dataset.id);
    if (!bill) return undefined;
    const logged = book.entries.find((entry) => entry.bill === bill.id && monthOf(entry.date) === view.month);
    if (logged) book.entries = book.entries.filter((entry) => entry !== logged);
    else book.entries.push({ id: newId('entry'), date: isoDay(view.month, bill.day), payee: bill.name, category: bill.category, amount: bill.amount, kind: 'out', bill: bill.id });
    return true;
  },
  setAmount(input, book) {
    const bill = book.bills.find((item) => item.id === input.dataset.id);
    if (!bill) return undefined;
    bill.amount = parseMoney(input.value);
    return true;
  },
  removeBill(button, book) {
    book.bills = book.bills.filter((item) => item.id !== button.dataset.id);
    return true;
  },
  addBill(form, book) {
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const day = Math.min(31, Math.max(1, Number(data.get('day')) || 1));
    if (!name) return undefined;
    book.bills.push({ id: newId('bill'), name, amount: parseMoney(data.get('amount')), day, category: String(data.get('category') || '') });
    return true;
  },
};
