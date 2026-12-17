/* global document */
// The creation wizard's small DOM helpers (#136): el, buttons, steppers, the choice cards, the
// switch that hides what is locked, the step state icons. Every text goes in with textContent.

import { render } from './wizardstate.js';
import { tr, reasonText } from './wizardtext.js';

// ---------- Small DOM helpers ----------

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function button(text, onClick, className = '') {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/**
 * − value + : the panel's one stepper (panel.css .stepper, 44 px on a phone: AC1). `canAdd` says
 * whether + may go one higher; `base` points come from elsewhere (another lifepath, the extra
 * points) and count towards `max`; `shown` is the number in the middle.
 */
export function stepper(
  value,
  { min = 0, max, canAdd = true, onChange, label, base = 0, shown = base + value },
) {
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `${label} ${shown}`);
  const minus = button('−', () => onChange(value - 1));
  minus.disabled = value <= min;
  minus.setAttribute('aria-label', `${label} −1`);
  const plus = button('+', () => onChange(value + 1));
  plus.disabled = !canAdd || base + value >= max;
  plus.setAttribute('aria-label', `${label} +1`);
  const out = el('output', '', String(shown));
  out.setAttribute('aria-hidden', 'true');
  box.append(minus, out, plus);
  return box;
}

/** A folded box with a longer explanation; paragraphs are separated by blank lines. */
export function more(text, label = tr('more')) {
  const box = el('details', 'explain');
  box.append(el('summary', '', label));
  for (const para of text.split('\n\n')) box.append(el('p', '', para));
  return box;
}

/** A choice card, with its longer explanation folded underneath when there is one. */
export function choiceCard({ more: text, ...card }) {
  if (isHidden(card)) return document.createDocumentFragment();
  const pick = choiceButton(card);
  if (!text) return pick;
  const wrap = el('div', 'choice-wrap');
  wrap.append(pick, more(text));
  return wrap;
}

/**
 * Options the character can never take (wrong clan, tier, prerequisites…) are not shown at all.
 * Ones that are only closed by a limit (no points left, all lifepaths chosen) stay greyed with
 * that reason, so the player sees why; a card already chosen always stays.
 */
export function isHidden({ selected, available = true, reasons = [] }) {
  if (!hideLocked || available || selected) return false;
  return !reasons.some((r) => r.kind === 'budget' || r.kind === 'full');
}

let hideLocked = globalThis.localStorage.getItem('elder.hideLocked') !== '0';

/** Only the steps with choices that can be locked show the switch, under their heading. */
export function hideSwitch() {
  const wrap = el('label', 'hide-switch check');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = hideLocked;
  box.addEventListener('change', () => {
    hideLocked = box.checked;
    globalThis.localStorage.setItem('elder.hideLocked', hideLocked ? '1' : '0');
    render();
  });
  wrap.append(box, el('span', '', tr('hide.locked')));
  return wrap;
}

function choiceButton({ title, lines = [], selected, available = true, reasons = [], onPick }) {
  const card = el(
    'button',
    'choice' + (selected ? ' selected' : '') + (available ? '' : ' locked'),
  );
  card.type = 'button';
  card.setAttribute('aria-pressed', String(!!selected));
  card.append(el('strong', '', title));
  for (const line of lines) if (line) card.append(el('span', 'line', line));
  if (!available) {
    card.disabled = true;
    for (const r of reasons) card.append(el('span', 'reason', reasonText(r)));
  } else card.addEventListener('click', onPick);
  return card;
}

export function field(label, input) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label), input);
  return wrap;
}

const NS = 'http://www.w3.org/2000/svg';

/** The mark of a step's state: a filled circle with a tick, a half-filled one, an empty one. */
export function stateIcon(state) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('class', 'st');
  svg.setAttribute('aria-hidden', 'true');
  const ring = document.createElementNS(NS, 'circle');
  ring.setAttribute('cx', '8');
  ring.setAttribute('cy', '8');
  ring.setAttribute('r', '6.5');
  ring.setAttribute('fill', state === 'done' ? 'currentColor' : 'none');
  ring.setAttribute('stroke', 'currentColor');
  ring.setAttribute('stroke-width', '1.5');
  svg.append(ring);
  if (state === 'done') {
    const tick = document.createElementNS(NS, 'path');
    tick.setAttribute('d', 'M5 8.2l2 2 4-4.4');
    tick.setAttribute('class', 'tick');
    tick.setAttribute('fill', 'none');
    tick.setAttribute('stroke-width', '1.8');
    svg.append(tick);
  } else if (state === 'started') {
    const half = document.createElementNS(NS, 'path');
    half.setAttribute('d', 'M8 1.5a6.5 6.5 0 0 0 0 13z');
    half.setAttribute('fill', 'currentColor');
    svg.append(half);
  }
  return svg;
}
