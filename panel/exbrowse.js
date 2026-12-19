/* global window, document, fetch, location, Option, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval */
// The Ex Libris Document browser (issue #168): Chronicle and Room, search, Tag chips, the list and
// the chosen Document with «Metti in onda». One code for the two places that show it: the Ex
// Libris page (panel/exlibris.js) and, on a computer, Scena OBS → In onda (panel/inonda.js), so
// the two never drift apart. A classic script with no import or export, like ui.js: each page
// loads it before its own scripts and finds it on window.ELDER_EXL. It declares nothing at the
// top, so it shares the home's one global scope safely. The key never passes here: the bot asks
// Ex Libris with it (P-08). Every text goes in with textContent.

(() => {
  /** The browser's words, Italian and English (context/i18n-glossary.md). */
  const WORDS = {
    it: {
      retry: 'Riprova',
      close: 'Chiudi',
      cancel: 'Annulla',
      'error.rate limited': 'Ex Libris chiede di aspettare un po’: riprova tra poco.',
      'error.unavailable': 'Ex Libris non risponde. Riprova tra poco.',
      'error.too many requests': 'Troppi tentativi: aspetta un minuto.',
      'error.not found': 'Non trovato: la Stanza o il Documento non sono più visibili per te.',
      'error.offline': 'Il bot non risponde. Riprova tra poco.',
      error: 'Non è riuscito. Riprova.',
      openSite: 'Apri Ex Libris',
      onAir: 'In onda',
      onAirNone: 'Niente in onda: la scena mostra l’ultimo tiro.',
      onAirHint: 'Un nuovo tiro toglie la card.',
      takeOff: 'Togli dall’onda',
      documents: 'Documenti',
      chronicle: 'Cronaca',
      room: 'Stanza',
      search: 'Cerca per nome o sottotitolo',
      searchShort: 'Cerca un Documento',
      all: 'Tutti',
      otherTags: 'Altre etichette',
      count: (n, total) => `${n} di ${total} Documenti`,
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
      alreadyOnShort: 'È già in onda.',
      putting: 'Metto in onda…',
      confirmTitle: (name) => `Mettere in onda «${name}»?`,
      keys: 'Con la tastiera: ↑ ↓ per scegliere, Invio per mettere in onda, Esc per svuotare la ricerca.',
      keysShort: '↑ ↓ scegli · Invio mette in onda · Esc svuota',
      shown: (name) => `In onda: ${name}`,
      imageFailed: 'In onda senza immagine: Ex Libris non l’ha data in tempo.',
      notShown: 'Non è andato in onda',
      hidden: (name) => `«${name}» tolto dall’onda`,
      noRooms: 'Non sei in nessuna Stanza di Ex Libris.',
      noRoomsHint: 'Entra in una Stanza su Ex Libris, poi torna qui.',
      emptyRoom: 'Nessun Documento in questa Stanza.',
      emptyRoomHint: 'Scegli un’altra Stanza, o aggiungili su Ex Libris.',
      noMatch: (q) => `Nessun Documento per «${q}» in questa Stanza.`,
      noMatchTag: 'Nessun Documento con questa etichetta in questa Stanza.',
      noMatchHint: 'Prova con un’altra parola, un’altra etichetta o un’altra Stanza.',
      clearSearch: 'Svuota la ricerca',
      down: 'Ex Libris non risponde.',
      downHint: 'I Documenti non arrivano. Quello in onda resta e lo puoi togliere.',
    },
    en: {
      retry: 'Try again',
      close: 'Close',
      cancel: 'Cancel',
      'error.rate limited': 'Ex Libris asks to wait a little: try again shortly.',
      'error.unavailable': 'Ex Libris isn’t answering. Try again shortly.',
      'error.too many requests': 'Too many attempts: wait a minute.',
      'error.not found': 'Not found: the Room or Document is no longer visible to you.',
      'error.offline': 'The bot isn’t answering. Try again shortly.',
      error: 'That didn’t work. Try again.',
      openSite: 'Open Ex Libris',
      onAir: 'On air',
      onAirNone: 'Nothing on air: the scene shows the last roll.',
      onAirHint: 'A new roll takes the card off.',
      takeOff: 'Take off air',
      documents: 'Documents',
      chronicle: 'Chronicle',
      room: 'Room',
      search: 'Search by name or subtitle',
      searchShort: 'Search a Document',
      all: 'All',
      otherTags: 'Other Tags',
      count: (n, total) => `${n} of ${total} Documents`,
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
      alreadyOnShort: 'Already on air.',
      putting: 'Putting on air…',
      confirmTitle: (name) => `Put «${name}» on air?`,
      keys: 'With the keyboard: ↑ ↓ to choose, Enter to put on air, Esc to clear the search.',
      keysShort: '↑ ↓ choose · Enter puts on air · Esc clears',
      shown: (name) => `On air: ${name}`,
      imageFailed: 'On air without its image: Ex Libris did not deliver it in time.',
      notShown: 'It did not go on air',
      hidden: (name) => `«${name}» taken off air`,
      noRooms: 'You are not in any Ex Libris Room.',
      noRoomsHint: 'Join a Room on Ex Libris, then come back here.',
      emptyRoom: 'No Documents in this Room.',
      emptyRoomHint: 'Choose another Room, or add them on Ex Libris.',
      noMatch: (q) => `No Documents for «${q}» in this Room.`,
      noMatchTag: 'No Documents with this Tag in this Room.',
      noMatchHint: 'Try another word, another Tag or another Room.',
      clearSearch: 'Clear the search',
      down: 'Ex Libris isn’t answering.',
      downHint: 'The Documents don’t arrive. The one on air stays and you can take it off.',
    },
  };

  /** Ex Libris's own site, for the account page and the Rooms. */
  const SITE = 'https://exlibris.world';

  /** After this long without an answer the browser says Ex Libris isn't answering (#168). */
  const SLOW_MS = window.ELDER_UI?.FIRST_LOAD_MS ?? 15000;

  /** The words of a language, as a function: `w(key, ...args)`. */
  const words =
    (lang) =>
    (key, ...args) => {
      const v = WORDS[lang]?.[key] ?? WORDS.en[key] ?? key;
      return typeof v === 'function' ? v(...args) : v;
    };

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

  /** The panel's one toast (panel/toast.js): a success hides by itself, an error stays. */
  function toast(w, title, { detail, error = false, retry } = {}) {
    window.ELDER_TOAST.show(title, {
      detail,
      error,
      retry,
      words: { retry: w('retry'), close: w('close') },
    });
  }

  /**
   * The calls of the Ex Libris routes, with the CSRF token for a change (Invariant 4): each gives
   * `{ok, data}` or `{ok: false, code, message}`. A lost session goes back to the login; a key
   * the bot doesn't have, or Ex Libris no longer accepts (409), calls `onRefused`.
   */
  function client({ lang, csrf, onRefused }) {
    const w = words(lang);
    const errorWords = (code) => (WORDS.en[`error.${code}`] ? w(`error.${code}`) : w('error'));
    return async function api(method, url, body) {
      let response;
      try {
        response = await fetch(url, {
          method,
          credentials: 'same-origin',
          headers:
            method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch {
        return { ok: false, code: 'offline', message: w('error.offline') };
      }
      if (response.status === 401) {
        location.href = '/';
        return { ok: false, gone: true };
      }
      if (response.status === 409) {
        await onRefused();
        return { ok: false, gone: true };
      }
      const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
      if (!response.ok) return { ok: false, code: data.error, message: errorWords(data.error) };
      return { ok: true, data };
    };
  }

  /**
   * A confirmation as a sheet (a <dialog>: Esc closes it, the focus stays inside and goes back
   * to the opener): one sentence of consequence, «Annulla» first, the button says what it does.
   */
  function confirmDialog({ lang, title, text, action, danger = false, onConfirm }) {
    const w = words(lang);
    const opener = document.activeElement;
    const dialog = el('dialog', 'ex-confirm');
    dialog.setAttribute('aria-labelledby', 'ex-confirm-title');
    const heading = el('h3', '', title);
    heading.id = 'ex-confirm-title';
    const sentence = el('p', 'note warn', text);
    const cancel = button(w('cancel'), () => dialog.close(), 'ghost');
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
    dialog.append(el('div', 'grip'), heading, sentence, row);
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

  /** A Document's initial, for a Document with no image or one that doesn't load. */
  const initial = (name, className) =>
    el('span', `${className} ex-initial`, [...name.trim()][0] ?? '?');

  /** A Document's favourite image; its initial when it has none or the image doesn't load. */
  function thumb(d, className) {
    const favourite = d.images.find((i) => i.favorite) ?? d.images[0];
    if (!favourite) return initial(d.name, className);
    const img = el('img', className);
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => img.replaceWith(initial(d.name, className)), {
      once: true,
    });
    img.src = favourite.url;
    return img;
  }

  /** The Tags a list row shows: the main ones. */
  function mainTags(d) {
    const main = d.tags.filter((t) => t.main);
    return (main.length ? main : d.tags.slice(0, 1)).slice(0, 2);
  }

  /** A message in the list's place: what happened, what to do, and maybe one button. */
  function message(title, hint, action, error = false) {
    const box = el('div', `exl-msg${error ? ' error' : ''}`);
    box.append(el(error ? 'strong' : 'p', '', title));
    if (hint) box.append(el('p', 'note', hint));
    if (action) box.append(action);
    return box;
  }

  /** Five grey rows in the list's place while it loads, so the card doesn't jump. */
  function skeleton() {
    return Array.from({ length: 5 }, () => {
      const row = el('div', 'exl-skel');
      row.setAttribute('aria-hidden', 'true');
      const lines = el('span');
      lines.append(el('i'), el('i'));
      row.append(el('i'), lines);
      return row;
    });
  }

  /**
   * Draws the browser in `root`. `compact` is In onda's side column: one column, the chosen
   * Document opens in its row, the list scrolls inside the card, and the host draws what is on
   * air. Otherwise it is the Ex Libris page: its own «In onda» card, and above 760 px the list on
   * the left and the chosen Document in a column on the right. `onAirChanged` runs after a
   * Document goes on air or off. Gives `refreshOnAir()`, for the host to call when the scene
   * changed elsewhere (a roll takes the card off).
   */
  function browse(root, { lang, chronicles, api, compact = false, onAirChanged }) {
    const w = words(lang);
    const UI = window.ELDER_UI;
    const box = el('div', compact ? 'exl-browser' : 'ex-browser');
    root.append(box);

    let chronicle = (chronicles.find((c) => c.live) ?? chronicles[0])?.slug;
    let onAirNow = null;
    let refresh = async () => {};

    /** What happens while the Rooms load, and when they don't. */
    async function start() {
      const waiting = el('div', 'ex-list');
      waiting.append(...skeleton());
      box.replaceChildren(el('p', 'note', w('loading')), waiting);
      let late = false;
      const slow = setTimeout(() => {
        late = true;
        box.replaceChildren(down(start));
      }, SLOW_MS);
      const result = await api('GET', '/api/exlibris/rooms');
      clearTimeout(slow);
      if (result.gone) return;
      if (!result.ok) {
        box.replaceChildren(failed(result, start));
        return;
      }
      if (late && !box.querySelector('.exl-msg')) return;
      if (!result.data.rooms.length) {
        const site = el('a', 'button', `${w('openSite')} ↗`);
        site.href = SITE;
        site.target = '_blank';
        site.rel = 'noopener noreferrer';
        box.replaceChildren(message(w('noRooms'), w('noRoomsHint'), site));
        return;
      }
      box.replaceChildren();
      draw(result.data);
    }

    /** Ex Libris doesn't answer: say so, with «Riprova». */
    function down(again) {
      return message(w('down'), w('downHint'), button(w('retry'), again), true);
    }

    /** A refused call: «Ex Libris non risponde» for a time-out or a fall, else its own words. */
    function failed(result, again) {
      if (result.code === 'unavailable' || result.code === 'offline') return down(again);
      return message(result.message, null, button(w('retry'), again), true);
    }

    /** The browser itself, once the Rooms are known. */
    function draw(data) {
      const layout = el('div', compact ? 'exl-body' : 'ex-layout');
      const side = el('div', 'ex-side');
      const listCol = el('div', compact ? 'exl-col' : 'ex-list-col');
      if (compact) layout.append(listCol);
      else layout.append(side, listCol);
      box.append(layout);

      // What is on air for the chosen Chronicle, and the button that takes it off (the page).
      const onAirCard = el('section', 'scene-card ex-onair');
      if (!compact) side.append(onAirCard);

      const field = (label, control) => {
        const wrap = el('label', 'field');
        wrap.append(el('span', compact ? 'exl-label' : '', label), control);
        return wrap;
      };
      const roomSelect = el('select');
      roomSelect.dataset.focus = 'exl-room';
      for (const r of data.rooms) roomSelect.append(new Option(r.name, r.id));
      /** The Room last used for this Chronicle, or the first one. */
      const pickRoom = () => {
        const wanted = data.last[chronicle];
        roomSelect.value = data.rooms.some((r) => r.id === wanted) ? wanted : data.rooms[0].id;
      };
      const where = el('div', compact ? 'exl-find' : 'ex-where');
      if (chronicles.length > 1) {
        const chronicleSelect = el('select');
        chronicleSelect.dataset.focus = 'exl-chronicle';
        for (const c of chronicles) chronicleSelect.append(new Option(c.name, c.slug));
        chronicleSelect.value = chronicle;
        chronicleSelect.addEventListener('change', () => {
          chronicle = chronicleSelect.value;
          pickRoom();
          reloadRoom();
          refreshOnAir();
        });
        where.append(field(w('chronicle'), chronicleSelect));
        where.classList.add('three');
      }
      where.append(field(w('room'), roomSelect));

      const search = el('input', 'ex-search');
      search.type = 'search';
      search.maxLength = 100;
      search.autocomplete = 'off';
      search.placeholder = compact ? w('searchShort') : w('search');
      search.setAttribute('aria-label', compact ? w('searchShort') : w('search'));
      search.dataset.focus = 'exl-search';
      const chips = el('div', 'ex-chips');
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', w('otherTags'));
      const otherTags = el('select', 'ex-other');
      otherTags.setAttribute('aria-label', w('otherTags'));
      const status = el('p', compact ? 'note exl-status' : 'note');
      status.setAttribute('role', 'status');
      const notice = el('div', 'exl-notice');
      const list = el('div', 'ex-list');
      const moreButton = button('', () => fetchPage(true), 'wide');
      const previewCard = el('section', `scene-card ex-preview${compact ? ' exl-open' : ''}`);
      previewCard.hidden = true;
      if (compact) {
        // The list scrolls inside the card; «Carica altri» is the last thing in it.
        const scroll = el('div', 'exl-scroll');
        scroll.append(list, moreButton);
        where.append(search);
        listCol.append(where, chips, status, notice, scroll);
      } else {
        listCol.append(
          el('h3', 'ex-title', w('documents')),
          where,
          search,
          chips,
          status,
          notice,
          list,
          moreButton,
        );
      }

      const wide = window.matchMedia('(min-width: 761px)');
      /** The chosen Document opens inside its row: always on In onda, on a phone on the page. */
      const inRow = () => compact || !wide.matches;

      function drawOnAir() {
        const current = onAirNow;
        if (!compact) {
          const head = el('div', 'scene-card-head');
          head.append(el('h3', '', w('onAir')));
          if (current) head.append(el('span', 'tag live', w('onAir')));
          onAirCard.replaceChildren(head);
          if (!current) {
            onAirCard.append(el('p', 'note', w('onAirNone')));
          } else {
            const row = el('div', 'ex-onair-row');
            const text = el('div', 'ex-text');
            text.append(el('strong', '', current.name), el('span', 'note', w('onAirHint')));
            const off = button(w('takeOff'), async () => {
              off.setAttribute('aria-busy', 'true');
              const result = await api(
                'DELETE',
                `/api/exlibris/show?chronicle=${encodeURIComponent(chronicle)}`,
              );
              off.removeAttribute('aria-busy');
              if (result.ok) toast(w, w('hidden', current.name));
              else if (!result.gone) toast(w, result.message, { error: true });
              refreshOnAir();
            });
            row.append(initial(current.name, 'ex-thumb'), text, off);
            onAirCard.append(row);
          }
        }
        // The row of the Document on air gets the green tag.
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
        if (!same || (!compact && !onAirCard.childElementCount)) drawOnAir();
      }
      refresh = refreshOnAir;

      async function putOnAir(d, go) {
        if (go.getAttribute('aria-busy') === 'true') return;
        go.setAttribute('aria-busy', 'true');
        go.textContent = w('putting');
        const result = await api('POST', '/api/exlibris/show', {
          chronicle,
          room_id: roomSelect.value,
          document_id: d.id,
        });
        go.removeAttribute('aria-busy');
        go.textContent = w('put');
        if (!result.ok) {
          if (!result.gone) {
            toast(w, w('notShown'), {
              detail: result.message,
              error: true,
              retry: () => putOnAir(d, go),
            });
          }
          return;
        }
        toast(w, w('shown', d.name), {
          detail: result.data.imageFailed ? w('imageFailed') : w('onAirHint'),
        });
        await refreshOnAir();
        onAirChanged?.();
      }

      /** «Metti in onda»: a Document the Players can't all see asks first (P-09). */
      function askPut(d, go) {
        if (d.visibility === 'room') return putOnAir(d, go);
        confirmDialog({
          lang,
          title: w('confirmTitle', d.name),
          text: w('hiddenFromPlayers'),
          action: w('put'),
          onConfirm: () => putOnAir(d, go),
        });
      }

      // The page: a new roll takes the card off by itself, so look again every few seconds. In
      // onda asks the scene already (scena.js) and calls refreshOnAir when it changed.
      if (!compact) {
        const poll = setInterval(() => {
          if (!document.body.contains(layout)) clearInterval(poll);
          else if (!document.hidden) refreshOnAir();
        }, 5000);
      }

      let docs = [];
      let total = 0;
      let selected = -1;
      let press = null;
      let round = 0;
      let tagId = '';
      let allCount = null;
      const counts = new Map();

      /** The chosen Document: inside its row, or in the side column on the page's wide layout. */
      function drawPreview() {
        const d = docs[selected];
        if (!d) {
          previewCard.hidden = true;
          press = null;
          return;
        }
        previewCard.hidden = false;
        const parts = [];
        if (!inRow()) {
          parts.push(el('h3', '', d.name));
          if (d.subtitle) parts.push(el('p', 'note', d.subtitle));
        }
        if (d.images.length) parts.push(thumb(d, 'ex-photo'));
        if (d.visibility !== 'room') parts.push(el('p', 'note warn', w('hiddenFromPlayers')));
        if (d.description) parts.push(el('p', 'ex-description', d.description));
        if (d.playedBy) parts.push(el('p', 'note', `${w('playedBy')} ${d.playedBy}`));
        // The Document already on air offers no «Metti in onda», as the layout on air on In onda.
        if (UI.sameDocument(onAirNow, d)) {
          if (compact) {
            const already = el('p', 'note exl-already');
            already.append(el('span', 'tag live', w('onAir')), w('alreadyOnShort'));
            parts.push(already);
          } else parts.push(el('p', 'note', w('alreadyOn')));
          press = null;
        } else {
          const go = button(w('put'), () => askPut(d, go), 'primary wide');
          go.dataset.focus = 'exl-put';
          parts.push(go);
          press = () => go.click();
        }
        if (compact) parts.push(el('p', 'note ex-keys', w('keysShort')));
        else if (!inRow()) parts.push(el('p', 'note ex-keys', w('keys')));
        // The focus on «Metti in onda» goes back to the row when the button goes.
        const hadFocus = previewCard.contains(document.activeElement);
        previewCard.replaceChildren(...parts);
        const home = inRow() ? list.children[selected] : side;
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
          item.querySelector('.ex-row')?.setAttribute('aria-pressed', String(n === selected));
        });
        drawPreview();
        const item = list.children[selected];
        if (scroll && item?.scrollIntoView) item.scrollIntoView({ block: 'nearest' });
      }
      if (!compact) wide.addEventListener('change', drawPreview);

      /** One Document of the list: a button that chooses it, with its Tags. */
      function documentItem(d, index) {
        const item = el('div', 'ex-item');
        const row = button('', () => select(index, false), 'ex-row');
        row.setAttribute('aria-pressed', 'false');
        const text = el('span', 'ex-text');
        text.append(el('strong', 'ex-name', d.name));
        if (d.subtitle) text.append(el('span', 'ex-sub', d.subtitle));
        const tags = el('span', 'ex-tags');
        const live = el('span', 'tag live', w('onAir'));
        live.hidden = !UI.sameDocument(onAirNow, d);
        tags.append(live);
        for (const t of mainTags(d)) tags.append(el('span', 'tag', t.name));
        if (d.visibility !== 'room') tags.append(el('span', 'tag todo', w(`vis.${d.visibility}`)));
        text.append(tags);
        row.append(thumb(d, 'ex-thumb'), text);
        row.addEventListener('dblclick', () => press?.());
        item.append(row);
        return item;
      }

      /** Search and Tag back to none, and the list from the start. */
      function clearFilters() {
        search.value = '';
        setTag('');
        search.focus();
      }

      /** Says why the list is empty: an empty Room, or nothing for this search or Tag. */
      function drawEmpty() {
        const q = search.value.trim();
        if (!q && !tagId) {
          notice.replaceChildren(message(w('emptyRoom'), w('emptyRoomHint')));
          return;
        }
        notice.replaceChildren(
          message(
            q ? w('noMatch', q) : w('noMatchTag'),
            w('noMatchHint'),
            button(w('clearSearch'), clearFilters),
          ),
        );
      }

      /** Documents from the start, or the next page; a newer search drops older answers. */
      async function fetchPage(more) {
        const mine = ++round;
        notice.replaceChildren();
        if (!more) {
          docs = [];
          selected = -1;
          previewCard.remove();
          list.replaceChildren(...skeleton());
        }
        status.textContent = w('loading');
        moreButton.hidden = true;
        const query = new URLSearchParams({ limit: '24', offset: String(docs.length) });
        if (search.value.trim()) query.set('q', search.value.trim());
        if (tagId) query.set('tag', tagId);
        // Ex Libris slow: after SLOW_MS the browser says so, and still takes a late answer.
        const slow = setTimeout(() => {
          if (mine !== round) return;
          status.textContent = '';
          list.querySelectorAll('.exl-skel').forEach((n) => n.remove());
          notice.replaceChildren(down(() => fetchPage(more)));
        }, SLOW_MS);
        const result = await api(
          'GET',
          `/api/exlibris/rooms/${roomSelect.value}/documents?${query}`,
        );
        clearTimeout(slow);
        if (mine !== round) return;
        list.querySelectorAll('.exl-skel').forEach((n) => n.remove());
        if (!result.ok) {
          status.textContent = '';
          if (!result.gone) {
            notice.replaceChildren(failed(result, () => fetchPage(more)));
            if (more) moreButton.hidden = false;
          }
          return;
        }
        notice.replaceChildren();
        for (const d of result.data.items) {
          list.append(documentItem(d, docs.length));
          docs.push(d);
        }
        total = result.data.total;
        if (!search.value.trim() && !tagId) {
          allCount = total;
          const all = chips.firstChild?.querySelector('.ex-count');
          if (all) all.textContent = String(total);
          // An empty Room has nothing to filter.
          chips.hidden = total === 0;
        }
        status.textContent = docs.length ? w('count', docs.length, total) : '';
        if (!docs.length) drawEmpty();
        moreButton.textContent = w('more', Math.min(24, total - docs.length));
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
        otherTags.replaceChildren(new Option(w('otherTags'), ''));
        const main = tags.filter((t) => t.main).slice(0, 8);
        const shownTags = main.length ? main : tags.slice(0, 6);
        const chip = (id, label, count) => {
          const b = button('', () => setTag(id), 'chip');
          b.dataset.tag = id;
          b.setAttribute('aria-pressed', String(id === tagId));
          b.append(el('span', '', label), el('span', 'ex-count quiet small', count ?? ''));
          return b;
        };
        chips.append(chip('', w('all'), allCount));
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
        // Remember the Room for this Chronicle (the same on both pages), then fill the filters.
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
        else if (event.key === 'Escape' && (search.value || tagId)) {
          search.value = '';
          setTag('');
        } else return;
        event.preventDefault();
      });
      otherTags.addEventListener('change', () => setTag(otherTags.value));
      roomSelect.addEventListener('change', () => reloadRoom());
      pickRoom();
      if (!compact) drawOnAir();
      reloadRoom();
      refreshOnAir();
    }

    start();
    return { refreshOnAir: () => refresh() };
  }

  window.ELDER_EXL = { WORDS, words, client, confirmDialog, browse, SITE };
})();
