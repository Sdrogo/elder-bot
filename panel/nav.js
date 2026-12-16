/* global document, window, location, navigator */
// The panel's navigation, the same on every page: Characters, Tira and, for Storytellers,
// Storyteller and the OBS scene. Ex Libris lives inside the OBS scene (issue #119, the product
// owner's «Dentro Scena OBS»): its page shows the OBS scene as the current item. On a wide screen
// the nav sits in the top bar; on a phone it is a bar at the bottom.

(() => {
  const it = navigator.language?.toLowerCase().startsWith('it');
  const T = it
    ? {
        characters: 'Personaggi',
        roll: 'Tira',
        storyteller: 'Narratore',
        scene: 'Scena OBS',
        label: 'Sezioni',
      }
    : {
        characters: 'Characters',
        roll: 'Roll',
        storyteller: 'Storyteller',
        scene: 'OBS scene',
        label: 'Sections',
      };

  // Small line icons, drawn here so the bar needs no files: a die, a person, an open book, a
  // screen.
  const ICONS = {
    roll: '<path d="M12 2l9.5 8-9.5 12-9.5-12z"/><path d="M12 2l-4 11 4 2.5 4-2.5z"/><path d="M2.5 10L8 13M21.5 10L16 13M12 15.5V22"/>',
    characters: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>',
    storyteller:
      '<path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z"/><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z"/>',
    scene: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  };

  const storyteller = () => {
    try {
      return window.localStorage.getItem('elder.storyteller') === '1';
    } catch {
      return false;
    }
  };

  /** Whether this account has a character that can roll from the panel (set by the pages). */
  const roller = () => {
    try {
      return window.localStorage.getItem('elder.roller') === '1';
    } catch {
      return false;
    }
  };

  const page = () => document.body.dataset.page;

  /** Which item is the current page: the home's view, or the page itself. */
  function current() {
    const page = document.body.dataset.page;
    // Ex Libris is part of the OBS scene: its page shows that item as current.
    if (page === 'exlibris') return 'scene';
    if (page === 'roll') return 'roll';
    if (page === 'panel') {
      if (location.hash === '#narratore') return 'storyteller';
      if (location.hash === '#scena') return 'scene';
    }
    return 'characters';
  }

  const nav = document.createElement('nav');
  nav.className = 'main-nav';
  nav.setAttribute('aria-label', T.label);

  function draw() {
    const items = [
      ['characters', '/#personaggi'],
      // The Tira page: the roll and the live history of rolls.
      ...(roller() || current() === 'roll' ? [['roll', '/tira']] : []),
      // Narratore and the OBS scene (with Ex Libris in it) are for Storytellers of at least one
      // Chronicle (#119, AC20); who runs none makes the first one from Personaggi. On the Ex
      // Libris page the rule is the same: the page itself tells whether this is a Storyteller.
      ...(storyteller() || current() === 'storyteller' ? [['storyteller', '/#narratore']] : []),
      ...(storyteller() || (current() === 'scene' && page() === 'panel')
        ? [['scene', '/#scena']]
        : []),
    ];
    const here = current();
    nav.replaceChildren(
      ...items.map(([key, href]) => {
        const a = document.createElement('a');
        a.href = href;
        if (key === here) a.setAttribute('aria-current', 'page');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = ICONS[key];
        const span = document.createElement('span');
        span.textContent = T[key];
        a.append(svg, span);
        return a;
      }),
    );
  }

  const header = document.querySelector('header.top');
  if (!header) return;
  draw();
  header.querySelector('h1')?.after(nav);
  document.body.classList.add('with-nav');
  window.addEventListener('hashchange', draw);
  window.ELDER_NAV = { refresh: draw };
})();
