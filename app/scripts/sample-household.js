// A worked example so the book opens with real figures: the Maple Court household,
// two wages and one child, six months of entries ending today.

import { addMonths, dayOf, daysIn, isoDay, monthOf } from './dates.js';

const dollars = (amount) => Math.round(amount * 100);

const INCOMES = [
  { id: 'inc-dana', name: 'Dana — hospital pay', amount: dollars(3180), day: 15 },
  { id: 'inc-rob', name: 'Rob — workshop pay', amount: dollars(2460), day: 1 },
  { id: 'inc-child', name: 'Child benefit', amount: dollars(200), day: 7 },
];

const CATEGORIES = [
  ['rent', 'Rent', 'needs', 1650],
  ['groceries', 'Groceries', 'needs', 720],
  ['utilities', 'Power, gas & water', 'needs', 210],
  ['phones', 'Internet & phones', 'needs', 115],
  ['transport', 'Transport & fuel', 'needs', 260],
  ['insurance', 'Insurance', 'needs', 185],
  ['childcare', 'Nursery fees', 'needs', 420],
  ['household', 'Household & pharmacy', 'needs', 90],
  ['debt-min', 'Minimum debt payments', 'needs', 310],
  ['eating-out', 'Eating out', 'wants', 160],
  ['subscriptions', 'Subscriptions', 'wants', 48],
  ['outings', 'Hobbies & outings', 'wants', 150],
  ['clothing', 'Clothing', 'wants', 110],
  ['gifts', 'Gifts', 'wants', 60],
  ['emergency', 'Emergency fund', 'future', 400],
  ['holiday', 'Holiday fund', 'future', 200],
  ['car-fund', 'Car repair fund', 'future', 90],
  ['retirement', 'Retirement top-up', 'future', 300],
  ['debt-extra', 'Extra debt payment', 'future', 150],
];

const BILLS = [
  ['bill-rent', 'Rent — Maple Court', 1650, 1, 'rent'],
  ['bill-contents', 'Contents insurance', 28, 3, 'insurance'],
  ['bill-internet', 'Home internet', 55, 5, 'phones'],
  ['bill-store', 'Store card minimum', 35, 8, 'debt-min'],
  ['bill-phones', 'Two phone plans', 60, 9, 'phones'],
  ['bill-power', 'Electricity', 96, 12, 'utilities'],
  ['bill-gas', 'Gas', 58, 12, 'utilities'],
  ['bill-films', 'Film streaming', 16, 14, 'subscriptions'],
  ['bill-life', 'Life cover', 45, 15, 'insurance'],
  ['bill-water', 'Water', 42, 18, 'utilities'],
  ['bill-car-ins', 'Car insurance', 112, 20, 'insurance'],
  ['bill-card', 'Credit card minimum', 60, 21, 'debt-min'],
  ['bill-music', 'Music & cloud storage', 15, 22, 'subscriptions'],
  ['bill-car-loan', 'Car loan', 215, 25, 'debt-min'],
  ['bill-nursery', 'Little Acorns nursery', 420, 28, 'childcare'],
];

const TRANSFERS = [
  ['emergency', 'Transfer to emergency fund', 400],
  ['holiday', 'Transfer to holiday fund', 200],
  ['car-fund', 'Transfer to car repair fund', 90],
  ['retirement', 'Retirement top-up', 300],
];

// category, payees, how many a month (low, high), amount each (low, high)
const EVERYDAY = [
  ['groceries', ['Greenway Market', 'Hillside Grocer', 'Greenway Market', 'Saturday farm stall'], 4, 5, 112, 158],
  ['groceries', ['Corner bakery', 'Milk & eggs top-up', 'Fruit stall'], 3, 5, 9, 31],
  ['transport', ['Fuel — Harbour Road', 'Fuel — Mill Lane'], 3, 4, 47, 66],
  ['transport', ['Station car park', 'Bus pass top-up'], 1, 3, 6, 28],
  ['household', ['Pharmacy', 'Hardware shop', 'Cleaning supplies'], 2, 3, 11, 38],
  ['eating-out', ['Friday pizza', 'Noodle bar', 'Café on the green', 'Fish supper'], 5, 6, 24, 58],
  ['outings', ['Swimming lessons', 'Cinema trip', 'Garden centre', 'Football subs'], 3, 4, 18, 48],
  ['clothing', ['School shoes', 'Charity shop finds', 'Rain jacket'], 1, 2, 24, 78],
  ['gifts', ['Birthday gift', 'Card & flowers'], 0, 2, 14, 46],
];

