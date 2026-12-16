/* global document, fetch, location, setTimeout, URLSearchParams, setInterval, clearInterval, clearTimeout, ResizeObserver */
// Scena OBS: the save state and the controls every tab uses, the tabs, the preview of the scene,
// the OBS fonts and the poll of what is on air. Each tab has its own file: inonda.js (In onda and
// Editor), cornici.js (Cornici), impostazioni.js (Impostazioni, Indirizzi, Musica). A classic
// script; see text.js.

/**
 * The inline save state of a setting that saves at once (AC8, scena-stati): «Salvo…», then
 * «Salvato» for UI.SAVED_MS, or «Non salvato. Riprova.»; it sits beside the card's title.
 */
function saveStatus() {
  const node = el('span', 'save-status');
  node.setAttribute('role', 'status');
  let timer = 0;
  const set = (state) => {
    clearTimeout(timer);
    node.dataset.state = state;
    node.replaceChildren(...(state ? [tr(`status.${state}`)] : []));
    if (state === 'saved') {
      node.prepend(icon('check'));
      timer = setTimeout(() => set(''), UI.SAVED_MS);
    }
  };
  return { node, set };
}

/**
 * Sends a setting that saves at once: the controls are pending until the answer (no second tap),
 * the status says how it went. True if the server took it.
 */
async function saveSetting(status, url, body, controls = []) {
  status.set('saving');
  for (const c of controls) c.setAttribute('aria-busy', 'true');
  const result = await send('POST', url, body);
  for (const c of controls) c.removeAttribute('aria-busy');
  status.set(result.ok ? 'saved' : 'failed');
  return result.ok;
}

/** A card of Scena OBS: its title, an on-air tag or a save status beside it. */
function sceneCard(title, { live, status, className = '' } = {}) {
  const card = el('section', `scene-card ${className}`.trim());
  const head = el('div', 'scene-card-head');
  head.append(el('h3', '', title));
  if (live) head.append(el('span', 'tag live', live));
  if (status) head.append(status.node);
  card.append(head);
  return card;
}

/**
 * A .seg of choices (role=radiogroup): one Tab stop, the arrow keys move and choose (AC16).
 * `set` marks the chosen one again, for a change that was refused.
 */
function choiceSeg(label, options, value, onPick) {
  const box = el('div', 'seg');
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', label);
  const buttons = options.map(([id, text]) => {
    const b = button(text, () => onPick(id));
    b.setAttribute('role', 'radio');
    b.dataset.id = id;
    b.dataset.focus = `${label}:${id}`;
    return b;
  });
  const set = (v) => {
    const any = buttons.some((b) => b.dataset.id === v);
    buttons.forEach((b, i) => {
      const on = b.dataset.id === v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (!any && i === 0) ? 0 : -1;
    });
  };
  box.addEventListener('keydown', (event) => {
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const to = UI.tabMove(event.key, at, buttons.length);
    if (to === null) return;
    event.preventDefault();
    buttons[to].focus();
    buttons[to].click();
  });
  box.append(...buttons);
  set(value);
  return { box, set, buttons };
}

/** − value + for a number of Scena OBS (countdown minutes, a duration). */
function sceneStepper(label, value, range, words, onChange) {
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  const out = el('output');
  let now = value;
  const minus = button('−', () => onChange(UI.stepValue(now, -1, range)));
  const plus = button('+', () => onChange(UI.stepValue(now, 1, range)));
  minus.setAttribute('aria-label', `${label} −`);
  plus.setAttribute('aria-label', `${label} +`);
  minus.dataset.focus = `${label}:minus`;
  plus.dataset.focus = `${label}:plus`;
  const set = (v) => {
    now = v;
    out.textContent = words(v);
    minus.disabled = v <= range.min;
    plus.disabled = v >= range.max;
  };
  set(value);
  box.append(minus, out, plus);
  return { box, set, minus, plus, value: () => now };
}

/**
 * The live preview of In onda and Cornici (handoff point 6): the real /overlay/scena page, small,
 * with the key that shows no webcam (elr_, never the view key). It is made once while the page
 * is open and never moved, so it never reloads: a theme tap only posts the look to it.
 */
let preview = null;

