// Calculators: three quick sums households ask for — a fair split of shared bills, the size of a safety cushion,
// and turning once-a-year costs into a monthly amount. Each starts from the figures already in the book.

import { money, moneyInput, parseMoney, percent } from '../scripts/money.js';
import { essentialsPerMonth, leftToAssign } from '../scripts/budget-math.js';
import { esc, pageHeading } from '../scripts/page-parts.js';

let sums = null; // what has been typed into the calculators; starts from the book

function startingSums(book) {
  const cushion = book.goals.find((goal) => /emergency|cushion|rainy/i.test(goal.name));
  return {
    payA: book.incomes[0]?.amount ?? 320000,
    payB: book.incomes[1]?.amount ?? 240000,
    shared: essentialsPerMonth(book) || 300000,
    essentials: essentialsPerMonth(book) || 300000,
    cushionMonths: 3,
    cushionSaved: cushion?.saved ?? 0,
    cushionMonthly: cushion?.monthly ?? 20000,
    yearly: [
      { name: 'Car service & road tax', amount: 54000 },
      { name: 'Insurance renewals', amount: 62000 },
      { name: 'Winter holidays & gifts', amount: 48000 },
      { name: 'School uniform & trips', amount: 26000 },
    ],
  };
}

function splitResult(book) {
  const total = sums.payA + sums.payB;
  const shareA = total > 0 ? Math.round((sums.shared * sums.payA) / total) : Math.round(sums.shared / 2);
  const shareB = sums.shared - shareA;
  const nameA = (book.incomes[0]?.name || 'First earner').split(' — ')[0];
  const nameB = (book.incomes[1]?.name || 'Second earner').split(' — ')[0];
  return `<div class="result"><div><span>${esc(nameA)} pays</span><strong>${money(shareA)}</strong><small>${percent(sums.payA, total)}% of the bills · keeps ${money(sums.payA - shareA)}</small></div>
    <div><span>${esc(nameB)} pays</span><strong>${money(shareB)}</strong><small>${percent(sums.payB, total)}% of the bills · keeps ${money(sums.payB - shareB)}</small></div></div>
    <p class="quiet">An even split would be ${money(sums.shared / 2)} each. Splitting by income leaves each person the same share of their own pay.</p>`;
}

function cushionResult() {
  const target = sums.essentials * sums.cushionMonths;
  const gap = Math.max(0, target - sums.cushionSaved);
  const months = sums.cushionMonthly > 0 ? Math.ceil(gap / sums.cushionMonthly) : null;
  const covered = sums.essentials > 0 ? (sums.cushionSaved / sums.essentials).toFixed(1) : '0';
  return `<div class="result"><div><span>Cushion to aim for</span><strong>${money(target)}</strong><small>${sums.cushionMonths} months of essentials</small></div>
    <div><span>Still to save</span><strong>${money(gap)}</strong><small>${gap === 0 ? 'You are there' : months === null ? 'Set a monthly amount' : `${months} months at ${money(sums.cushionMonthly)} a month`}</small></div></div>
    <p class="quiet">What you have now would cover ${covered} months of essentials if all income stopped.</p>`;
}

function yearlyResult(book) {
  const total = sums.yearly.reduce((sum, item) => sum + item.amount, 0);
  const monthly = Math.ceil(total / 12 / 100) * 100;
  const spare = leftToAssign(book);
  return `<div class="result"><div><span>Costs across the year</span><strong>${money(total)}</strong><small>${sums.yearly.length} once-a-year costs</small></div>
    <div><span>Set aside each month</span><strong>${money(monthly)}</strong><small>${spare >= monthly ? `fits inside the ${money(spare)} you have left to assign` : `${money(monthly - Math.max(0, spare))} more than you have left to assign`}</small></div></div>`;
}

const amountBox = (id, label, cents) => `<label>${label}<input id="${id}" class="amount" inputmode="decimal" value="${moneyInput(cents)}" data-input="recalculate"></label>`;

export function render(book) {
  sums ??= startingSums(book);
  return `${pageHeading('Calculators', 'Three sums worth doing once. They start from the figures in your book — change any box and the answer follows.')}
  <div class="grid three calculators">
    <section class="card" id="fair-split"><header><h2>Fair split of shared bills</h2></header>
      <p class="quiet">Two incomes of different sizes? Split the shared costs in proportion to pay.</p>
      <div class="fields">${amountBox('split-pay-a', 'First take-home pay', sums.payA)}${amountBox('split-pay-b', 'Second take-home pay', sums.payB)}${amountBox('split-shared', 'Shared bills each month', sums.shared)}</div>
      <div id="split-result">${splitResult(book)}</div></section>
    <section class="card" id="safety-cushion"><header><h2>Safety cushion</h2></header>
      <p class="quiet">How big an emergency fund should be, and how long it takes to build.</p>
      <div class="fields">${amountBox('cushion-essentials', 'Essentials each month', sums.essentials)}
        <label>Months to cover<select id="cushion-months" data-input="recalculate">${[1, 2, 3, 4, 5, 6, 9, 12].map((count) => `<option${count === sums.cushionMonths ? ' selected' : ''}>${count}</option>`).join('')}</select></label>
        ${amountBox('cushion-saved', 'Saved already', sums.cushionSaved)}${amountBox('cushion-monthly', 'Adding each month', sums.cushionMonthly)}</div>
      <div id="cushion-result">${cushionResult()}</div></section>
    <section class="card" id="yearly-costs"><header><h2>Yearly costs, monthly</h2></header>
      <p class="quiet">Bills that arrive once a year feel like emergencies. Divide them by twelve instead.</p>
      <div class="fields">${sums.yearly.map((item, index) => amountBox(`yearly-${index}`, esc(item.name), item.amount)).join('')}</div>
      <div id="yearly-result">${yearlyResult(book)}</div></section>
  </div>
  <p class="quiet center">Ready to act on a number? <a href="#/plan">Put it in the plan</a> or <a href="#/goals">start a goal for it</a>.</p>`;
}

const read = (id) => parseMoney(document.getElementById(id).value);

export const actions = {
  /** Re-reads every box and rewrites only the three answers, so typing is never interrupted. */
  recalculate(input, book) {
    sums.payA = read('split-pay-a');
    sums.payB = read('split-pay-b');
    sums.shared = read('split-shared');
    sums.essentials = read('cushion-essentials');
    sums.cushionMonths = Number(document.getElementById('cushion-months').value);
    sums.cushionSaved = read('cushion-saved');
    sums.cushionMonthly = read('cushion-monthly');
    sums.yearly.forEach((item, index) => { item.amount = read(`yearly-${index}`); });
    document.getElementById('split-result').innerHTML = splitResult(book);
    document.getElementById('cushion-result').innerHTML = cushionResult();
    document.getElementById('yearly-result').innerHTML = yearlyResult(book);
    return undefined;
  },
};
