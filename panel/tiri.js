/* global document, fetch, location, navigator, URLSearchParams, Option */
// The user's own rolls, from the panel and from Discord, newest first, grouped by day.
// Every text goes in with textContent.

const TEXT = {
  it: {
    title: 'Cronologia dei tiri',
    intro:
      'I tuoi tiri, fatti dal pannello o su Discord. I più recenti in alto; restano gli ultimi 300.',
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
    intro: 'Your rolls, made on the panel or on Discord. Newest first; the last 300 are kept.',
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

function entry(roll) {
  const item = el('li', `history-roll tone-${roll.tone}`);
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

async function start() {
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (!response.ok) {
    location.href = '/';
    return;
  }
  const me = await response.json();
  document.getElementById('user').textContent = me.user.name;

  const root = document.getElementById('history');
  root.append(el('h2', '', tr('title')), el('p', 'note', tr('intro')));
  const filter = el('select', 'history-filter');
  filter.append(new Option(tr('all'), ''));
  for (const c of me.characters ?? []) filter.append(new Option(c.name, String(c.id)));
  filter.hidden = (me.characters ?? []).length < 2;
  const params = new URLSearchParams(location.search);
  if (params.get('pg')) filter.value = params.get('pg');
  const list = el('div', 'history-list');
  const more = el('button', 'button', tr('more'));
  more.type = 'button';
  more.hidden = true;
  root.append(filter, list, more);

  let before = null;
  let lastDay = null;
  let group = null;

  async function load() {
    more.disabled = true;
    const q = new URLSearchParams();
    if (before) q.set('before', String(before));
    if (filter.value) q.set('character', filter.value);
    const res = await fetch(`/api/roll-history?${q}`, { credentials: 'same-origin' });
    more.disabled = false;
    if (!res.ok) {
      const notice = document.getElementById('notice');
      notice.textContent = tr('error');
      notice.hidden = false;
      return;
    }
    const page = await res.json();
    if (!before && !page.rolls.length) list.append(el('p', 'quiet', tr('none')));
    for (const roll of page.rolls) {
      const day = dayOf(roll.at);
      if (day !== lastDay) {
        lastDay = day;
        list.append(el('h3', 'history-day', day));
        group = el('ol', 'history-group');
        list.append(group);
      }
      group.append(entry(roll));
      before = roll.id;
    }
    more.hidden = !page.more;
  }

  filter.addEventListener('change', () => {
    before = null;
    lastDay = null;
    list.replaceChildren();
    load();
  });
  more.addEventListener('click', load);
  await load();
}

start();
