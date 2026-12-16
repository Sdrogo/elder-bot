/* global window, document, fetch, location, navigator, Option, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval */
// The Storyteller's Ex Libris page, inside Scena OBS (issue #119, «Dentro Scena OBS"): link the
// account with its key, then choose a Document and put its card on air (exlibris-*.html). The
// key goes to the bot once and is never shown again. Every text goes in with textContent.

const TEXT = {
  it: {
    back: 'Scena OBS',
    logout: 'Esci',
    title: 'Ex Libris',
    only: 'Ex Libris è per i Narratori, dentro Scena OBS: crea prima una Cronaca da Personaggi.',
    connectTitle: 'Collega il tuo account',
    connectIntro:
      'Così puoi mettere in onda le card dei Documenti delle tue Stanze. Il bot usa la chiave come te: in ogni Stanza vede quello che vedi tu.',
    openSite: 'Apri Ex Libris',
    openSiteWhere:
      'Nella pagina Account di Ex Libris crea una chiave, copiala e incollala qui sotto.',
    keyLabel: 'Chiave Ex Libris',
    keyHelp: 'Si vede una volta sola su Ex Libris e la puoi revocare lì. Non passa mai da Discord.',
    link: 'Collega',
    checking: 'Verifico…',
    reconnect: 'Ex Libris non accetta più la chiave (revocata o sbagliata): incollane una nuova.',
    'key.empty': 'Incolla la chiave: inizia con exl_.',
    'error.bad key':
      'La chiave inizia con exl_. Copiala di nuovo dalla pagina Account di Ex Libris.',
    'error.invalid key':
      'Ex Libris non riconosce questa chiave: controlla di averla copiata tutta, o creane una nuova.',
    linked: 'Account collegato.',
    linkedAs: 'Collegato come',
    since: 'dal',
    unlink: 'Scollega',
    unlinkTitle: 'Scollegare Ex Libris?',
    unlinkText:
      'Il bot dimentica la chiave: non puoi più mettere in onda Documenti finché non ne incolli una nuova. La card in onda resta fino al prossimo tiro.',
    unlinked: 'Account scollegato: il bot ha dimenticato la chiave.',
    cancel: 'Annulla',
    retry: 'Riprova',
    close: 'Chiudi',
    'error.rate limited': 'Ex Libris chiede di aspettare un po’: riprova tra poco.',
    'error.unavailable': 'Ex Libris non risponde. Riprova tra poco.',
    'error.too many requests': 'Troppi tentativi: aspetta un minuto.',
    'error.not found': 'Non trovato: la Stanza o il Documento non sono più visibili per te.',
    'error.offline': 'Il bot non risponde. Riprova tra poco.',
    error: 'Non è riuscito. Riprova.',
    onAir: 'In onda',
    onAirNone: 'Niente in onda: la scena mostra l’ultimo tiro.',
    onAirHint: 'Un nuovo tiro toglie la card.',
    takeOff: 'Togli dall’onda',
    documents: 'Documenti',
    chronicle: 'Cronaca',
    room: 'Stanza',
    search: 'Cerca per nome o sottotitolo',
    all: 'Tutti',
    otherTags: 'Altre etichette',
    count: (n, total) => `${n} di ${total} Documenti`,
    none: 'Nessun Documento.',
    noRooms: 'Non sei in nessuna Stanza.',
    loading: 'Carico…',
    more: (n) => `Carica altri ${n}`,
    playedBy: 'Giocato da',
    'vis.master': 'Solo Master',
    'vis.private': 'Privato',
    'vis.selective': 'Selettivo',
    hiddenFromPlayers:
      'I giocatori non vedono questo Documento su Ex Libris. In onda lo vedrebbero loro e il pubblico della diretta.',
    put: 'Metti in onda',
    alreadyOn: 'È già in onda: lo togli da «In onda».',
    putting: 'Metto in onda…',
    confirmTitle: (name) => `Mettere in onda «${name}»?`,
    keys: 'Con la tastiera: ↑ ↓ per scegliere, Invio per mettere in onda, Esc per svuotare la ricerca.',
    shown: (name) => `In onda: ${name}`,
    imageFailed: 'In onda senza immagine: Ex Libris non l’ha data in tempo.',
    notShown: 'Non è andato in onda',
    hidden: (name) => `«${name}» tolto dall’onda`,
  },
  en: {
    back: 'OBS scene',
    logout: 'Log out',
    title: 'Ex Libris',
    only: 'Ex Libris is for Storytellers, inside the OBS scene: make a Chronicle first from Characters.',
    connectTitle: 'Link your account',
    connectIntro:
      'So you can put the cards of your Rooms’ Documents on air. The bot uses the key as you: in each Room it sees what you see.',
    openSite: 'Open Ex Libris',
    openSiteWhere: 'On the Account page of Ex Libris make a key, copy it and paste it below.',
    keyLabel: 'Ex Libris key',
    keyHelp:
      'It shows only once on Ex Libris and you can revoke it there. It never goes through Discord.',
    link: 'Link',
    checking: 'Checking…',
    reconnect: 'Ex Libris no longer accepts the key (revoked or wrong): paste a new one.',
    'key.empty': 'Paste the key: it starts with exl_.',
    'error.bad key': 'The key starts with exl_. Copy it again from the Account page of Ex Libris.',
    'error.invalid key':
      'Ex Libris doesn’t recognise this key: check you copied all of it, or make a new one.',
    linked: 'Account linked.',
    linkedAs: 'Linked as',
    since: 'since',
    unlink: 'Unlink',
    unlinkTitle: 'Unlink Ex Libris?',
    unlinkText:
      'The bot forgets the key: you can’t put Documents on air until you paste a new one. The card on air stays until the next roll.',
    unlinked: 'Account unlinked: the bot forgot the key.',
    cancel: 'Cancel',
    retry: 'Try again',
    close: 'Close',
    'error.rate limited': 'Ex Libris asks to wait a little: try again shortly.',
    'error.unavailable': 'Ex Libris isn’t answering. Try again shortly.',
    'error.too many requests': 'Too many attempts: wait a minute.',
    'error.not found': 'Not found: the Room or Document is no longer visible to you.',
    'error.offline': 'The bot isn’t answering. Try again shortly.',
    error: 'That didn’t work. Try again.',
    onAir: 'On air',
    onAirNone: 'Nothing on air: the scene shows the last roll.',
    onAirHint: 'A new roll takes the card off.',
    takeOff: 'Take off air',
    documents: 'Documents',
    chronicle: 'Chronicle',
    room: 'Room',
    search: 'Search by name or subtitle',
    all: 'All',
    otherTags: 'Other Tags',
    count: (n, total) => `${n} of ${total} Documents`,
    none: 'No Documents.',
    noRooms: 'You are not in any Room.',
    loading: 'Loading…',
    more: (n) => `Load ${n} more`,
    playedBy: 'Played by',
    'vis.master': 'Master only',
    'vis.private': 'Private',
    'vis.selective': 'Selective',
    hiddenFromPlayers:
      'Players can’t see this Document on Ex Libris. On air, they and the stream’s audience would.',
    put: 'Put on air',
    alreadyOn: 'Already on air: take it off under «On air».',
    putting: 'Putting on air…',
    confirmTitle: (name) => `Put «${name}» on air?`,
    keys: 'With the keyboard: ↑ ↓ to choose, Enter to put on air, Esc to clear the search.',
    shown: (name) => `On air: ${name}`,
    imageFailed: 'On air without its image: Ex Libris did not deliver it in time.',
    notShown: 'It did not go on air',
    hidden: (name) => `«${name}» taken off air`,
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
// The page speaks the browser's language and says so, for screen readers (AC21).
document.documentElement.lang = lang;
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};
const UI = window.ELDER_UI;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function button(text, onClick, className = '') {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** The panel's one toast (panel/toast.js): a success hides by itself, an error stays (AC9). */
function toast(title, { detail, error = false, retry } = {}) {
  window.ELDER_TOAST.show(title, {
    detail,
    error,
    retry,
    words: { retry: tr('retry'), close: tr('close') },
  });
}

/** The words for an error code of the Ex Libris routes. */
function errorWords(code) {
  const key = `error.${code}`;
  return tr(key) === key ? tr('error') : tr(key);
}

/** What /api/me answered: the CSRF token and the Chronicles. */
let me;

/**
 * Asks the bot (with the CSRF token for a change, Invariant 4). `{ok, data}` or `{ok: false,
 * code, message}`. A lost session goes back to the login; a refused key draws the link form.
 */
async function api(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers:
        method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: tr('error.offline') };
  }
  if (response.status === 401) {
    location.href = '/';
    return { ok: false, gone: true };
  }
  if (response.status === 409) {
    await show();
    return { ok: false, gone: true };
  }
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, code: data.error, message: errorWords(data.error) };
  return { ok: true, data };
}

