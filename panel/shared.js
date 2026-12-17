/* global document, window, fetch, location, navigator, setTimeout, clearTimeout */
// The home's shared parts: building the DOM (el, button, icon), what /api/me answered (me), the
// changes (send, change), the toast, a button busy while it acts, the copy field, the focus kept
// across a redraw, and the sheets with their forms. A classic script; see text.js.

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

/** Marks a node as the Hunger pill for this value (AC15, UI.hungerLevel in panel/ui.js). */
function asHunger(node, hunger) {
  node.classList.add('hunger');
  node.dataset.level = UI.hungerLevel(hunger);
  return node;
}

function button(text, onClick, className = '') {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** A button that asks for a second press within 4 seconds before it acts. */
function confirmButton(text, onConfirm) {
  let armed = false;
  const b = button(text, () => {
    if (armed) return onConfirm();
    armed = true;
    b.textContent = tr('confirmDelete');
    b.classList.add('danger');
    setTimeout(() => {
      armed = false;
      b.textContent = text;
      b.classList.remove('danger');
    }, 4000);
  });
  return b;
}

/** What /api/me answered last: the CSRF token, the servers and the form options. */
let me;

/** Pure helpers shared with the tests (panel/ui.js). */
const UI = window.ELDER_UI;

/** tr() with its {placeholders} filled in. */
const trf = (key, vars) => UI.fill(tr(key), vars);

const dismissToast = () => window.ELDER_TOAST.dismiss();

/**
 * The one toast (issue #119, AC9, panel/toast.js), fixed above the bottom nav on a phone. A
 * success hides after UI.TOAST_MS and is replaced by the next one, never queued; an error stays,
 * with «Riprova» when the action can be sent again.
 */
function toast(title, { detail, error = false, retry } = {}) {
  window.ELDER_TOAST.show(title, {
    detail,
    error,
    retry,
    words: { retry: tr('retry'), close: tr('close') },
  });
}

/** The words for a change the server refused. */
function errorText(data, own = {}) {
  if (own[data.error]) return tr(own[data.error]);
  const key = {
    duplicate: 'error.duplicate',
    limit: 'error.limit',
    invalid: 'error.invalid',
    tier: 'error.tier',
  };
  const fieldKey = data.field === 'to' ? 'error.to' : undefined;
  const hint = data.error === 'invalid' && data.field ? ` [${data.field}]` : '';
  return tr(fieldKey ?? key[data.error] ?? 'error.change') + hint;
}

/**
 * Sends one change with the session's CSRF token (Invariant 4) and says how it went:
 * `{ok: true, data}` or `{ok: false, error, message}` (`error`: the server's code); `errors` gives a page's own words for the
 * server's error codes. A lost session goes back to the login.
 */
async function send(method, url, body, errors) {
  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: tr('error.offline') };
  }
  if (response.status === 401) {
    location.href = '/';
    return { ok: false, gone: true };
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: data.error, message: errorText(data, errors) };
  return { ok: true, data };
}

/**
 * Sends a change and draws the panel again from the server's data. An error is a toast; `done`,
 * when given, is the success toast (its words, or `{title, detail}`).
 */
async function change(method, url, body, done) {
  const result = await send(method, url, body);
  if (!result.ok) {
    if (!result.gone) toast(result.message, { error: true });
    return false;
  }
  await loadPanel();
  if (typeof done === 'string') toast(done);
  else if (done) toast(done.title, { detail: done.detail });
  return true;
}

/** Small line icons, drawn with the DOM (no HTML from strings). */
const ICON_PATHS = {
  cam: [
    'M2 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z',
    'M16 10.5l6-3.5v10l-6-3.5z',
  ],
  portrait: [
    'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    'M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    'M7.5 18c1-2.5 2.7-3.5 4.5-3.5s3.5 1 4.5 3.5',
  ],
  chevron: ['M9 6l6 6-6 6'],
  down: ['M6 9l6 6 6-6'],
  plus: ['M12 5v14M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 7'],
};

function icon(name, className = '') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (className) svg.setAttribute('class', className);
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * Where the focus is, as a card (`data-card`) and a control in it (`data-focus`), so that a redraw
 * can put it back on the same control (AC8).
 */
function focusMark(node = document.activeElement) {
  const focus = node?.dataset?.focus;
  if (!focus) return null;
  return { focus, card: node.closest('[data-card]')?.dataset.card };
}

