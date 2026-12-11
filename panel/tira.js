/* global document, fetch, location, navigator, localStorage, URLSearchParams, window */
// The Tira page: on one side the roll (pick the character, then the traits), on the other the
// history of the user's rolls, live. On a phone the two are tabs.

import { createRollBar } from './roll.js';
import { createHistory } from './history.js';

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const TEXT = {
  it: {
    roll: 'Tira',
    history: 'Cronologia',
    character: 'Personaggio',
    sheet: 'Scheda',
    none: 'Nessun personaggio può tirare dal pannello: serve una scheda completa e una Cronaca.',
  },
  en: {
    roll: 'Roll',
    history: 'History',
    character: 'Character',
    sheet: 'Sheet',
    none: 'No character can roll from the panel: it needs a full sheet and a Chronicle.',
  },
};
const tr = (key) => TEXT[lang][key] ?? TEXT.en[key];

function remembered() {
  try {
    return Number(localStorage.getItem('elder.rollPc')) || null;
  } catch {
    return null;
  }
}

async function start() {
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (!response.ok) {
    location.href = '/';
    return;
  }
  const me = await response.json();
  document.getElementById('user').textContent = me.user.name;
  const owned = me.characters.filter((c) => c.owned);
  const rollers = owned.filter((c) => c.sheet && c.chronicle);
  const asked = Number(new URLSearchParams(location.search).get('pg')) || null;

  // ---- Phone: two tabs; the History one shows a dot when a roll comes in unseen.
  const split = document.querySelector('.tira-split');
  const tabs = document.querySelector('.tira-tabs');
  const [rollTab, historyTab] = tabs.querySelectorAll('button');
  rollTab.textContent = tr('roll');
  historyTab.textContent = tr('history');
  tabs.hidden = false;
  const show = (tab) => {
    split.dataset.show = tab;
    rollTab.setAttribute('aria-selected', String(tab === 'roll'));
    historyTab.setAttribute('aria-selected', String(tab === 'history'));
    if (tab === 'history') historyTab.classList.remove('unseen');
  };
  rollTab.addEventListener('click', () => show('roll'));
  historyTab.addEventListener('click', () => show('history'));
  const narrow = window.matchMedia('(max-width: 900px)');

  // ---- The history, live.
  const history = createHistory({
    characters: owned,
    selected: asked ?? '',
    onNew: () => {
      if (narrow.matches && split.dataset.show !== 'history') historyTab.classList.add('unseen');
    },
  });
  document.getElementById('history').append(history.element);

  // ---- The roll: the character picked here, then the traits.
  const rollBox = document.getElementById('roll');
  if (!rollers.length) {
    rollBox.append(
      Object.assign(document.createElement('p'), { className: 'note', textContent: tr('none') }),
    );
    if (narrow.matches) show('history');
    return;
  }
  let bar;
  const mount = (character) => {
    try {
      localStorage.setItem('elder.rollPc', String(character.id));
    } catch {
      // No storage: the choice is just not kept.
    }
    bar?.element.remove();
    bar = createRollBar({
      characterId: character.id,
      csrf: me.csrf,
      lang,
      name: character.name,
      picker: true,
      inline: true,
    });
    const pick = document.createElement('select');
    pick.className = 'roll-pc';
    pick.setAttribute('aria-label', tr('character'));
    for (const c of rollers) pick.append(new window.Option(c.name, String(c.id)));
    pick.value = String(character.id);
    pick.disabled = rollers.length < 2;
    pick.addEventListener('change', () => {
      const next = rollers.find((c) => c.id === Number(pick.value));
      if (next) mount(next);
    });
    bar.title.replaceWith(pick);
    const sheet = document.createElement('a');
    sheet.className = 'button small';
    sheet.href = `/scheda?id=${encodeURIComponent(character.id)}`;
    sheet.textContent = tr('sheet');
    bar.head.querySelector('.roll-head-buttons')?.prepend(sheet);
    rollBox.append(bar.element);
    bar.open();
  };
  const first =
    rollers.find((c) => c.id === asked) ?? rollers.find((c) => c.id === remembered()) ?? rollers[0];
  mount(first);
  if (asked && narrow.matches) show('history');
}

start();
