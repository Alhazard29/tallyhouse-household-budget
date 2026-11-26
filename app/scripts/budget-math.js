// The sums behind every page: what was planned, what came in, what went out.

import { addMonths, monthOf } from './dates.js';

export const GROUPS = [
  { id: 'needs', name: 'Needs', guide: 50, hint: 'Housing, food, bills, transport, minimum debt payments' },
  { id: 'wants', name: 'Wants', guide: 30, hint: 'Eating out, hobbies, subscriptions, treats' },
  { id: 'future', name: 'Savings & debt', guide: 20, hint: 'Emergency fund, goals, extra debt payments' },
];

const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

export const entriesIn = (book, month) => book.entries.filter((entry) => monthOf(entry.date) === month);

export const plannedIncome = (book) => sum(book.incomes, (income) => income.amount);
export const plannedSpending = (book) => sum(book.categories, (category) => category.planned);
export const leftToAssign = (book) => plannedIncome(book) - plannedSpending(book);

export function incomeReceived(book, month) {
  return sum(entriesIn(book, month).filter((entry) => entry.kind === 'in'), (entry) => entry.amount);
}

export function totalSpent(book, month) {
  return sum(entriesIn(book, month).filter((entry) => entry.kind === 'out'), (entry) => entry.amount);
}

/** Map of category id -> cents spent in the month. */
export function spentByCategory(book, month) {
  const totals = new Map();
  for (const entry of entriesIn(book, month)) {
    if (entry.kind !== 'out') continue;
    totals.set(entry.category, (totals.get(entry.category) || 0) + entry.amount);
  }
  return totals;
}

/** One row per category: planned, spent, left and whether it has gone over. */
export function categoryRows(book, month) {
  const spent = spentByCategory(book, month);
  return book.categories.map((category) => {
    const used = spent.get(category.id) || 0;
    return { ...category, spent: used, left: category.planned - used, over: used > category.planned };
  });
}

/** Planned and spent per group, with each group's share of planned income. */
export function groupTotals(book, month) {
  const rows = categoryRows(book, month);
  const income = plannedIncome(book);
  return GROUPS.map((group) => {
    const mine = rows.filter((row) => row.group === group.id);
    const planned = sum(mine, (row) => row.planned);
    return { ...group, planned, spent: sum(mine, (row) => row.spent), share: income > 0 ? (planned / income) * 100 : 0 };
  });
}

/** Income, spending and what was kept for each of the last `count` months, oldest first. */
export function monthSeries(book, lastMonth, count) {
  const series = [];
  for (let back = count - 1; back >= 0; back -= 1) {
    const month = addMonths(lastMonth, -back);
    const income = incomeReceived(book, month);
    const spent = totalSpent(book, month);
    series.push({ month, income, spent, kept: income - spent });
  }
  return series;
}

/** Bills with their state for the month: paid (an entry carries the bill's id), due soon, or overdue. */
export function billsFor(book, month, today) {
  const paidIds = new Set(entriesIn(book, month).filter((entry) => entry.bill).map((entry) => entry.bill));
  const thisMonth = monthOf(today);
  const day = Number(today.slice(8, 10));
  return book.bills
    .map((bill) => {
      const paid = paidIds.has(bill.id);
      let state = 'due';
      if (paid) state = 'paid';
      else if (month < thisMonth || (month === thisMonth && bill.day < day)) state = 'overdue';
      else if (month === thisMonth && bill.day - day <= 7) state = 'soon';
      return { ...bill, paid, state };
    })
    .sort((a, b) => a.day - b.day);
}

export const monthlyBillTotal = (book) => sum(book.bills, (bill) => bill.amount);

/** What a month of essentials costs: the planned Needs group. */
export const essentialsPerMonth = (book) => sum(book.categories.filter((category) => category.group === 'needs'), (category) => category.planned);