function findMark(mark) {
  if (!mark) return null;
  const scope = mark.card
    ? [...document.querySelectorAll('[data-card]')].find((n) => n.dataset.card === mark.card)
    : document;
  if (!scope) return null;
  return [...scope.querySelectorAll('[data-focus]')].find((n) => n.dataset.focus === mark.focus);
}

/** Replaces a node with its new drawing and keeps the focus on the same control inside it. */
function replaceKeepingFocus(old, fresh) {
  const mark = old.contains(document.activeElement) ? focusMark() : null;
  old.replaceWith(fresh);
  if (mark) findMark(mark)?.focus();
}

/** The sheet open now: there is at most one, and a new one takes its place. */
let sheetNow = null;
let sheetCount = 0;

const wideScreen = () => !window.matchMedia('(max-width: 760px)').matches;

/** Closes the open sheet and gives the focus back to the control that opened it. */
function closeSheet() {
  const handle = sheetNow;
  if (!handle) return;
  sheetNow = null;
  handle.scrim.remove();
  handle.sheet.remove();
  document.removeEventListener('keydown', handle.onKey, true);
  const back = handle.opener?.isConnected ? handle.opener : findMark(handle.mark);
  // The opener went with what the sheet removed (the last character deleted): the view's first
  // control takes the focus, not <body>.
  (back ?? firstControl(handle.view))?.focus();
}

function firstControl(view) {
  if (!view?.isConnected) return null;
  return [...view.querySelectorAll('a[href], button:not(:disabled), summary')].find(
    (n) => n.offsetParent !== null,
  );
}

/**
 * A bottom sheet above the nav on a phone, a popover by its button on a wider screen (AC3). It
 * closes with «Chiudi», a tap outside or Esc, and keeps Tab inside. `refresh` draws its content
 * again after the panel reloads its data.
 */
function openSheet({ title, sub, body, opener, confirm = false, closable = !confirm, refresh }) {
  closeSheet();
  // An error left from an earlier action is old news once a new sheet opens.
  if (window.ELDER_TOAST.open()?.classList.contains('error')) dismissToast();
  const scrim = el('div', 'scrim');
  const sheet = el('div', confirm ? 'sheet confirm' : 'sheet');
  sheet.setAttribute('role', confirm ? 'alertdialog' : 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  const heading = el('h2', '', title);
  heading.id = `sheet-title-${++sheetCount}`;
  sheet.setAttribute('aria-labelledby', heading.id);
  const content = el('div', 'sheet-body');
  content.append(...body);
  sheet.append(el('div', 'grip'), heading);
  if (sub) sheet.append(el('p', 'sub small quiet', sub));
  sheet.append(content);
  if (closable) sheet.append(button(tr('close'), closeSheet, 'ghost close'));
  const handle = {
    scrim,
    sheet,
    content,
    opener,
    mark: opener ? focusMark(opener) : null,
    view: opener?.closest('[data-view]') ?? null,
    refresh: refresh ? () => refresh(handle) : undefined,
    onKey: (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSheet();
      } else if (event.key === 'Tab') {
        const items = [
          ...sheet.querySelectorAll('button, a[href], input, select, textarea, summary'),
        ].filter((n) => !n.disabled && !n.hidden && n.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    },
  };
  scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', handle.onKey, true);
  document.body.append(scrim, sheet);
  sheetNow = handle;
  if (wideScreen()) placePopover(sheet, opener);
  const start =
    sheet.querySelector('[data-autofocus]') ??
    sheet.querySelector(
      '.sheet-body button:not(:disabled), .sheet-body a[href], .sheet-body input',
    );
  (start ?? sheet.querySelector('button'))?.focus();
  return handle;
}

/** On a wide screen the sheet opens by its button, below it or above when there is no room. */
function placePopover(sheet, opener) {
  sheet.classList.add('pop');
  if (!opener?.isConnected) {
    sheet.classList.add('center');
    return;
  }
  const at = opener.getBoundingClientRect();
  const width = sheet.offsetWidth;
  const height = sheet.offsetHeight;
  const gap = 6;
  let top = at.bottom + gap;
  if (top + height > window.innerHeight - 8) top = Math.max(8, at.top - height - gap);
  const left = Math.min(Math.max(8, at.right - width), window.innerWidth - width - 8);
  sheet.style.top = `${top}px`;
  sheet.style.left = `${left}px`;
}

/** One line of a ⋯ menu; a disabled one says why beside it. */
function menuItem(label, onPick, { danger = false, disabled = false, note } = {}) {
  const item = el('button', danger ? 'menu-item danger' : 'menu-item');
  item.type = 'button';
  item.append(el('span', '', label));
  if (note) item.append(el('span', 'm-note small quiet', note));
  item.disabled = disabled;
  item.addEventListener('click', () => {
    const opener = sheetNow?.opener;
    closeSheet();
    onPick(opener);
  });
  return item;
}

/** A ⋯ menu as a sheet (AC3). `items` are menuItem()s. */
function menuSheet({ title, sub, items, opener }) {
  const list = el('div', 'menu');
  list.append(...items);
  return openSheet({ title, sub, body: [list], opener });
}

/**
 * The confirmation before an action that can't be undone (AC10): one sentence of consequence,
 * «Annulla» with the focus, and a button that names the object. `onConfirm` returns whether it
 * worked; the sheet stays open when it didn't.
 */
function confirmSheet({ title, text, keep, action, onConfirm, opener, before = [], ready = true }) {
  const words = el('p', 'note warn', text);
  words.id = `sheet-words-${sheetCount + 1}`;
  const cancel = button(tr('cancel'), closeSheet, 'ghost');
  cancel.dataset.autofocus = '1';
  const go = el('button', 'danger', action);
  go.type = 'button';
  go.disabled = !ready;
  go.addEventListener('click', async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    go.setAttribute('aria-busy', 'true');
    const ok = await onConfirm();
    go.removeAttribute('aria-busy');
    if (ok) closeSheet();
  });
  const actions = el('div', 'actions');
  actions.append(cancel, go);
  const body = [words, ...(keep ? [el('p', 'note', keep)] : []), ...before, actions];
  const handle = openSheet({ title, body, opener, confirm: true });
  handle.sheet.setAttribute('aria-describedby', words.id);
  return { handle, go, words };
}

/** A form in a sheet: a new character or Chronicle, a character's own fields. */
function formSheet(title, note, form, opener) {
  // The form has its own «Annulla»: no second close button.
  return openSheet({
    title,
    body: [...(note ? [el('p', 'note', note)] : []), form],
    opener,
    closable: false,
  });
}

function select(name, options, value) {
  const s = el('select');
  s.name = name;
  for (const o of options) {
    const opt = el('option', '', o.name);
    opt.value = o.id;
    if (o.id === value) opt.selected = true;
    s.append(opt);
  }
  return s;
}

function field(label, input) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label), input);
  return wrap;
}