/**
 * A confirmation as a sheet (a <dialog>: Esc closes it, the focus stays inside and goes back to
 * the opener): one sentence of consequence, «Annulla» first, the button says what it does (AC10).
 */
function confirmDialog({ title, text, action, danger = false, onConfirm }) {
  const opener = document.activeElement;
  const dialog = el('dialog', 'ex-confirm');
  dialog.setAttribute('aria-labelledby', 'ex-confirm-title');
  const heading = el('h3', '', title);
  heading.id = 'ex-confirm-title';
  const words = el('p', 'note warn', text);
  const cancel = button(tr('cancel'), () => dialog.close(), 'ghost');
  const go = button(
    action,
    async () => {
      dialog.close();
      await onConfirm();
    },
    danger ? 'danger' : 'primary',
  );
  const row = el('div', 'actions');
  row.append(cancel, go);
  dialog.append(el('div', 'grip'), heading, words, row);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus();
  });
  // A tap on the backdrop closes it, as on the other sheets.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  dialog.showModal();
  cancel.focus();
}

/** The link form (exlibris-collega): a real field, its help, an error under it, «Verifico…». */
function keyForm(root, invalid) {
  const card = el('section', 'scene-card');
  card.append(el('h3', '', tr('connectTitle')), el('p', '', tr('connectIntro')));
  if (invalid) card.append(el('p', 'note warn', tr('reconnect')));
  const site = el('a', 'ex-site', `${tr('openSite')} ↗`);
  site.href = 'https://exlibris.world';
  site.target = '_blank';
  site.rel = 'noopener noreferrer';
  card.append(site, el('p', 'note', tr('openSiteWhere')));

  const input = el('input');
  input.type = 'password';
  input.id = 'ex-key';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 80;
  input.placeholder = 'exl_…';
  const help = el('span', 'note', tr('keyHelp'));
  help.id = 'ex-key-help';
  const error = el('span', 'error');
  error.id = 'ex-key-error';
  error.hidden = true;
  const wrap = el('label', 'field');
  wrap.append(el('span', '', tr('keyLabel')), input, error, help);
  input.setAttribute('aria-describedby', 'ex-key-help');
  const showError = (words) => {
    error.textContent = words ?? '';
    error.hidden = !words;
    wrap.classList.toggle('invalid', Boolean(words));
    input.setAttribute('aria-invalid', String(Boolean(words)));
    input.setAttribute('aria-describedby', words ? 'ex-key-error ex-key-help' : 'ex-key-help');
  };
  const go = button(tr('link'), () => submit(), 'primary wide');
  const submit = async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    const key = input.value.trim();
    // Checked here first, so a slip never waits for Ex Libris.
    const slip = !key ? tr('key.empty') : key.startsWith('exl_') ? null : tr('error.bad key');
    showError(slip);
    if (slip) {
      input.focus();
      return;
    }
    go.setAttribute('aria-busy', 'true');
    go.textContent = tr('checking');
    const result = await api('PUT', '/api/exlibris/key', { key });
    go.removeAttribute('aria-busy');
    go.textContent = tr('link');
    if (result.ok) {
      await show();
      toast(tr('linked'));
      return;
    }
    if (result.gone) return;
    if (result.code === 'bad key' || result.code === 'invalid key') {
      // The field keeps the key, so it can be fixed without typing it again.
      showError(result.message);
      input.focus();
    } else toast(result.message, { error: true, retry: submit });
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') submit();
  });
  card.append(wrap, go);
  root.append(card);
}