function scenePreview(pages) {
  const key = pages.noCamsKey ?? '';
  const src = `/overlay/scena?v=${encodeURIComponent(key)}&webcam=0&anteprima=1`;
  if (preview) {
    // New addresses: the old key no longer opens the scene.
    if (preview.src !== src) preview.iframe.src = preview.src = src;
    return preview;
  }
  const box = el('section', 'scene-preview');
  const head = el('div', 'scene-card-head');
  const title = el('h3');
  const tag = el('span', 'tag live', tr('onair.live'));
  head.append(title, tag);
  const holder = el('div', 'frames-preview');
  const iframe = el('iframe');
  iframe.title = tr('frames.preview');
  iframe.setAttribute('tabindex', '-1');
  iframe.src = src;
  iframe.addEventListener('load', () => {
    // The scene draws after its first data: send the look a few times while it loads.
    for (const ms of [300, 1200, 3000]) setTimeout(sendPreviewLook, ms);
  });
  holder.append(iframe);
  const note = el('p', 'note');
  box.append(head, holder, note);
  const fit = () => {
    const k = holder.clientWidth / Number(iframe.width || 1920);
    if (k > 0) iframe.style.transform = `scale(${k})`;
  };
  new ResizeObserver(fit).observe(holder);
  preview = { box, title, tag, note, iframe, src, fit };
  return preview;
}

/** The look the preview shows: the theme being changed on Cornici, the one on air elsewhere. */
function sendPreviewLook() {
  preview?.iframe.contentWindow?.postMessage(
    {
      type: 'elder-frame-look',
      look: sceneTab === 'frames' ? framesDraft : null,
      // The players' names, for a draft with «Nome e giocatore» (#126): the preview only.
      names: sceneTab === 'frames' ? framesPreviewNames(me?.overlay?.frames) : null,
    },
    location.origin,
  );
}

/** Leaves the page's preview: its stream to the scene closes with it. */
function dropPreview() {
  preview?.box.remove();
  preview = null;
}

/** The name of the layout on air: a saved one, or the automatic one. */
function liveLayoutName(pages) {
  const own = (pages.saved ?? []).find((l) => l.id === pages.activeLayout);
  return own ? own.name : tr(`layout.${pages.stage.layout}`).split(':')[0];
}

/** The name of the frame theme on air. */
function liveThemeName(pages) {
  const F = pages.frames;
  if (!F) return '';
  if (F.presets[F.onAir]) return tr(`frames.theme.${F.onAir}`);
  return F.saved.find((t) => `saved:${t.id}` === F.onAir)?.name ?? '';
}

/** The tabs of Scena OBS, in the order of the mockups: 3 × 2 on a phone (AC6). */
const SCENE_TABS = ['onair', 'editor', 'frames', 'music', 'scene', 'links'];

/** The tab bar: role=tablist, one Tab stop, the arrow keys move along it (AC16). */
function sceneTabs() {
  const bar = el('div', 'seg scene-tabs');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', tr('nav.scene'));
  SCENE_TABS.forEach((id, i) => {
    const b = button(tr(`scene.tab.${id}`), () => openSceneTab(id));
    b.setAttribute('role', 'tab');
    b.id = `scene-tab-${id}`;
    b.setAttribute('aria-controls', 'scene-panel');
    b.setAttribute('aria-selected', String(id === sceneTab));
    b.tabIndex = id === sceneTab ? 0 : -1;
    b.addEventListener('keydown', (event) => {
      const to = UI.tabMove(event.key, i, SCENE_TABS.length);
      if (to === null) return;
      event.preventDefault();
      openSceneTab(SCENE_TABS[to], true);
    });
    bar.append(b);
  });
  return bar;
}

async function openSceneTab(id, focus = false) {
  // The new Stream Deck key shows only until the person leaves Indirizzi (scena-chiave).
  if (id !== 'links') newDeckKey = null;
  sceneTab = id;
  // The layout on air changed elsewhere (Stream Deck) while another tab was open.
  if (id === 'onair' && sceneStale) {
    sceneStale = false;
    await loadPanel();
  } else drawScene();
  if (focus) document.getElementById(`scene-tab-${id}`)?.focus();
}

/**
 * Draws Scena OBS: the tabs, then the open tab's main column and side column. The preview stays
 * where it is across every redraw (a change, the poll, a tab), so it never reloads.
 */
