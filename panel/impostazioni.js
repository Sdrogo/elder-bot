/* global document, window, fetch, location, navigator, URLSearchParams */
// Scena OBS, the tabs Impostazioni, Indirizzi and Musica: the scene's images and settings, the OBS
// and Stream Deck addresses, Spotify. A classic script; see text.js.

/** Sends an image for the scene (the background or a screen's own): the file goes as it is. */
async function sendImage(url, image) {
  if (image.size > 8 * 1024 * 1024) {
    return { ok: false, message: trf('stage.tooBigSize', { mb: Math.ceil(image.size / 1048576) }) };
  }
  try {
    const response = await fetch(url, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': image.type || 'application/octet-stream',
        'X-CSRF-Token': me.csrf,
      },
      body: image,
    });
    if (response.ok) return { ok: true };
    return { ok: false, message: tr(response.status === 415 ? 'stage.badImage' : 'error.change') };
  } catch {
    return { ok: false, message: tr('error.offline') };
  }
}

/** A hidden file input and the button that opens it; `onFile` gets the picked image. */
function imagePicker(label, accept, onFile, className = '') {
  const file = el('input');
  file.type = 'file';
  file.accept = accept;
  file.hidden = true;
  const open = button(label, () => file.click(), className);
  file.addEventListener('change', async () => {
    const image = file.files?.[0];
    file.value = '';
    if (image) await busy(open, tr('stage.uploading'), () => onFile(image));
  });
  return [open, file];
}

/**
 * The tab «Impostazioni» (scena-impostazioni; it was «Scena»): size and roll box save at once
 * with their status, the background with its picture, the Storyteller's webcam.
 */
function stageBox(pages) {
  const st = pages.stage;

  const status = saveStatus();
  const scene = sceneCard(tr('stage.title'), { status });
  const resolution = select(
    'resolution',
    [
      { id: '1080', name: '1920 × 1080 (1080p)' },
      { id: '1440', name: '2560 × 1440 (1440p)' },
    ],
    st.resolution,
  );
  resolution.addEventListener('change', async () => {
    const before = st.resolution;
    if (await saveSetting(status, '/api/stage', { resolution: resolution.value }, [resolution])) {
      st.resolution = resolution.value;
    } else resolution.value = before;
  });
  const rollBox = el('input');
  rollBox.type = 'checkbox';
  rollBox.checked = st.rollBox;
  rollBox.addEventListener('change', async () => {
    if (await saveSetting(status, '/api/stage', { rollBox: rollBox.checked }, [rollBox])) {
      st.rollBox = rollBox.checked;
    } else rollBox.checked = st.rollBox;
  });
  const check = el('label', 'check');
  check.append(rollBox, el('span', '', tr('stage.rollBox')));
  scene.append(
    field(tr('stage.resolution'), resolution),
    el('p', 'note', tr('stage.resolutionNote')),
    check,
  );

  // The background, with its picture: the file goes as it is, the server checks it is an image.
  const background = sceneCard(tr('stage.background'));
  const row = el('div', 'bg-row');
  const picture = el('div', 'bg-thumb');
  if (st.background) {
    const img = el('img');
    img.alt = tr('stage.background');
    img.src = `/overlay/background?v=${encodeURIComponent(pages.noCamsKey ?? '')}&t=${st.background}`;
    picture.append(img);
  } else picture.append(el('span', 'quiet small', tr('stage.noBackgroundShort')));
  const acts = el('div', 'bg-actions');
  acts.append(
    ...imagePicker(
      tr(st.background ? 'stage.change' : 'stage.upload'),
      pages.backgroundTypes.join(','),
      async (image) => {
        const result = await sendImage('/api/stage/background', image);
        if (!result.ok) {
          toast(tr('stage.notChanged'), { detail: result.message, error: true });
          return;
        }
        await loadPanel();
        toast(tr('stage.changed'));
      },
    ),
  );
  if (st.background) {
    const remove = button(
      tr('stage.removeBackground'),
      () =>
        confirmSheet({
          title: tr('stage.removeTitle'),
          text: tr('stage.removeText'),
          action: tr('stage.removeBackground'),
          opener: remove,
          onConfirm: () =>
            change('DELETE', '/api/stage/background', undefined, tr('stage.removed')),
        }),
      'ghost',
    );
    remove.setAttribute('aria-haspopup', 'dialog');
    acts.append(remove);
  }
  row.append(picture, acts);
  background.append(row, el('p', 'note', tr('stage.backgroundNote')));

  // The Storyteller's own webcam, in their frame.
  const cam = sceneCard(tr('cam.mine'));
  if (st.cam) {
    const open = el('a', 'button', tr('cam.openMine'));
    open.href = st.cam.push;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    const confirmCam = (action, title, text, done, method, opener) =>
      confirmSheet({
        title,
        text,
        action,
        opener,
        onConfirm: () => change(method, '/api/stage/cam', undefined, done),
      });
    const renew = button(tr('cam.renew'), () =>
      confirmCam(
        tr('cam.renew'),
        tr('cam.renewTitle'),
        tr('cam.renewText'),
        tr('cam.renewed'),
        'POST',
        renew,
      ),
    );
    const remove = button(
      tr('cam.remove'),
      () =>
        confirmCam(
          tr('cam.remove'),
          tr('cam.removeTitle'),
          tr('cam.removeText'),
          tr('cam.removed'),
          'DELETE',
          remove,
        ),
      'ghost',
    );
    for (const b of [renew, remove]) b.setAttribute('aria-haspopup', 'dialog');
    const actions = el('div', 'actions');
    actions.append(renew, remove);
    cam.append(open, copyField(tr('cam.myLink'), st.cam.push), actions);
  } else {
    const make = button(tr('cam.create'), () =>
      busy(make, tr('working'), () => change('POST', '/api/stage/cam', undefined, tr('cam.made'))),
    );
    cam.append(make);
  }
  cam.append(el('p', 'note', tr('cam.mineNote')));
  return { main: [scene, background], side: [cam] };
}

