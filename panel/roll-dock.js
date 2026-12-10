/* global document, navigator, fetch, localStorage */
// The roll bar on every page but the sheet: opened from "Tira" in the navigation, it picks the
// character, then the traits, and rolls exactly as the sheet's bar does.

import { createRollBar } from './roll.js';

const lang = (document.documentElement.lang || navigator.language || 'en')
  .toLowerCase()
  .startsWith('it')
  ? 'it'
  : 'en';

// The bar's styles: the home page does not load them with the sheet's.
if (!document.querySelector('link[href^="/roll.css"]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/roll.css?v=2';
  document.head.append(link);
}

let me;
let bar;
let current;

async function characters() {
  if (!me) {
    const response = await fetch('/api/me', { credentials: 'same-origin' });
    if (!response.ok) return [];
    me = await response.json();
  }
  return me.characters.filter((c) => c.owned && c.sheet && c.chronicle);
}

function remembered() {
  try {
    return Number(localStorage.getItem('elder.rollPc')) || null;
  } catch {
    return null;
  }
}

function mount(list, character) {
  bar?.element.remove();
  current = character;
  try {
    localStorage.setItem('elder.rollPc', String(character.id));
  } catch {
    // No storage: the choice is just not kept.
  }
  bar = createRollBar({
    characterId: character.id,
    csrf: me.csrf,
    lang,
    name: character.name,
    picker: true,
  });
  if (list.length > 1) {
    const pick = document.createElement('select');
    pick.className = 'roll-pc';
    pick.setAttribute('aria-label', character.name);
    for (const c of list) {
      const o = document.createElement('option');
      o.value = String(c.id);
      o.textContent = c.name;
      pick.append(o);
    }
    pick.value = String(character.id);
    pick.addEventListener('change', () => {
      const next = list.find((c) => c.id === Number(pick.value));
      if (next) mount(list, next).open();
    });
    bar.title.replaceWith(pick);
  }
  document.body.append(bar.element);
  return bar;
}

/** Opens the bar for the character rolled last (or the first one that can roll). */
export async function openDock() {
  const list = await characters();
  if (!list.length) return;
  if (bar && !bar.element.hidden) {
    bar.element.hidden = true;
    return;
  }
  const character = current ?? list.find((c) => c.id === remembered()) ?? list[0];
  (bar ? bar : mount(list, character)).open();
}
