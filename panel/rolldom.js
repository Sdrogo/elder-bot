/* global document, window */
// The roll bar's DOM helpers (#136): el() and the small line icons, shared by roll.js and
// rollother.js, and the sheet's trait tiles with their die (scheda.js). Every text goes in with
// textContent; the icon paths are fixed here.

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

const NS = 'http://www.w3.org/2000/svg';

/** A small line icon (aria-hidden): the paths are fixed here, never built from user data. */
export function icon(name) {
  const PATHS = {
    // A d10: the kite outline and the faces meeting at the top.
    d10: [
      'M12 2 L21.5 10 L12 22 L2.5 10 Z',
      'M12 2 L8 13 L12 15.5 L16 13 Z',
      'M2.5 10 L8 13 M21.5 10 L16 13 M12 15.5 L12 22',
    ],
    info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v6', 'M12 7.5v.5'],
    chevron: ['M6 9l6 6l6-6'],
    x: ['M6 6l12 12', 'M18 6L6 18'],
    // The other tests (#153): two arrows meeting (Contest), a flame (Frenzy), an hourglass
    // (Prolonged Task).
    contest: ['M3 8h12', 'M12 5l3 3l-3 3', 'M21 16H9', 'M12 13l-3 3l3 3'],
    frenzy: [
      'M12 3c.6 3.4 5 5.6 5 10.2a5 5 0 0 1-10 0c0-2.3 1.2-3.8 2.4-4.8c0 2 .9 3.2 2.1 3.6c-.6-3 .1-6 .5-9z',
    ],
    prolonged: [
      'M6 3h12',
      'M6 21h12',
      'M7 3c0 6 10 5 10 9s-10 3-10 9',
      'M17 3c0 6-10 5-10 9s10 3 10 9',
    ],
    out: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
    skull: [
      'M12 3c-4.4 0-7 3-7 6.6c0 2.2 1 3.6 2.2 4.4V17h9.6v-3c1.2-.8 2.2-2.2 2.2-4.4C19 6 16.4 3 12 3z',
      'M9.5 11.5h.01',
      'M14.5 11.5h.01',
      'M10 17v2.5M14 17v2.5',
    ],
  };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `ico-${name}${name === 'd10' ? ' d10' : ''}`);
  for (const d of PATHS[name]) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * The small die beside a trait on the sheet that has its own explanation (Disciplines, powers,
 * lifepaths). `value` is the trait as the server knows it: attr:strength, skill:fighting,
 * disc:potence, power:bull-rush, life:<id>.
 */
export function addButton(bar, value, label) {
  const b = el('button', 'roll-add');
  b.append(icon('d10'));
  b.type = 'button';
  b.title = `${bar.text('add')}: ${label}`;
  b.setAttribute('aria-label', b.title);
  b.addEventListener('click', (event) => {
    // Inside a fold the click would also open its explanation.
    event.preventDefault();
    event.stopPropagation();
    bar.toggle(value, label);
  });
  return b;
}

/**
 * A trait as a tile (issue #119, scheda-peek.html): its name, the dots and the number. With
 * `onPick` it is a button that puts the trait in the roll (aria-pressed once it is in);
 * without, a plain box for whoever only reads the sheet.
 */
export function traitTile({ name, dots, max, note, onPick }) {
  const tile = el(onPick ? 'button' : 'div', 'trait-tile');
  if (onPick) {
    tile.type = 'button';
    tile.setAttribute('aria-pressed', 'false');
    tile.addEventListener('click', onPick);
  }
  if (!dots) tile.classList.add('zero');
  const top = el('span', 'tile-name', name);
  const row = el('span', 'tile-row');
  const pips = el('span', 'dots');
  pips.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < Math.max(max, dots); i++)
    pips.append(el('span', i < dots ? 'dot on' : 'dot'));
  row.append(pips, el('b', 'tile-num', dots));
  tile.append(top);
  if (note) tile.append(el('span', 'tile-note', note));
  tile.append(row);
  return tile;
}

/** The overlay's own stylesheet, the version frame.html loads (tests/panelRollBox.test.ts). */
const OBS_CSS = '/overlay/static/overlay.css?v=70';
/** The result's colour on the box, as frame.js names it. */
const OUTCOME_CLASS = { win: 'win', critical: 'crit', fail: 'fail', bestial: 'beast' };

/**
 * A roll as the plain OBS roll box (#154): the markup of frame.js renderRoll, styled by the
 * overlay's own overlay.css in a shadow root, so neither page's styles reach the other. No frame
 * theme (frames.js, with the ornaments and textures, is not loaded). roll.css draws it at a fixed
 * scale in the layout of a narrow OBS box, as wide as the place it has. `outcome` is the word on
 * the box; `dieLabel(face, hunger)` names each die for screen readers; `fresh` plays the OBS
 * box's entrance.
 */
export function obsBox(roll, { outcome = roll.outcome, dieLabel, fresh = false } = {}) {
  const host = el('div', 'obs-roll');
  const shadow = host.attachShadow({ mode: 'open' });
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = OBS_CSS;
  const scale = el('div');
  scale.setAttribute('part', 'scale');
  const slot = el('div', 'roll-slot custom narrow');
  slot.setAttribute('part', 'slot');
  const box = el('div', 'roll');
  // The OBS box's entrance, not with reduced motion (overlay.css plays it either way).
  if (fresh && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    box.classList.add('new');
  }
  box.classList.add(OUTCOME_CLASS[roll.tone] || 'neutral');
  const named = (die, face, hunger) => {
    if (!dieLabel) return die;
    die.setAttribute('role', 'img');
    die.setAttribute('aria-label', dieLabel(face, hunger));
    return die;
  };
  const many = roll.sides.reduce((n, s) => n + s.normal.length + s.hunger.length, 0) > 14;
  const sides = el('div', `sides${many ? ' many' : ''}`);
  for (const side of roll.sides) {
    const dice = el('div', 'dice');
    for (const face of side.normal) dice.append(named(window.ELDER.die(face), face, false));
    for (const face of side.hunger) {
      dice.append(named(window.ELDER.die(face, { hunger: true }), face, true));
    }
    const row = el('div', 'side');
    row.append(el('span', 'who', side.who), dice, el('span', 'succ', String(side.successes)));
    sides.append(row);
  }
  const head = el('div', 'rhead');
  // Parts «what» and «outcome»: roll.css lets them wrap in the panel, OBS keeps one line.
  const what = el('span', 'what', roll.label);
  what.setAttribute('part', 'what');
  head.append(what);
  if (roll.difficulty) head.append(el('span', 'diff', `Difficulty ${roll.difficulty}`));
  box.append(head, sides);
  if (outcome) {
    const word = el('div', 'outcome', outcome);
    word.setAttribute('part', 'outcome');
    box.append(word);
  }
  slot.append(box);
  scale.append(slot);
  shadow.append(link, scale);
  return host;
}