/** Small repeatable random numbers, so the same month always reads the same. */
function dice(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function entriesForMonth(month, lastDay) {
  const roll = dice(Number(month.replace('-', '')));
  const between = (low, high) => low + roll() * (high - low);
  const entries = [];
  const add = (day, payee, category, amount, more = {}) => {
    if (day > lastDay) return;
    entries.push({ id: `${month}-${entries.length}`, date: isoDay(month, day), payee, category, amount, kind: 'out', ...more });
  };

  for (const income of INCOMES) {
    if (income.day <= lastDay) entries.push({ id: `${month}-${income.id}`, date: isoDay(month, income.day), payee: income.name, category: 'income', amount: income.amount, kind: 'in' });
  }
  for (const [id, name, amount, day, category] of BILLS) add(day, name, category, dollars(amount), { bill: id });
  for (const [category, payee, amount] of TRANSFERS) add(2, payee, category, dollars(amount));
  add(26, 'Extra payment to credit card', 'debt-extra', dollars(150));

  const days = daysIn(month);
  for (const [category, payees, low, high, least, most] of EVERYDAY) {
    const count = Math.round(between(low, high));
    for (let n = 0; n < count; n += 1) {
      const day = 1 + Math.floor(((n + roll()) / count) * days);
      add(Math.min(day, days), payees[Math.floor(roll() * payees.length)], category, Math.round(between(least, most) * 100));
    }
  }
  return entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function buildSampleHousehold(today) {
  const thisMonth = monthOf(today);
  const entries = [];
  for (let back = 0; back < 6; back += 1) {
    const month = addMonths(thisMonth, -back);
    entries.push(...entriesForMonth(month, back === 0 ? dayOf(today) : daysIn(month)));
  }
  return {
    household: 'Maple Court household',
    currency: '$',
    sample: true,
    incomes: INCOMES.map(({ id, name, amount }) => ({ id, name, amount })),
    categories: CATEGORIES.map(([id, name, group, planned]) => ({ id, name, group, planned: dollars(planned) })),
    entries,
    bills: BILLS.map(([id, name, amount, day, category]) => ({ id, name, amount: dollars(amount), day, category })),
    goals: [
      { id: 'goal-cushion', name: 'Emergency cushion', target: dollars(12000), saved: dollars(5150), monthly: dollars(400), due: '', category: 'emergency' },
      { id: 'goal-coast', name: 'Summer week at the coast', target: dollars(2400), saved: dollars(1000), monthly: dollars(200), due: addMonths(thisMonth, 8), category: 'holiday' },
      { id: 'goal-washer', name: 'New washing machine', target: dollars(650), saved: dollars(520), monthly: dollars(65), due: addMonths(thisMonth, 3), category: '' },
      { id: 'goal-car', name: 'Car repairs & service', target: dollars(1000), saved: dollars(430), monthly: dollars(90), due: '', category: 'car-fund' },
    ],
    debts: [
      { id: 'debt-card', name: 'Credit card', balance: dollars(2360), rate: 22.9, minimum: dollars(60) },
      { id: 'debt-store', name: 'Store card', balance: dollars(640), rate: 27.9, minimum: dollars(35) },
      { id: 'debt-car', name: 'Car loan', balance: dollars(8420), rate: 6.9, minimum: dollars(215) },
    ],
    extraDebtPayment: dollars(150),
    payoffOrder: 'avalanche',
    checklist: {},
  };
}
