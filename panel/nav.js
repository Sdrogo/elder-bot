/* global document, window, location, navigator */
// The panel's navigation, the same on every page: Characters, Storyteller and (for Storytellers)
// the OBS scene and Ex Libris. On a wide screen it sits in the top bar; on a phone it is a bar
// at the bottom.

(() => {
  const it = navigator.language?.toLowerCase().startsWith('it');
  const T = it
    ? {
        characters: 'Personaggi',
        roll: 'Tira',
        storyteller: 'Narratore',
        scene: 'Scena OBS',
        exlibris: 'Ex Libris',
        label: 'Sezioni',
      }
    : {
        characters: 'Characters',
        roll: 'Roll',
        storyteller: 'Storyteller',
        scene: 'OBS scene',
        exlibris: 'Ex Libris',
        label: 'Sections',
      };

  // Small line icons, drawn here so the bar needs no files: a person, an open book, a screen, a
  // scroll.
  const ICONS = {
    roll: '<path d="M12 2l9.5 8-9.5 12-9.5-12z"/><path d="M12 2l-4 11 4 2.5 4-2.5z"/><path d="M2.5 10L8 13M21.5 10L16 13M12 15.5V22"/>',
    characters: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>',
    storyteller:
      '<path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z"/><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z"/>',
    scene: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    exlibris:
      '<path d="M6 3h11v15a3 3 0 0 1-3 3H6z"/><path d="M9 8h5M9 12h5"/><path d="M17 18h3a3 3 0 0 1-3 3"/>',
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

  /** Opens the roll bar: the sheet's own, or the dock the other pages load on first use. */
  async function openRoll() {
    if (window.ELDER_ROLL) return window.ELDER_ROLL.open();
    const dock = await import('./roll-dock.js');
    return dock.openDock();
  }

  /** Which item is the current page: the home's view, or the page itself. */
  function current() {
    const page = document.body.dataset.page;
    if (page === 'exlibris') return 'exlibris';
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
      ...(roller() ? [['roll', null]] : []),
      ['storyteller', '/#narratore'],
      // Scene and Ex Libris are for Storytellers.
      ...(storyteller() || current() === 'scene' ? [['scene', '/#scena']] : []),
      ...(storyteller() || current() === 'exlibris' ? [['exlibris', '/exlibris']] : []),
    ];
    const here = current();
    nav.replaceChildren(
      ...items.map(([key, href]) => {
        const a = document.createElement(href ? 'a' : 'button');
        if (href) a.href = href;
        else {
          a.type = 'button';
          a.addEventListener('click', () => openRoll());
        }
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