/** A Document's favourite image, or its initial when it has none. */
function thumb(d, className) {
  const favourite = d.images.find((i) => i.favorite) ?? d.images[0];
  if (!favourite) return el('span', `${className} ex-initial`, [...d.name.trim()][0] ?? '?');
  const img = el('img', className);
  img.alt = '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  img.src = favourite.url;
  return img;
}

/** The Tags a list row shows: the main ones. */
function mainTags(d) {
  const main = d.tags.filter((t) => t.main);
  return (main.length ? main : d.tags.slice(0, 1)).slice(0, 2);
}

/** The Documents of a Room: Chronicle and Room, search, Tag chips, the list and the preview. */
async function browse(root, account) {
  root.append(account);
  const data = (await api('GET', '/api/exlibris/rooms')).data;
  if (!data) return;
  if (!data.rooms.length) {
    root.append(el('p', 'empty', tr('noRooms')));
    return;
  }
  const chronicles = me.chronicles;
  let chronicle = (chronicles.find((c) => c.live) ?? chronicles[0]).slug;

  const layout = el('div', 'ex-layout');
  const side = el('div', 'ex-side');
  const listCol = el('div', 'ex-list-col');
  layout.append(side, listCol);
  root.append(layout);

  // What is on air for the chosen Chronicle, and the button that takes it off.
  const onAirCard = el('section', 'scene-card ex-onair');
  side.append(onAirCard);
  let onAirNow = null;

  const field = (label, control) => {
    const wrap = el('label', 'field');
    wrap.append(el('span', '', label), control);
    return wrap;
  };
  const roomSelect = el('select');
  for (const r of data.rooms) roomSelect.append(new Option(r.name, r.id));
  /** The Room last used for this Chronicle, or the first one. */
  const pickRoom = () => {
    const wanted = data.last[chronicle];
    roomSelect.value = data.rooms.some((r) => r.id === wanted) ? wanted : data.rooms[0].id;
  };
  const where = el('div', 'ex-where');
  if (chronicles.length > 1) {
    const chronicleSelect = el('select');
    for (const c of chronicles) chronicleSelect.append(new Option(c.name, c.slug));
    chronicleSelect.value = chronicle;
    chronicleSelect.addEventListener('change', () => {
      chronicle = chronicleSelect.value;
      pickRoom();
      reloadRoom();
      refreshOnAir();
    });
    where.append(field(tr('chronicle'), chronicleSelect));
  }
  where.append(field(tr('room'), roomSelect));

  const search = el('input', 'ex-search');
  search.type = 'search';
  search.maxLength = 100;
  search.autocomplete = 'off';
  search.placeholder = tr('search');
  search.setAttribute('aria-label', tr('search'));
  const chips = el('div', 'ex-chips');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', tr('otherTags'));
  const otherTags = el('select', 'ex-other');
  otherTags.setAttribute('aria-label', tr('otherTags'));
  const status = el('p', 'note');
  status.setAttribute('role', 'status');
  const list = el('div', 'ex-list');
  const moreButton = button('', () => fetchPage(true), 'wide');
  const previewCard = el('section', 'scene-card ex-preview');
  previewCard.hidden = true;
  listCol.append(
    el('h3', 'ex-title', tr('documents')),
    where,
    search,
    chips,
    status,
    list,
    moreButton,
  );

  const wide = window.matchMedia('(min-width: 761px)');

  function drawOnAir() {
    const current = onAirNow;
    const head = el('div', 'scene-card-head');
    head.append(el('h3', '', tr('onAir')));
    if (current) head.append(el('span', 'tag live', tr('onAir')));
    onAirCard.replaceChildren(head);
    if (!current) {
      onAirCard.append(el('p', 'note', tr('onAirNone')));
    } else {
      const row = el('div', 'ex-onair-row');
      const text = el('div', 'ex-text');
      text.append(el('strong', '', current.name), el('span', 'note', tr('onAirHint')));
      const off = button(tr('takeOff'), async () => {
        off.setAttribute('aria-busy', 'true');
        const result = await api(
          'DELETE',
          `/api/exlibris/show?chronicle=${encodeURIComponent(chronicle)}`,
        );
        off.removeAttribute('aria-busy');
        if (result.ok) toast(tr('hidden', current.name));
        else if (!result.gone) toast(result.message, { error: true });
        refreshOnAir();
      });
      row.append(el('span', 'ex-thumb ex-initial', [...current.name.trim()][0] ?? '?'), text, off);
      onAirCard.append(row);
    }
    // The row of the Document on air gets the green tag (AC14).
    docs.forEach((d, i) => {
      const tag = list.children[i]?.querySelector('.tag.live');
      if (tag) tag.hidden = !UI.sameDocument(current, d);
    });
    // … and its open row loses «Metti in onda», or gets it back once taken off.
    if (selected >= 0) drawPreview();
  }

  async function refreshOnAir() {
    const result = await api('GET', '/api/exlibris/onair');
    if (!result.ok) return;
    const next = result.data.onAir[chronicle] ?? null;
    const same = next ? UI.sameDocument(next, onAirNow) : !onAirNow;
    onAirNow = next;
    if (!same || !onAirCard.childElementCount) drawOnAir();
  }

  async function putOnAir(d, go) {
    if (go.getAttribute('aria-busy') === 'true') return;
    go.setAttribute('aria-busy', 'true');
    go.textContent = tr('putting');
    const result = await api('POST', '/api/exlibris/show', {
      chronicle,
      room_id: roomSelect.value,
      document_id: d.id,
    });
    go.removeAttribute('aria-busy');
    go.textContent = tr('put');
    if (!result.ok) {
      if (!result.gone) {
        toast(tr('notShown'), {
          detail: result.message,
          error: true,
          retry: () => putOnAir(d, go),
        });
      }
      return;
    }
    toast(tr('shown', d.name), {
      detail: result.data.imageFailed ? tr('imageFailed') : tr('onAirHint'),
    });
    refreshOnAir();
  }

  /** «Metti in onda»: a Document the Players can't all see asks first (P-09). */
  function askPut(d, go) {
    if (d.visibility === 'room') return putOnAir(d, go);
    confirmDialog({
      title: tr('confirmTitle', d.name),
      text: tr('hiddenFromPlayers'),
      action: tr('put'),
      onConfirm: () => putOnAir(d, go),
    });
  }

  // A new roll takes the card off by itself: look again every few seconds while the page is open.
  const poll = setInterval(() => {
    if (!document.body.contains(layout)) clearInterval(poll);
    else if (!document.hidden) refreshOnAir();
  }, 5000);

  let docs = [];
  let total = 0;
  let selected = -1;
  let press = null;
  let round = 0;
  let tagId = '';
  let allCount = null;
  const counts = new Map();

  /** The chosen Document: inside its row on a phone, in the side column on a wide screen. */
  function drawPreview() {
    const d = docs[selected];
    if (!d) {
      previewCard.hidden = true;
      press = null;
      return;
    }
    previewCard.hidden = false;
    const parts = [];
    if (wide.matches) {
      parts.push(el('h3', '', d.name));
      if (d.subtitle) parts.push(el('p', 'note', d.subtitle));
    }
    if (d.images.length) parts.push(thumb(d, 'ex-photo'));
    if (d.visibility !== 'room') parts.push(el('p', 'note warn', tr('hiddenFromPlayers')));
    if (d.description) parts.push(el('p', 'ex-description', d.description));
    if (d.playedBy) parts.push(el('p', 'note', `${tr('playedBy')} ${d.playedBy}`));
    // The Document already on air offers no «Metti in onda», as the layout on air on In onda.
    if (UI.sameDocument(onAirNow, d)) {
      parts.push(el('p', 'note', tr('alreadyOn')));
      press = null;
    } else {
      const go = button(tr('put'), () => askPut(d, go), 'primary wide');
      parts.push(go);
      press = () => go.click();
    }
    if (wide.matches) parts.push(el('p', 'note ex-keys', tr('keys')));
    // The focus on «Metti in onda» goes back to the row when the button goes.
    const hadFocus = previewCard.contains(document.activeElement);
    previewCard.replaceChildren(...parts);
    const home = wide.matches ? side : list.children[selected];
    if (previewCard.parentNode !== home) home.append(previewCard);
    if (hadFocus && !previewCard.contains(document.activeElement)) {
      (
        previewCard.querySelector('button') ?? list.children[selected]?.querySelector('.ex-row')
      )?.focus();
    }
  }

  function select(i, scroll = true) {
    if (!docs.length) {
      selected = -1;
      drawPreview();
      return;
    }
    selected = Math.max(0, Math.min(docs.length - 1, i));
    [...list.children].forEach((item, n) => {
      item.classList.toggle('selected', n === selected);
      item.querySelector('.ex-row').setAttribute('aria-pressed', String(n === selected));
    });
    drawPreview();
    const item = list.children[selected];
    if (scroll && item?.scrollIntoView) item.scrollIntoView({ block: 'nearest' });
  }
  wide.addEventListener('change', drawPreview);

  /** One Document of the list: a button that chooses it, with its Tags. */
  function documentItem(d, index) {
    const item = el('div', 'ex-item');
    const row = button('', () => select(index, false), 'ex-row');
    row.setAttribute('aria-pressed', 'false');
    const text = el('span', 'ex-text');
    text.append(el('strong', 'ex-name', d.name));
    if (d.subtitle) text.append(el('span', 'ex-sub', d.subtitle));
    const tags = el('span', 'ex-tags');
    const live = el('span', 'tag live', tr('onAir'));
    live.hidden = !UI.sameDocument(onAirNow, d);
    tags.append(live);
    for (const t of mainTags(d)) tags.append(el('span', 'tag', t.name));
    if (d.visibility !== 'room') tags.append(el('span', 'tag todo', tr(`vis.${d.visibility}`)));
    text.append(tags);
    row.append(thumb(d, 'ex-thumb'), text);
    row.addEventListener('dblclick', () => press?.());
    item.append(row);
    return item;
  }

  /** Documents from the start, or the next page; a newer search drops older answers. */
  async function fetchPage(more) {
    const mine = ++round;
    if (!more) {
      docs = [];
      selected = -1;
      previewCard.remove();
      list.replaceChildren();
    }
    status.textContent = tr('loading');
    moreButton.hidden = true;
    const query = new URLSearchParams({ limit: '24', offset: String(docs.length) });
    if (search.value.trim()) query.set('q', search.value.trim());
    if (tagId) query.set('tag', tagId);
    const result = await api('GET', `/api/exlibris/rooms/${roomSelect.value}/documents?${query}`);
    if (mine !== round) return;
    if (!result.ok) {
      status.textContent = '';
      if (!result.gone) {
        toast(result.message, { error: true, retry: () => fetchPage(more) });
      }
      return;
    }
    for (const d of result.data.items) {
      list.append(documentItem(d, docs.length));
      docs.push(d);
    }
    total = result.data.total;
    if (!search.value.trim() && !tagId) {
      allCount = total;
      const all = chips.firstChild?.querySelector('.ex-count');
      if (all) all.textContent = String(total);
    }
    status.textContent = docs.length ? tr('count', docs.length, total) : tr('none');
    moreButton.textContent = tr('more', Math.min(24, total - docs.length));
    moreButton.hidden = docs.length >= total || !result.data.items.length;
    if (selected < 0) select(0, false);
  }

  function setTag(id) {
    tagId = id;
    for (const chip of chips.querySelectorAll('.chip'))
      chip.setAttribute('aria-pressed', String(chip.dataset.tag === id));
    otherTags.value = [...otherTags.options].some((o) => o.value === id) ? id : '';
    fetchPage(false);
  }

  /** Chips for the main Tags (with how many Documents each has), the rest in a menu. */
  function buildFilters(tags) {
    chips.replaceChildren();
    otherTags.replaceChildren(new Option(tr('otherTags'), ''));
    const main = tags.filter((t) => t.main).slice(0, 8);
    const shownTags = main.length ? main : tags.slice(0, 6);
    const chip = (id, label, count) => {
      const b = button('', () => setTag(id), 'chip');
      b.dataset.tag = id;
      b.setAttribute('aria-pressed', String(id === tagId));
      b.append(el('span', '', label), el('span', 'ex-count quiet small', count ?? ''));
      return b;
    };
    chips.append(chip('', tr('all'), allCount));
    const room = roomSelect.value;
    for (const t of shownTags) {
      const known = counts.get(`${room}:${t.id}`);
      const b = chip(t.id, t.name, known);
      chips.append(b);
      if (known === undefined) {
        // One small request per Tag: only the total is needed.
        api('GET', `/api/exlibris/rooms/${room}/documents?tag=${t.id}&limit=1`).then((r) => {
          if (!r.ok) return;
          counts.set(`${room}:${t.id}`, r.data.total);
          if (room === roomSelect.value)
            b.querySelector('.ex-count').textContent = String(r.data.total);
        });
      }
    }
    for (const t of tags.filter((x) => !shownTags.includes(x))) {
      otherTags.append(new Option(t.category ? `${t.category}: ${t.name}` : t.name, t.id));
    }
    if (otherTags.options.length > 1) chips.append(otherTags);
  }

  async function reloadRoom() {
    // Remember the Room for this Chronicle, then fill the filters of the new Room.
    data.last[chronicle] = roomSelect.value;
    api('POST', '/api/exlibris/room', { chronicle, room_id: roomSelect.value });
    tagId = '';
    allCount = null;
    search.value = '';
    buildFilters([]);
    fetchPage(false);
    const tags = await api('GET', `/api/exlibris/rooms/${roomSelect.value}/tags`);
    buildFilters(tags.data?.tags ?? []);
  }

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => fetchPage(false), 300);
  });
  // Type, arrows to choose, Enter to put on air, Esc to clear: no mouse needed during the game.
  search.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') select(selected + 1);
    else if (event.key === 'ArrowUp') select(selected - 1);
    else if (event.key === 'Enter') press?.();
    else if (event.key === 'Escape' && search.value) {
      search.value = '';
      fetchPage(false);
    } else return;
    event.preventDefault();
  });
  otherTags.addEventListener('change', () => setTag(otherTags.value));
  roomSelect.addEventListener('change', () => reloadRoom());
  pickRoom();
  drawOnAir();
  reloadRoom();
  refreshOnAir();
}

