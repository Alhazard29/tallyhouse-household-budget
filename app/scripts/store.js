// The budget book: one object, kept in this browser's localStorage and nowhere else.

import { setCurrencySymbol } from './money.js';
import { monthOf, todayIso } from './dates.js';

const STORAGE_KEY = 'tallyhouse.book.v1';

/** The open book. Pages read it and change it, then ask main.js to save. */
export let book = null;

/** What the reader is looking at; not saved. */
export const view = { month: monthOf(todayIso()), today: todayIso() };

function readSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isBook(candidate) {
  return Boolean(candidate) && ['categories', 'entries', 'bills', 'goals', 'debts', 'incomes'].every((key) => Array.isArray(candidate[key]));
}

export async function openBook() {
  const saved = readSaved();
  if (isBook(saved)) book = saved;
  else book = await sampleBook();
  setCurrencySymbol(book.currency);
  return book;
}

export async function sampleBook() {
  const { buildSampleHousehold } = await import('./sample-household.js');
  return buildSampleHousehold(view.today);
}

export function saveBook() {
  setCurrencySymbol(book.currency);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(book));
    return true;
  } catch {
    return false;
  }
}

export function replaceBook(next) {
  book = next;
  return saveBook();
}

export function forgetSavedBook() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode: nothing was saved anyway */
  }
}

export function emptyBook() {
  return {
    household: 'Our household', currency: '$', sample: false,
    incomes: [], categories: [], entries: [], bills: [], goals: [], debts: [],
    extraDebtPayment: 0, payoffOrder: 'avalanche', checklist: {},
  };
}

let counter = 0;
/** A short id that is unique inside this book. */
export function newId(prefix) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}`;
}

export const categoryById = (id) => book.categories.find((category) => category.id === id);
