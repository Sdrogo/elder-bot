/* global document, fetch, location, navigator, window */
// The sheet's Resources (#152): each one's dots with the spent ones struck, − to spend (with an
// undo for a few seconds), + to recover through an open Downtime, «Perdi…» for the Storyteller,
// and «Acquire Resources» (#158, #176): a lost dot back, one more dot, or a new Resource. The
// counts are the server's rules (src/game/resources.ts), loaded as they are.
// Only scheda.js acts when the page loads: this module gives it the rows to draw.

import { MAX_RESOURCE_DETAIL } from '/game/advancement.js';
import { RESOURCE_INFO, RESOURCE_KINDS } from '/game/alpha2/core.js';
import { TIER_RULES } from '/game/alpha2/tiers.js';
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
    'acq.lost': (n) =>
      `${n} ${n === 1 ? 'pallino perso' : 'pallini persi'}: torna con Acquire Resources.`,
    'lost.title': 'Resources perse',
    'acq.ask': 'Chiedi al Narratore',
    'acq.askOf': (name) => `${name}: chiedi al Narratore un pallino perso (Acquire Resources)`,
    'acq.give': 'Restituisci (1 azione)',
    'acq.giveOf': (name) => `${name}: restituisci un pallino perso, 1 azione di Downtime`,
    'acq.waiting': 'Chiesto al Narratore: in attesa',
    'acq.waitingSt': 'Il giocatore chiede un pallino (1 azione)',
    'acq.withdraw': 'Ritira',
    'acq.approve': 'Approva',
    'acq.refuse': 'Rifiuta',
    'acq.lapsed': 'Richiesta scaduta: il Downtime è finito.',
    'acq.refused': 'Il Narratore ha rifiutato la richiesta.',
    'acq.needDowntime': 'Serve un Downtime aperto, con un’azione rimasta.',
    'acq.allAsked': 'Le azioni rimaste sono già tutte chieste in altre richieste.',
    'acq.asked': (name) => `${name}: chiesto al Narratore`,
    'acq.withdrawn': (name) => `${name}: richiesta ritirata`,
    'acq.back': (name, n) => `${name} torna a ${n}`,
    'acq.refusedDone': (name) => `${name}: richiesta rifiutata`,
    'res.asked': 'Hai già chiesto questo al Narratore.',
    'res.atMax': 'Questa Resource è già al massimo.',
    'acq.open': 'Acquire Resources…',
    'acq.title': 'Acquire Resources',
    'acq.rule':
      'Un’azione di Downtime: un pallino in più a una Resource che hai, o una Resource nuova a 1 pallino. Decide il Narratore.',
    'acq.ruleSt':
      'Un’azione di Downtime del personaggio: un pallino in più a una Resource che ha, o una Resource nuova a 1 pallino.',
    'acq.max': (n) => `Una Resource arriva al massimo a ${n} pallini.`,
    'acq.which': 'Resource',
    'acq.step': (name, from, to) => `${name}: da ${from} a ${to}`,
    'acq.new': 'Nuova Resource…',
    'acq.kind': 'Tipo',
    'acq.subject': 'Nome (per esempio «Meccanico»)',
    'acq.subjectFree': 'Nome (facoltativo)',
    'acq.goAsk': 'Chiedi al Narratore',
    'acq.goGive': 'Aggiungi (1 azione)',
    'acq.raise': '+1 pallino (1 azione)',
    'acq.raiseOf': (name) => `${name}: aggiungi un pallino, 1 azione di Downtime`,
    'acq.askMoreOf': (name) => `${name}: chiedi al Narratore un pallino in più (Acquire Resources)`,
    'acq.up': (name, n) => `${name} sale a ${n}`,
    'asked.title': 'Resources richieste',
    'res.answered': 'La richiesta è già chiusa: guarda la scheda di nuovo.',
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
    'acq.lost': (n) => `${n} ${n === 1 ? 'dot' : 'dots'} lost: back through Acquire Resources.`,
    'lost.title': 'Lost Resources',
    'acq.ask': 'Ask the Storyteller',
    'acq.askOf': (name) => `${name}: ask the Storyteller for a lost dot (Acquire Resources)`,
    'acq.give': 'Give back (1 action)',
    'acq.giveOf': (name) => `${name}: give a lost dot back, 1 downtime action`,
    'acq.waiting': 'Asked the Storyteller: waiting',
    'acq.waitingSt': 'The player asks for a dot (1 action)',
    'acq.withdraw': 'Withdraw',
    'acq.approve': 'Approve',
    'acq.refuse': 'Refuse',
    'acq.lapsed': 'Request expired: the Downtime is over.',
    'acq.refused': 'The Storyteller refused the request.',
    'acq.needDowntime': 'It needs an open Downtime with an action left.',
    'acq.allAsked': 'Every action left is already asked for in other requests.',
    'acq.asked': (name) => `${name}: asked the Storyteller`,
    'acq.withdrawn': (name) => `${name}: request withdrawn`,
    'acq.back': (name, n) => `${name} back to ${n}`,
    'acq.refusedDone': (name) => `${name}: request refused`,
    'res.asked': 'You already asked the Storyteller for this.',
    'res.atMax': 'This Resource is already at its maximum.',
    'acq.open': 'Acquire Resources…',
    'acq.title': 'Acquire Resources',
    'acq.rule':
      'One downtime action: one more dot in a Resource you have, or a new Resource at 1 dot. The Storyteller decides.',
    'acq.ruleSt':
      'One of the character’s downtime actions: one more dot in a Resource they have, or a new Resource at 1 dot.',
    'acq.max': (n) => `A Resource has ${n} dots at most.`,
    'acq.which': 'Resource',
    'acq.step': (name, from, to) => `${name}: from ${from} to ${to}`,
    'acq.new': 'New Resource…',
    'acq.kind': 'Type',
    'acq.subject': 'Name (for example «Mechanic»)',
    'acq.subjectFree': 'Name (optional)',
    'acq.goAsk': 'Ask the Storyteller',
    'acq.goGive': 'Add (1 action)',
    'acq.raise': '+1 dot (1 action)',
    'acq.raiseOf': (name) => `${name}: add a dot, 1 downtime action`,
    'acq.askMoreOf': (name) => `${name}: ask the Storyteller for one more dot (Acquire Resources)`,
    'acq.up': (name, n) => `${name} goes up to ${n}`,
    'asked.title': 'Resources asked for',
    'res.answered': 'The request is already closed: look at the sheet again.',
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

