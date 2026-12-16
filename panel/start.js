/* global document, window, fetch, location */
// The home's start, the last of its scripts: the first load with its loader (boot.js has asked
// /api/me already), the views picked by the address, and the page's own buttons. It runs when it
// loads, once every other home script has declared its parts. A classic script; see text.js.

/** The early answer from boot.js the first time, a new request afterwards. */
const ask = (name, path) =>
  window.ELDER_BOOT?.take(name) ?? fetch(path, { credentials: 'same-origin' });

async function loadDrafts(asked = ask('drafts', '/api/drafts')) {
  const response = await asked.catch(() => undefined);
  if (!response?.ok) return;
  const { drafts } = await response.json();
  document.getElementById('drafts').replaceChildren(...drafts.map(draftCard));
  document.getElementById('drafts-section').hidden = drafts.length === 0;
}

async function loadPanel() {
  // The drafts are asked at the same time, and drawn once the cards are.
  const drafts = ask('drafts', '/api/drafts');
  const response = await ask('me', '/api/me');
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (!response.ok)
    throw Object.assign(new Error(String(response.status)), { status: response.status });
  me = await response.json();
  // A Storyteller's cards of a Chronicle know whether it is on air, as the own cards do.
  for (const ch of me.chronicles) for (const c of ch.characters) c.chronicleLive = ch.live;
  const focus = focusMark();

  document.getElementById('user').textContent = me.user.name;

  drawCharacters();
  document.getElementById('chronicles-empty').hidden = me.chronicles.length > 0;
  // The nav bar on the other pages shows Ex Libris only to Storytellers.
  try {
    window.localStorage.setItem('elder.storyteller', me.chronicles.length ? '1' : '');
    // "Tira" in the nav: only for who owns a character with a sheet in a Chronicle.
    window.localStorage.setItem(
      'elder.roller',
      me.characters.some((c) => c.owned && c.sheet && c.chronicle) ? '1' : '',
    );
  } catch {
    // No storage: the nav just keeps its default.
  }
  window.ELDER_NAV?.refresh();
  drawChronicles();
  // The OBS scene is for Storytellers; a player only needs their webcam link, on the card.
  drawScene();
  document.getElementById('scene-empty').hidden = !!me.overlay;
  syncSceneStream();
  // The control pressed is drawn again: the focus goes back to it (AC8).
  const active = document.activeElement;
  if (focus && (!active || active === document.body || !active.isConnected)) {
    findMark(focus)?.focus();
  }
  sheetNow?.refresh?.();
  await loadDrafts(drafts);
}

/**
 * The home's first load (#125, AC1 and AC2): the loader in the open view until /api/me answers,
 * so no empty state shows before the data; on a failure, what happened and «Riprova», which asks
 * again without reloading the page.
 */
async function firstLoad({ retry = false } = {}) {
  const main = document.querySelector('main');
  const loader = document.getElementById('page-loader');
  const failed = document.getElementById('page-failed');
  main.dataset.state = 'loading';
  main.setAttribute('aria-busy', 'true');
  loader.hidden = false;
  failed.hidden = true;
  if (retry) loader.focus();
  try {
    await loadPanel();
  } catch (error) {
    main.dataset.state = 'failed';
    main.removeAttribute('aria-busy');
    loader.hidden = true;
    const why =
      error instanceof TypeError
        ? tr('error.offline')
        : error.status
          ? trf('load.server', { status: error.status })
          : '';
    document.getElementById('page-failed-text').textContent = `${tr('load.failed')} ${why}`.trim();
    failed.hidden = false;
    if (retry) document.getElementById('page-retry').focus();
    return;
  }
  delete main.dataset.state;
  main.removeAttribute('aria-busy');
  loader.hidden = true;
  // After «Riprova» the focus goes to the view's title, not lost with the hidden loader.
  if (retry) {
    const title = document.querySelector('[data-view]:not([hidden]) h2');
    title?.setAttribute('tabindex', '-1');
    title?.focus();
  }
}

/** The home's views, picked by the address (#personaggi, #narratore, #scena) and the nav bar. */
const VIEWS = ['personaggi', 'narratore', 'scena'];
function showView() {
  const wanted = location.hash.slice(1);
  const view = VIEWS.includes(wanted) ? wanted : 'personaggi';
  for (const section of document.querySelectorAll('[data-view]')) {
    section.hidden = section.dataset.view !== view;
  }
  // The preview of Scena OBS lives only while its view is open: it holds a stream to the scene.
  if (view === 'scena') {
    loadSceneFonts();
    if (me) drawScene();
  } else {
    dropPreview();
    newDeckKey = null;
  }
  syncSceneStream();
}

function setUpPanel() {
  showView();
  window.addEventListener('hashchange', showView);
  document.getElementById('logout').addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST', headers: { 'X-CSRF-Token': me.csrf } });
    location.href = '/';
  });
  for (const [id, open] of [
    ['new-character', newCharacterSheet],
    ['new-chronicle', newChronicleSheet],
    ['first-chronicle', newChronicleSheet],
  ]) {
    const opener = document.getElementById(id);
    opener.addEventListener('click', () => open(opener));
  }
}

translatePage();
setUpPanel();
document.getElementById('page-retry').addEventListener('click', () => firstLoad({ retry: true }));
firstLoad();
