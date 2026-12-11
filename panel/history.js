/* global document, fetch, navigator, URLSearchParams, Option, EventSource */
// The user's own rolls, from the panel and from Discord, newest first, grouped by day; new
// ones come in live. Every text goes in with textContent.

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
    successes: (n) => `${n} ${n === 1 ? 'successo' : 'successi'}`,
    margin: (n) => `margine +${n}`,
    missing: (n) => `mancano ${n}`,
    tie: 'Pareggio',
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
    successes: (n) => `${n} ${n === 1 ? 'success' : 'successes'}`,
    margin: (n) => `margin +${n}`,
    missing: (n) => `${n} short`,
    tie: 'Tie',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function diceRow(side) {
  const dice = el('div', 'roll-dice');
  for (const face of side.normal) {
    dice.append(el('span', face >= 6 ? (face === 10 ? 'die crit' : 'die hit') : 'die', face));
  }
  for (const face of side.hunger) {
    const cls = face === 1 ? 'die hunger skull' : face >= 6 ? 'die hunger hit' : 'die hunger';
    dice.append(el('span', cls, face));
  }
  return dice;
}

/** "Riuscito · 3 successi / 2 · margine +1", as under a roll on the bar. */
function outcomeLine(roll) {
  const line = el('p', 'roll-outcome');
  const label =
    roll.outcome === 'Success'
      ? tr('success')
      : roll.outcome === 'Failure'
        ? tr('failure')
        : roll.outcome;
  if (roll.sides.length > 1) {
    line.append(el('strong', '', label || tr('tie')));
    return line;
  }
  const side = roll.sides[0];
  const bits = [];
  if (roll.difficulty) {
    bits.push(`${tr('successes', side.successes)} / ${roll.difficulty}`);
    const diff = side.successes - roll.difficulty;
    bits.push(diff >= 0 ? tr('margin', diff) : tr('missing', -diff));
  } else {
    bits.push(tr('successes', side.successes));
  }
  line.append(
    el('strong', '', label || bits.shift()),
    el('span', 'quiet', bits.length ? ` · ${bits.join(' · ')}` : ''),
  );
  return line;
}

function dayOf(at) {
  const d = new Date(at);
  const today = new Date();
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(today) - start(d)) / 86_400_000);
  if (days === 0) return tr('today');
  if (days === 1) return tr('yesterday');
  return d.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
}

function entry(roll, fresh = false) {
  const item = el('li', `history-roll tone-${roll.tone}${fresh ? ' fresh' : ''}`);
  const head = el('div', 'history-head');
  head.append(
    el(
      'time',
      'quiet',
      new Date(roll.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }),
    ),
    el('strong', '', roll.label),
  );
  const where = [roll.sides.map((s) => s.who).join(' vs '), roll.chronicle].filter(Boolean);
  head.append(el('span', 'quiet', where.join(' · ')));
  item.append(head);
  if (roll.sides.length > 1) {
    for (const side of roll.sides) {
      const box = el('div', 'roll-side');
      box.append(
        el('span', 'quiet', `${side.who} · ${tr('successes', side.successes)}`),
        diceRow(side),
      );
      item.append(box);
    }
  } else if (roll.sides[0]) {
    item.append(diceRow(roll.sides[0]));
  }
  const foot = el('div', 'history-foot');
  foot.append(outcomeLine(roll));
  if (roll.link) {
    const a = el('a', '', tr('discord'));
    a.href = roll.link;
    a.target = '_blank';
    a.rel = 'noopener';
    foot.append(a);
  }
  item.append(foot);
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