/**
 * Takes the sheet's answer before its Resources are drawn: their marks, the Downtime and the
 * requests for a lost dot back (#158).
 */
export function setResources(payload) {
  lastPayload = payload;
  resourcesNow = { marks: [], downtime: null, requests: [], ...payload.resources };
}

/**
 * Spent and lost dots by Resource key, the character's share of an open Downtime, and the latest
 * request per Resource for a lost dot back (`waiting`, `lapsed`, `refused`, `approved`).
 */
let resourcesNow = { marks: [], downtime: null, requests: [] };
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
      asked: 'res.asked',
      'at-max': 'res.atMax',
      answered: 'res.answered',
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
 * A lost dot back through «Acquire Resources» (#158, Player Packet p. 113): one change on its row,
 * then a toast with what it did. `done` gives the toast's words from the new sheet.
 */
async function acquireChange(key, action, body, done) {
  const result = await sendResource(key, action, body);
  if (!result?.ok) return;
  window.ELDER_TOAST.show(done(result.data), {
    words: { retry: tr('retry'), close: tr('close') },
  });
}

/** The Resource's rating in a sheet's answer. */
const ratingIn = (data, key) =>
  resourceState(
    resourceTotals(data.sheet.data).get(key) ?? 0,
    data.resources.marks.find((m) => m.resource === key),
  ).rating;

/** The most dots a Resource can have: the most a trait has at the sheet's tier (#176). */
const maxDots = () => TIER_RULES[lastPayload?.sheet.data.tier]?.maxDots ?? 5;

/** The request shown under a Resource: one waiting, refused or lapsed; an approved one is done. */
const shownRequest = (key) =>
  resourcesNow.requests.find((r) => r.resource === key && r.status !== 'approved');

/**
 * Under a Resource with a dot lost for good (#158), or with a request for one more dot (#176):
 * how the dot comes. The owner asks the Storyteller (one request at a time, «Ritira» while it
 * waits); a request that lapsed with the Downtime shows «scaduta», a refused one says so. The
 * Storyteller approves or refuses a waiting request, or gives the dot straight away; each costs
 * one downtime action. Outside a Downtime, or without an action left, the buttons are off and
 * the line says why. `fresh` is `{ kind, detail }` for a Resource the sheet doesn't have yet.
 */
function acquireLine(key, label, s, fresh) {
  const request = shownRequest(key);
  // With no dot lost the action adds one (#176); a lost dot comes back first.
  const more = s.lost < 1;
  const target = fresh ?? { resource: key };
  const gained = (data) => tr(more ? 'acq.up' : 'acq.back', label, ratingIn(data, key));
  const waiting = request?.status === 'waiting';
  const pending = pendingResources.has(key);
  const staff = !!lastPayload?.canApprove;
  const box = el('div', 'res-acquire');
  const words = el('span', 'quiet');
  const notes = more ? [] : [tr('acq.lost', s.lost)];
  if (request?.status === 'lapsed') notes.push(tr('acq.lapsed'));
  if (request?.status === 'refused') notes.push(tr('acq.refused'));
  const dt = resourcesNow.downtime;
  // Each waiting request will need an action: no more requests than actions left.
  const waitingAll = resourcesNow.requests.filter((r) => r.status === 'waiting').length;
  const payable = !!dt && dt.left > (staff ? 0 : waitingAll) && !(more && s.rating >= maxDots());
  if (waiting) notes.push(tr(staff ? 'acq.waitingSt' : 'acq.waiting'));
  else if (!payable) notes.push(tr(dt && dt.left > 0 ? 'acq.allAsked' : 'acq.needDowntime'));
  words.textContent = notes.join(' ');
  const act = (text, aria, mark, off, onClick, className = 'small') => {
    const b = el('button', className, text);
    b.type = 'button';
    b.dataset.focus = `res:${key}:${mark}`;
    if (aria) b.setAttribute('aria-label', aria);
    if (pending) b.setAttribute('aria-busy', 'true');
    b.disabled = pending || off;
    b.addEventListener('click', onClick);
    return b;
  };
  const buttons = el('span', 'res-acquire-actions');
  if (waiting && staff) {
    const answer = (approved) => () =>
      acquireChange(key, 'answer', { request: request.id, approved }, (data) =>
        approved ? gained(data) : tr('acq.refusedDone', label),
      );
    buttons.append(
      act(tr('acq.approve'), `${label}: ${tr('acq.approve')}`, 'yes', !dt?.left, answer(true)),
      act(
        tr('acq.refuse'),
        `${label}: ${tr('acq.refuse')}`,
        'no',
        false,
        answer(false),
        'small ghost',
      ),
    );
  } else if (waiting) {
    buttons.append(
      act(
        tr('acq.withdraw'),
        `${label}: ${tr('acq.withdraw')}`,
        'withdraw',
        false,
        () =>
          acquireChange(key, 'withdraw', { request: request.id }, () => tr('acq.withdrawn', label)),
        'small ghost',
      ),
    );
  } else if (staff) {
    buttons.append(
      act(
        tr(more ? 'acq.raise' : 'acq.give'),
        tr(more ? 'acq.raiseOf' : 'acq.giveOf', label),
        'give',
        !payable,
        () => acquireChange(key, 'acquire', target, gained),
      ),
    );
  } else {
    buttons.append(
      act(tr('acq.ask'), tr(more ? 'acq.askMoreOf' : 'acq.askOf', label), 'ask', !payable, () =>
        acquireChange(key, 'ask', target, () => tr('acq.asked', label)),
      ),
    );
  }
  box.append(words, buttons);
  return box;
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
  if (s.lost > 0 || shownRequest(key)) line.append(acquireLine(key, label, s));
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

/** True when every dot of the Resource is lost for good: it has no row, only a line (#164). */
export const isGone = (key, total) => resourceState(total, marksOf(key)).rating === 0;

/**
 * The Resources lost for good, under the rows (#164): no «0/0» row, one line each under «Resources
 * perse», with its name and the same «Acquire Resources» line as under a row (#158), so the
 * request, its state and the buttons keep their rules. `lost` lists `{ key, label, total }`;
 * undefined when it is empty.
 */
export function lostResources(lost) {
  if (!lost.length) return undefined;
  const box = el('section', 'res-lost');
  box.append(el('h5', 'res-lost-title', tr('lost.title')));
  for (const { key, label, total } of lost) {
    resourceLabels.set(key, label);
    const line = el('div', 'res-lost-line');
    const name = el('span', 'res-lost-name', label);
    if (pendingResources.has(key)) name.append(el('span', 'saving', tr('saving')));
    line.append(name, acquireLine(key, label, resourceState(total, marksOf(key))));
    box.append(line);
  }
  return box;
}

/** A Resource by type and subject, as the sheet writes it («Contact: Mechanic»). */
const namedResource = (kind, detail) => {
  const name = RESOURCE_INFO[kind]?.name ?? kind;
  return detail ? `${name}: ${detail}` : name;
};

/**
 * The Resources asked for and not on the sheet yet (#176), under the rows: one line each under
 * «Resources richieste», with its name and the same «Acquire Resources» line as under a row, so
 * the request, its state and the buttons keep their rules. `totals` are the sheet's Resources;
 * undefined when nothing is asked for.
 */
export function askedResources(totals) {
  const asked = resourcesNow.requests.filter(
    (r) => r.status !== 'approved' && !totals.has(r.resource),
  );
  if (!asked.length) return undefined;
  const box = el('section', 'res-lost');
  box.append(el('h5', 'res-lost-title', tr('asked.title')));
  for (const r of asked) {
    const at = r.resource.indexOf(':');
    const kind = r.resource.slice(0, at);
    const detail = r.detail ?? r.resource.slice(at + 1);
    const label = namedResource(kind, detail);
    resourceLabels.set(r.resource, label);
    const line = el('div', 'res-lost-line');
    const name = el('span', 'res-lost-name', label);
    if (pendingResources.has(r.resource)) name.append(el('span', 'saving', tr('saving')));
    line.append(name, acquireLine(r.resource, label, resourceState(0), { kind, detail }));
    box.append(line);
  }
  return box;
}

/**
 * «Acquire Resources» (Player Packet p. 113, #176): one downtime action for one more dot in a
 * Resource of the sheet, or a new Resource at 1 dot. The owner asks the Storyteller, who gives it
 * straight away from the same window. A Resource with a dot lost, at its maximum or already
 * asked for is not listed: the first has its own line under its row.
 */
function openAcquire() {
  const staff = !!lastPayload?.canApprove;
  const totals = resourceTotals(lastPayload.sheet.data);
  const max = maxDots();
  const which = el('select');
  for (const [key, n] of totals) {
    const s = resourceState(n, marksOf(key));
    if (s.lost > 0 || s.rating >= max || shownRequest(key)?.status === 'waiting') continue;
    const label = resourceLabels.get(key) ?? key;
    const opt = el('option', '', tr('acq.step', label, s.rating, s.rating + 1));
    opt.value = key;
    which.append(opt);
  }
  const another = el('option', '', tr('acq.new'));
  another.value = '';
  which.append(another);
  const kind = el('select');
  for (const k of RESOURCE_KINDS) {
    const opt = el('option', '', RESOURCE_INFO[k].name);
    opt.value = k;
    kind.append(opt);
  }
  const about = el('p', 'quiet');
  const subject = el('input');
  subject.maxLength = MAX_RESOURCE_DETAIL;
  const subjectWords = el('span');
  const field = (words, control) => {
    const wrap = el('label', 'field');
    wrap.append(typeof words === 'string' ? el('span', '', words) : words, control);
    return wrap;
  };
  const fresh = el('div', 'spend-list');
  fresh.append(field(tr('acq.kind'), kind), about, field(subjectWords, subject));
  const summary = el('span', 'quiet', tr('acq.max', max));
  const go = el('button', 'primary', tr(staff ? 'acq.goGive' : 'acq.goAsk'));
  go.type = 'button';
  const refresh = () => {
    const isNew = which.value === '';
    fresh.hidden = !isNew;
    const free = kind.value === 'wealth';
    about.textContent = RESOURCE_INFO[kind.value]?.[lang] ?? '';
    subjectWords.textContent = tr(free ? 'acq.subjectFree' : 'acq.subject');
    go.disabled = isNew && !free && !subject.value.trim();
  };
  for (const control of [which, kind]) control.addEventListener('change', refresh);
  subject.addEventListener('input', refresh);
  const foot = el('footer');
  foot.append(summary, go);
  const body = el('div', 'spend-list');
  body.append(
    el('p', 'note', tr(staff ? 'acq.ruleSt' : 'acq.rule')),
    field(tr('acq.which'), which),
    fresh,
  );
  const dialog = sheetDialog(tr('acq.title'), {}, body, foot);
  refresh();
  go.addEventListener('click', async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    const isNew = which.value === '';
    const detail = subject.value.trim();
    const key = isNew ? `${kind.value}:${detail.toLowerCase()}` : which.value;
    const label = isNew
      ? (resourceLabels.get(key) ?? namedResource(kind.value, detail))
      : (resourceLabels.get(key) ?? key);
    go.setAttribute('aria-busy', 'true');
    const result = await resourceChange(
      staff ? 'acquire' : 'ask',
      isNew ? { kind: kind.value, detail } : { resource: key },
    );
    go.removeAttribute('aria-busy');
    if (result.gone) return;
    if (!result.ok) {
      summary.textContent = result.message;
      return;
    }
    dialog.close();
    redraw(result.data, 'acquire');
    window.ELDER_TOAST.show(
      staff ? tr('acq.up', label, ratingIn(result.data, key)) : tr('acq.asked', label),
      { words: { retry: tr('retry'), close: tr('close') } },
    );
  });
}

/**
 * The open Downtime on the sheet: the actions left, «Recupera Resources…» (AC4) and «Acquire
 * Resources…» (#176), off when no action is left to pay it.
 */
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
  // Each waiting request will need an action: the owner asks for no more than the actions left.
  const waiting = resourcesNow.requests.filter((r) => r.status === 'waiting').length;
  const acquire = el('button', 'small', tr('acq.open'));
  acquire.type = 'button';
  acquire.dataset.focus = 'acquire';
  acquire.setAttribute('aria-haspopup', 'dialog');
  acquire.disabled = dt.left <= (lastPayload?.canApprove ? 0 : waiting);
  acquire.addEventListener('click', () => openAcquire());
  const buttons = el('span', 'downtime-actions');
  buttons.append(open, acquire);
  box.append(buttons);
  return box;
}
