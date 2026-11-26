// Money is held as whole cents everywhere; these turn cents into text and text into cents.

let symbol = '$';

export const currencyChoices = ['$', '£', '€', 'Rp', 'kr', '₹'];

export function setCurrencySymbol(next) {
  symbol = next || '$';
}

function grouped(whole) {
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 123456 -> "$1,235" (rounded to whole units, for summaries). */
export function money(cents) {
  const sign = cents < 0 ? '−' : '';
  return sign + symbol + grouped(Math.round(Math.abs(cents) / 100));
}

/** 123456 -> "$1,234.56" (exact, for the ledger). */
export function moneyExact(cents) {
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(Math.round(cents));
  return sign + symbol + grouped(Math.floor(abs / 100)) + '.' + String(abs % 100).padStart(2, '0');
}

/** Cents as a plain number for an input box: 123450 -> "1234.50", 120000 -> "1200". */
export function moneyInput(cents) {
  const abs = Math.abs(Math.round(cents));
  return abs % 100 === 0 ? String(abs / 100) : (abs / 100).toFixed(2);
}

/** "1,234.5" or "$80" -> cents; anything unreadable -> 0. Never negative. */
export function parseMoney(text) {
  const cleaned = String(text ?? '').replace(/[^0-9.]/g, '');
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

export function percent(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}