/** Tells the nav whether this is a Storyteller, the rule of the whole panel (AC20). */
function rememberStoryteller(yes) {
  try {
    window.localStorage.setItem('elder.storyteller', yes ? '1' : '');
  } catch {
    // No storage: the nav keeps its default.
  }
  window.ELDER_NAV?.refresh();
}

async function show() {
  const root = document.getElementById('exlibris');
  root.replaceChildren(el('h2', '', tr('title')));
  root.classList.remove('ex-linked');
  const response = await fetch('/api/exlibris', { credentials: 'same-origin' });
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (response.status === 403) {
    rememberStoryteller(false);
    document.getElementById('back-scene').hidden = true;
    root.append(el('p', 'empty', tr('only')));
    return;
  }
  rememberStoryteller(true);
  const link = await response.json();
  if (link.state !== 'ok') {
    keyForm(root, link.state === 'invalid');
    return;
  }
  // Linked: one line with the account, then the Documents.
  const when = new Date(link.linkedAt).toLocaleDateString(lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const who = el('p', 'note ex-who');
  who.append(`${tr('linkedAs')} `, el('strong', '', link.name), ` ${tr('since')} ${when}`);
  const out = button(
    tr('unlink'),
    () =>
      confirmDialog({
        title: tr('unlinkTitle'),
        text: tr('unlinkText'),
        action: tr('unlink'),
        danger: true,
        onConfirm: async () => {
          const result = await api('DELETE', '/api/exlibris/key');
          if (result.ok) {
            await show();
            toast(tr('unlinked'));
          } else if (!result.gone) toast(result.message, { error: true });
        },
      }),
    'ghost',
  );
  out.setAttribute('aria-haspopup', 'dialog');
  const account = el('div', 'ex-account');
  account.append(who, out);
  root.classList.add('ex-linked');
  browse(root, account);
}

async function start() {
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = tr(node.dataset.t);
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (!response.ok) {
    location.href = '/';
    return;
  }
  me = await response.json();
  document.getElementById('user').textContent = me.user.name;
  document.getElementById('logout').addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST', headers: { 'X-CSRF-Token': me.csrf } });
    location.href = '/';
  });
  await show();
}

start();