function drawScene() {
  const root = document.getElementById('overlay');
  const pages = me?.overlay;
  const live = me?.chronicles.find((c) => c.live);
  document.getElementById('scene-live').textContent = live
    ? trf('scene.liveChronicle', { name: live.name })
    : '';
  if (!pages) {
    dropPreview();
    root.replaceChildren();
    return;
  }
  // Back from Spotify's login: open the Music tab.
  if (new URLSearchParams(location.search).has('spotify') && !musicSeen) {
    musicSeen = true;
    sceneTab = 'music';
  }
  if (!SCENE_TABS.includes(sceneTab)) sceneTab = 'onair';
  const mark = root.contains(document.activeElement) ? focusMark() : null;
  const tabFocus = document.activeElement?.closest?.('.scene-tabs [role=tab]')?.id;

  let grid = root.querySelector(':scope > .scene-grid');
  if (!grid) {
    grid = el('div', 'scene-grid');
    grid.id = 'scene-panel';
    grid.setAttribute('role', 'tabpanel');
    const stage = el('div', 'scene-stage');
    stage.append(el('div', 'scene-main'));
    grid.append(stage, el('div', 'scene-side'));
    root.replaceChildren(el('div'), grid);
  }
  root.firstChild.replaceWith(sceneTabs());
  grid.dataset.tab = sceneTab;
  grid.setAttribute('aria-labelledby', `scene-tab-${sceneTab}`);
  const stage = grid.querySelector('.scene-stage');
  const main = stage.querySelector('.scene-main');
  const side = grid.querySelector('.scene-side');

  const withPreview = sceneTab === 'onair' || sceneTab === 'frames';
  if (withPreview && location.hash === '#scena') {
    const p = scenePreview(pages);
    if (!p.box.isConnected) stage.prepend(p.box);
    const [w, h] = pages.stage.resolution === '1440' ? [2560, 1440] : [1920, 1080];
    p.iframe.width = String(w);
    p.iframe.height = String(h);
    p.fit();
  }
  if (preview) preview.box.hidden = !withPreview;

  const drawn = {
    onair: () => onAirPane(pages),
    editor: () => ({ main: editorPane(pages) }),
    frames: () => framesPane(pages),
    music: () => ({ main: musicPane() }),
    scene: () => stageBox(pages),
    links: () => linksPane(pages),
  }[sceneTab]();
  main.replaceChildren(...[drawn.main].flat().filter(Boolean));
  side.replaceChildren(...[drawn.side].flat().filter(Boolean));
  side.hidden = !side.childElementCount;
  grid.classList.toggle('two', !side.hidden);
  if (withPreview) sendPreviewLook();

  if (tabFocus) document.getElementById(tabFocus)?.focus();
  else if (mark && !root.contains(document.activeElement)) findMark(mark)?.focus();
}

/**
 * The layout being edited: kept here, outside the page, so a reload of the panel (any change
 * anywhere) doesn't lose unsaved moves. `id` is undefined for a new layout.
 */
let layoutDraft = null;

/** A layout in the editor always has a music block: a new one is a visible box at the bottom left. */
function withMusic(items) {
  items.music ??= { x: 0, y: 16, w: 9, h: 2 };
  return items;
}

/** The tab of the OBS scene page that was open, and the frames ticked in the editor. */
let sceneTab = 'onair';
let musicSeen = false;
let musicToasted = false;
let picked = new Set();

/**
 * The OBS fonts are only for the previews of Scena OBS (#125, AC6): asked from Google Fonts the
 * first time that view opens, so they never hold up Personaggi or Narratore.
 */
const SCENE_FONTS =
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500&family=IM+Fell+English+SC&family=Cinzel:wght@500&family=Cormorant+SC:wght@500&family=Playfair+Display+SC&family=Pirata+One&family=Oswald:wght@500&display=swap';
function loadSceneFonts() {
  if (document.getElementById('scene-fonts')) return;
  const link = document.createElement('link');
  link.id = 'scene-fonts';
  link.rel = 'stylesheet';
  link.href = SCENE_FONTS;
  document.head.append(link);
}

/**
 * While the OBS scene page is open, the panel asks every couple of seconds which layout, screen
 * and Ex Libris Document are on the scene, so a change from the Stream Deck (or a roll that takes
 * the Document off) shows up on "In onda" without a reload. A short
 * request rather than a live stream: it needs no stream slot and gets through any proxy.
 */
let scenePoll = null;
let sceneAsking = false;
let sceneStale = false;

function syncSceneStream() {
  const open = location.hash === '#scena' && !!me?.overlay;
  if (open && !scenePoll) scenePoll = setInterval(checkOnAir, 2000);
  if (!open && scenePoll) {
    clearInterval(scenePoll);
    scenePoll = null;
  }
}

async function checkOnAir() {
  if (document.hidden || sceneAsking || !me?.overlay) return;
  sceneAsking = true;
  try {
    const response = await fetch('/api/stage/onair', { credentials: 'same-origin' });
    if (!response.ok) return;
    const { layout, active, screen, document: doc } = await response.json();
    const pages = me.overlay;
    if (
      layout === pages.stage.layout &&
      active === (pages.activeLayout ?? null) &&
      (screen ?? null) === (pages.screen?.kind ?? null) &&
      (doc ? UI.sameDocument(doc, pages.document) : !pages.document)
    ) {
      return;
    }
    // Redraw at once on "In onda"; elsewhere (the editor may hold unsaved typing) later.
    if (sceneTab === 'onair') await loadPanel();
    else sceneStale = true;
  } catch {
    // Offline for a moment: the next round asks again.
  } finally {
    sceneAsking = false;
  }
}
