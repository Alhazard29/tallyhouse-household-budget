// Guide: how to budget, in plain words — setting up, the common methods, a month-end checklist that remembers
// what you have ticked, what to protect in a tight month, and a glossary.

import { glossary, methods, monthEnd, setupSteps, tightMonth } from '../content/guide-text.js';
import { monthName } from '../scripts/dates.js';
import { esc, pageHeading } from '../scripts/page-parts.js';

function checklist(book, month) {
  const ticked = book.checklist?.[month] || [];
  const items = monthEnd.map(([id, text]) => `<li><label><input type="checkbox" id="check-${id}" data-change="tick" data-id="${id}"${ticked.includes(id) ? ' checked' : ''}> <span>${esc(text)}</span></label></li>`).join('');
  return `<section class="card" id="month-end"><header><h2>Month-end checklist</h2><span class="badge">${ticked.length} of ${monthEnd.length} done</span></header>
    <p class="quiet">Twenty minutes at the end of ${esc(monthName(month))}. Your ticks are kept with the book.</p>
    <ul class="checklist">${items}</ul></section>`;
}

export function render(book, view) {
  return `${pageHeading('Budget guide', 'Short, practical reading for the person who keeps the household’s money straight. No jargon without an explanation.')}
  <nav class="contents" aria-label="On this page"><a href="#/guide" data-do="jump" data-to="set-up">Set up in an hour</a><a href="#/guide" data-do="jump" data-to="methods">Four ways to budget</a><a href="#/guide" data-do="jump" data-to="month-end">Month-end checklist</a><a href="#/guide" data-do="jump" data-to="tight-month">When money is tight</a><a href="#/guide" data-do="jump" data-to="glossary">Glossary</a></nav>
  <div class="grid two">
    <section class="card" id="set-up"><header><h2>Set up your budget in an hour</h2></header>
      <ol class="steps">${setupSteps.map(([title, text], index) => `<li><span class="step">${index + 1}</span><span><strong>${esc(title)}</strong> ${esc(text)}</span></li>`).join('')}</ol>
      <p><a class="button" href="#/plan">Open the monthly plan</a></p></section>
    ${checklist(book, view.month)}
  </div>
  <section class="card" id="methods"><header><h2>Four ways to budget</h2><span class="quiet">Pick the one you will actually keep up</span></header>
    <div class="methods">${methods.map((method) => `<article><h3>${esc(method.name)}</h3><p class="badge">Best for: ${esc(method.best)}</p><p>${esc(method.how)}</p></article>`).join('')}</div></section>
  <div class="grid two">
    <section class="card" id="tight-month"><header><h2>When money is tight: what to pay first</h2></header>
      <ol class="steps">${tightMonth.map(([title, text], index) => `<li><span class="step">${index + 1}</span><span><strong>${esc(title)}</strong> ${esc(text)}</span></li>`).join('')}</ol></section>
    <section class="card" id="glossary"><header><h2>Glossary</h2></header>
      <dl class="glossary">${glossary.map(([term, meaning]) => `<dt>${esc(term)}</dt><dd>${esc(meaning)}</dd>`).join('')}</dl></section>
  </div>`;
}

export const actions = {
  tick(box, book, view) {
    book.checklist ??= {};
    const ticked = new Set(book.checklist[view.month] || []);
    if (box.checked) ticked.add(box.dataset.id); else ticked.delete(box.dataset.id);
    book.checklist[view.month] = [...ticked];
    return true;
  },
  jump(link, book, view, event) {
    event.preventDefault();
    document.getElementById(link.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return undefined;
  },
};
