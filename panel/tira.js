/* global document, fetch, location, navigator, localStorage, URLSearchParams, window */
// The Tira page (issue #119; its `tira` mockup is linked from
// design/119-pannello-telefono/HANDOFF.md): the character, the picker
// of its traits and the roll bar, the same as on the sheet. The user's live history opens with
// «Cronologia» (a bottom sheet on a phone, with the count of rolls not seen yet); above 760 px it
// sits in the right column under the bar.

import { logoutButton } from './logout.js';
import { createRollBar } from './roll.js';
import { createHistory } from './history.js';

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const TEXT = {
  it: {
    character: 'Personaggio',
    sheet: 'Apri la scheda',
    history: 'Cronologia',
    fresh: (n) => (n === 1 ? '1 nuovo' : `${n} nuovi`),
    as: (name, chronicle) => `Tira come ${name}, in ${chronicle}`,
    close: 'Chiudi',
    logout: 'Esci',
    none: 'Nessun personaggio può tirare dal pannello: serve una scheda completa e una Cronaca.',
    retry: 'Riprova',
    'load.reach': 'Il bot non risponde. Riprova tra poco.',
    'load.refused': 'Il bot ha risposto con un errore ({status}).',
    'load.page': 'Errore nella pagina. Riprova; se succede ancora, avvisa chi gestisce il bot.',
  },
  en: {
    character: 'Character',
    sheet: 'Open the sheet',
    history: 'History',
    fresh: (n) => `${n} new`,
    as: (name, chronicle) => `Rolling as ${name}, in ${chronicle}`,
    close: 'Close',
    logout: 'Log out',
    none: 'No character can roll from the panel: it needs a full sheet and a Chronicle.',
    retry: 'Retry',
    'load.reach': 'The bot does not answer. Retry in a moment.',
    'load.refused': 'The bot answered with an error ({status}).',
    'load.page':
      'The page hit an error. Try again; if it keeps happening, tell whoever runs the bot.',
  },
};
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key];
  return typeof v === 'function' ? v(...args) : v;
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

/** The history icon of «Cronologia»: a clock with an arrow going back. */
function historyIcon() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2']) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function remembered() {
  try {
    return Number(localStorage.getItem('elder.rollPc')) || null;
  } catch {
    return null;
  }
}

