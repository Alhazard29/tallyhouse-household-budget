// Month keys look like "2026-11" and days like "2026-11-26"; no time zones, no Date maths in the pages.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const two = (n) => String(n).padStart(2, '0');

export function todayIso(now = new Date()) {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export const monthOf = (iso) => iso.slice(0, 7);
export const dayOf = (iso) => Number(iso.slice(8, 10));

export function isoDay(month, day) {
  return `${month}-${two(Math.min(day, daysIn(month)))}`;
}

export function addMonths(month, count) {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + count;
  return `${Math.floor(index / 12)}-${two((index % 12) + 1)}`;
}

export function daysIn(month) {
  return new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
}

/** 0 = Monday … 6 = Sunday, for the first day of the month. */
export function firstWeekday(month) {
  return (new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1).getDay() + 6) % 7;
}

export function monthName(month) {
  return `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

export function monthShort(month) {
  return MONTHS[Number(month.slice(5, 7)) - 1].slice(0, 3);
}

/** "2026-11-26" -> "26 Nov". */
export function dayLabel(iso) {
  return `${dayOf(iso)} ${monthShort(iso)}`;
}

export function monthsBetween(fromMonth, toMonth) {
  return (Number(toMonth.slice(0, 4)) - Number(fromMonth.slice(0, 4))) * 12 + Number(toMonth.slice(5, 7)) - Number(fromMonth.slice(5, 7));
}

export function ordinal(day) {
  const tail = day % 100;
  if (tail >= 11 && tail <= 13) return `${day}th`;
  return `${day}${['th', 'st', 'nd', 'rd'][day % 10] || 'th'}`;
}
