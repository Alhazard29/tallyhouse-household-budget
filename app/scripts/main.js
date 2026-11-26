// Starts the site: opens the book, shows the page the address names, and passes clicks and edits to that page.

import { book, openBook, saveBook, view } from './store.js';
import { navLinks, pageForHash } from './router.js';
import { addMonths } from './dates.js';

const pageRoot = document.getElementById('page');
const nav = document.getElementById('mainnav');
let current = null; // the page module on screen

function draw() {
  pageRoot.innerHTML = current.render(book, view);
}

/** Redraw after an edit without losing the reader's place in a field. */
function redrawKeepingFocus() {
  const active = document.activeElement;
  const id = active && pageRoot.contains(active) ? active.id : '';
  const scroll = window.scrollY;
  draw();
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
  window.scrollTo(0, scroll);
}

async function showPage() {
  const page = pageForHash(location.hash);
  if (!page) {
    current = null;
    nav.innerHTML = navLinks('');
    pageRoot.innerHTML = '<div class="pagehead"><div><h1>That page is not in the book</h1><p class="lead">The address does not match a section. <a href="#/">Go to the overview</a>.</p></div></div>';
    return;
  }
  nav.innerHTML = navLinks(page.path);
  nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  current = await page.open();
  document.title = `${page.label} — Tallyhouse`;
  draw();
  window.scrollTo(0, 0);
}

/** Run one of the page's handlers; a handler returns true when the book changed. */
function act(name, element, event) {
  if (name === 'month') {
    view.month = addMonths(view.month, Number(element.dataset.step));
    redrawKeepingFocus();
    return;
  }
  const handler = current?.actions?.[name];
  if (!handler) return;
  // true: the book changed, save and redraw. 'saved': it changed and the page redrew its own part.
  // false: only what is shown changed. undefined: nothing to do.
  const changed = handler(element, book, view, event);
  if (changed) {
    book.sample = false;
    saveBook();
    if (changed !== 'saved') redrawKeepingFocus();
  } else if (changed === false) {
    redrawKeepingFocus();
  }
}

pageRoot.addEventListener('click', (event) => {
  const target = event.target.closest('[data-do]');
  if (target) act(target.dataset.do, target, event);
});
pageRoot.addEventListener('change', (event) => {
  const target = event.target.closest('[data-change]');
  if (target) act(target.dataset.change, target, event);
});
pageRoot.addEventListener('input', (event) => {
  const target = event.target.closest('[data-input]');
  if (target) act(target.dataset.input, target, event);
});
pageRoot.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-submit]');
  if (!form) return;
  event.preventDefault();
  act(form.dataset.submit, form, event);
});

window.addEventListener('hashchange', showPage);
window.addEventListener('tallyhouse:redraw', () => current && draw());

await openBook();
await showPage();
