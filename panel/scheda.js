/* global document, fetch, location, navigator, URLSearchParams, window */
// A character's full Alpha 2.0 sheet, as the creation wizard saved it. The owner and the
// Storyteller of its Chronicle can read it; the Storyteller also answers the choices that need
// their approval. Every text goes in with textContent: names come from users.

import {
  CHARACTER_DETAILS,
  coterieHavenDots,
  evaluate,
  isCoterieHaven,
  lifepathOf,
  resourceTotals,
  skillDots,
} from '/game/creation.js';
import { FLAWS, MERITS_BY_ID, PATHS, SIRES_BY_ID } from '/game/alpha2/background.js';
import { CLAN_INFO, CLAN_TRAITS_BY_ID } from '/game/alpha2/clans.js';
import {
  CLAN_DETAILS,
  CLAN_TRAIT_DETAILS,
  DISCIPLINE_DETAILS,
  LIFEPATH_DETAILS,
  MERIT_DETAILS,
  POWER_DETAILS,
} from '/game/alpha2/details.js';
import {
  ATTRIBUTE_CATEGORIES,
  ATTRIBUTE_NAMES,
  ATTRIBUTES_BY_CATEGORY,
  RESOURCE_INFO,
  SKILL_INFO,
  SKILLS,
} from '/game/alpha2/core.js';
import { DISCIPLINE_NAMES, DISCIPLINES, POWERS_BY_ID } from '/game/alpha2/disciplines.js';
import { TIER_RULES } from '/game/alpha2/tiers.js';
import {
  XP_COSTS,
  advanceOptions,
  freeSpecialties,
  learnablePowers,
  rankName,
} from '/game/advancement.js';
import {
  askedResources,
  downtimeBox,
  isGone,
  lostResources,
  resourceRow,
  setResources,
  sheetLink,
} from './sheetres.js';
import { logoutButton } from './logout.js';
import { addButton, traitTile } from './rolldom.js';
import { createRollBar } from './roll.js';
import { createHistory } from './history.js';

