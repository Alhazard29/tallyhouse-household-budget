// Your book: name the household, choose a currency sign, back the book up to a file, restore it, or start again.

import { currencyChoices } from '../scripts/money.js';
import { esc, pageHeading, statTile } from '../scripts/page-parts.js';
import { book as openedBook, emptyBook, forgetSavedBook, isBook, replaceBook, sampleBook } from '../scripts/store.js';

let message = '';

const redraw = () => window.dispatchEvent(new Event('tallyhouse:redraw'));

export function render(book) {
  const note = message ? `<p class="notice" id="book-message" role="status">${esc(message)}</p>` : '';
  message = '';
  return `${pageHeading('Your book', 'Everything you enter stays in this browser on this device. Back it up to a file to keep a copy or move it to another device.')}
  ${note}
  <section class="stats">
    ${statTile('Entries', String(book.entries.length), 'payments and income logged')}
    ${statTile('Categories', String(book.categories.length), 'in the monthly plan')}
    ${statTile('Bills', String(book.bills.length), 'on the calendar')}
    ${statTile('Goals & debts', String(book.goals.length + book.debts.length), `${book.goals.length} goals, ${book.debts.length} debts`)}
  </section>
  <div class="grid two">
    <section class="card"><header><h2>Household</h2></header>
      <div class="fields">
        <label>Name on the book<input id="household-name" value="${esc(book.household)}" data-change="rename"></label>
        <label>Currency sign<select id="currency-sign" data-change="setCurrency">${currencyChoices.map((sign) => `<option${sign === book.currency ? ' selected' : ''}>${sign}</option>`).join('')}</select></label>
      </div>
      <p class="quiet">The sign changes how amounts are written; it does not convert them.</p></section>
    <section class="card"><header><h2>Back up & restore</h2></header>
      <p>Save the whole book as one file, or load a file you saved earlier.</p>
      <p class="buttons"><button type="button" data-do="download">Download backup file</button>
        <label class="button secondary" for="restore-file">Restore from file</label><input class="visually-hidden" type="file" id="restore-file" accept="application/json,.json" data-change="restore"></p></section>
  </div>
  <section class="card"><header><h2>Start again</h2></header>
    <p>Two ways to wipe the slate. Download a backup first if you might want today’s figures back.</p>
    <p class="buttons"><button type="button" class="secondary" data-do="loadSample">Reload the Maple Court example</button>
      <button type="button" class="danger" data-do="startBlank">Start a blank book</button></p></section>`;
}

export const actions = {
  rename(input, book) {
    book.household = input.value.trim() || 'Our household';
    return true;
  },
  setCurrency(select, book) {
    book.currency = select.value;
    return true;
  },
  download(button, book) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(book, null, 1)], { type: 'application/json' }));
    link.download = 'tallyhouse-book.json';
    link.click();
    URL.revokeObjectURL(link.href);
    message = 'Backup file downloaded: tallyhouse-book.json';
    return false;
  },
  restore(input) {
    const file = input.files?.[0];
    if (!file) return undefined;
    file.text().then((text) => {
      let loaded = null;
      try { loaded = JSON.parse(text); } catch { /* not JSON */ }
      if (isBook(loaded)) {
        replaceBook({ ...emptyBook(), ...loaded, sample: false });
        message = `Restored ${loaded.entries.length} entries from ${file.name}.`;
      } else {
        message = `${file.name} is not a Tallyhouse backup, so nothing was changed.`;
      }
      redraw();
    });
    return undefined;
  },
  loadSample() {
    forgetSavedBook();
    sampleBook().then((sample) => {
      Object.assign(openedBook, sample);
      message = 'The Maple Court example is loaded again.';
      redraw();
    });
    return undefined;
  },
  startBlank() {
    replaceBook(emptyBook());
    message = 'A blank book is open. Start with your income on the Plan page.';
    redraw();
    return undefined;
  },
};