/** The Stream Deck key, shown once right after it is made (scena-chiave). */
let newDeckKey = null;

/** The Stream Deck group open in Indirizzi: one at a time, so the page stays short. */
let deckOpen = null;

/**
 * The tab «Indirizzi» (AC18, scena-indirizzi, scena-chiave, scena-indirizzi-obs): the Stream Deck
 * key, every Stream Deck address in groups, then the OBS addresses. The one place for them.
 */
function linksPane(pages) {
  const origin = location.origin;

  // 1. The key.
  const key = sceneCard(tr('key.title'), { className: 'deck-key' });
  const make = async () => {
    const result = await send('POST', '/api/overlay-key');
    if (!result.ok) {
      if (!result.gone) toast(result.message, { error: true });
      return;
    }
    // Copied at once when the browser lets it: the button already says «Copiato».
    const copied = await navigator.clipboard?.writeText(result.data.key).then(
      () => true,
      () => false,
    );
    newDeckKey = { key: result.data.key, copied: Boolean(copied) };
    await loadPanel();
  };
  if (newDeckKey) {
    key.append(
      copyField(tr('key.field'), newDeckKey.key, { copied: newDeckKey.copied }),
      el('p', 'note warn', tr('key.once')),
      el('p', 'note', tr('key.paste')),
    );
    const done = button(tr('key.done'), () => {
      newDeckKey = null;
      drawScene();
      document.querySelector('.deck-key button')?.focus();
    });
    key.append(done);
    newDeckKey.copied = false;
  } else if (me.overlayKey) {
    const since = new Date(me.overlayKey).toLocaleDateString(lang, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const renew = button(tr('key.renew'), () => busy(renew, tr('working'), () => make()));
    const revoke = button(
      tr('key.revokeOpen'),
      () =>
        confirmSheet({
          title: tr('key.revokeTitle'),
          text: tr('key.revokeText'),
          action: tr('key.revokeAction'),
          opener: revoke,
          onConfirm: () => {
            newDeckKey = null;
            return change('DELETE', '/api/overlay-key', undefined, tr('key.revoked'));
          },
        }),
      'danger',
    );
    revoke.setAttribute('aria-haspopup', 'dialog');
    const actions = el('div', 'actions');
    actions.append(renew, revoke);
    key.append(
      el('p', '', trf('key.since', { date: since })),
      el('p', 'note', tr('key.what')),
      actions,
      el('p', 'note', tr('key.renewNote')),
    );
  } else {
    const create = button(
      tr('key.create'),
      () => busy(create, tr('working'), () => make()),
      'primary',
    );
    key.append(el('p', 'note', tr('key.what')), create, el('p', 'note', tr('key.createNote')));
  }

  // 2. The Stream Deck's keys, by group.
  const deck = sceneCard(tr('deck.title'));
  deck.append(el('p', 'note', tr('deck.how')), el('p', 'note', tr('deck.ms')));
  const count = (n) => trf(n === 1 ? 'deck.one' : 'deck.many', { n });
  const group = (id, title, what, fields) => {
    const d = el('details', 'deck-group');
    d.name = 'deck';
    d.open = deckOpen === id;
    d.addEventListener('toggle', () => {
      if (d.open) {
        deckOpen = id;
        // One open at a time, also where <details name> is not known yet.
        for (const other of deck.querySelectorAll('details.deck-group[open]'))
          if (other !== d) other.open = false;
      } else if (deckOpen === id) deckOpen = null;
    });
    const summary = el('summary');
    const words = el('span', 'deck-sum');
    words.append(
      el('strong', '', title),
      el('span', 'quiet small', `${count(fields.length)}: ${what}`),
    );
    summary.append(words, icon('down', 'chev'));
    d.append(summary, ...fields);
    return d;
  };
  const layoutUrl = `${origin}/api/overlay/layout`;
  const hidden = pages.stage.hiddenPresets ?? [];
  const saved = pages.saved ?? [];
  const layoutKeys = [
    ...pages.layouts
      .filter((id) => !hidden.includes(id))
      .map((id) => copyField(tr(`layout.${id}`).split(':')[0], `${layoutUrl}?preset=${id}`)),
    ...saved.map((l) => copyField(l.name, `${layoutUrl}?name=${encodeURIComponent(l.name)}`)),
    ...(saved.length > 1
      ? [
          copyField(tr('deck.next'), `${layoutUrl}?step=1`),
          copyField(tr('deck.prev'), `${layoutUrl}?step=-1`),
        ]
      : []),
  ];
  const screenUrl = `${origin}/api/overlay/screen`;
  const F = pages.frames;
  const framesUrl = `${origin}/api/overlay/frames`;
  const themeRefs = F ? [...F.themes, ...F.saved.map((t) => `saved:${t.id}`)] : [];
  const themeName = (ref) =>
    F.presets[ref]
      ? tr(`frames.theme.${ref}`)
      : (F.saved.find((t) => `saved:${t.id}` === ref)?.name ?? '');
  const first = pages.characters[0];
  deck.append(
    group(
      'chronicle',
      tr('deck.chronicle'),
      tr('deck.chronicleWhat'),
      (pages.chronicles ?? []).map((c) =>
        copyField(c.name, `${origin}/api/overlay/live?cronaca=${encodeURIComponent(c.slug)}`),
      ),
    ),
    group('layouts', tr('deck.layouts'), tr('deck.layoutsWhat'), layoutKeys),
    group('screens', tr('deck.screens'), tr('deck.screensWhat'), [
      copyField(tr('deck.screenStarting'), `${screenUrl}?show=starting&min=10`),
      copyField(tr('deck.screenPause'), `${screenUrl}?show=pause&min=5`),
      copyField(tr('deck.screenPlus'), `${screenUrl}?add=5`),
      copyField(tr('deck.screenOff'), `${screenUrl}?show=off`),
    ]),
    ...(F
      ? [
          group('frames', tr('deck.frames'), tr('deck.framesWhat'), [
            ...themeRefs.map((r) =>
              copyField(
                themeName(r),
                `${framesUrl}?tema=${encodeURIComponent(F.presets[r] ? r : themeName(r))}`,
              ),
            ),
            copyField(tr('frames.deckNext'), `${framesUrl}?step=1`),
            copyField(tr('frames.deckPrev'), `${framesUrl}?step=-1`),
          ]),
        ]
      : []),
    group('end', tr('deck.end'), tr('deck.endWhat'), [
      copyField(tr('deck.sceneEnd'), `${origin}/api/overlay/scene-end`),
    ]),
    group('example', tr('deck.example'), trf('deck.exampleWhat', { name: first?.name ?? 'PG' }), [
      copyField(
        tr('overlay.example'),
        `${origin}/api/overlay/adjust?pg=${first?.id ?? 'pg'}&track=vitae&delta=-1`,
      ),
    ]),
  );

  // 3. The OBS addresses: the view key can only show the scene; the noCams key not even webcams.
  const obs = sceneCard(tr('overlay.title'));
  const base = `${origin}/overlay`;
  const v = `v=${encodeURIComponent(pages.viewKey)}`;
  const noCams = `v=${encodeURIComponent(pages.noCamsKey)}`;
  const size = pages.stage.resolution === '1440' ? '2560 × 1440' : '1920 × 1080';
  obs.append(
    el('p', 'note', trf('overlay.pages', { size })),
    copyField(tr('overlay.scene'), `${base}/scena?${v}`),
    el('p', 'note warn', tr('overlay.secret')),
    copyField(tr('overlay.storyteller'), `${base}/frame?pg=storyteller&${v}`),
    ...pages.characters.map((c) => copyField(c.name, `${base}/frame?pg=${c.id}&${v}`)),
    el('p', 'note', tr('overlay.noCams')),
    copyField(tr('overlay.roll'), `${base}/frame?pg=tiro&${noCams}`),
    copyField(tr('overlay.music'), `${base}/frame?pg=musica&${noCams}`),
  );
  const layout = window.ELDER?.sceneLayout;
  if (layout) {
    const names = [...pages.characters.map((c) => c.name), 'Storyteller'];
    const st = pages.stage;
    const width = st.resolution === '1440' ? 2560 : 1920;
    const slots = layout(names.length, { layout: st.layout, width, rollBox: st.rollBox });
    const details = el('details', 'deck-group');
    const list = el('ul');
    list.append(
      ...names.map((name, i) => {
        const r = slots[i];
        return el('li', '', `${name} · X ${r.x}, Y ${r.y} · ${r.w} × ${r.h}`);
      }),
    );
    const summary = el('summary');
    const words = el('span', 'deck-sum');
    words.append(
      el('strong', '', tr('overlay.slots')),
      el('span', 'quiet small', tr('overlay.slotsWhat')),
    );
    summary.append(words, icon('down', 'chev'));
    details.append(summary, el('p', 'note', tr('overlay.slotsNote')), list);
    obs.append(details);
  }
  const renew = button(
    tr('overlay.newPagesOpen'),
    () =>
      confirmSheet({
        title: tr('overlay.newPagesTitle'),
        text: tr('overlay.newPagesNote'),
        action: tr('overlay.newPages'),
        opener: renew,
        onConfirm: () =>
          change('POST', '/api/overlay-view-key', undefined, tr('overlay.newPagesDone')),
      }),
    'danger wide',
  );
  renew.setAttribute('aria-haspopup', 'dialog');
  obs.append(renew, el('p', 'note', tr('overlay.newPagesWhen')));
  return { main: [key, deck], side: [obs] };
}

/**
 * The tab «Musica»: the Storyteller's own Spotify app and how the box looks in the scene. The
 * look saves at once with its status beside the title (handoff point 8); the rest says how it
 * went in a toast.
 */
function musicPane() {
  const pane = el('div', 'scene-pane music-pane');
  const body = el('div', 'music-body');
  const intro = sceneCard(tr('music.title'));
  intro.append(el('p', 'note', tr('music.intro')));
  pane.append(intro, body);
  const call = async (method, data) => {
    const result = await send(method, '/api/spotify', data, { 'bad client id': 'music.badId' });
    if (!result.ok) {
      if (!result.gone) toast(result.message, { error: true });
      return null;
    }
    return result.data;
  };
  const draw = (st) => {
    const out = [];
    // 1. the app
    const app = sceneCard(tr('music.step1'));
    app.append(
      el('p', 'note', tr('music.step1Hint')),
      copyField(tr('music.redirect'), st.redirectUri),
    );
    const id = el('input');
    id.name = 'clientId';
    id.value = st.clientId ?? '';
    id.maxLength = 32;
    id.autocomplete = 'off';
    id.spellcheck = false;
    const saveId = button(tr('music.saveId'), () =>
      busy(saveId, tr('working'), async () => {
        const next = await call('PUT', { clientId: id.value.trim() });
        if (next) {
          draw(next);
          toast(tr('music.idSaved'));
        }
      }),
    );
    app.append(field(tr('music.clientId'), id), saveId);
    out.push(app);
    if (st.state !== 'none') {
      // 2. the account
      const account = sceneCard(tr('music.step2'), {
        live: st.state === 'ok' ? tr('music.linked') : null,
      });
      if (st.state === 'ok') account.append(el('p', 'note', tr('music.connected')));
      if (st.state === 'invalid') account.append(el('p', 'error', tr('music.invalid')));
      const link = el(
        'a',
        'button primary',
        tr(st.state === 'id' ? 'music.connect' : 'music.reconnect'),
      );
      link.href = '/spotify/connect';
      const acts = el('div', 'actions');
      acts.append(link);
      if (st.state !== 'id') {
        const off = button(
          tr('music.disconnect'),
          () =>
            confirmSheet({
              title: tr('music.disconnectTitle'),
              text: tr('music.disconnectText'),
              action: tr('music.disconnect'),
              opener: off,
              onConfirm: async () => {
                const next = await call('DELETE');
                if (next) {
                  draw(next);
                  toast(tr('music.disconnected'));
                }
                return Boolean(next);
              },
            }),
          'ghost',
        );
        off.setAttribute('aria-haspopup', 'dialog');
        acts.append(off);
      }
      account.append(acts);
      out.push(account);
    }
    // 3. the look
    if (st.state === 'ok') {
      const s = st.settings;
      const status = saveStatus();
      const look = sceneCard(tr('music.step3'), { status });
      const save = async (patch, control, undo) => {
        if (await saveSetting(status, '/api/spotify', patch, [control])) Object.assign(s, patch);
        else undo();
      };
      const pick = (name, ids, key) => {
        const sel = select(
          name,
          ids.map((v) => ({ id: v, name: tr(`music.${name}.${v}`) })),
          s[key],
        );
        sel.addEventListener('change', () =>
          save({ [key]: sel.value }, sel, () => {
            sel.value = s[key];
          }),
        );
        return sel;
      };
      look.append(
        field(tr('music.style'), pick('style', ['card', 'strip'], 'style')),
        field(tr('music.position'), pick('pos', ['tl', 'tc', 'tr', 'bl', 'bc', 'br'], 'position')),
        field(tr('music.mode'), pick('mode', ['always', 'change'], 'mode')),
      );
      for (const [key, label] of [
        ['progress', 'music.progress'],
        ['hideOnScreens', 'music.hideScreens'],
      ]) {
        const box = el('input');
        box.type = 'checkbox';
        box.checked = s[key];
        box.addEventListener('change', () =>
          save({ [key]: box.checked }, box, () => {
            box.checked = s[key];
          }),
        );
        const row = el('label', 'check');
        row.append(box, el('span', '', tr(label)));
        look.append(row);
      }
      out.push(look);
    }
    out.push(el('p', 'note', tr('music.privacy')));
    body.replaceChildren(...out);
  };
  // Back from Spotify's login: how it went, once.
  const flash = new URLSearchParams(location.search).get('spotify');
  if (flash && !musicToasted) {
    musicToasted = true;
    if (flash === 'ok') toast(tr('music.okNow'));
    else toast(tr('music.failedNow'), { error: true });
  }
  fetch('/api/spotify', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .then((st) => st && draw(st));
  return pane;
}