const TEXT = {
  it: {
    back: '← Pannello',
    logout: 'Esci',
    error: 'Scheda non trovata, o non puoi vederla.',
    'load.reach': 'Il bot non risponde. Riprova tra poco.',
    'load.refused': 'Il bot ha risposto con un errore ({status}).',
    'load.page': 'Errore nella pagina. Riprova; se succede ancora, avvisa chi gestisce il bot.',
    sire: 'Sire',
    generation: (g) => `${g}ª generazione`,
    young: 'giovane',
    lifepaths: 'Lifepath',
    attributes: 'Attributi',
    skills: 'Skill',
    disciplines: 'Discipline',
    traits: 'Tratti di clan',
    merits: 'Merit',
    morality: 'Humanity o Path',
    resources: 'Resources',
    coterieHaven: 'Haven di coterie',
    flaws: 'Flaws',
    trackers: 'Tracciati',
    advantages: 'Vantaggi e svantaggi',
    clan: 'Clan',
    'clan.disciplines': 'Discipline di clan',
    'clan.beast': 'Bestia',
    'clan.curse': 'Maledizione',
    'clan.frenzy': 'Frenzy',
    genMod: 'mod.',
    more: 'Dettagli',
    approvals: 'Approvazioni del Narratore',
    editSheet: 'Modifica scheda',
    'about.concept': 'Concetto',
    'about.ambition': 'Ambizione',
    'about.apparentAge': 'Età apparente',
    'about.actualAge': 'Età reale',
    'about.nostalgicDecade': 'Decennio nostalgico',
    'about.notes': 'Dettagli',
    portrait: 'Ritratto',
    saving: 'salvo…',
    retry: 'Riprova',
    close: 'Chiudi',
    'track.done': '{track} di {name} a {value}',
    'track.failed': '{track} di {name}: modifica non riuscita',
    'track.still': 'È ancora {value}.',
    'track.refused': 'Non puoi cambiare questo personaggio.',
    'track.error': 'Modifica non riuscita.',
    'track.offline': 'Il bot non risponde. Riprova tra poco.',
    of: '{n} su {max}',
    xp: 'Esperienza (XP)',
    'spend.title': 'Spendi XP',
    'spend.open': 'Spendi XP…',
    'spend.choose': 'Scegli cosa migliorare',
    'spend.left': (name, cost, left) => `${name}: ${cost} XP, ne restano ${left}`,
    'spend.ask': 'richiede il Narratore',
    'spend.close': 'Chiudi',
    'spend.confirm': 'Compra',
    'spend.skill': 'Skill',
    'group.attribute': 'Attributes',
    'group.skill': 'Skills',
    'group.discipline': 'Disciplines',
    'group.power': 'Poteri',
    'group.merit': 'Merits',
    'group.trait': 'Tratti di clan',
    'group.other': 'Altro',
    'tab.sheet': 'Scheda',
    'tab.xp': (n) => `XP · ${n}`,
    'tab.requests': (n) => (n === 1 ? '1 richiesta' : `${n} richieste`),
    'xp.history': 'Storico',
    picked: 'Nel tiro',
    'spend.pick': 'Cosa vuoi migliorare',
    'spend.power': 'Potere gratuito del nuovo dot',
    'spend.button': (cost) => `Compra (${cost} XP)`,
    'spend.specialty': 'Nuova specialty',
    'spend.specialtyFree': 'Specialty gratuita (Skill a 1, 3 o 5 dot)',
    'spend.owed': (skills) => `Specialty gratuite da scegliere: ${skills}.`,
    'spend.specialtyName': 'Nome della specialty',
    'spend.failed': 'Acquisto non riuscito. Ricarica la scheda e riprova.',
    'spend.short': 'XP insufficienti.',
    'spend.none': 'Niente da comprare con gli XP che hai.',
    'spend.note':
      'Le Resource non si comprano con XP; Humanity (o il Path) e Discipline o tratti fuori clan si chiedono al Narratore.',
    'kind.attribute': 'Attributo',
    'kind.skill': 'Skill',
    'kind.merit': 'Merit',
    'kind.trait': 'Tratto di clan',
    'kind.discipline': 'Disciplina (+1 dot)',
    'kind.power': 'Potere',
    'kind.specialty': 'Specialty',
    'request.pick': 'Da chiedere al Narratore',
    'request.button': 'Chiedi al Narratore',
    'request.duplicate': 'Hai già chiesto questo al Narratore.',
    'request.title': 'Richieste al Narratore',
    'request.cancel': 'Ritira',
    'request.approve': 'Approva e compra',
    'request.refuse': 'Rifiuta',
    'refund.button': 'Annulla acquisto',
    'refund.dependent': 'Prima annulla gli acquisti che dipendono da questo.',
    'xp.refund': 'Rimborso',
    'xp.balance': 'Da spendere',
    'xp.earned': 'Guadagnati in tutto',
    'xp.empty': 'Nessun XP ancora: il Narratore li assegna a fine sessione.',
    'xp.session': (list) => `Sessione: ${list}`,
    'xp.spend': 'Spesa',
    'xp.other': 'Altro',
    'cond.ambition': 'Ambition',
    'cond.beast': 'Facing the Beast',
    'cond.flaw': 'Flaw',
    'cond.loss': 'Loss',
    'cond.survival': 'Survival',
    editFailed: 'Non riesco ad aprire la modifica. Riprova.',
    editLimit: 'Hai troppe bozze aperte: cancellane una dal pannello.',
    'status.pending': 'da approvare',
    'status.approved': 'approvato',
    'status.rejected': 'rifiutato',
    approve: 'Approva',
    reject: 'Rifiuta',
    noChronicle: 'Il Narratore potrà approvarlo quando il personaggio entrerà in una Cronaca.',
    broodChild: (mate) => `Brood Child: impara la Disciplina da ${mate || '?'}`,
    customLifepathApproval: (name) => `Lifepath personalizzato: ${name || '?'}`,
    customLifepath: 'personalizzato',
    path: (name) => `Segue il ${name} invece di Humanity`,
    none: 'Nessuno',
    'cat.physical': 'Fisici',
    'cat.social': 'Sociali',
    'cat.mental': 'Mentali',
  },
  en: {
    back: '← Panel',
    logout: 'Log out',
    error: 'Sheet not found, or you cannot see it.',
    'load.reach': 'The bot does not answer. Retry in a moment.',
    'load.refused': 'The bot answered with an error ({status}).',
    'load.page':
      'The page hit an error. Try again; if it keeps happening, tell whoever runs the bot.',
    sire: 'Sire',
    generation: (g) => `Generation ${g}`,
    young: 'young',
    lifepaths: 'Lifepaths',
    attributes: 'Attributes',
    skills: 'Skills',
    disciplines: 'Disciplines',
    traits: 'Clan traits',
    merits: 'Merits',
    morality: 'Humanity or Path',
    resources: 'Resources',
    coterieHaven: 'Coterie haven',
    flaws: 'Flaws',
    trackers: 'Trackers',
    advantages: 'Advantages and flaws',
    clan: 'Clan',
    'clan.disciplines': 'Clan Disciplines',
    'clan.beast': 'Beast',
    'clan.curse': 'Curse',
    'clan.frenzy': 'Frenzy',
    genMod: 'mod.',
    more: 'Details',
    approvals: 'Storyteller approvals',
    editSheet: 'Edit sheet',
    'about.concept': 'Concept',
    'about.ambition': 'Ambition',
    'about.apparentAge': 'Apparent age',
    'about.actualAge': 'Actual age',
    'about.nostalgicDecade': 'Nostalgic decade',
    'about.notes': 'Details',
    portrait: 'Portrait',
    saving: 'saving…',
    retry: 'Retry',
    close: 'Close',
    'track.done': "{name}'s {track} at {value}",
    'track.failed': "{name}'s {track} did not change",
    'track.still': 'It is still {value}.',
    'track.refused': 'You may not change this character.',
    'track.error': 'The change failed.',
    'track.offline': 'The bot does not answer. Retry in a moment.',
    of: '{n} of {max}',
    xp: 'Experience (XP)',
    'spend.title': 'Spend XP',
    'spend.open': 'Spend XP…',
    'spend.choose': 'Pick what to improve',
    'spend.left': (name, cost, left) => `${name}: ${cost} XP, ${left} left`,
    'spend.ask': 'needs the Storyteller',
    'spend.close': 'Close',
    'spend.confirm': 'Buy',
    'spend.skill': 'Skill',
    'group.attribute': 'Attributes',
    'group.skill': 'Skills',
    'group.discipline': 'Disciplines',
    'group.power': 'Powers',
    'group.merit': 'Merits',
    'group.trait': 'Clan traits',
    'group.other': 'Other',
    'tab.sheet': 'Sheet',
    'tab.xp': (n) => `XP · ${n}`,
    'tab.requests': (n) => (n === 1 ? '1 request' : `${n} requests`),
    'xp.history': 'History',
    picked: 'In the roll',
    'spend.pick': 'What to improve',
    'spend.power': 'Free power for the new dot',
    'spend.button': (cost) => `Buy (${cost} XP)`,
    'spend.specialty': 'New specialty',
    'spend.specialtyFree': 'Free specialty (Skill at 1, 3 or 5 dots)',
    'spend.owed': (skills) => `Free specialties to choose: ${skills}.`,
    'spend.specialtyName': 'Specialty name',
    'spend.failed': 'Purchase failed. Reload the sheet and try again.',
    'spend.short': 'Not enough XP.',
    'spend.none': 'Nothing to buy with the XP you have.',
    'spend.note':
      'Resources cannot be bought with XP; Humanity (or your Path) and out-of-clan Disciplines or traits are asked of the Storyteller.',
    'kind.attribute': 'Attribute',
    'kind.skill': 'Skill',
    'kind.merit': 'Merit',
    'kind.trait': 'Clan trait',
    'kind.discipline': 'Discipline (+1 dot)',
    'kind.power': 'Power',
    'kind.specialty': 'Specialty',
    'request.pick': 'To ask the Storyteller',
    'request.button': 'Ask the Storyteller',
    'request.duplicate': 'You already asked for this.',
    'request.title': 'Requests to the Storyteller',
    'request.cancel': 'Withdraw',
    'request.approve': 'Approve and buy',
    'request.refuse': 'Refuse',
    'refund.button': 'Undo purchase',
    'refund.dependent': 'Undo the purchases that depend on this one first.',
    'xp.refund': 'Refund',
    'xp.balance': 'To spend',
    'xp.earned': 'Earned in total',
    'xp.empty': 'No XP yet: the Storyteller awards it at the end of a session.',
    'xp.session': (list) => `Session: ${list}`,
    'xp.spend': 'Spent',
    'xp.other': 'Other',
    'cond.ambition': 'Ambition',
    'cond.beast': 'Facing the Beast',
    'cond.flaw': 'Flaw',
    'cond.loss': 'Loss',
    'cond.survival': 'Survival',
    editFailed: 'Could not open the editor. Try again.',
    editLimit: 'You have too many open drafts: delete one from the panel.',
    'status.pending': 'waiting',
    'status.approved': 'approved',
    'status.rejected': 'rejected',
    approve: 'Approve',
    reject: 'Reject',
    noChronicle: 'The Storyteller can approve it once the character joins a Chronicle.',
    broodChild: (mate) => `Brood Child: learns the Discipline from ${mate || '?'}`,
    customLifepathApproval: (name) => `Custom lifepath: ${name || '?'}`,
    customLifepath: 'custom',
    path: (name) => `Follows the ${name} instead of Humanity`,
    none: 'None',
    'cat.physical': 'Physical',
    'cat.social': 'Social',
    'cat.mental': 'Mental',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Dots with the number beside them, which is easier to add up (Andrea's choice). */
function dotsText(n, max) {
  const box = el('span', 'rating');
  box.append(dotRow(n, max), el('span', 'num', String(Math.max(0, n))));
  return box;
}

/** Filled and empty dots are drawn, not typed, so both always have the same size. */
function dotRow(n, max) {
  const dots = el('span', 'dots');
  const total = Math.max(max, n);
  for (let i = 0; i < total; i++) dots.append(el('span', i < n ? 'dot on' : 'dot'));
  return dots;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

/** A section of the sheet: a heading over the whole width, then its content. */
function band(title, ...children) {
  const box = el('section', 'band');
  box.append(el('h3', '', title), ...children);
  return box;
}

/** A line that opens on a click to show its longer explanation, when there is one. */
function fold(summary, text) {
  if (!text) {
    summary.classList.add('fold-plain');
    return summary;
  }
  const box = el('details', 'fold');
  const s = el('summary');
  s.append(summary);
  box.append(s);
  for (const para of text.split('\n\n')) box.append(el('p', '', para));
  return box;
}

function section(title, ...children) {
  const box = el('section', 'card sheet-section');
  box.append(el('h3', '', title), ...children);
  return box;
}

function row(label, value, note) {
  const r = el('div', 'trait');
  const left = el('span', 'disc-title');
  left.append(el('span', '', label));
  if (note) left.append(el('span', 'quiet', note));
  r.append(left, typeof value === 'object' ? value : el('span', 'num', value));
  return r;
}

const empty = () => el('p', 'quiet', tr('none'));

let me;
let id;
/** The roll bar, for the owner only; it outlives every redraw of the sheet. */
let bar;

/** The character the «Tracciati» card draws, and the Path it follows in place of Humanity. */
let trackersOf;
let trackersPath;
/** The sheet's moral rank, Humanity or its Path (#162): a `humanity` purchase raises it. */
let rank = 'Humanity';
/** Steps sent and not answered yet, tracker → delta: drawn at once, no second send (AC3). */
const pendingSteps = new Map();

const trf = (key, vars) => window.ELDER_UI.fill(tr(key), vars);

/** The character as drawn now: the saved values plus the steps still on their way. */
function shownTrackers() {
  let c = trackersOf;
  for (const [key, delta] of pendingSteps) c = window.ELDER_UI.stepped(c, key, delta);
  return c;
}

/**
 * «Tracciati» (#141): Health, Willpower, Vitae and Humanity (or the Path) with − and + for whoever
 * may change the character, the same tile as Personaggi (panel/ui.js); Hunger stays the read-only
 * pill, since it follows Vitae (D-05).
 */
function trackersCard() {
  const c = shownTrackers();
  const box = el('section', 'card sheet-trackers');
  const head = el('div', 'trackers-head');
  const hunger = el('span', 'hunger');
  hunger.dataset.level = window.ELDER_UI.hungerLevel(c.hunger);
  hunger.append('Hunger ', el('b', '', `${c.hunger}/5`));
  head.append(el('h3', '', tr('trackers')), hunger);
  const rows = el('div', 'trackers rows two');
  for (const key of window.ELDER_UI.MAIN) {
    const row = window.ELDER_UI.trackerRow(c, key, {
      lang,
      words: { saving: tr('saving') },
      named: true,
      pending: pendingSteps.get(key),
      label: key === 'humanity' ? trackersPath?.name : undefined,
      onStep: stepTrack,
    });
    if (key === 'humanity' && trackersPath) row.title = trackersPath.it;
    rows.append(row);
  }
  box.append(head, rows);
  return box;
}

/** Draws the card again from `trackersOf`, the focus staying on the button it was on (AC3). */
function redrawTrackers() {
  const old = document.querySelector('.sheet-trackers');
  if (!old) return;
  const mark = old.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
  const fresh = trackersCard();
  old.replaceWith(fresh);
  if (mark) fresh.querySelector(`[data-focus="${mark}"]`)?.focus();
}

/** «6 su 8», «7»: a tracker's value in words, for the toasts. */
function valueWords(key, c) {
  if (key === 'humanity') return String(c.humanity.rank);
  return trf('of', { n: c[key].current, max: c[key].max });
}

/** POST …/track: `{ ok, character }`, or `{ ok: false, message }` in the page's words. */
async function sendTrack(key, delta) {
  try {
    const response = await fetch(`/api/characters/${id}/track`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: JSON.stringify({ track: key, delta }),
    });
    if (response.status === 401) {
      location.href = '/';
      return { ok: false, gone: true };
    }
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.character) return { ok: true, character: data.character };
    return { ok: false, message: tr(response.status === 403 ? 'track.refused' : 'track.error') };
  } catch {
    return { ok: false, message: tr('track.offline') };
  }
}

/**
 * One step of a tracker, as on Personaggi: drawn at once with «salvo…», sent, then the card is
 * drawn again from the answer; on an error it goes back and says the real value, with «Riprova».
 */
async function stepTrack(key, delta) {
  if (pendingSteps.has(key) || !trackersOf) return;
  pendingSteps.set(key, delta);
  redrawTrackers();
  const result = await sendTrack(key, delta);
  pendingSteps.delete(key);
  if (result.ok) trackersOf = { ...trackersOf, ...result.character };
  redrawTrackers();
  // The roll bar shows Hunger, Impairment and the Surges Vitae allows: it asks again.
  if (result.ok) bar?.refresh();
  if (result.gone) return;
  const c = trackersOf;
  const label = (key === 'humanity' && trackersPath?.name) || window.ELDER_UI.TRACK_NAME[key];
  const words = { track: label, name: c.name, value: valueWords(key, c) };
  const toastWords = { retry: tr('retry'), close: tr('close') };
  if (result.ok) {
    window.ELDER_TOAST.show(trf('track.done', words), { words: toastWords });
  } else {
    window.ELDER_TOAST.show(trf('track.failed', words), {
      error: true,
      detail: `${result.message} ${trf('track.still', words)}`,
      retry: () => stepTrack(key, delta),
      words: toastWords,
    });
  }
}

/**
 * Asks for the sheet and draws it. On the first load (`first`) the request has the 15-second
 * limit and a failure is marked where it happened (#161, ELDER_UI.firstFetch).
 */
async function load({ first = false } = {}) {
  const asked = fetch(`/api/characters/${id}/sheet`, { credentials: 'same-origin' });
  const response = first ? await window.ELDER_UI.firstFetch(asked) : await asked;
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (!response.ok) {
    if (first) throw window.ELDER_UI.refused(response);
    throw new Error(String(response.status));
  }
  draw(await response.json());
}

function notify(text) {
  const box = document.getElementById('notice');
  box.textContent = text;
  box.hidden = false;
}

/** Opens the wizard on this sheet: the server makes a draft of it and the wizard changes it. */
async function edit(button) {
  button.disabled = true;
  const response = await fetch(`/api/characters/${id}/edit`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-CSRF-Token': me.csrf },
  });
  if (response.ok) {
    const { draft } = await response.json();
    location.href = `/crea?bozza=${draft.id}`;
    return;
  }
  const data = await response.json().catch(() => ({}));
  notify(tr(data.error === 'limit' ? 'editLimit' : 'editFailed'));
  button.disabled = false;
}

/** A purchase in words: its kind and what it bought. */
function advanceLabel(a) {
  if (!a) return '';
  // A dot from the downtime action, not a purchase (#176): a game term, English everywhere.
  if (a.kind === 'resource') {
    const name = RESOURCE_INFO[a.resource]?.name ?? a.resource;
    return `Acquire Resources: ${a.detail ? `${name}: ${a.detail}` : name}`;
  }
  const name =
    a.kind === 'attribute'
      ? ATTRIBUTE_NAMES[a.id]
      : a.kind === 'skill'
        ? SKILL_INFO[a.id].name
        : a.kind === 'specialty'
          ? `${SKILL_INFO[a.skill].name}: ${a.name}`
          : a.kind === 'merit'
            ? MERITS_BY_ID.get(a.id)?.name
            : a.kind === 'trait'
              ? CLAN_TRAITS_BY_ID.get(a.id)?.name
              : a.kind === 'discipline'
                ? `${DISCIPLINE_NAMES[a.id]}${a.power ? ` + ${POWERS_BY_ID.get(a.power)?.name}` : ''}`
                : POWERS_BY_ID.get(a.id)?.name;
  // Humanity or the Path is a game term, English in every language (D-04).
  if (a.kind === 'humanity') return `${rank} +1`;
  return `${tr(`kind.${a.kind}`)} ${name ?? ''}`.trim();
}

async function post(action, body, button) {
  button.disabled = true;
  const response = await fetch(`/api/characters/${id}/${action}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: JSON.stringify(body),
  });
  if (response.ok) {
    document.querySelector('dialog[open]')?.close();
    draw(await response.json());
    return;
  }
  const data = await response.json().catch(() => ({}));
  notify(
    tr(
      data.error === 'short'
        ? 'spend.short'
        : data.error === 'dependent'
          ? 'refund.dependent'
          : data.error === 'duplicate'
            ? 'request.duplicate'
            : 'spend.failed',
    ),
  );
  button.disabled = false;
}

const buy = (advance, button) => post('spend', { advance }, button);
const ask = (advance, button) => post('request', { advance }, button);

/** The current and next value of what a purchase raises, e.g. "3 → 4"; empty when none. */
function stepText(d, a, character) {
  const now =
    a.kind === 'attribute'
      ? Math.max(1, d.attributes[a.id] ?? 0)
      : a.kind === 'skill'
        ? skillDots(d, a.id)
        : a.kind === 'discipline'
          ? (d.disciplines[a.id] ?? 0)
          : a.kind === 'humanity'
            ? character.humanity.rank
            : undefined;
  return now === undefined ? '' : `${now} → ${now + 1}`;
}

const GROUPS = ['attribute', 'skill', 'discipline', 'power', 'merit', 'trait', 'other'];
const groupOf = (a) => (GROUPS.includes(a.kind) ? a.kind : 'other');
/**
 * The sheet's 4:5 portrait card: head and shoulders around the round avatar chosen in the
 * panel's framing, or, without one, the picture from its top.
 */
function portraitCard(node, src, crop) {
  const elder = window.ELDER;
  if (!crop || !elder) {
    node.style.background = `url("${src}") center top / cover no-repeat`;
    return;
  }
  const f = crop.face;
  const grow = Math.min(1.8, 1 / f.w, 1 / f.h);
  const w = f.w * grow;
  const h = f.h * grow;
  const around = { x: f.x + f.w / 2 - w / 2, y: f.y + f.h / 2 - h / 2, w, h };
  elder.portraitBackground(node, src, { ...crop, face: around }, 'face', 4 / 5);
}

/** A name without the kind in front, since the dialog groups by kind. */
function shortLabel(a) {
  if (a.kind === 'attribute') return ATTRIBUTE_NAMES[a.id];
  if (a.kind === 'skill') return SKILL_INFO[a.id].name;
  if (a.kind === 'discipline') return DISCIPLINE_NAMES[a.id];
  if (a.kind === 'humanity') return rank;
  return advanceLabel(a)
    .replace(tr(`kind.${a.kind}`), '')
    .trim();
}

/**
 * The owner's shop, in a dialog: every trait that can be raised, grouped by kind, with its cost.
 * The ones the XP do not cover are greyed out; the ones that need the Storyteller are marked
 * and are asked for instead of bought. A Discipline dot picks its free power here too.
 */
function openSpend(d, balance, character) {
  const dialog = el('dialog', 'spend-dialog');
  const form = el('form');
  form.method = 'dialog';
  const head = el('header');
  head.append(el('h3', '', `${tr('spend.title')} · ${tr('xp.balance')} ${balance}`));
  const close = el('button', '', tr('spend.close'));
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  head.append(close);
  const body = el('div', 'spend-list');
  const options = advanceOptions(d).filter(
    (o) =>
      o.reasons.every((r) => r.kind === 'storyteller' || r.kind === 'incomplete') &&
      !(
        o.advance.kind === 'humanity' &&
        (character.humanity.violations > 0 || character.humanity.rank >= 10)
      ),
  );
  // A new Specialty: on any Skill with a dot, its name typed in the dialog. The ones a Skill is
  // owed at 1, 3 and 5 dots cost nothing (Player Packet pp. 29, 39; #175) and have their own line.
  const owedSkills = SKILLS.filter((x) => freeSpecialties(d, x) > 0);
  const specialtySkills = SKILLS.filter((x) => skillDots(d, x) >= 1 && !owedSkills.includes(x));
  const entries = options.map((o) => ({
    ...o,
    ask: o.reasons.some((r) => r.kind === 'storyteller'),
  }));
  if (owedSkills.length) {
    entries.push({ advance: { kind: 'specialty' }, free: true, cost: 0, ask: false, reasons: [] });
  }
  if (specialtySkills.length) {
    entries.push({
      advance: { kind: 'specialty' },
      cost: XP_COSTS.specialty,
      ask: false,
      reasons: [],
    });
  }
  const specialtyLabel = (entry) => tr(entry.free ? 'spend.specialtyFree' : 'spend.specialty');
  const extra = el('div', 'spend-extra');
  const summary = el('span', 'quiet', tr('spend.choose'));
  const confirm = el('button', 'primary', tr('spend.confirm'));
  confirm.type = 'button';
  confirm.disabled = true;
  let chosen;
  let readAdvance = () => undefined;

  const pick = (entry) => {
    chosen = entry;
    extra.replaceChildren();
    const a = entry.advance;
    readAdvance = () => a;
    if (a.kind === 'discipline') {
      const offer = learnablePowers(d, a.id, (d.disciplines[a.id] ?? 0) + 1);
      if (offer.length) {
        const choose = el('select');
        for (const power of offer) {
          const opt = el('option', '', POWERS_BY_ID.get(power).name);
          opt.value = power;
          choose.append(opt);
        }
        const wrap = el('label', 'field');
        wrap.append(el('span', '', tr('spend.power')), choose);
        extra.append(wrap);
        readAdvance = () => ({ kind: 'discipline', id: a.id, power: choose.value });
      }
    }
    if (a.kind === 'specialty') {
      const skill = el('select');
      for (const x of entry.free ? owedSkills : specialtySkills) {
        const opt = el('option', '', SKILL_INFO[x].name);
        opt.value = x;
        skill.append(opt);
      }
      const name = el('input');
      name.maxLength = 40;
      name.placeholder = tr('spend.specialtyName');
      const a1 = el('label', 'field');
      a1.append(el('span', '', tr('spend.skill')), skill);
      const a2 = el('label', 'field');
      a2.append(el('span', '', tr('spend.specialtyName')), name);
      extra.append(a1, a2);
      readAdvance = () =>
        name.value.trim()
          ? { kind: 'specialty', skill: skill.value, name: name.value.trim() }
          : undefined;
    }
    const label = a.kind === 'specialty' ? specialtyLabel(entry) : shortLabel(a);
    summary.textContent = tr('spend.left', label, entry.cost, balance - entry.cost);
    confirm.textContent = entry.ask ? tr('request.button') : tr('spend.confirm');
    confirm.disabled = false;
  };

  // One dropdown, grouped by kind; what the XP do not cover is listed but disabled.
  const select = el('select', 'spend-select');
  const blank = el('option', '', tr('spend.choose'));
  blank.value = '';
  select.append(blank);
  const byValue = new Map();
  for (const group of GROUPS) {
    const list = entries.filter((e) =>
      e.advance.kind === 'specialty' || e.advance.kind === 'humanity'
        ? group === 'other'
        : groupOf(e.advance) === group,
    );
    if (!list.length) continue;
    const optgroup = el('optgroup');
    optgroup.label = tr(`group.${group}`);
    for (const entry of list) {
      const a = entry.advance;
      const name = a.kind === 'specialty' ? specialtyLabel(entry) : shortLabel(a);
      const step = stepText(d, a, character);
      const opt = el(
        'option',
        '',
        `${name}${step ? ` ${step}` : ''}${entry.ask ? ` ${tr('spend.ask')}` : ''} · ${entry.cost} XP`,
      );
      opt.value = String(byValue.size);
      opt.disabled = entry.cost > balance;
      byValue.set(opt.value, entry);
      optgroup.append(opt);
    }
    select.append(optgroup);
  }
  select.addEventListener('change', () => {
    const entry = byValue.get(select.value);
    if (entry) pick(entry);
    else {
      chosen = undefined;
      extra.replaceChildren();
      summary.textContent = tr('spend.choose');
      confirm.disabled = true;
    }
  });
  if (entries.length) body.append(select);
  if (!entries.length) body.append(el('p', 'quiet', tr('spend.none')));

  confirm.addEventListener('click', () => {
    const advance = readAdvance();
    if (!chosen || !advance) return;
    (chosen.ask ? ask : buy)(advance, confirm);
  });
  const foot = el('footer');
  foot.append(summary, confirm);
  form.append(head, body, extra, foot);
  dialog.append(form, el('p', 'quiet spend-note', tr('spend.note')));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

/** XP balance and the log of awards and spending, newest first. */
function xpSection(xp, character, canApprove) {
  const list = el('div');
  const undone = new Set(xp.log.filter((e) => e.ref !== undefined).map((e) => e.ref));
  if (!xp.log.length) list.append(el('p', 'quiet', tr('xp.empty')));
  for (const r of xp.requests ?? []) {
    const line = row(`${tr('request.title')}: ${advanceLabel(r.advance)}`, `${r.cost}`);
    const buttons = el('span', 'chips');
    const yes = el('button', 'small ok', tr('request.approve'));
    const no = el('button', 'small', tr(canApprove ? 'request.refuse' : 'request.cancel'));
    yes.type = 'button';
    no.type = 'button';
    yes.addEventListener('click', () => post('answer', { request: r.id, approved: true }, yes));
    no.addEventListener('click', () =>
      post(canApprove ? 'answer' : 'cancel', { request: r.id, approved: false }, no),
    );
    if (canApprove) buttons.append(yes);
    if (canApprove || character.owned) buttons.append(no);
    line.append(buttons);
    list.append(line);
  }
  for (const e of [...xp.log].reverse()) {
    const what =
      e.kind === 'session'
        ? tr(
            'xp.session',
            e.note
              .split(',')
              .map((c) => tr(`cond.${c}`))
              .join(', '),
          )
        : e.kind === 'other'
          ? `${tr('xp.other')}: ${e.note}`
          : e.kind === 'spend'
            ? `${tr('xp.spend')}: ${advanceLabel(e.advance)}`
            : e.kind === 'refund'
              ? `${tr('xp.refund')}: ${advanceLabel(xp.log.find((x) => x.id === e.ref)?.advance)}`
              : `${tr(`xp.${e.kind}`)}: ${e.note}`;
    const when = new Date(e.at).toLocaleDateString(lang);
    const line = row(what, `${e.amount > 0 ? '+' : ''}${e.amount}`, when);
    if (canApprove && e.kind === 'spend' && !undone.has(e.id)) {
      const undo = el('button', 'chip', tr('refund.button'));
      undo.type = 'button';
      undo.addEventListener('click', () => post('refund', { entry: e.id }, undo));
      line.append(undo);
    }
    list.append(line);
  }
  return section(tr('xp.history'), list);
}

/** The XP tab: what is left and earned, the shop's button, then requests and the log. */
function xpTab(d, xp, character, canApprove) {
  const top = el('div');
  top.append(row(tr('xp.balance'), String(xp.balance)), row(tr('xp.earned'), String(xp.earned)));
  if (character.owned) {
    const open = el('button', 'primary', tr('spend.open'));
    open.type = 'button';
    open.addEventListener('click', () => openSpend(d, xp.balance, character));
    const bar = el('div', 'actions');
    bar.append(open);
    top.append(bar, el('p', 'quiet', tr('spend.note')));
  }
  // What the sheet is owed and has not chosen yet: it waits here until it is (#175).
  const owed = SKILLS.filter((x) => freeSpecialties(d, x) > 0);
  if (owed.length) {
    top.append(el('p', 'note', tr('spend.owed', owed.map((x) => SKILL_INFO[x].name).join(', '))));
  }
  return [section(tr('xp'), top), xpSection(xp, character, canApprove)];
}

/** Which tab the sheet shows; kept across redraws, so a purchase stays on the XP tab. */
let tab = 'sheet';

async function answer(index, approved) {
  const response = await fetch(`/api/characters/${id}/approval`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: JSON.stringify({ index, approved }),
  });
  // 409: already answered, from Narratore's «Da approvare» or another tab; show it as it is.
  if (response.ok || response.status === 409) await load();
}

/** Traits a picked power brings into the pool: its Discipline, and its Attribute if none is picked. */
function involvedBy(chosen) {
  const out = new Set();
  const hasAttribute = chosen.some((v) => v.startsWith('attr:'));
  for (const value of chosen) {
    if (!value.startsWith('power:')) continue;
    const power = POWERS_BY_ID.get(value.slice('power:'.length));
    if (!power) continue;
    out.add(`disc:${power.discipline}`);
    if (!hasAttribute) out.add(`attr:${power.attribute}`);
  }
  return out;
}

/**
 * The traits in the roll bar are lit up on the sheet: a tile is pressed (blood outline and a
 * tick), a row with an explanation gets a badge in the accent colour.
 */
function markPicked(node) {
  const chosen = bar?.selected() ?? [];
  const picked = chosen.includes(node.dataset.roll);
  if (node.classList.contains('trait-tile')) {
    node.setAttribute('aria-pressed', String(picked));
    node.classList.toggle('involved', !picked && involvedBy(chosen).has(node.dataset.roll));
    return;
  }
  node.classList.toggle('picked', picked);
  // A power alone is a Power test: its Attribute and its Discipline are in the pool, shown
  // lightly (not picked) so the player sees what is involved.
  const involved = !picked && involvedBy(chosen).has(node.dataset.roll);
  node.classList.toggle('involved', involved);
  for (const old of node.querySelectorAll('.pick-badge')) old.remove();
  if (picked) {
    const badge = el('span', 'pick-badge', tr('picked'));
    (node.querySelector(':scope > .disc-title') ?? node).append(badge);
  }
}

function draw(payload) {
  const { character, sheet, canApprove, xp, coterie } = payload;
  setResources(payload);
  const d = sheet.data;
  const t = TIER_RULES[d.tier];
  rank = rankName(d);
  if (character.owned && !bar) {
    bar = createRollBar({ characterId: character.id, csrf: me.csrf, lang });
    // A Blood Surge or a roll spends Vitae or Willpower: the «Tracciati» card must show it (AC5).
    bar.onRolled = () => load().catch(() => undefined);
    bar.onChange = () => {
      for (const node of document.querySelectorAll('[data-roll]')) markPicked(node);
    };
    // Above 760 px the roll and this character's live history sit in a column beside the sheet
    // (scheda-desktop.html), so nothing covers it; on a phone the bar is a peek above the bottom
    // nav and the sheet stays scrollable and tappable behind it (AC3, AC5).
    const main = document.querySelector('main');
    const rail = el('aside', 'sheet-rail');
    main.append(rail);
    const phone = window.matchMedia('(max-width: 760px)');
    const place = () => {
      main.classList.toggle('with-rail', !phone.matches);
      if (!phone.matches && !rail.querySelector('.history')) {
        rail.append(createHistory({ characters: [character], selected: character.id }).element);
      }
      if (phone.matches) document.body.append(bar.element);
      else rail.prepend(bar.element);
      bar.setPeek(phone.matches);
    };
    phone.addEventListener('change', place);
    place();
    bar.open();
    try {
      // Tira opens on the same character.
      window.localStorage.setItem('elder.rollPc', String(character.id));
      window.localStorage.setItem('elder.roller', '1');
    } catch {
      // No storage.
    }
    window.ELDER_NAV?.refresh();
  }
  /** The die beside a trait that puts it in the roll; nothing for whoever only reads the sheet. */
  const rollable = (node, value, label) => {
    if (!bar) return node;
    node.append(addButton(bar, value, label));
    node.dataset.roll = value;
    // Tapping the line picks the trait; on a fold the arrow at its end still opens the explanation.
    node.classList.add('pickable');
    node.addEventListener('click', (event) => {
      if (event.target.closest('button, a, input, select')) return;
      event.preventDefault();
      bar.toggle(value, label);
    });
    markPicked(node);
    return node;
  };
  const ev = evaluate(d);
  const out = [];

  // Who the character is, at a glance: name and lineage, then the numbers a player checks most.
  const head = el('header', 'sheet-hero');
  const who = el('div', 'who');
  who.append(el('h2', '', character.name));
  const sire = SIRES_BY_ID.get(d.sire);
  const lineage = [
    CLAN_INFO[d.clan]?.name ?? character.clan,
    cap(d.tier) + (d.young ? ` (${tr('young')})` : ''),
    d.generation
      ? `${tr('generation', d.generation)} (${tr('genMod')} ${ev.derived.generationModifier})`
      : '',
    sire ? `${tr('sire')}: ${sire.name} (${DISCIPLINE_NAMES[d.sireDiscipline] ?? '?'})` : '',
  ];
  who.append(el('p', 'quiet', lineage.filter(Boolean).join(' · ')));
  if (character.chronicle) who.append(el('p', 'chronicle-name', character.chronicle));
  // The character's details (#140), only the ones written: Concept and Ambition, then the
  // packet's Character Details (p. 56). The note keeps its line breaks.
  const about = el('dl', 'about');
  for (const { key } of CHARACTER_DETAILS) {
    if (!d[key]) continue;
    const row = el('div', `about-${key}`);
    row.append(el('dt', '', tr(`about.${key}`)), el('dd', '', d[key]));
    about.append(row);
  }
  if (about.childElementCount) who.append(about);
  const editButton = el('button', 'button', tr('editSheet'));
  editButton.type = 'button';
  editButton.addEventListener('click', () => edit(editButton));
  const path = PATHS.find((p) => p.id === d.path);
  trackersOf = character;
  trackersPath = path;
  const trackers = trackersCard();
  // Name and Edit on top, the «Tracciati» card under them; the overlay portrait, when there is one,
  // stands beside both (the tag in its URL changes with the image).
  const heroMain = el('div', 'hero-main');
  const heroTop = el('div', 'hero-top');
  heroTop.append(who, editButton);
  heroMain.append(heroTop, trackers);
  if (character.portrait) {
    const src = `/api/characters/${character.id}/portrait?t=${character.portrait}`;
    const img = el('div', 'sheet-portrait');
    img.setAttribute('role', 'img');
    img.setAttribute('aria-label', tr('portrait'));
    portraitCard(img, src, character.portraitCrop);
    // A background shows no error: a probe takes the card away when the image does not load.
    const probe = new window.Image();
    probe.addEventListener('error', () => {
      img.remove();
      head.classList.remove('with-portrait');
    });
    probe.src = src;
    head.classList.add('with-portrait');
    head.append(img);
  }
  head.append(heroMain);
  out.push(head);

  const sheetPane = el('div');
  const xpPane = el('div');
  if (sheet.approvals.length) {
    const list = el('div');
    sheet.approvals.forEach((a, index) => {
      const text =
        a.code === 'path'
          ? tr('path', PATHS.find((p) => p.id === a.target)?.name ?? a.target)
          : a.code === 'custom-lifepath'
            ? tr('customLifepathApproval', a.target)
            : tr('broodChild', a.target);
      const r = el('div', 'trait');
      const status = el('span', `status ${a.status}`, tr(`status.${a.status}`));
      r.append(el('span', '', text), status);
      if (canApprove && a.status === 'pending') {
        const buttons = el('span', 'chips');
        const yes = el('button', 'small ok', tr('approve'));
        yes.type = 'button';
        yes.addEventListener('click', () => answer(index, true));
        const no = el('button', 'small', tr('reject'));
        no.type = 'button';
        no.addEventListener('click', () => answer(index, false));
        buttons.append(yes, no);
        r.append(buttons);
      }
      list.append(r);
    });
    if (!character.chronicle && sheet.approvals.some((a) => a.status === 'pending')) {
      list.append(el('p', 'quiet', tr('noChronicle')));
    }
    sheetPane.append(section(tr('approvals'), list));
  }

  // The sheet comes first; XP (balance, shop, requests, log) live on their own tab.
  if (xp) {
    const tabs = el('div', 'sheet-tabs');
    tabs.setAttribute('role', 'tablist');
    const pending = (xp.requests ?? []).length;
    const xpLabel = pending
      ? `${tr('tab.xp', xp.balance)} · ${tr('tab.requests', pending)}`
      : tr('tab.xp', xp.balance);
    const buttons = [
      ['sheet', tr('tab.sheet')],
      ['xp', xpLabel],
    ].map(([key, label]) => {
      const b = el('button', pending && key === 'xp' ? 'tab pending' : 'tab', label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => show(key));
      tabs.append(b);
      return [key, b];
    });
    const show = (key) => {
      tab = key;
      for (const [k, b] of buttons) b.setAttribute('aria-selected', String(k === key));
      sheetPane.hidden = key !== 'sheet';
      xpPane.hidden = key !== 'xp';
    };
    out.push(tabs);
    xpPane.append(...xpTab(d, xp, character, canApprove));
    show(tab);
  }

  // The sheet reads like the paper one: what you roll first, then what you have, then who you were.
  const body = el('div', 'sheet-body');

  // Attributes and Skills as tiles (scheda-peek.html): a tap puts one in the roll.
  const tile = (name, dots, max, value, note) => {
    const node = traitTile({
      name,
      dots,
      max,
      note,
      ...(bar ? { onPick: () => bar.toggle(value, name) } : {}),
    });
    if (!bar) return node;
    node.dataset.roll = value;
    markPicked(node);
    return node;
  };
  const attrs = el('div', 'tiles attr-tiles');
  for (const cat of ATTRIBUTE_CATEGORIES) attrs.append(el('h4', 'tiles-head', tr(`cat.${cat}`)));
  for (let r = 0; r < 3; r++) {
    for (const cat of ATTRIBUTE_CATEGORIES) {
      const a = ATTRIBUTES_BY_CATEGORY[cat][r];
      if (!a) continue;
      const n = Math.max(1, d.attributes[a] ?? 0);
      attrs.append(tile(ATTRIBUTE_NAMES[a], n, t.maxDots, `attr:${a}`));
    }
  }
  body.append(band(tr('attributes'), attrs));

  // Every Skill, the ones at 0 too: like on paper, you see at once what you can't do. One column:
  // the packet doesn't sort Skills by kind, and Sabotage, say, fits more than one.
  const skills = el('div', 'tiles two skill-tiles');
  for (const skill of SKILLS) {
    const n = skillDots(d, skill);
    const specs = (d.specialties[skill] ?? []).filter((x) => x.trim()).join(', ');
    skills.append(tile(SKILL_INFO[skill].name, n, t.maxDots, `skill:${skill}`, specs || undefined));
  }

  // Each Discipline with its powers under it; a power shows the dice it rolls.
  const discs = el('div');
  for (const disc of DISCIPLINES) {
    const n = d.disciplines[disc] ?? 0;
    if (!n) continue;
    const box = el('div', 'discipline-box');
    const title = el('div', 'disc-head');
    title.append(el('strong', '', DISCIPLINE_NAMES[disc]), dotsText(n, t.maxDiscipline));
    rollable(title, `disc:${disc}`, DISCIPLINE_NAMES[disc]);
    box.append(fold(title, DISCIPLINE_DETAILS[disc]));
    const powers = d.powers
      .map((p) => POWERS_BY_ID.get(p))
      .filter((p) => p?.discipline === disc)
      .sort((a, b) => a.rank - b.rank);
    for (const p of powers) {
      const attr = Math.max(1, d.attributes[p.attribute] ?? 0);
      const line = el('div', 'power-line');
      const top = el('div', 'power-top');
      top.append(
        el('strong', '', p.name),
        el(
          'span',
          'pool',
          `${DISCIPLINE_NAMES[disc]} ${n} + ${ATTRIBUTE_NAMES[p.attribute]} ${attr} = ${n + attr}`,
        ),
      );
      if (p.rollable !== false) rollable(top, `power:${p.id}`, p.name);
      line.append(top, el('span', 'quiet', p.it));
      box.append(fold(line, POWER_DETAILS[p.id]));
    }
    discs.append(box);
  }
  // Skills and Disciplines side by side: the two halves of most pools.
  const pools = el('div', 'band-pair');
  pools.append(
    band(tr('skills'), skills),
    band(tr('disciplines'), discs.childElementCount ? discs : empty()),
  );
  body.append(pools);

  const named = (ids, map, details = {}) => {
    const box = el('div', 'named');
    for (const x of ids) {
      const item = map.get(x);
      if (!item) continue;
      const line = el('div', 'named-line');
      line.append(el('strong', '', item.name), el('span', 'quiet', item.it));
      box.append(fold(line, details[x]));
    }
    return box.childElementCount ? box : empty();
  };

  // The totals are keyed in lower case; show each subject as it was written.
  const written = new Map();
  const remember = (kind, subject) => {
    // The first spelling wins: a dot gained later (#176) may be named in lower case.
    const key = `${kind}:${(subject ?? '').trim().toLowerCase()}`;
    if (subject?.trim() && !written.has(key)) written.set(key, subject.trim());
  };
  for (const pick of d.lifepaths) {
    lifepathOf(pick)?.resources.forEach((r, i) =>
      remember(r.kind, pick.resourceDetails?.[i] || r.detail),
    );
  }
  for (const r of d.extraResources) remember(r.kind, r.detail);
  const res = el('div', 'resources');
  const ownResources = resourceTotals(d);
  const downtime = downtimeBox(ownResources);
  if (downtime) res.append(downtime);
  // A Resource with every dot lost has no «0/0» row: it waits in «Resources perse» (#164).
  const gone = [];
  for (const [key, n] of ownResources) {
    const [kind] = key.split(':');
    const subject = written.get(key);
    const name = RESOURCE_INFO[kind]?.name ?? kind;
    const label = subject ? `${name}: ${subject}` : name;
    if (isGone(key, n)) gone.push({ key, label, total: n });
    else res.append(resourceRow(key, label, n));
  }
  const lost = lostResources(gone);
  if (lost) res.append(lost);
  // Resources asked for through «Acquire Resources» and not on the sheet yet (#176).
  const asked = askedResources(ownResources);
  if (asked) res.append(asked);
  // The coterie haven is shared: the server sums what every sheet in the Chronicle puts in.
  const pooled = coterie ?? { total: coterieHavenDots(d), members: [] };
  if (pooled.total) {
    const subject =
      pooled.subject ?? d.extraResources.find((r) => isCoterieHaven(r) && r.detail.trim())?.detail;
    const label = subject ? `${tr('coterieHaven')}: ${subject.trim()}` : tr('coterieHaven');
    const parts = pooled.members.length > 1 ? pooled.members.map((m) => `${m.name} ${m.dots}`) : [];
    res.append(
      row(label, dotsText(pooled.total, t.maxDots), parts.length ? parts.join(' · ') : undefined),
    );
  }
  const flaws = el('div', 'named');
  for (const f of d.flaws.filter((x) => x.name.trim())) {
    const line = el('div', 'named-line');
    line.append(el('strong', '', f.name));
    // An example Flaw carries its own summary; a Flaw the player wrote has only their note.
    const example = f.id ? FLAWS.find((x) => x.id === f.id) : undefined;
    if (example) line.append(el('span', 'quiet', example.it));
    if (f.note) line.append(el('span', 'quiet', f.note));
    flaws.append(line);
  }

  const advantages = el('div', 'columns two');
  const left = el('div');
  // The clan: its Disciplines and what its blood does to the Beast.
  const clan = CLAN_INFO[d.clan];
  if (clan) {
    const discsOf = clan.disciplines.map((x) => DISCIPLINE_NAMES[x]);
    if (clan.choice) {
      discsOf.push(
        d.clanChoice
          ? DISCIPLINE_NAMES[d.clanChoice]
          : clan.choice.map((x) => DISCIPLINE_NAMES[x]).join(' / '),
      );
    }
    const box = el('div');
    box.append(fold(row(tr('clan.disciplines'), discsOf.join(', '))));
    for (const key of ['beast', 'curse', 'frenzy']) {
      if (clan[key])
        box.append(fold(row(tr(`clan.${key}`), clan[key]), CLAN_DETAILS[d.clan]?.[key]));
    }
    // The clan's symbol, when the server has it (the files live outside the repo); none otherwise.
    const title = el('div', 'clan-title');
    const symbol = el('img', 'clan-symbol');
    symbol.src = `/symbols/${d.clan}.png`;
    symbol.alt = '';
    symbol.addEventListener('error', () => symbol.remove());
    const words = el('div');
    words.append(el('strong', '', clan.name), el('span', 'quiet', clan.it));
    title.append(symbol, words);
    left.append(el('h4', '', tr('clan')), title, box);
  }
  left.append(
    el('h4', '', tr('traits')),
    named(d.clanTraits, CLAN_TRAITS_BY_ID, CLAN_TRAIT_DETAILS),
    el('h4', '', tr('merits')),
    named(d.merits, MERITS_BY_ID, MERIT_DETAILS),
  );
  const right = el('div');
  right.append(
    el('h4', '', tr('resources')),
    res.childElementCount ? res : empty(),
    el('h4', '', tr('flaws')),
    flaws.childElementCount ? flaws : empty(),
  );
  advantages.append(left, right);
  body.append(band(tr('advantages'), advantages));

  const lps = el('div', 'columns two');
  for (const pick of d.lifepaths) {
    const lp = lifepathOf(pick);
    if (!lp) continue;
    const line = el('div', 'named-line');
    line.append(el('strong', '', lp.name), el('span', 'quiet', lp.it));
    if (pick.custom) {
      const skillNames = lp.skills.map((x) => SKILL_INFO[x.skill]?.name ?? x.skill).join(', ');
      const resNames = lp.resources
        .map((r) =>
          r.detail ? `${RESOURCE_INFO[r.kind].name}: ${r.detail}` : RESOURCE_INFO[r.kind].name,
        )
        .join(', ');
      line.append(el('span', 'quiet', `${tr('customLifepath')} · ${skillNames} · ${resNames}`));
    }
    // A lifepath rolls as 2 dice with an Attribute (p. 39); a custom one has no id to roll.
    if (!pick.custom) rollable(line, `life:${lp.id}`, lp.name);
    lps.append(fold(line, LIFEPATH_DETAILS[lp.id]));
  }
  if (path) {
    const line = el('div', 'named-line');
    line.append(el('strong', '', path.name), el('span', 'quiet', path.it));
    lps.append(line);
  }
  body.append(band(tr('lifepaths'), lps));

  // Impairment in force, only when there is some.
  const impaired = [
    ...new Set([...(character.impairments ?? []), ...(character.impaired ?? [])]),
  ].map((k) => (['physical', 'social', 'mental'].includes(k) ? `${k} (all)` : k));
  if (impaired.length) heroMain.append(el('p', 'impaired', `Impairment: ${impaired.join(', ')}`));

  sheetPane.append(body);
  out.push(sheetPane, xpPane);
  if (!xp) xpPane.hidden = true;
  document.getElementById('sheet').replaceChildren(...out);
  document.title = `ElderBot · ${character.name}`;
}

async function start() {
  document.documentElement.lang = lang;
  document.getElementById('back').textContent = tr('back');
  const meResponse = await window.ELDER_UI.firstFetch(
    fetch('/api/me', { credentials: 'same-origin' }),
  );
  if (meResponse.status === 401) {
    location.href = '/';
    return;
  }
  if (!meResponse.ok) throw window.ELDER_UI.refused(meResponse);
  me = await meResponse.json();
  document.getElementById('user').textContent = me.user.name;
  logoutButton(me.csrf, tr('logout'));
  id = Number(new URLSearchParams(location.search).get('id'));
  Object.assign(sheetLink, { id, csrf: me.csrf, draw });
  await load({ first: true });
}

// The bot can't be reached, said no (another person's sheet: not found, P-01) or the page broke
// (#161): each says so, with «Riprova».
start().catch((error) => {
  window.ELDER_UI.showLoadFailure(document.getElementById('notice'), error, {
    reach: tr('load.reach'),
    refused: tr('load.refused'),
    page: tr('load.page'),
    notFound: tr('error'),
    retry: tr('retry'),
  });
});