function numberInput(name, value) {
  const input = el('input');
  input.type = 'number';
  input.name = name;
  input.min = '1';
  input.max = String(me.options.maxAttribute);
  input.required = true;
  input.value = String(value);
  return input;
}

/**
 * An address or a key with its copy button (AC18, AC21): the value wraps as a monospace block,
 * «Copia» says «Copiato» with a tick for UI.COPIED_MS, then goes back. A div, not a label: a tap
 * on the words must not press the button.
 */
function copyField(label, value, { copied = false } = {}) {
  const wrap = el('div', 'field copy-field');
  const code = el('code', 'copy-value', value);
  const copy = el('button', 'copy-button');
  copy.type = 'button';
  copy.setAttribute('aria-label', `${tr('copy')}: ${label}`);
  let timer = 0;
  const show = (done) => {
    clearTimeout(timer);
    copy.classList.toggle('copied', done);
    copy.replaceChildren(...(done ? [icon('check'), tr('copied')] : [tr('copy')]));
    if (done) timer = setTimeout(() => show(false), UI.COPIED_MS);
  };
  copy.addEventListener('click', async () => {
    const ok = await navigator.clipboard?.writeText(value).then(
      () => true,
      () => false,
    );
    if (!ok) {
      // No clipboard (an http page, a refused permission): select it for a manual copy.
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
    show(Boolean(ok));
  });
  show(copied);
  const row = el('div', 'copy-row');
  row.append(code, copy);
  wrap.append(el('span', '', label), row);
  return wrap;
}

/** Runs a button's action once: pending with the verb in progress, no second tap (AC8). */
async function busy(b, words, action) {
  if (b.getAttribute('aria-busy') === 'true') return;
  const before = b.textContent;
  b.setAttribute('aria-busy', 'true');
  if (words) b.textContent = words;
  try {
    await action();
  } finally {
    if (b.isConnected) {
      b.removeAttribute('aria-busy');
      if (words) b.textContent = before;
    }
  }
}
