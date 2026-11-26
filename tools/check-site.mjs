// Clicks and types through the whole site in headless Chrome, at a desktop and a phone size, and checks that
// every control does what it says: node tools/check-site.mjs

import { startServer } from './serve.mjs';
import { launchChrome, openTab } from './chrome-driver.mjs';
import { CHROME, ROUTES } from './look-over.mjs';

const BASE = 'http://127.0.0.1:8093/';
let passed = 0;
const failed = [];
function check(name, ok, detail = '') {
  if (ok) passed += 1; else failed.push(`${name} ${detail}`);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail && !ok ? ` — ${detail}` : ''}`);
}
const digits = (text) => Number(String(text).replace(/[^0-9.-]/g, ''));

const server = await startServer(8093);
const chrome = await launchChrome(CHROME, 9335);
const tab = await openTab(chrome.socketUrl);
const go = async (route) => { await tab.evaluate(`location.hash = ${JSON.stringify(route)}`); await new Promise((resolve) => setTimeout(resolve, 350)); };

async function everyRoute(label) {
  for (const route of ROUTES) {
    await go(route);
    const heading = await tab.text('#page h1');
    const overflow = await tab.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    const hollow = await tab.evaluate(`[...document.querySelectorAll('#page .stat-value, #page td.num, #page .row-figure')].filter((el) => !el.textContent.trim() && !el.querySelector('input')).length`);
    check(`${label} ${route} opens with a heading`, Boolean(heading), String(heading));
    check(`${label} ${route} has no sideways overflow`, overflow === 0, `overflow ${overflow}`);
    check(`${label} ${route} has no empty figure`, hollow === 0, `${hollow} empty`);
    check(`${label} ${route} marks its nav link`, (await tab.count('#mainnav a[aria-current="page"]')) === 1);
  }
}

// ---- desktop
await tab.resize(1280, 800);
await tab.goto(BASE);
await tab.evaluate('localStorage.clear()');
await tab.goto(BASE);
await everyRoute('desktop');

// navigation by clicking links
await go('/');
await tab.click('#mainnav a[href="#/plan"]');
check('nav link opens the plan', (await tab.text('#page h1')) === 'Monthly plan');
await tab.click('#brand');
check('brand returns to the overview', (await tab.evaluate('location.hash')) === '#/');
await tab.click('.jump a[href="#/debts"]');
check('overview tool link opens debts', (await tab.text('#page h1')) === 'Debt payoff planner');
await tab.evaluate('history.back()');
await new Promise((resolve) => setTimeout(resolve, 300));
check('back button returns to the overview', (await tab.evaluate('location.hash')) === '#/');
await go('/nowhere');
check('unknown address says so', /not in the book/.test(await tab.text('#page h1')));

// month switcher
await go('/');
const monthBefore = await tab.text('#month-name');
await tab.click('.monthswitch button[data-step="-1"]');
const monthBack = await tab.text('#month-name');
check('previous month button changes the month', monthBack !== monthBefore, `${monthBefore} -> ${monthBack}`);
check('previous month still has figures', digits(await tab.text('.stat-value')) > 0);
await tab.click('.monthswitch button[data-step="1"]');
check('next month button returns', (await tab.text('#month-name')) === monthBefore);

// plan: change a planned amount with the keyboard
await go('/plan');
const leftBefore = digits(await tab.text('#left-to-assign'));
await tab.type('#plan-groceries', '700');
await tab.press('Tab', 9);
const leftAfter = digits(await tab.text('#left-to-assign'));
check('planned amount edit moves left-to-assign by 20', leftAfter - leftBefore === 20, `${leftBefore} -> ${leftAfter}`);
check('editing ends the worked-example notice', (await go('/'), (await tab.count('.notice')) === 0));
await go('/plan');
const categoriesBefore = await tab.count('.plan-table tbody tr');
await tab.type('form[data-submit="addCategory"] input[name="name"]', 'Pet food');
await tab.type('form[data-submit="addCategory"] input[name="planned"]', '45');
await tab.press('Enter', 13);
check('add category adds a row', (await tab.count('.plan-table tbody tr')) === categoriesBefore + 1);
check('new category lowers left-to-assign by 45', leftAfter - digits(await tab.text('#left-to-assign')) === 45);
await tab.type('form[data-submit="addIncome"] input[name="name"]', 'Weekend shifts');
await tab.type('form[data-submit="addIncome"] input[name="amount"]', '300');
await tab.click('form[data-submit="addIncome"] button');
check('add income raises income to 6,140', /6,140/.test(await tab.text('#assign-banner')));
await tab.click('.plan-table tbody tr:last-child button.ghost');
check('remove category removes the row', (await tab.count('.plan-table tbody tr')) === categoriesBefore);

// spending: add, search, filter, remove
await go('/spending');
const entriesBefore = await tab.count('.entries tbody tr');
await tab.type('form[data-submit="addEntry"] input[name="payee"]', 'Zebra bookshop');
await tab.type('form[data-submit="addEntry"] input[name="amount"]', '23.40');
await tab.click('form[data-submit="addEntry"] button');
check('add entry adds a row', (await tab.count('.entries tbody tr')) === entriesBefore + 1);
await tab.type('#entry-search', 'zebra');
check('search narrows to the new entry', (await tab.count('.entries tbody tr')) === 1 && /23\.40/.test(await tab.text('.entries tbody tr')));
check('search box keeps focus while typing', (await tab.evaluate('document.activeElement.id')) === 'entry-search');
await tab.type('#entry-search', 'qqqq');
check('search with no match explains itself', /No entries match/.test(await tab.text('#entry-region')));
await tab.type('#entry-search', '');
await tab.choose('#entry-category', 'groceries');
const groceryRows = await tab.count('.entries tbody tr');
check('category filter shows only groceries', groceryRows > 0 && (await tab.evaluate(`[...document.querySelectorAll('.entries tbody .chip')].every((chip) => chip.textContent === 'Groceries')`)));
await tab.choose('#entry-category', 'all');
await tab.type('#entry-search', 'zebra');
await tab.click('.entries tbody tr button.ghost');
await tab.type('#entry-search', '');
check('remove entry removes it', (await tab.count('.entries tbody tr')) === entriesBefore);
await tab.click('button[data-do="exportCsv"]');
check('export button reports what it exported', /Exported \d+ entries/.test(await tab.text('button[data-do="exportCsv"]')));

// bills: mark paid and unpaid, add a bill
await go('/bills');
const paidBefore = await tab.count('button.toggle.paid');
await tab.click('button.toggle:not(.paid)');
check('marking a bill paid adds a paid bill', (await tab.count('button.toggle.paid')) === paidBefore + 1);
await go('/spending');
await tab.type('#entry-search', 'nursery');
check('paid bill landed in the ledger', (await tab.count('.entries tbody tr')) === 1);
await tab.type('#entry-search', '');
await go('/bills');
await tab.click('tr:last-child button.toggle.paid');
check('unmarking returns it to unpaid', (await tab.count('button.toggle.paid')) === paidBefore);
const billsBefore = await tab.count('.ledger tbody tr');
await tab.type('form[data-submit="addBill"] input[name="name"]', 'Council tax');
await tab.type('form[data-submit="addBill"] input[name="amount"]', '140');
await tab.type('form[data-submit="addBill"] input[name="day"]', '27');
await tab.click('form[data-submit="addBill"] button');
check('add bill adds a row and a calendar pill', (await tab.count('.ledger tbody tr')) === billsBefore + 1 && (await tab.evaluate(`[...document.querySelectorAll('.pill')].some((pill) => pill.textContent.includes('Council tax'))`)));

// goals
await go('/goals');
const savedBefore = digits(await tab.text('#goal-washer .goal-figure strong'));
await tab.click('#goal-washer button[data-amount="2500"]');
check('goal contribution adds 25', digits(await tab.text('#goal-washer .goal-figure strong')) - savedBefore === 25);
await tab.type('#monthly-goal-coast', '100');
await tab.press('Tab', 9);
check('lower monthly amount warns the goal is late', /after the date you set/.test(await tab.text('#goal-coast')));
const goalsBefore = await tab.count('.goal');
await tab.type('form[data-submit="addGoal"] input[name="name"]', 'School trip');
await tab.type('form[data-submit="addGoal"] input[name="target"]', '300');
await tab.type('form[data-submit="addGoal"] input[name="monthly"]', '50');
await tab.click('form[data-submit="addGoal"] button');
check('add goal adds a card with a finish month', (await tab.count('.goal')) === goalsBefore + 1 && /6 more months/.test(await tab.text('.goal:last-of-type')));

// debts
await go('/debts');
const firstBefore = await tab.text('.steps li strong');
await tab.click('button[data-order="snowball"]');
check('snowball is pressed', (await tab.evaluate(`document.querySelector('button[data-order="snowball"]').getAttribute('aria-pressed')`)) === 'true');
const freeBefore = await tab.text('#payoff-outcome .stat.good .stat-value');
await tab.click('#extra-payment');
for (let step = 0; step < 15; step += 1) await tab.press('ArrowRight', 39);
const extraNow = digits(await tab.text('#extra-figure'));
check('slider moves the extra payment with the keyboard', extraNow > 150, String(extraNow));
check('slider keeps focus', (await tab.evaluate('document.activeElement.id')) === 'extra-payment');
check('bigger extra payment brings the debt-free date forward', (await tab.text('#payoff-outcome .stat.good .stat-value')) !== freeBefore, freeBefore);
await tab.type('#debt-balance-debt-store', '9000');
await tab.press('Tab', 9);
check('editing a balance reorders the attack', (await tab.text('.steps li strong')) !== 'Store card', await tab.text('.steps li strong'));
check('total owed follows the edit', /19,780/.test(await tab.text('#payoff-outcome .stat-value')));

// calculators
await go('/calculators');
await tab.type('#split-pay-a', '3000');
await tab.type('#split-pay-b', '1000');
await tab.type('#split-shared', '2000');
check('fair split is 1,500 and 500', /1,500/.test(await tab.text('#split-result')) && /\$500/.test(await tab.text('#split-result')));
await tab.type('#cushion-essentials', '2000');
await tab.choose('#cushion-months', '6');
check('cushion target is 12,000', /12,000/.test(await tab.text('#cushion-result')));
await tab.type('#yearly-0', '1200');
check('yearly costs recalculate', /set aside each month/i.test(await tab.text('#yearly-result')));

// guide checklist is remembered
await go('/guide');
await tab.click('#check-log');
await tab.click('#check-bills');
check('checklist counts ticks', /2 of 6 done/.test(await tab.text('#month-end')));
await tab.goto(BASE + '#/guide');
check('ticks survive a reload', /2 of 6 done/.test(await tab.text('#month-end')));

// your book
await go('/book');
await tab.type('#household-name', 'Number 9');
await tab.press('Tab', 9);
await tab.choose('#currency-sign', '£');
await go('/');
check('household name shows on the overview', (await tab.text('#page h1')) === 'Number 9');
check('currency sign changes everywhere', /^£/.test(await tab.text('.stat-value')));
await go('/book');
await tab.click('button[data-do="download"]');
check('backup download confirms', /Backup file downloaded/.test(await tab.text('#book-message')));
await tab.click('button[data-do="startBlank"]');
check('blank book has no entries', (await tab.text('.stat-value')) === '0');
await go('/');
check('blank overview points to setting up', /Set up your plan/.test(await tab.text('#page')));
for (const route of ROUTES) { await go(route); check(`blank book ${route} still renders`, Boolean(await tab.text('#page h1')) && (await tab.text('#page')).indexOf('NaN') === -1 && (await tab.text('#page')).indexOf('undefined') === -1); }
await go('/book');
await tab.click('button[data-do="loadSample"]');
await new Promise((resolve) => setTimeout(resolve, 400));
await go('/');
check('example reloads', (await tab.text('#page h1')) === 'Maple Court household' && (await tab.count('.notice')) === 1);

// ---- phone
await tab.resize(400, 860, true);
await tab.goto(BASE);
await everyRoute('phone');
await tab.resize(340, 700, true);
await tab.goto(BASE);
await everyRoute('narrow phone');

check('no console errors, warnings or outside requests', tab.problems.length === 0, tab.problems.join(' | '));
console.log(`\n${passed} passed, ${failed.length} failed`);
tab.close();
chrome.child.kill();
server.close();
process.exitCode = failed.length ? 1 : 0;
