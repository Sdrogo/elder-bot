/* global document, fetch, location, navigator, Option, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval */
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
    search: 'Cerca per nome o sottotitolo',
    allTags: 'Tutti i Tag',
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
    search: 'Search by name or subtitle',
    allTags: 'All Tags',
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

function chips(tags) {
  const list = el('div', 'ex-tags');
  for (const t of tags) list.append(el('span', t.main ? 'ex-tag main' : 'ex-tag', t.name));
  return list;
}

/** One Document as a card: favourite image, name, subtitle, Tags, a short description. */
function documentCard(d, onShow) {
  const card = el('article', 'card ex-card');
  const favourite = d.images.find((i) => i.favorite) ?? d.images[0];
  if (favourite) {
    const img = el('img', 'ex-image');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.src = favourite.url;
    card.append(img);
  }
  const title = el('h3', '', d.name);
  if (d.visibility !== 'room') title.append(el('span', 'badge', tr(`vis.${d.visibility}`)));
  card.append(title);
  if (d.subtitle) card.append(el('div', 'meta', d.subtitle));
  if (d.tags.length) card.append(chips(d.tags));
  if (d.description) {
    const text = d.description.length > 160 ? `${d.description.slice(0, 160)}…` : d.description;
    card.append(el('p', 'ex-description', text));
  }
  if (d.playedBy) card.append(el('p', 'note', `${tr('playedBy')} ${d.playedBy}`));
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
  card.append(actions);
  return card;
}

/** Room, Tag and search choices over a grid of the Room's Documents. */
async function browse(root) {
  const box = el('div', 'ex-browse');
  root.append(box);
  const data = await load('/api/exlibris/rooms');
  if (!data) return;
  if (!data.rooms.length) {
    box.append(el('p', 'empty', tr('noRooms')));
    return;
  }
  const chronicles = me.chronicles;
  let chronicle = (chronicles.find((c) => c.live) ?? chronicles[0]).slug;

  const bar = el('div', 'ex-bar');
  const field = (label, control) => {
    const wrap = el('label', 'ex-field');
    wrap.append(el('span', 'note', label), control);
    return wrap;
  };
  const roomSelect = el('select');
  for (const r of data.rooms) roomSelect.append(new Option(r.name, r.id));
  const tagSelect = el('select');
  const search = el('input');
  search.type = 'search';
  search.maxLength = 100;
  search.placeholder = tr('search');
  search.setAttribute('aria-label', tr('search'));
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
    bar.append(field(tr('chronicle'), chronicleSelect));
  }
  /** The Room last used for this Chronicle, or the first one. */
  const pickRoom = () => {
    const wanted = data.last[chronicle];
    roomSelect.value = data.rooms.some((r) => r.id === wanted) ? wanted : data.rooms[0].id;
  };
  const onAirBox = el('div', 'ex-onair');
  const grid = el('div', 'cards ex-grid');
  const status = el('p', 'note');
  const moreButton = el('button', '', tr('more'));
  moreButton.type = 'button';
  bar.append(field(tr('rooms'), roomSelect), field('Tag', tagSelect), search);
  box.prepend(onAirBox);
  box.append(bar, status, grid, moreButton);

  /** What is on air for the chosen Chronicle, and the button that takes it off. */
  async function refreshOnAir() {
    const result = await fetch('/api/exlibris/onair', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!result) return;
    const current = result.onAir[chronicle];
    onAirBox.replaceChildren();
    if (!current) {
      onAirBox.append(el('p', 'note', tr('onAirNone')));
      return;
    }
    const title = current.subtitle ? `${current.name} · ${current.subtitle}` : current.name;
    const out = el('button', '', tr('hide'));
    out.type = 'button';
    out.addEventListener('click', async () => {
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
    onAirBox.append(
      el('strong', '', `${tr('onAir')}: ${title}`),
      el('span', 'note', ` ${tr('onAirHint')} `),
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
      const data = await response.json().catch(() => ({}));
      const key = `error.${data.error}`;
      notify(tr(key) === key ? tr('error') : tr(key));
      return;
    }
    const data = await response.json();
    notify(data.imageFailed ? tr('imageFailed') : tr('shown'));
    refreshOnAir();
  }

  // A new roll takes the card off by itself: look again every few seconds while the page is open.
  const poll = setInterval(() => {
    if (!document.body.contains(box)) clearInterval(poll);
    else if (!document.hidden) refreshOnAir();
  }, 5000);

  let shown = 0;
  let round = 0;

  /** Documents from the start, or the next page; a newer search drops older answers. */
  async function fetchPage(more) {
    const mine = ++round;
    if (!more) {
      shown = 0;
      grid.replaceChildren();
    }
    status.textContent = tr('loading');
    moreButton.hidden = true;
    const query = new URLSearchParams({ limit: '24', offset: String(shown) });
    if (search.value.trim()) query.set('q', search.value.trim());
    if (tagSelect.value) query.set('tag', tagSelect.value);
    const result = await load(`/api/exlibris/rooms/${roomSelect.value}/documents?${query}`);
    if (mine !== round) return;
    if (!result) {
      status.textContent = '';
      return;
    }
    for (const d of result.items) grid.append(documentCard(d, showOnAir));
    shown += result.items.length;
    status.textContent = shown ? tr('count', shown, result.total) : tr('none');
    moreButton.hidden = shown >= result.total || !result.items.length;
  }

  async function reloadRoom() {
    // Remember the Room for this Chronicle, then fill the Tags of the new Room.
    data.last[chronicle] = roomSelect.value;
    fetch('/api/exlibris/room', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: JSON.stringify({ chronicle, room_id: roomSelect.value }),
    }).catch(() => {});
    tagSelect.replaceChildren(new Option(tr('allTags'), ''));
    const tags = await load(`/api/exlibris/rooms/${roomSelect.value}/tags`);
    for (const t of tags?.tags ?? []) {
      tagSelect.append(new Option(t.category ? `${t.category}: ${t.name}` : t.name, t.id));
    }
    fetchPage(false);
  }

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => fetchPage(false), 300);
  });
  tagSelect.addEventListener('change', () => fetchPage(false));
  roomSelect.addEventListener('change', reloadRoom);
  moreButton.addEventListener('click', () => fetchPage(true));
  pickRoom();
  reloadRoom();
  refreshOnAir();
}

async function show(message) {
  const root = document.getElementById('exlibris');
  root.replaceChildren(el('h2', '', tr('title')), el('p', 'note', tr('intro')));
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
    const when = new Date(link.linkedAt).toLocaleDateString(lang);
    root.append(el('p', '', `${tr('linked')} ${link.name} ${tr('since')} ${when}.`));
    let armed = false;
    const out = el('button', '', tr('unlink'));
    out.type = 'button';
    out.addEventListener('click', async () => {
      if (!armed) {
        armed = true;
        out.textContent = tr('confirm');
        return;
      }
      if (await send('DELETE')) await show(tr('unlinked'));
    });
    root.append(out);
    browse(root);
    return;
  }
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
