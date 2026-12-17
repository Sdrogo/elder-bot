/* global document, fetch, location, navigator, window */
// The sheet's Resources (#152): each one's dots with the spent ones struck, − to spend (with an
// undo for a few seconds), + to recover through an open Downtime, and «Perdi…» for the
// Storyteller. The counts are the server's rules (src/game/resources.ts), loaded as they are.
// Only scheda.js acts when the page loads: this module gives it the rows to draw.

import { resourceTotals } from '/game/creation.js';
import { RECOVER_DOTS, recoverProblem, resourceState } from '/game/resources.js';
import { el } from './rolldom.js';

const TEXT = {
  it: {
    saving: 'salvo…',
    retry: 'Riprova',
    close: 'Chiudi',
    'track.error': 'Modifica non riuscita.',
    'track.offline': 'Il bot non risponde. Riprova tra poco.',
    'res.state': (name, left, of, spent) =>
      `${name}, ${left} ${left === 1 ? 'disponibile' : 'disponibili'} su ${of}${spent ? `, ${spent} ${spent === 1 ? 'speso' : 'spesi'}` : ''}`,
    'res.spend': (name) => `${name}: spendi un pallino`,
    'res.recover': (name) => `${name}: recupera con il Downtime`,
    'res.lose': 'Perdi…',
    'res.loseOf': (name) => `${name}: perdi un pallino per sempre`,
    'res.spent': (name, left, of) => `${name}: pallino speso, ne restano ${left} su ${of}`,
    'res.undo': 'Annulla',
    'res.undone': (name) => `${name}: pallino restituito`,
    'res.failed': (name) => `${name}: modifica non riuscita`,
    'res.noneLeft': 'Nessun pallino da spendere: è già tutto speso.',
    'res.expired': 'Troppo tardi per annullare: il pallino si recupera con il Downtime.',
    'res.noActions': 'Nessuna azione di Downtime rimasta.',
    'res.noDowntime': 'Nessun Downtime aperto: lo apre il Narratore.',
    'res.changed': 'La scheda è cambiata nel frattempo: guarda i pallini di nuovo.',
    'res.storyteller': 'Solo il Narratore può farlo.',
    'downtime.left': (left, of) =>
      `Downtime: ${left} ${left === 1 ? 'azione rimasta' : 'azioni rimaste'} su ${of}`,
    'downtime.none': 'Downtime: nessuna azione rimasta.',
    'recover.open': 'Recupera Resources…',
    'recover.title': 'Recupera Resources',
    'recover.rule':
      'Un’azione di Downtime: fino a 2 pallini spesi in una Resource, o 1 in ciascuna di due.',
    'recover.go': 'Recupera (1 azione)',
    'recover.pick': 'Scegli i pallini da recuperare.',
    'recover.spent': (n) => `${n} ${n === 1 ? 'speso' : 'spesi'}`,
    'recover.nothing': 'Nessun pallino speso da recuperare.',
    'recover.done': (left) =>
      `Resources recuperate: ${left === 1 ? 'resta 1 azione' : `restano ${left} azioni`}`,
    'lose.title': (name) => `Perdere un pallino di ${name}?`,
    'lose.text':
      'Il pallino se ne va per sempre: la Resource scende di uno e il Downtime non lo restituisce.',
    'lose.unspent': 'Perdi un pallino disponibile',
    'lose.spent': 'Perdi un pallino speso',
    'lose.one': 'Perdi il pallino',
    'lose.done': (name, n) => `${name} scende a ${n}`,
    cancel: 'Annulla',
  },
  en: {
    saving: 'saving…',
    retry: 'Retry',
    close: 'Close',
    'track.error': 'The change failed.',
    'track.offline': 'The bot does not answer. Retry in a moment.',
    'res.state': (name, left, of, spent) =>
      `${name}, ${left} of ${of} available${spent ? `, ${spent} spent` : ''}`,
    'res.spend': (name) => `${name}: spend a dot`,
    'res.recover': (name) => `${name}: recover through Downtime`,
    'res.lose': 'Lose…',
    'res.loseOf': (name) => `${name}: lose a dot for good`,
    'res.spent': (name, left, of) => `${name}: dot spent, ${left} of ${of} left`,
    'res.undo': 'Undo',
    'res.undone': (name) => `${name}: dot given back`,
    'res.failed': (name) => `${name}: the change failed`,
    'res.noneLeft': 'No dot left to spend: they are all spent.',
    'res.expired': 'Too late to undo: the dot comes back through Downtime.',
    'res.noActions': 'No downtime action left.',
    'res.noDowntime': 'No Downtime is open: the Storyteller starts it.',
    'res.changed': 'The sheet changed meanwhile: look at the dots again.',
    'res.storyteller': 'Only the Storyteller can do this.',
    'downtime.left': (left, of) =>
      `Downtime: ${left} ${left === 1 ? 'action' : 'actions'} left of ${of}`,
    'downtime.none': 'Downtime: no action left.',
    'recover.open': 'Recover Resources…',
    'recover.title': 'Recover Resources',
    'recover.rule': 'One downtime action: up to 2 spent dots in one Resource, or 1 in each of two.',
    'recover.go': 'Recover (1 action)',
    'recover.pick': 'Pick the dots to recover.',
    'recover.spent': (n) => `${n} spent`,
    'recover.nothing': 'No spent dot to recover.',
    'recover.done': (left) =>
      `Resources recovered: ${left === 1 ? '1 action left' : `${left} actions left`}`,
    'lose.title': (name) => `Lose a dot of ${name}?`,
    'lose.text':
      'The dot is gone for good: the Resource goes down by one and Downtime does not give it back.',
    'lose.unspent': 'Lose an available dot',
    'lose.spent': 'Lose a spent dot',
    'lose.one': 'Lose the dot',
    'lose.done': (name, n) => `${name} goes down to ${n}`,
    cancel: 'Cancel',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};

/**
 * What the sheet hands over before it draws: the character's id, the session's CSRF token, and
 * `draw`, which draws the whole sheet again from an answer of the server.
 */
export const sheetLink = { id: 0, csrf: '', draw: () => undefined };

/** Takes the sheet's answer before its Resources are drawn: their marks and the Downtime. */
export function setResources(payload) {
  lastPayload = payload;
  resourcesNow = payload.resources ?? { marks: [], downtime: null };
}

/** Spent and lost dots by Resource key, and the character's share of an open Downtime. */
let resourcesNow = { marks: [], downtime: null };
/** The sheet last drawn. */
let lastPayload;
/** Resource keys with a change on its way: drawn «salvo…», no second send. */
const pendingResources = new Set();
/** The label of each Resource key, as the sheet writes it («Haven: Squat»). */
const resourceLabels = new Map();

const marksOf = (key) => resourcesNow.marks.find((m) => m.resource === key);

/** Whether a Recover Resources action can give this Resource something back now. */
const canRecover = (state) => (resourcesNow.downtime?.left ?? 0) > 0 && state.spent > 0;

/** POST …/resources/<action>: `{ ok, data }`, or `{ ok: false, message }` in the page's words. */
async function resourceChange(action, body) {
  try {
    const response = await fetch(`/api/characters/${sheetLink.id}/resources/${action}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sheetLink.csrf },
      body: JSON.stringify(body),
    });
    if (response.status === 401) {
      location.href = '/';
      return { ok: false, gone: true };
    }
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.sheet) return { ok: true, data };
    const key = {
      'none-left': 'res.noneLeft',
      expired: 'res.expired',
      'no-actions': 'res.noActions',
      'no-downtime': 'res.noDowntime',
    }[data.error];
    const message = tr(
      key ??
        (response.status === 403 ? 'res.storyteller' : response.ok ? 'track.error' : 'res.changed'),
    );
    return { ok: false, message };
  } catch {
    return { ok: false, message: tr('track.offline') };
  }
}

/** Draws the sheet again, the focus back on the button it was on. */
function redraw(payload, mark) {
  const focus = mark ?? document.activeElement?.dataset?.focus;
  sheetLink.draw(payload);
  // Found by value, not by a selector: a Resource's subject is the player's own text.
  if (focus)
    [...document.querySelectorAll('[data-focus]')].find((n) => n.dataset.focus === focus)?.focus();
}

/**
 * Sends one Resource change with «salvo…» on its row; the sheet is drawn again from the answer,
 * or stays as it was with the reason in a toast. The answer is what the toast says next.
 */
async function sendResource(key, action, body) {
  if (pendingResources.has(key)) return undefined;
  pendingResources.add(key);
  redraw(lastPayload);
  const result = await resourceChange(action, body);
  pendingResources.delete(key);
  redraw(result.ok ? result.data : lastPayload);
  if (!result.ok && !result.gone) {
    window.ELDER_TOAST.show(tr('res.failed', resourceLabels.get(key) ?? key), {
      error: true,
      detail: result.message,
      words: { retry: tr('retry'), close: tr('close') },
    });
  }
  return result;
}

/** − on a Resource: one dot spent, with «Annulla» in the toast for a few seconds (AC2). */
async function spendResource(key) {
  const result = await sendResource(key, 'spend', { resource: key });
  if (!result?.ok) return;
  const label = resourceLabels.get(key) ?? key;
  const dots = resourceTotals(result.data.sheet.data).get(key) ?? 0;
  const now = resourceState(
    dots,
    result.data.resources.marks.find((m) => m.resource === key),
  );
  window.ELDER_TOAST.show(tr('res.spent', label, now.available, now.rating), {
    retry: () => undoResource(key),
    words: { retry: tr('res.undo'), close: tr('close') },
  });
}

async function undoResource(key) {
  const result = await sendResource(key, 'undo', { resource: key });
  if (!result?.ok) return;
  window.ELDER_TOAST.show(tr('res.undone', resourceLabels.get(key) ?? key), {
    words: { retry: tr('retry'), close: tr('close') },
  });
}

/** A small dialog of the sheet: a title, a text, buttons; it goes away when closed. */
function sheetDialog(title, { closable = true } = {}, ...content) {
  const dialog = el('dialog', 'spend-dialog res-dialog');
  const form = el('form');
  form.method = 'dialog';
  const head = el('header');
  head.append(el('h3', '', title));
  if (closable) {
    const close = el('button', 'ghost', tr('close'));
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    head.append(close);
  }
  form.append(head, ...content);
  dialog.append(form);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/**
 * «Recupera Resources» (Player Packet p. 113): one downtime action gives back up to 2 spent dots
 * in one Resource, or 1 in each of two. The button is on only for a pick the rule allows (the
 * same rule the server checks); `first` starts with one dot of that Resource picked.
 */
function openRecover(first) {
  const totals = resourceTotals(lastPayload.sheet.data);
  const spentOf = (key) => resourceState(totals.get(key) ?? 0, marksOf(key)).spent;
  const keys = [...totals.keys()].filter((key) => spentOf(key) > 0);
  const picks = new Map(first && spentOf(first) > 0 ? [[first, 1]] : []);
  const list = el('div', 'recover-list');
  const summary = el('span', 'quiet', tr('recover.pick'));
  const go = el('button', 'primary', tr('recover.go'));
  go.type = 'button';
  const chosen = () =>
    [...picks].filter(([, n]) => n > 0).map(([resource, dots]) => ({ resource, dots }));
  const rows = keys.map((key) => {
    const line = el('div', 'res-pick');
    const out = el('output');
    const label = resourceLabels.get(key) ?? key;
    const steps = el('div', 'stepper');
    steps.setAttribute('role', 'group');
    steps.setAttribute('aria-label', label);
    const step = (delta) => {
      const b = el('button', '', delta < 0 ? '−' : '+');
      b.type = 'button';
      b.setAttribute('aria-label', `${label} ${delta < 0 ? '−' : '+'}1`);
      b.addEventListener('click', () => {
        picks.set(key, Math.max(0, (picks.get(key) ?? 0) + delta));
        refresh();
      });
      return b;
    };
    const minus = step(-1);
    const plus = step(1);
    steps.append(minus, out, plus);
    const name = el('span', 'disc-title');
    // How many are spent, beside the name («2 spesi»).
    name.append(el('span', '', label), el('span', 'quiet', tr('recover.spent', spentOf(key))));
    line.append(name, steps);
    list.append(line);
    return { key, out, minus, plus };
  });
  const refresh = () => {
    for (const r of rows) {
      const n = picks.get(r.key) ?? 0;
      r.out.textContent = String(n);
      r.minus.disabled = n <= 0;
      r.plus.disabled = n >= Math.min(RECOVER_DOTS, spentOf(r.key));
    }
    const problem = recoverProblem(chosen(), spentOf);
    go.disabled = !!problem;
    summary.textContent = problem && problem !== 'empty' ? tr('recover.rule') : tr('recover.pick');
  };
  const foot = el('footer');
  foot.append(summary, go);
  const body = el('div', 'spend-list');
  body.append(el('p', 'note', tr('recover.rule')));
  body.append(keys.length ? list : el('p', 'quiet', tr('recover.nothing')));
  const dialog = sheetDialog(tr('recover.title'), {}, body, foot);
  refresh();
  go.addEventListener('click', async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    go.setAttribute('aria-busy', 'true');
    const result = await resourceChange('recover', { picks: chosen() });
    go.removeAttribute('aria-busy');
    if (result.gone) return;
    if (!result.ok) {
      summary.textContent = result.message;
      return;
    }
    dialog.close();
    redraw(result.data, 'recover');
    window.ELDER_TOAST.show(tr('recover.done', result.data.resources.downtime?.left ?? 0), {
      words: { retry: tr('retry'), close: tr('close') },
    });
  });
}

/**
 * «Perdi…», the Storyteller only (#152, AC5): a dot gone for good, after a confirmation. With
 * both kinds of dot, the Storyteller says which one goes: an available one or a spent one.
 */
function confirmLose(key) {
  const label = resourceLabels.get(key) ?? key;
  const total = resourceTotals(lastPayload.sheet.data).get(key) ?? 0;
  const now = resourceState(total, marksOf(key));
  const actions = el('footer', 'lose-actions');
  const cancel = el('button', 'ghost', tr('cancel'));
  cancel.type = 'button';
  const kinds = [...(now.available ? ['unspent'] : []), ...(now.spent ? ['spent'] : [])];
  const buttons = kinds.map((which) => {
    const b = el('button', 'danger', tr(kinds.length > 1 ? `lose.${which}` : 'lose.one'));
    b.type = 'button';
    b.addEventListener('click', async () => {
      dialog.close();
      const result = await sendResource(key, 'lose', { resource: key, which });
      if (!result?.ok) return;
      const after = resourceState(
        resourceTotals(result.data.sheet.data).get(key) ?? 0,
        result.data.resources.marks.find((m) => m.resource === key),
      );
      window.ELDER_TOAST.show(tr('lose.done', label, after.rating), {
        words: { retry: tr('retry'), close: tr('close') },
      });
    });
    return b;
  });
  actions.append(...buttons, cancel);
  const dialog = sheetDialog(
    tr('lose.title', label),
    { closable: false },
    el('p', 'note warn', tr('lose.text')),
    actions,
  );
  cancel.addEventListener('click', () => dialog.close());
  cancel.focus();
}

/**
 * A Resource as a tracker tile (#152, AC1): its dots, the spent ones struck as Baneful on Health
 * and the lost ones gone; − spends one (off when none is left), + recovers through Downtime (off
 * outside one, without an action or with nothing spent). The Storyteller also gets «Perdi…».
 */
export function resourceRow(key, label, total) {
  resourceLabels.set(key, label);
  const s = resourceState(total, marksOf(key));
  const pending = pendingResources.has(key);
  const line = el('div', 'res-line');
  const row = el('div', 'tracker resource');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', tr('res.state', label, s.available, s.rating, s.spent));
  const head = el('span', 't-label', label);
  if (pending) head.append(el('span', 'saving', tr('saving')));
  const value = el('span', 't-value');
  value.append(String(s.available), el('small', '', `/${s.rating}`));
  const pips = el('span', 'pips');
  pips.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < s.rating; i++) pips.append(el('i', i < s.available ? 'on' : 'bane'));
  const step = (sign, className, words, off, onClick, mark) => {
    const b = el('button', className, sign);
    b.type = 'button';
    b.dataset.focus = mark;
    b.setAttribute('aria-label', words);
    if (pending) b.setAttribute('aria-busy', 'true');
    b.disabled = off;
    b.addEventListener('click', onClick);
    return b;
  };
  row.append(
    head,
    value,
    step(
      '−',
      't-minus',
      tr('res.spend', label),
      s.available < 1,
      () => spendResource(key),
      `res:${key}:-`,
    ),
    pips,
    step(
      '+',
      't-plus',
      tr('res.recover', label),
      !canRecover(s),
      () => openRecover(key),
      `res:${key}:+`,
    ),
  );
  line.append(row);
  if (lastPayload?.canApprove && s.rating > 0) {
    const lose = el('button', 'ghost small res-lose', tr('res.lose'));
    lose.type = 'button';
    lose.dataset.focus = `res:${key}:lose`;
    lose.setAttribute('aria-label', tr('res.loseOf', label));
    lose.setAttribute('aria-haspopup', 'dialog');
    lose.disabled = pending;
    lose.addEventListener('click', () => confirmLose(key));
    line.append(lose);
  }
  return line;
}

/** The open Downtime on the sheet: the actions left and «Recupera Resources…» (AC4). */
export function downtimeBox(totals) {
  const dt = resourcesNow.downtime;
  if (!dt) return undefined;
  const box = el('div', 'downtime-left');
  box.append(
    el('span', '', dt.left ? tr('downtime.left', dt.left, dt.actions) : tr('downtime.none')),
  );
  const anySpent = [...totals].some(([key, n]) => resourceState(n, marksOf(key)).spent > 0);
  const open = el('button', 'small', tr('recover.open'));
  open.type = 'button';
  open.dataset.focus = 'recover';
  open.setAttribute('aria-haspopup', 'dialog');
  open.disabled = !dt.left || !anySpent;
  open.addEventListener('click', () => openRecover());
  box.append(open);
  return box;
}