async function start() {
  // The page speaks the browser's language and says so (AC21).
  document.documentElement.lang = lang;
  const response = await window.ELDER_UI.firstFetch(
    fetch('/api/me', { credentials: 'same-origin' }),
  );
  // Only a lost session goes to the login (#161): any other refusal is said on the page.
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (!response.ok) throw window.ELDER_UI.refused(response);
  const me = await response.json();
  document.getElementById('user').textContent = me.user.name;
  logoutButton(me.csrf, tr('logout'));
  const owned = me.characters.filter((c) => c.owned);
  const rollers = owned.filter((c) => c.sheet && c.chronicle);
  const asked = Number(new URLSearchParams(location.search).get('pg')) || null;

  const main = document.querySelector('main');
  const box = document.getElementById('roll');
  const rail = el('aside', 'sheet-rail');
  main.append(rail);
  const phone = window.matchMedia('(max-width: 760px)');

  // ---- «Cronologia»: the count of rolls that came in while the history was out of sight.
  let unseen = 0;
  let sheet = null;
  let closeHistory = () => {};
  const historyButton = el('button', 'tira-history-button');
  historyButton.type = 'button';
  historyButton.setAttribute('aria-haspopup', 'dialog');
  const count = el('span', 'tag todo');
  historyButton.append(historyIcon(), el('span', '', tr('history')), count);
  const drawCount = () => {
    count.textContent = tr('fresh', unseen);
    count.hidden = !unseen;
  };
  drawCount();

  const history = createHistory({
    characters: owned,
    selected: asked ?? '',
    onNew: () => {
      if (phone.matches && !sheet) {
        unseen += 1;
        drawCount();
      }
    },
  });

  /** The history as a bottom sheet (the components' .sheet): Esc, a tap outside or «Chiudi». */
  function openHistory() {
    if (sheet) return;
    unseen = 0;
    drawCount();
    const scrim = el('div', 'scrim');
    sheet = el('section', 'sheet history-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', tr('history'));
    const close = el('button', '', tr('close'));
    close.type = 'button';
    const shut = () => {
      scrim.remove();
      sheet.remove();
      sheet = null;
      closeHistory = () => {};
      document.removeEventListener('keydown', onKey);
      place();
      historyButton.focus();
    };
    closeHistory = shut;
    const onKey = (e) => {
      if (e.key === 'Escape') shut();
    };
    close.addEventListener('click', shut);
    scrim.addEventListener('click', shut);
    document.addEventListener('keydown', onKey);
    // «Chiudi» on top, where the focus starts, so the sheet opens on the newest rolls.
    const top = el('div', 'history-sheet-head');
    top.append(close);
    sheet.append(el('div', 'grip'), top, history.element);
    document.body.append(scrim, sheet);
    close.focus();
  }
  historyButton.addEventListener('click', openHistory);

  let bar;
  /** Bar and history where the width wants them: a peek and a sheet, or the right column. */
  function place() {
    main.classList.toggle('with-rail', !phone.matches);
    if (bar) {
      if (phone.matches) document.body.append(bar.element);
      else rail.prepend(bar.element);
      bar.setPeek(phone.matches);
    }
    if (!sheet) {
      if (phone.matches) history.element.remove();
      else rail.append(history.element);
    }
    // Wider than a phone the history has its column: a sheet left open closes.
    if (!phone.matches && sheet) closeHistory();
  }
  phone.addEventListener('change', place);

  if (!rollers.length) {
    box.append(el('p', 'note', tr('none')));
    // Nothing to roll: the history is the page.
    box.append(history.element);
    return;
  }

  const head = el('div', 'tira-head');
  const who = el('div');
  const hunger = el('span', 'hunger');
  head.append(who, hunger);
  const actions = el('div', 'tira-actions');
  const sheetLink = el('a', 'button', tr('sheet'));
  actions.append(sheetLink, historyButton);
  box.append(head, actions);

  const mount = (character) => {
    try {
      localStorage.setItem('elder.rollPc', String(character.id));
    } catch {
      // No storage: the choice is just not kept.
    }
    bar?.element.remove();
    bar?.picker.remove();
    bar = createRollBar({ characterId: character.id, csrf: me.csrf, lang, picker: true });
    // One character that can roll: its name is the title; more: a field to pick one.
    who.replaceChildren();
    if (rollers.length > 1) {
      const pick = el('select', 'roll-pc');
      pick.setAttribute('aria-label', tr('character'));
      for (const c of rollers) pick.append(new window.Option(c.name, String(c.id)));
      pick.value = String(character.id);
      pick.addEventListener('change', () => {
        const next = rollers.find((c) => c.id === Number(pick.value));
        if (next) mount(next);
      });
      who.append(pick);
    } else {
      who.append(el('h2', '', character.name));
    }
    who.append(el('p', 'note', tr('as', character.name, character.chronicle)));
    sheetLink.href = `/scheda?id=${encodeURIComponent(character.id)}`;
    // Hunger as the roll will take it, read-only (D-05, AC15).
    bar.onOptions = (options) => {
      hunger.textContent = `Hunger ${options.hunger}`;
      hunger.dataset.level = window.ELDER_UI.hungerLevel(options.hunger);
    };
    box.append(bar.picker);
    place();
    bar.open();
  };
  const first =
    rollers.find((c) => c.id === asked) ?? rollers.find((c) => c.id === remembered()) ?? rollers[0];
  mount(first);
  // From a history link (?pg=) on a phone, the history opens first.
  if (asked && phone.matches) openHistory();
}

// The bot can't be reached, said no or the page broke (#161): never a blank page.
start().catch((error) => {
  window.ELDER_UI.showLoadFailure(document.getElementById('notice'), error, {
    reach: tr('load.reach'),
    refused: tr('load.refused'),
    page: tr('load.page'),
    retry: tr('retry'),
  });
});
