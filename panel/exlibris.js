/* global window, document, fetch, location, navigator, Option, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval */
// The Storyteller's Ex Libris account: paste the key, link, unlink. The key goes to the bot
// once and is never shown again. Every text goes in with textContent.

const TEXT = {
  it: {
    title: 'Ex Libris',
    intro:
      'Collega il tuo account Ex Libris per mostrare in onda le card dei Documenti delle tue Room. La chiave si crea nella pagina Account di Ex Libris, si vede una sola volta e si può revocare. Il bot la legge come te: in ogni Room vede quello che vedi tu.',
    only: 'Questa pagina è per i Narratori: crea prima una Cronaca.',
    linked: 'Collegato come',
    since: 'dal',
    invalid:
      'Ex Libris non accetta più la chiave (revocata o sbagliata). Incollane una nuova per ricollegare.',
    keyLabel: 'Chiave Ex Libris',
    link: 'Collega',
    unlink: 'Scollega',
    confirm: 'Sicuro?',
    keyNote: 'La chiave non viene mostrata di nuovo e non passa mai da Discord.',
    done: 'Account collegato.',
    unlinked: 'Account scollegato: il bot ha dimenticato la chiave.',
    'error.bad key': 'Questa non sembra una chiave Ex Libris (inizia con exl_).',
    'error.invalid key':
      'Ex Libris non riconosce questa chiave: controlla di averla copiata tutta.',
    'error.rate limited': 'Ex Libris chiede di aspettare un po’: riprova tra poco.',
    'error.unavailable': 'Ex Libris non risponde. Riprova più tardi.',
    'error.too many requests': 'Troppi tentativi: aspetta un minuto.',
    error: 'Non è riuscito. Riprova.',
    rooms: 'Room',
    chronicle: 'Cronaca',
    search: 'Cerca per nome o sottotitolo…',
    all: 'Tutti',
    otherTags: 'Altri Tag',
    pick: 'Scegli un Documento per vedere l’anteprima.',
    keys: '↑ ↓ scegli · Invio mostra in onda · Esc svuota la ricerca',
    hiddenFromPlayers:
      'I Player non vedono questo Documento: in onda lo vedrebbe il pubblico di Discord.',
    more: 'Carica altri',
    count: (n, total) => `${n} di ${total} Documenti`,
    none: 'Nessun Documento.',
    noRooms: 'Non sei in nessuna Room.',
    loading: 'Carico…',
    playedBy: 'Giocato da',
    'vis.master': 'Solo Master',
    'vis.private': 'Privato',
    'vis.selective': 'Selettivo',
    reconnect: 'Ex Libris non accetta più la chiave: incollane una nuova qui sotto.',
    notLinked: 'Prima collega il tuo account Ex Libris.',
    show: 'Mostra in onda',
    hide: 'Togli',
    onAir: 'In onda',
    onAirNone: 'Niente in onda: la scena mostra l’ultimo tiro.',
    offAir: 'Niente in onda',
    settings: 'Account, Cronaca e Room',
    onAirHint: 'Un nuovo tiro toglie la card.',
    confirmShow: 'Non visibile ai Player: mostrare?',
    shown: 'In onda.',
    hidden: 'Tolto dall’onda.',
    imageFailed: 'In onda, ma senza immagine: Ex Libris non l’ha data in tempo.',
    'error.not found': 'Non trovato: la Room o il Documento non sono più visibili per te.',
  },
  en: {
    title: 'Ex Libris',
    intro:
      'Link your Ex Libris account to put the cards of your Rooms’ Documents on air. Make the key on the Account page of Ex Libris: it is shown once and can be revoked. The bot reads as you do: in each Room it sees what you see.',
    only: 'This page is for Storytellers: make a Chronicle first.',
    linked: 'Linked as',
    since: 'since',
    invalid:
      'Ex Libris no longer accepts the key (revoked or wrong). Paste a new one to link again.',
    keyLabel: 'Ex Libris key',
    link: 'Link',
    unlink: 'Unlink',
    confirm: 'Sure?',
    keyNote: 'The key is never shown again and never goes through Discord.',
    done: 'Account linked.',
    unlinked: 'Account unlinked: the bot forgot the key.',
    'error.bad key': 'That doesn’t look like an Ex Libris key (it starts with exl_).',
    'error.invalid key': 'Ex Libris doesn’t recognise this key: check you copied all of it.',
    'error.rate limited': 'Ex Libris asks to wait a little: try again shortly.',
    'error.unavailable': 'Ex Libris isn’t answering. Try again later.',
    'error.too many requests': 'Too many attempts: wait a minute.',
    error: 'That didn’t work. Try again.',
    rooms: 'Room',
    chronicle: 'Chronicle',
    search: 'Search by name or subtitle…',
    all: 'All',
    otherTags: 'Other Tags',
    pick: 'Pick a Document to see its preview.',
    keys: '↑ ↓ choose · Enter show on air · Esc clear the search',
    hiddenFromPlayers: 'Players can’t see this Document: on air, the Discord audience would.',
    more: 'Load more',
    count: (n, total) => `${n} of ${total} Documents`,
    none: 'No Documents.',
    noRooms: 'You are not in any Room.',
    loading: 'Loading…',
    playedBy: 'Played by',
    'vis.master': 'Master only',
    'vis.private': 'Private',
    'vis.selective': 'Selective',
    reconnect: 'Ex Libris no longer accepts the key: paste a new one below.',
    notLinked: 'Link your Ex Libris account first.',
    show: 'Show on air',
    hide: 'Remove',
    onAir: 'On air',
    onAirNone: 'Nothing on air: the scene shows the last roll.',
    offAir: 'Nothing on air',
    settings: 'Account, Chronicle and Room',
    onAirHint: 'A new roll takes the card off.',
    confirmShow: 'Not visible to Players: show it?',
    shown: 'On air.',
    hidden: 'Taken off air.',
    imageFailed: 'On air, but without its image: Ex Libris did not deliver it in time.',
    'error.not found': 'Not found: the Room or Document is no longer visible to you.',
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

let me;

function notify(text) {
  const box = document.getElementById('notice');
  box.textContent = text;
  box.hidden = false;
}

async function send(method, body) {
  const response = await fetch('/api/exlibris/key', {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401) {
    location.href = '/';
    return undefined;
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    notify(
      tr(`error.${data.error}`) === `error.${data.error}` ? tr('error') : tr(`error.${data.error}`),
    );
    return undefined;
  }
  return response.status === 204 ? {} : response.json();
}

function keyForm(root) {
  const input = el('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 80;
  input.setAttribute('aria-label', tr('keyLabel'));
  input.placeholder = 'exl_…';
  const go = el('button', 'primary', tr('link'));
  go.type = 'button';
  go.addEventListener('click', async () => {
    const key = input.value.trim();
    if (!key) return;
    go.disabled = true;
    const result = await send('PUT', { key });
    go.disabled = false;
    if (!result) return;
    input.value = '';
    await show(tr('done'));
  });
  root.append(el('label', '', tr('keyLabel')), input, go, el('p', 'note', tr('keyNote')));
}

/** Asks the bot for Ex Libris data; null (with a message) when it can't be had. */
async function load(url) {
  const response = await fetch(url, { credentials: 'same-origin' });
  if (response.status === 401) {
    location.href = '/';
    return null;
  }
  if (response.status === 409) {
    // The key was refused or is gone: draw the page again, which offers to link.
    await show();
    return null;
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const key = `error.${data.error}`;
    notify(tr(key) === key ? tr('error') : tr(key));
    return null;
  }
  return response.json();
}

/** A Document's favourite image as a small square, or its initial when it has none. */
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

/** The Tags the Document's list row shows on the right: the main ones, in capitals. */
function mainTags(d) {
  const main = d.tags.filter((t) => t.main);
  return (main.length ? main : d.tags.slice(0, 1)).slice(0, 2);
}

/** One line of the list: thumbnail, name over subtitle, visibility badge and main Tags. */
function documentRow(d) {
  const row = el('button', 'ex-row');
  row.type = 'button';
  row.setAttribute('role', 'option');
  const text = el('span', 'ex-text', '');
  text.append(el('span', 'ex-name', d.name));
  if (d.subtitle) text.append(el('span', 'ex-sub', d.subtitle));
  const side = el('span', 'ex-side');
  if (d.visibility !== 'room') side.append(el('span', 'badge ex-vis', tr(`vis.${d.visibility}`)));
  for (const t of mainTags(d)) side.append(el('span', 'ex-chip', t.name));
  row.append(thumb(d, 'ex-thumb'), text, side);
  return row;
}

/** The preview of the chosen Document, with the button that puts it on air. */
function documentPreview(d, onShow) {
  const box = el('div', 'ex-preview-card');
  box.append(thumb(d, 'ex-photo'), el('h3', '', d.name));
  if (d.subtitle) box.append(el('p', 'note', d.subtitle));
  if (d.tags.length) {
    const tags = el('div', 'ex-tags');
    for (const t of d.tags) tags.append(el('span', 'ex-chip', t.name));
    box.append(tags);
  }
  if (d.visibility !== 'room') box.append(el('p', 'ex-warning', tr('hiddenFromPlayers')));
  if (d.description) box.append(el('p', 'ex-description', d.description));
  if (d.playedBy) box.append(el('p', 'note', `${tr('playedBy')} ${d.playedBy}`));
  // A Document the Players can't all see needs a second press: the Discord audience would see it.
  let armed = false;
  const go = el('button', 'primary', tr('show'));
  go.type = 'button';
  go.addEventListener('click', async () => {
    if (d.visibility !== 'room' && !armed) {
      armed = true;
      go.textContent = tr('confirmShow');
      return;
    }
    armed = false;
    go.textContent = tr('show');
    go.disabled = true;
    await onShow(d);
    go.disabled = false;
  });
  const actions = el('div', 'actions');
  actions.append(go);
  box.append(actions);
  return { box, press: () => go.click() };
}

/** Room, search and Tag filters over a list of the Room's Documents, with a preview. */
async function browse(root, account) {
  const box = el('div', 'ex-browse');
  root.append(box);
  // Unlink stays reachable even when there is nothing to browse; with Rooms it moves into the header.
  box.append(account);
  const data = await load('/api/exlibris/rooms');
  if (!data) return;
  if (!data.rooms.length) {
    box.append(el('p', 'empty', tr('noRooms')));
    return;
  }
  const chronicles = me.chronicles;
  let chronicle = (chronicles.find((c) => c.live) ?? chronicles[0]).slug;

  const field = (label, control) => {
    const wrap = el('label', 'ex-field');
    wrap.append(el('span', 'note', label), control);
    return wrap;
  };
  const roomSelect = el('select');
  for (const r of data.rooms) roomSelect.append(new Option(r.name, r.id));
  /** The Room last used for this Chronicle, or the first one. */
  const pickRoom = () => {
    const wanted = data.last[chronicle];
    roomSelect.value = data.rooms.some((r) => r.id === wanted) ? wanted : data.rooms[0].id;
  };
  const bar = el('div', 'ex-bar');
  if (chronicles.length > 1) {
    const chronicleSelect = el('select');
    for (const c of chronicles) chronicleSelect.append(new Option(c.name, c.slug));
    chronicleSelect.value = chronicle;
    chronicleSelect.addEventListener('change', () => {
      chronicle = chronicleSelect.value;
      pickRoom();
      showWhere();
      reloadRoom();
      refreshOnAir();
    });
    bar.append(field(tr('chronicle'), chronicleSelect));
  }
  bar.append(field(tr('rooms'), roomSelect));

  // A folding header: the on-air badge and the Room stay in view, the account and the Chronicle
  // and Room menus open on demand. Closed on a phone, open on a wide screen.
  const top = el('details', 'ex-top');
  top.open = window.matchMedia('(min-width: 761px)').matches;
  const summary = el('summary', 'ex-top-bar');
  summary.setAttribute('aria-label', tr('settings'));
  const onAirBox = el('span', 'ex-onair');
  const where = el('span', 'ex-where');
  summary.append(onAirBox, where, el('span', 'ex-chevron'));
  const topBody = el('div', 'ex-top-body');
  topBody.append(account, bar);
  top.append(summary, topBody);
  /** The Room (and Chronicle, when there are more) the list comes from, on the closed header. */
  function showWhere() {
    const room = data.rooms.find((r) => r.id === roomSelect.value)?.name ?? '';
    const c = chronicles.find((x) => x.slug === chronicle);
    where.textContent = chronicles.length > 1 && c ? `${c.name} · ${room}` : room;
  }

  const search = el('input', 'ex-search');
  search.type = 'search';
  search.maxLength = 100;
  search.autocomplete = 'off';
  search.placeholder = tr('search');
  search.setAttribute('aria-label', tr('search'));
  const pills = el('div', 'ex-pills');
  const otherTags = el('select', 'ex-other');
  otherTags.setAttribute('aria-label', tr('otherTags'));
  const filters = el('div', 'ex-filters');
  filters.append(pills);

  const list = el('div', 'ex-list');
  list.setAttribute('role', 'listbox');
  const status = el('p', 'note');
  const moreButton = el('button', '', tr('more'));
  moreButton.type = 'button';
  const previewBox = el('div', 'ex-preview');
  const picker = el('div', 'ex-picker');
  const listColumn = el('div', 'ex-list-column');
  listColumn.append(status, list, moreButton, el('p', 'note ex-keys', tr('keys')));
  picker.append(listColumn, previewBox);
  box.append(top, search, filters, picker);

  /** What is on air for the chosen Chronicle, and the button that takes it off. */
  async function refreshOnAir() {
    const result = await fetch('/api/exlibris/onair', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!result) return;
    const current = result.onAir[chronicle];
    onAirBox.replaceChildren();
    onAirBox.classList.toggle('live', Boolean(current));
    if (!current) {
      onAirBox.append(el('span', 'ex-dot'), el('span', 'ex-onair-text', tr('offAir')));
      onAirBox.title = tr('onAirNone');
      return;
    }
    const title = current.subtitle ? `${current.name} · ${current.subtitle}` : current.name;
    const out = el('button', 'small', tr('hide'));
    out.type = 'button';
    out.addEventListener('click', async (event) => {
      // The button sits on the header's bar: take the card off without opening the header.
      event.preventDefault();
      const response = await fetch(
        `/api/exlibris/show?chronicle=${encodeURIComponent(chronicle)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'X-CSRF-Token': me.csrf },
        },
      );
      if (response.ok) notify(tr('hidden'));
      refreshOnAir();
    });
    onAirBox.title = `${tr('onAir')}: ${title}. ${tr('onAirHint')}`;
    onAirBox.append(
      el('span', 'ex-dot'),
      el('span', 'ex-onair-label', tr('onAir')),
      el('strong', 'ex-onair-text', current.name),
      out,
    );
  }

  async function showOnAir(d) {
    const response = await fetch('/api/exlibris/show', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: JSON.stringify({ chronicle, room_id: roomSelect.value, document_id: d.id }),
    });
    if (response.status === 401) {
      location.href = '/';
      return;
    }
    if (response.status === 409) {
      await show();
      return;
    }
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const key = `error.${body.error}`;
      notify(tr(key) === key ? tr('error') : tr(key));
      return;
    }
    const body = await response.json();
    notify(body.imageFailed ? tr('imageFailed') : tr('shown'));
    refreshOnAir();
  }

  // A new roll takes the card off by itself: look again every few seconds while the page is open.
  const poll = setInterval(() => {
    if (!document.body.contains(box)) clearInterval(poll);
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

  function select(i, scroll = true) {
    if (!docs.length) {
      selected = -1;
      press = null;
      previewBox.replaceChildren(el('p', 'note', tr('pick')));
      return;
    }
    selected = Math.max(0, Math.min(docs.length - 1, i));
    [...list.children].forEach((row, n) => {
      row.classList.toggle('selected', n === selected);
      row.setAttribute('aria-selected', String(n === selected));
    });
    const preview = documentPreview(docs[selected], showOnAir);
    press = preview.press;
    previewBox.replaceChildren(preview.box);
    const row = list.children[selected];
    if (scroll && row?.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  }

  function addRows(items) {
    for (const d of items) {
      const index = docs.length;
      docs.push(d);
      const row = documentRow(d);
      row.addEventListener('click', () => select(index, false));
      row.addEventListener('dblclick', () => press?.());
      list.append(row);
    }
  }

  /** Documents from the start, or the next page; a newer search drops older answers. */
  async function fetchPage(more) {
    const mine = ++round;
    if (!more) {
      docs = [];
      list.replaceChildren();
    }
    status.textContent = tr('loading');
    moreButton.hidden = true;
    const query = new URLSearchParams({ limit: '24', offset: String(docs.length) });
    if (search.value.trim()) query.set('q', search.value.trim());
    if (tagId) query.set('tag', tagId);
    const result = await load(`/api/exlibris/rooms/${roomSelect.value}/documents?${query}`);
    if (mine !== round) return;
    if (!result) {
      status.textContent = '';
      return;
    }
    const first = docs.length === 0;
    addRows(result.items);
    total = result.total;
    if (!search.value.trim() && !tagId) {
      allCount = total;
      const all = pills.firstChild?.querySelector('.ex-count');
      if (all) all.textContent = String(total);
    }
    status.textContent = docs.length ? tr('count', docs.length, total) : tr('none');
    moreButton.hidden = docs.length >= total || !result.items.length;
    if (first) select(0, false);
    else if (selected < 0) select(0, false);
  }

  function setTag(id) {
    tagId = id;
    for (const pill of pills.querySelectorAll('.ex-pill'))
      pill.setAttribute('aria-pressed', String(pill.dataset.tag === id));
    otherTags.value = [...otherTags.options].some((o) => o.value === id) ? id : '';
    fetchPage(false);
  }

  /** Pills for the main Tags (with how many Documents each has), the rest in a menu. */
  function buildFilters(tags) {
    pills.replaceChildren();
    otherTags.replaceChildren(new Option(tr('otherTags'), ''));
    const main = tags.filter((t) => t.main).slice(0, 8);
    const shownTags = main.length ? main : tags.slice(0, 6);
    const pill = (id, label, count) => {
      const b = el('button', 'ex-pill');
      b.type = 'button';
      b.dataset.tag = id;
      b.setAttribute('aria-pressed', String(id === tagId));
      b.append(el('span', '', label), el('span', 'ex-count', count ?? ''));
      b.addEventListener('click', () => setTag(id));
      return b;
    };
    pills.append(pill('', tr('all'), allCount));
    const room = roomSelect.value;
    for (const t of shownTags) {
      const known = counts.get(`${room}:${t.id}`);
      const b = pill(t.id, t.name, known);
      pills.append(b);
      if (known === undefined) {
        // One small request per Tag: only the total is needed.
        load(`/api/exlibris/rooms/${room}/documents?tag=${t.id}&limit=1`).then((r) => {
          if (!r) return;
          counts.set(`${room}:${t.id}`, r.total);
          if (room === roomSelect.value) b.querySelector('.ex-count').textContent = String(r.total);
        });
      }
    }
    pills.append(otherTags);
    for (const t of tags.filter((x) => !shownTags.includes(x))) {
      otherTags.append(new Option(t.category ? `${t.category}: ${t.name}` : t.name, t.id));
    }
    otherTags.hidden = otherTags.options.length <= 1;
  }

  async function reloadRoom() {
    // Remember the Room for this Chronicle, then fill the filters of the new Room.
    data.last[chronicle] = roomSelect.value;
    fetch('/api/exlibris/room', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: JSON.stringify({ chronicle, room_id: roomSelect.value }),
    }).catch(() => {});
    tagId = '';
    allCount = null;
    search.value = '';
    buildFilters([]);
    fetchPage(false);
    const tags = await load(`/api/exlibris/rooms/${roomSelect.value}/tags`);
    buildFilters(tags?.tags ?? []);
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
  roomSelect.addEventListener('change', () => {
    showWhere();
    reloadRoom();
  });
  moreButton.addEventListener('click', () => fetchPage(true));
  pickRoom();
  showWhere();
  reloadRoom();
  refreshOnAir();
}

async function show(message) {
  const root = document.getElementById('exlibris');
  const head = el('div', 'ex-head');
  head.append(el('h2', '', tr('title')));
  root.replaceChildren(head);
  root.classList.remove('ex-linked');
  document.getElementById('notice').hidden = true;
  if (message) notify(message);
  const response = await fetch('/api/exlibris', { credentials: 'same-origin' });
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (response.status === 403) {
    root.append(el('p', 'empty', tr('only')));
    return;
  }
  const link = await response.json();
  if (link.state === 'ok') {
    // Linked: one short line beside the title, so the Documents start near the top.
    const when = new Date(link.linkedAt).toLocaleDateString(lang);
    const who = el('span', 'note ex-who', `${tr('linked')} ${link.name}`);
    who.title = `${tr('linked')} ${link.name} ${tr('since')} ${when}.`;
    let armed = false;
    const out = el('button', 'small', tr('unlink'));
    out.type = 'button';
    out.addEventListener('click', async () => {
      if (!armed) {
        armed = true;
        out.textContent = tr('confirm');
        return;
      }
      if (await send('DELETE')) await show(tr('unlinked'));
    });
    const account = el('div', 'ex-account');
    account.append(who, out);
    root.classList.add('ex-linked');
    browse(root, account);
    return;
  }
  // Not linked yet: the explanation is needed only here.
  root.append(el('p', 'note', tr('intro')));
  if (link.state === 'invalid') root.append(el('p', 'notice', tr('reconnect')));
  keyForm(root);
}

async function start() {
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (!response.ok) {
    location.href = '/';
    return;
  }
  me = await response.json();
  document.getElementById('user').textContent = me.user.name;
  await show();
}

start();
