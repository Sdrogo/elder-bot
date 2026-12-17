/* global fetch, navigator, URLSearchParams, Option, EventSource */
// The user's own rolls, from the panel and from Discord, newest first, grouped by day; new
// ones come in live, each as the OBS roll box (#154). Every text goes in with textContent.

import { el, obsBox } from './rolldom.js';

const TEXT = {
  it: {
    title: 'Cronologia dei tiri',
    intro: 'Dal pannello e da Discord, in tempo reale. Restano gli ultimi 300.',
    live: 'In diretta',
    offline: 'Riconnessione…',
    all: 'Tutti i personaggi',
    none: 'Ancora nessun tiro.',
    more: 'Carica altri',
    error: 'Cronologia non disponibile. Riprova tra poco.',
    today: 'Oggi',
    yesterday: 'Ieri',
    discord: 'Su Discord ↗',
    success: 'Riuscito',
    failure: 'Fallito',
  },
  en: {
    title: 'Roll history',
    intro: 'From the panel and from Discord, live. The last 300 are kept.',
    live: 'Live',
    offline: 'Reconnecting…',
    all: 'All characters',
    none: 'No rolls yet.',
    more: 'Load more',
    error: 'History not available. Try again in a moment.',
    today: 'Today',
    yesterday: 'Yesterday',
    discord: 'On Discord ↗',
    success: 'Success',
    failure: 'Failure',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};

function dayOf(at) {
  const d = new Date(at);
  const today = new Date();
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(today) - start(d)) / 86_400_000);
  if (days === 0) return tr('today');
  if (days === 1) return tr('yesterday');
  return d.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** The word on the box: Success and Failure in the page's language, the game terms as they are. */
function outcomeWord(roll) {
  if (roll.outcome === 'Success') return tr('success');
  if (roll.outcome === 'Failure') return tr('failure');
  return roll.outcome;
}

/** One roll: when and where it was, its Discord message, and the roll as the OBS box (#154). */
function entry(roll, fresh = false) {
  const item = el('li', `history-roll${fresh ? ' fresh' : ''}`);
  const head = el('div', 'history-head');
  const when = new Date(roll.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
  head.append(el('time', 'quiet', when));
  if (roll.chronicle) head.append(el('span', 'quiet', roll.chronicle));
  if (roll.link) {
    const a = el('a', '', tr('discord'));
    a.href = roll.link;
    a.target = '_blank';
    a.rel = 'noopener';
    head.append(a);
  }
  item.append(head, obsBox(roll, { outcome: outcomeWord(roll), fresh }));
  return item;
}

/**
 * The history panel: `characters` for the filter, `selected` to start on one of them.
 * `onNew` is called for each roll that arrives live (for a badge on a hidden tab).
 */
export function createHistory({ characters = [], selected = '', onNew } = {}) {
  const root = el('section', 'history');
  const head = el('div', 'history-top');
  const status = el('span', 'history-live', tr('offline'));
  head.append(el('h2', '', tr('title')), status);
  const filter = el('select', 'history-filter');
  filter.setAttribute('aria-label', tr('all'));
  filter.append(new Option(tr('all'), ''));
  for (const c of characters) filter.append(new Option(c.name, String(c.id)));
  filter.hidden = characters.length < 2;
  filter.value = characters.some((c) => String(c.id) === String(selected)) ? String(selected) : '';
  const list = el('div', 'history-list');
  const more = el('button', 'button', tr('more'));
  more.type = 'button';
  more.hidden = true;
  const notice = el('p', 'notice');
  notice.hidden = true;
  root.append(head, el('p', 'note', tr('intro')), filter, notice, list, more);

  let before = null;
  let shown = 0;

  /** The day's group at the top or bottom of the list, made when the day changes. */
  function groupFor(day, atTop) {
    const heads = list.querySelectorAll('.history-day');
    const edge = atTop ? heads[0] : heads[heads.length - 1];
    if (edge?.textContent === day) return edge.nextElementSibling;
    const h = el('h3', 'history-day', day);
    const group = el('ol', 'history-group');
    if (atTop) list.prepend(h, group);
    else list.append(h, group);
    return group;
  }

  async function load() {
    more.disabled = true;
    const q = new URLSearchParams();
    if (before) q.set('before', String(before));
    if (filter.value) q.set('character', filter.value);
    const res = await fetch(`/api/roll-history?${q}`, { credentials: 'same-origin' });
    more.disabled = false;
    if (!res.ok) {
      notice.textContent = tr('error');
      notice.hidden = false;
      return;
    }
    notice.hidden = true;
    const page = await res.json();
    list.querySelector('.history-empty')?.remove();
    for (const roll of page.rolls) {
      const item = entry(roll);
      item.dataset.id = String(roll.id);
      groupFor(dayOf(roll.at), false).append(item);
      before = roll.id;
      shown += 1;
    }
    if (!shown) list.append(el('p', 'quiet history-empty', tr('none')));
    more.hidden = !page.more;
  }

  function reload() {
    before = null;
    shown = 0;
    list.replaceChildren();
    return load();
  }

  /** A roll that just happened, on top. */
  function add(roll) {
    if (filter.value && String(roll.characterId) !== filter.value) return;
    if (list.querySelector(`[data-id="${roll.id}"]`)) return;
    list.querySelector('.history-empty')?.remove();
    const item = entry(roll, true);
    item.dataset.id = String(roll.id);
    groupFor(dayOf(roll.at), true).prepend(item);
    shown += 1;
    onNew?.(roll);
  }

  filter.addEventListener('change', reload);
  more.addEventListener('click', load);

  // New rolls as they happen. EventSource reconnects by itself; after a drop the list is
  // read again, so nothing made meanwhile is missing.
  let dropped = false;
  const events = new EventSource('/api/roll-history/events');
  events.addEventListener('open', () => {
    status.textContent = tr('live');
    status.classList.add('on');
    if (dropped) reload();
    dropped = false;
  });
  events.addEventListener('error', () => {
    status.textContent = tr('offline');
    status.classList.remove('on');
    dropped = true;
  });
  events.addEventListener('message', (event) => {
    try {
      add(JSON.parse(event.data));
    } catch {
      // A broken event: the next reload shows the roll anyway.
    }
  });

  load();
  return { element: root, reload, add };
}
