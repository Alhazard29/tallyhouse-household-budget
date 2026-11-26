// Spending: the ledger — add an entry, search and filter the month, remove mistakes, export to a spreadsheet.

import { money, moneyExact, parseMoney } from '../scripts/money.js';
import { dayLabel, monthName, monthOf } from '../scripts/dates.js';
import { entriesIn, incomeReceived, totalSpent } from '../scripts/budget-math.js';
import { categoryOptions, esc, monthSwitcher, pageHeading, statTile } from '../scripts/page-parts.js';
import { categoryById, newId } from '../scripts/store.js';

const filter = { text: '', category: 'all' };

function matching(book, month) {
  const words = filter.text.trim().toLowerCase();
  return entriesIn(book, month)
    .filter((entry) => filter.category === 'all' || entry.category === filter.category)
    .filter((entry) => !words || entry.payee.toLowerCase().includes(words) || (categoryById(entry.category)?.name || 'income').toLowerCase().includes(words))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function entryTable(book, month) {
  const entries = matching(book, month);
  const out = entries.filter((entry) => entry.kind === 'out').reduce((sum, entry) => sum + entry.amount, 0);
  const into = entries.filter((entry) => entry.kind === 'in').reduce((sum, entry) => sum + entry.amount, 0);
  if (!entries.length) return `<p class="empty">No entries match in ${esc(monthName(month))}. Clear the search, pick another month, or add one above.</p>`;
  const rows = entries.map((entry) => `<tr>
      <td class="date">${esc(dayLabel(entry.date))}</td>
      <th scope="row">${esc(entry.payee)}${entry.bill ? ' <span class="tag">bill</span>' : ''}</th>
      <td><span class="chip ${entry.kind === 'in' ? 'in' : categoryById(entry.category)?.group || ''}">${esc(entry.kind === 'in' ? 'Income' : categoryById(entry.category)?.name || 'Uncategorised')}</span></td>
      <td class="num ${entry.kind === 'in' ? 'good' : ''}">${entry.kind === 'in' ? '+' : ''}${moneyExact(entry.amount)}</td>
      <td><button type="button" class="ghost" data-do="removeEntry" data-id="${esc(entry.id)}" aria-label="Remove ${esc(entry.payee)}">×</button></td>
    </tr>`).join('');
  return `<p class="quiet" id="entry-count">${entries.length} entries · ${moneyExact(out)} out${into ? ` · ${moneyExact(into)} in` : ''}</p>
    <div class="scroll"><table class="ledger entries">
      <thead><tr><th scope="col">Date</th><th scope="col">Paid to / from</th><th scope="col">Category</th><th scope="col" class="num">Amount</th><th scope="col"><span class="visually-hidden">Remove</span></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

function addForm(book, view) {
  const day = monthOf(view.today) === view.month ? view.today : `${view.month}-01`;
  return `<form class="inline entryform" data-submit="addEntry">
      <label>Date<input type="date" name="date" value="${day}" required></label>
      <label class="grow">Paid to / from<input name="payee" placeholder="e.g. Greenway Market" required></label>
      <label>Category<select name="category">${categoryOptions(book, book.categories[0]?.id, true)}</select></label>
      <label>Amount<input name="amount" class="amount" inputmode="decimal" placeholder="0.00" required></label>
      <button type="submit">Add entry</button>
    </form>`;
}

export function render(book, view) {
  const income = incomeReceived(book, view.month);
  const spent = totalSpent(book, view.month);
  const count = entriesIn(book, view.month).filter((entry) => entry.kind === 'out').length;
  return `${pageHeading('Spending ledger', `Every entry for ${esc(monthName(view.month))}. Log a receipt, find where the money went, or export the month.`, monthSwitcher(view.month))}
  <section class="stats three">
    ${statTile('Money in', money(income), 'received this month')}
    ${statTile('Money out', money(spent), `${count} payments`)}
    ${statTile('Difference', money(income - spent), income - spent >= 0 ? 'kept so far' : 'overspent so far', income - spent >= 0 ? 'good' : 'bad')}
  </section>
  <section class="card"><header><h2>Add an entry</h2><span class="quiet">Pick “Income” for money coming in</span></header>${addForm(book, view)}</section>
  <section class="card"><header><h2>Entries</h2>
      <button type="button" class="secondary" data-do="exportCsv">Export month as CSV</button></header>
    <div class="filters">
      <label class="grow">Search<input id="entry-search" type="search" placeholder="Shop, payee or category" value="${esc(filter.text)}" data-input="search"></label>
      <label>Category<select id="entry-category" data-change="pickCategory"><option value="all">All categories</option>${categoryOptions(book, filter.category, true)}</select></label>
    </div>
    <div id="entry-region">${entryTable(book, view.month)}</div>
  </section>`;
}

function csvCell(text) {
  return `"${String(text).replace(/"/g, '""')}"`;
}

export const actions = {
  addEntry(form, book) {
    const data = new FormData(form);
    const payee = String(data.get('payee')).trim();
    const amount = parseMoney(data.get('amount'));
    const date = String(data.get('date'));
    if (!payee || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
    const category = String(data.get('category'));
    book.entries.push({ id: newId('entry'), date, payee, category, amount, kind: category === 'income' ? 'in' : 'out' });
    return true;
  },
  removeEntry(button, book) {
    book.entries = book.entries.filter((entry) => entry.id !== button.dataset.id);
    return true;
  },
  search(input, book, view) {
    filter.text = input.value;
    document.getElementById('entry-region').innerHTML = entryTable(book, view.month);
    return undefined;
  },
  pickCategory(select) {
    filter.category = select.value;
    return false;
  },
  exportCsv(button, book, view) {
    const lines = [['Date', 'Paid to / from', 'Category', 'Kind', 'Amount'].join(',')];
    for (const entry of matching(book, view.month)) {
      lines.push([entry.date, csvCell(entry.payee), csvCell(entry.kind === 'in' ? 'Income' : categoryById(entry.category)?.name || ''), entry.kind, (entry.amount / 100).toFixed(2)].join(','));
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
    link.download = `tallyhouse-${view.month}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    button.textContent = `Exported ${lines.length - 1} entries`;
    return undefined;
  },
};
