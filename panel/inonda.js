/* global document, window, setTimeout, structuredClone, location, fetch */
// Scena OBS, the tabs In onda and Editor: the layouts drawn small, the screens and their look,
// the transitions, the Ex Libris block and the layout editor. A classic script; see text.js.

const boxesOverlap = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Puts a box of the grid on a canvas, in percent. */
function placeBox(node, b, grid) {
  node.style.left = `${(b.x / grid.cols) * 100}%`;
  node.style.top = `${(b.y / grid.rows) * 100}%`;
  node.style.width = `${(b.w / grid.cols) * 100}%`;
  node.style.height = `${(b.h / grid.rows) * 100}%`;
}

/** A layout in small: the scene as a 16:9 canvas with its frames drawn as boxes. */
function layoutThumb(items, grid) {
  const canvas = el('div', 'grid-canvas thumb');
  canvas.style.setProperty('--cols', String(grid.cols));
  canvas.style.setProperty('--rows', String(grid.rows));
  for (const { key, b, cls } of thumbBoxes(items)) {
    const node = el('div', `cell-box ${cls}`);
    node.dataset.key = key;
    placeBox(node, b, grid);
    canvas.append(node);
  }
  return canvas;
}

/** The visible boxes of a layout, each with a key that is the same in every layout. */
const thumbBoxes = (items) =>
  [
    ...items.players.map((b, i) => ({ key: `p${i}`, b, cls: '' })),
    { key: 'st', b: items.storyteller, cls: 'st' },
    { key: 'roll', b: items.roll, cls: 'roll' },
    ...(items.music ? [{ key: 'music', b: items.music, cls: 'music' }] : []),
  ].filter(({ b }) => b && !b.hidden);

/**
 * Moves a layout picture to another layout the way the scene will: boxes sliding, a fade, or
 * at once. Only the picture on the panel changes.
 */
function animateThumb(canvas, items, grid, kind, ms) {
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const now = new Map([...canvas.querySelectorAll('.cell-box')].map((n) => [n.dataset.key, n]));
  const wanted = thumbBoxes(items);
  const build = (opacity) =>
    wanted.map(({ key, b, cls }) => {
      const node = el('div', `cell-box ${cls}`);
      node.dataset.key = key;
      node.style.opacity = opacity;
      placeBox(node, b, grid);
      return node;
    });
  if (kind === 'cross') {
    const ghosts = [...now.values()];
    const nodes = build('0');
    canvas.append(...nodes);
    void canvas.offsetWidth;
    for (const node of nodes) {
      node.style.transition = `opacity ${ms}ms ${EASE}`;
      node.style.opacity = '1';
    }
    for (const ghost of ghosts) {
      ghost.style.transition = `opacity ${ms}ms ${EASE}`;
      ghost.style.opacity = '0';
      setTimeout(() => ghost.remove(), ms);
    }
    return;
  }
  if (kind === 'black') {
    const half = ms / 2;
    const black = el('div', 'thumb-black');
    canvas.append(black);
    void canvas.offsetWidth;
    black.style.transition = `opacity ${half}ms ${EASE}`;
    black.style.opacity = '1';
    setTimeout(() => {
      canvas.replaceChildren(...build('1'), black);
      void canvas.offsetWidth;
      black.style.opacity = '0';
      setTimeout(() => black.remove(), half);
    }, half);
    return;
  }
  if (kind === 'fade') {
    const half = ms / 2;
    for (const node of now.values()) {
      node.style.transition = `opacity ${half}ms ${EASE}`;
      node.style.opacity = '0';
    }
    setTimeout(() => {
      const nodes = build('0');
      canvas.replaceChildren(...nodes);
      void canvas.offsetWidth;
      for (const node of nodes) {
        node.style.transition = `opacity ${half}ms ${EASE}`;
        node.style.opacity = '1';
      }
    }, half);
    return;
  }
  if (kind !== 'slide') {
    canvas.replaceChildren(...build('1'));
    return;
  }
  const transition = ['left', 'top', 'width', 'height', 'opacity']
    .map((p) => `${p} ${ms}ms ${EASE}`)
    .join(', ');
  const keep = new Set();
  for (const { key, b, cls } of wanted) {
    let node = now.get(key);
    if (!node) {
      node = el('div', `cell-box ${cls}`);
      node.dataset.key = key;
      node.style.opacity = '0';
      placeBox(node, b, grid);
      canvas.append(node);
    }
    keep.add(node);
  }
  void canvas.offsetWidth;
  for (const { key, b } of wanted) {
    const node = [...keep].find((n) => n.dataset.key === key);
    node.style.transition = transition;
    node.style.opacity = '1';
    placeBox(node, b, grid);
  }
  for (const node of now.values()) {
    if (keep.has(node)) continue;
    node.style.transition = transition;
    node.style.opacity = '0';
    setTimeout(() => node.remove(), ms);
  }
}

const SCREEN_FONTS = {
  fell: ['IM Fell English', "'IM Fell English SC', Georgia, serif"],
  cinzel: ['Cinzel', "'Cinzel', Georgia, serif"],
  cormorant: ['Cormorant', "'Cormorant SC', Georgia, serif"],
  playfair: ['Playfair Display', "'Playfair Display SC', Georgia, serif"],
  pirata: ['Pirata One', "'Pirata One', Georgia, serif"],
  barlow: ['Barlow Condensed', "'Barlow Condensed', 'Arial Narrow', sans-serif"],
  oswald: ['Oswald', "'Oswald', 'Arial Narrow', sans-serif"],
};
let lookOpen = false;
const SCREEN_PLACES = [
  'center',
  'bottom',
  'bottom-left',
  'bottom-right',
  'top-left',
  'top-right',
  'free',
];

/**
 * How the screens look: fonts, colours, outline and shadow, a size for each line, where the
 * words sit (a preset, or anywhere: drag them in the picture), the background's darkening and
 * fit, an image for each screen. Each change is saved at once and shows in the picture.
 */
function screenLook(pages, kindNow, wordsNow) {
  const look = { ...pages.screenStyle };
  const images = { ...(pages.screenImages ?? {}) };
  const wrap = el('details', 'slots screen-look');
  wrap.append(el('summary', '', tr('look.title')));

  // The picture: a 16:9 copy of the screen, drawn like the overlay draws it.
  const picture = el('div', 'look-preview');
  const img = el('img');
  img.alt = '';
  const shade = el('div', 'look-shade');
  const words = el('div', 'look-box');
  const chron = el('div', 'look-chron');
  const rule = el('div', 'look-rule');
  const title = el('div', 'look-title');
  const count = el('div', 'look-count', '09:42');
  const sub = el('div', 'look-sub');
  const end = el('div', 'look-end');
  end.append(count, sub);
  words.append(chron, rule, title, end);
  // The picture at zero: the closing words where the clock was.
  const atZero = el('input');
  atZero.type = 'checkbox';
  atZero.addEventListener('change', () => draw());
  const zeroCheck = el('label', 'check');
  zeroCheck.append(atZero, el('span', '', tr('look.atZero')));
  picture.append(img, shade, words);
  // The frame holds the size: cqw inside the picture are hundredths of its whole width.
  const frame = el('div', 'look-frame');
  frame.append(picture);
  const viewKey = encodeURIComponent(pages.noCamsKey ?? '');
  const controls = new Map();
  const draw = () => {
    const kind = kindNow();
    const own = images[kind];
    const scene = pages.stage.background;
    img.hidden = !own && !scene;
    if (own) img.src = `/overlay/screen-image?v=${viewKey}&kind=${kind}&t=${own}`;
    else if (scene) img.src = `/overlay/background?v=${viewKey}&t=${scene}`;
    picture.className = `look-preview at-${look.place} align-${look.align}${img.hidden ? ' solid' : ''}`;
    const set = (name, value) => picture.style.setProperty(name, value);
    set('--scr-text', look.text);
    set('--scr-accent', look.accent);
    set('--scr-font', SCREEN_FONTS[look.font]?.[1] ?? '');
    set('--scr-count-font', SCREEN_FONTS[look.countFont]?.[1] ?? '');
    set('--scr-size', String(look.size / 100));
    set('--scr-chron-size', String(look.chronicleSize / 100));
    set('--scr-title-size', String(look.titleSize / 100));
    set('--scr-count-size', String(look.countSize / 100));
    set('--scr-sub-size', String(look.subSize / 100));
    set('--scr-dim', `${look.dim}%`);
    set('--scr-gap', String(look.gap / 100));
    set('--scr-count-space', String(look.countSpace / 100));
    set('--scr-track', `${look.tracking / 100}em`);
    set('--scr-outline', `${look.outline * 0.04}cqw`);
    set('--scr-shadow', String(look.shadow / 100));
    set('--scr-x', `${look.x}%`);
    set('--scr-y', `${look.y}%`);
    set('--scr-fit', look.fit);
    chron.textContent = (me.chronicles ?? []).find((c) => c.live)?.name ?? 'Cronaca';
    chron.hidden = !look.chronicle;
    // The words and minutes typed above, or the screen's own.
    const typed = wordsNow();
    title.textContent =
      typed.title || tr(kind === 'pause' ? 'screen.wordsPause' : 'screen.wordsStarting');
    const m = Math.round(Number(typed.minutes));
    end.hidden = !(m > 0);
    end.classList.toggle('done', atZero.checked);
    const left = Math.min(m, 180);
    count.textContent =
      left >= 60
        ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}:00`
        : `${String(left).padStart(2, '0')}:00`;
    sub.textContent = tr(kind === 'pause' ? 'look.subPause' : 'look.subStarting');
    for (const [key, sync] of controls) sync(look[key]);
  };
  // Each change is saved at once; the status beside the fold's title says so (AC8).
  const status = saveStatus();
  const save = async (patch) => {
    Object.assign(look, patch);
    draw();
    if (await saveSetting(status, '/api/stage/screen-style', patch)) {
      Object.assign(pages.screenStyle ?? {}, patch);
    }
  };

  // Drag the words in the picture: they go anywhere, held by the point they hang from.
  let dragging = false;
  const pointAt = (event) => {
    const box = picture.getBoundingClientRect();
    const x = Math.round(clamp(((event.clientX - box.left) / box.width) * 100, 0, 100));
    const y = Math.round(clamp(((event.clientY - box.top) / box.height) * 100, 0, 100));
    return { x, y };
  };
  picture.addEventListener('pointerdown', (event) => {
    dragging = true;
    picture.setPointerCapture(event.pointerId);
    Object.assign(look, { place: 'free' }, pointAt(event));
    draw();
  });
  picture.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    Object.assign(look, pointAt(event));
    draw();
  });
  const drop = () => {
    if (!dragging) return;
    dragging = false;
    save({ place: 'free', x: look.x, y: look.y });
  };
  picture.addEventListener('pointerup', drop);
  picture.addEventListener('pointercancel', drop);

  const choice = (key, options, label) => {
    const select = el('select');
    for (const [id, text, family] of options) {
      const option = el('option', '', text);
      option.value = id;
      if (family) option.style.fontFamily = family;
      select.append(option);
    }
    select.addEventListener('change', () => save({ [key]: select.value }));
    controls.set(key, (v) => {
      select.value = v;
    });
    return field(label, select);
  };
  const fonts = Object.entries(SCREEN_FONTS).map(([id, [name, family]]) => [id, name, family]);

  const color = (key, label) => {
    const input = el('input');
    input.type = 'color';
    input.addEventListener('input', () => {
      look[key] = input.value;
      draw();
    });
    input.addEventListener('change', () => save({ [key]: input.value }));
    controls.set(key, (v) => {
      input.value = v;
    });
    return field(label, input);
  };

  /** A slider with its number beside it; `unit` after the number. */
  const slider = (key, label, min, max, step, unit = '%') => {
    const input = el('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const out = el('output');
    input.addEventListener('input', () => {
      look[key] = Number(input.value);
      draw();
    });
    input.addEventListener('change', () => save({ [key]: Number(input.value) }));
    controls.set(key, (v) => {
      if (document.activeElement !== input) input.value = String(v);
      out.textContent = `${v}${unit}`;
    });
    const row = el('div', 'range');
    row.append(input, out);
    return field(label, row);
  };

  const number = (key, label) => {
    const input = el('input');
    input.type = 'number';
    input.min = '0';
    input.max = '100';
    input.inputMode = 'numeric';
    input.addEventListener('change', () => {
      const v = Math.round(clamp(Number(input.value) || 0, 0, 100));
      save({ place: 'free', [key]: v });
    });
    controls.set(key, (v) => {
      if (document.activeElement !== input) input.value = String(v);
    });
    return field(label, input);
  };

  const align = el('div', 'seg');
  align.setAttribute('role', 'group');
  align.setAttribute('aria-label', tr('look.align'));
  const alignButtons = ['left', 'center', 'right'].map((id) => {
    const b = button(tr(`look.align-${id}`), () => save({ align: id, place: 'free' }));
    b.dataset.id = id;
    return b;
  });
  align.append(...alignButtons);
  controls.set('align', (v) => {
    for (const b of alignButtons) b.classList.toggle('on', b.dataset.id === v);
  });
  const alignField = el('div', 'field');
  alignField.append(el('span', '', tr('look.align')), align);

  const chronicle = el('input');
  chronicle.type = 'checkbox';
  chronicle.addEventListener('change', () => save({ chronicle: chronicle.checked }));
  controls.set('chronicle', (v) => {
    chronicle.checked = v;
  });
  const check = el('label', 'check');
  check.append(chronicle, el('span', '', tr('look.chronicle')));

  // An image for each screen; without one the scene's background shows.
  const imageRow = (kind) => {
    const row = el('div', 'actions');
    const [upload, file] = imagePicker(
      tr('look.upload'),
      pages.backgroundTypes.join(','),
      async (image) => {
        const result = await sendImage(`/api/stage/screen-image-${kind}`, image);
        if (!result.ok)
          return toast(tr('stage.notChanged'), { detail: result.message, error: true });
        await loadPanel();
        toast(tr('stage.changed'));
      },
      'small',
    );
    row.append(
      el(
        'span',
        'look-kind',
        `${tr(`screen.${kind}`)}: ${tr(images[kind] ? 'look.own' : 'look.scene')}`,
      ),
      upload,
      file,
    );
    if (images[kind]) {
      const remove = button(
        tr('look.remove'),
        () =>
          confirmSheet({
            title: trf('look.removeTitle', { kind: tr(`screen.${kind}`) }),
            text: tr('look.removeText'),
            action: tr('look.remove'),
            opener: remove,
            onConfirm: () =>
              change(
                'DELETE',
                `/api/stage/screen-image-${kind}`,
                undefined,
                tr('stage.removedImage'),
              ),
          }),
        'small ghost',
      );
      remove.setAttribute('aria-haspopup', 'dialog');
      row.append(remove);
    }
    return row;
  };

  const group = (name, ...items) => {
    const box = el('div', 'look-group');
    box.append(el('h5', '', tr(name)), ...items);
    return box;
  };
  const columns = el('div', 'look-columns');
  columns.append(
    group(
      'look.groupText',
      choice('font', fonts, tr('look.font')),
      choice('countFont', fonts, tr('look.countFont')),
      color('text', tr('look.text')),
      color('accent', tr('look.accent')),
      slider('outline', tr('look.outline'), 0, 20, 1, ''),
      slider('shadow', tr('look.shadow'), 0, 100, 5),
      check,
    ),
    group(
      'look.groupSize',
      slider('size', tr('look.size'), 50, 300, 5),
      slider('chronicleSize', tr('look.chronicleSize'), 25, 400, 5),
      slider('titleSize', tr('look.titleSize'), 25, 400, 5),
      slider('countSize', tr('look.countSize'), 25, 400, 5),
      slider('subSize', tr('look.subSize'), 25, 400, 5),
      el('h5', '', tr('look.groupSpace')),
      slider('gap', tr('look.gap'), 0, 400, 5),
      slider('countSpace', tr('look.countSpace'), -200, 400, 5),
      slider('tracking', tr('look.tracking'), -10, 60, 1, ''),
    ),
    group(
      'look.groupPlace',
      choice(
        'place',
        SCREEN_PLACES.map((id) => [id, tr(`look.${id}`)]),
        tr('look.place'),
      ),
      alignField,
      number('x', tr('look.x')),
      number('y', tr('look.y')),
      el('p', 'note', tr('look.drag')),
    ),
    group(
      'look.images',
      slider('dim', tr('look.dim'), 0, 95, 5),
      choice(
        'fit',
        [
          ['cover', tr('look.cover')],
          ['contain', tr('look.contain')],
        ],
        tr('look.fit'),
      ),
      imageRow('starting'),
      imageRow('pause'),
      el('p', 'note', tr('stage.backgroundNote')),
    ),
  );
  const summary = wrap.querySelector('summary');
  summary.append(status.node);
  wrap.append(frame, zeroCheck, columns);
  // Stays open across the page's redraws (an upload, a change from the Stream Deck).
  wrap.open = lookOpen;
  wrap.addEventListener('toggle', () => {
    lookOpen = wrap.open;
    draw();
  });
  draw();
  wrap.redraw = draw;
  return wrap;
}

/**
 * The Starting and Pause screens (scena-telefono, scena-stati): on air, the two actions the live
 * needs on top; then which one, its countdown and words, and how the screens look.
 */
function screenBox(pages) {
  const now = pages.screen;
  const kindName = (k) => tr(`screen.${k}`);
  const card = sceneCard(tr('screen.title'), {
    live: now ? trf('screen.liveTag', { kind: kindName(now.kind) }) : null,
    className: 'screen-box',
  });
  if (now) {
    const live = el('div', 'screen-live');
    const until = now.until
      ? new Date(now.until).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })
      : null;
    const line = el('p');
    if (until) line.append(tr('screen.endsAt'), ' ', el('strong', '', until), '.');
    else line.textContent = tr('screen.noCount');
    const row = el('div', 'actions');
    if (until) {
      const more = button(tr('screen.plus'), () =>
        busy(more, null, () => change('POST', '/api/stage/screen', { add: 5 })),
      );
      more.dataset.focus = 'screen-plus';
      row.append(more);
    }
    const off = button(
      trf('screen.offNamed', { kind: kindName(now.kind) }),
      () =>
        busy(off, tr('working'), () =>
          change('POST', '/api/stage/screen', { kind: null }, tr('screen.offDone')),
        ),
      'primary',
    );
    off.dataset.focus = 'screen-off';
    row.append(off);
    live.append(
      line,
      row,
      el(
        'p',
        'note',
        trf('screen.offNote', { kind: kindName(now.kind), layout: liveLayoutName(pages) }),
      ),
    );
    card.append(live);
  } else {
    card.append(el('p', 'note', tr('screen.note')));
  }

  let kind = now?.kind ?? 'starting';
  // The words and minutes last used for that screen come back by themselves.
  const remembered = pages.screenStyle ?? {};
  const minutesOf = (k) => Number(remembered[`${k}Minutes`] ?? (k === 'pause' ? 5 : 10));
  const words = el('input');
  words.maxLength = 60;
  const redraw = () => card.querySelector('.screen-look')?.redraw();
  const minutes = sceneStepper(
    tr('screen.minutes'),
    minutesOf(kind),
    { min: 0, max: 180, step: 5 },
    (m) => (m > 0 ? `${m} min` : tr('screen.noMinutes')),
    (m) => {
      minutes.set(m);
      redraw();
    },
  );
  const fill = () => {
    minutes.set(minutesOf(kind));
    words.value = remembered[`${kind}Title`] ?? '';
    words.placeholder = tr(kind === 'pause' ? 'screen.wordsPause' : 'screen.wordsStarting');
  };
  fill();
  if (now?.title) words.value = now.title;
  words.addEventListener('input', redraw);
  const showLabel = () =>
    trf(now?.kind === kind ? 'screen.updateNamed' : 'screen.showNamed', { kind: kindName(kind) });
  const show = button(showLabel(), () =>
    busy(show, tr('working'), () =>
      change(
        'POST',
        '/api/stage/screen',
        {
          kind,
          minutes: minutes.value() > 0 ? minutes.value() : null,
          title: words.value.trim() || null,
        },
        trf('screen.onDone', { kind: kindName(kind) }),
      ),
    ),
  );
  show.dataset.focus = 'screen-show';
  const kinds = choiceSeg(
    tr('screen.kind'),
    ['starting', 'pause'].map((id) => [id, kindName(id)]),
    kind,
    (id) => {
      kind = id;
      kinds.set(id);
      fill();
      show.textContent = showLabel();
      redraw();
    },
  );
  const minuteRow = el('div', 'stepper-row');
  minuteRow.append(el('span', 'quiet small', tr('screen.minutes')), minutes.box);
  card.append(
    kinds.box,
    minuteRow,
    field(tr('screen.words'), words),
    show,
    screenLook(
      pages,
      () => kind,
      () => ({ title: words.value.trim(), minutes: String(minutes.value()) }),
    ),
  );
  return card;
}

/**
 * The transition between layouts: it saves at once, with its status beside the title (AC8). The
 * small picture plays it, only on the panel.
 */
function transitionBox(pages, layouts) {
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const st = pages.stage;
  const status = saveStatus();
  const card = sceneCard(tr('move.title'), { status, className: 'move-box' });
  let kind = st.transition ?? 'slide';
  const desc = el('p', 'note');
  const showDesc = () => {
    desc.textContent = tr(`move.desc.${kind}`);
  };
  const seconds = (ms) =>
    `${(ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  const duration = sceneStepper(
    tr('move.duration'),
    st.transitionMs ?? 900,
    { min: 200, max: 3000, step: 100 },
    seconds,
    async (ms) => {
      const before = duration.value();
      duration.set(ms);
      const ok = await saveSetting(status, '/api/stage', { transitionMs: ms }, [
        duration.minus,
        duration.plus,
      ]);
      if (ok) st.transitionMs = ms;
      else duration.set(before);
    },
  );
  const kinds = choiceSeg(
    tr('move.kind'),
    ['none', 'slide', 'fade', 'cross', 'black'].map((id) => [id, tr(`move.${id}`)]),
    kind,
    async (id) => {
      if (id === kind) return;
      const before = kind;
      kind = id;
      kinds.set(id);
      showDesc();
      const ok = await saveSetting(status, '/api/stage', { transition: id }, kinds.buttons);
      if (!ok) {
        // Refused: the choice goes back to what the scene has.
        kind = before;
        kinds.set(before);
        showDesc();
      } else st.transition = id;
      durationRow.hidden = kind === 'none';
    },
  );
  showDesc();
  const durationRow = el('div', 'stepper-row');
  durationRow.append(el('span', 'quiet small', tr('move.duration')), duration.box);
  durationRow.hidden = kind === 'none';
  card.append(kinds.box, desc, durationRow);

  // The picture goes from the layout on air to the next one, and back on the next press.
  const from = Math.max(
    0,
    layouts.findIndex((l) => l.live),
  );
  const to = layouts.length > 1 ? (from + 1) % layouts.length : from;
  let at = from;
  const picture = layoutThumb(layouts[from].items, grid);
  picture.classList.add('preview');
  const play = button(
    tr('move.preview'),
    () => {
      at = at === from ? to : from;
      animateThumb(picture, layouts[at].items, grid, kind, duration.value());
    },
    'ghost',
  );
  const row = el('div', 'preview-row');
  row.append(picture, play);
  card.append(row, el('p', 'note', tr('move.note')));
  return card;
}

/**
 * «Documento Ex Libris» on In onda. On a phone (the product owner's «Dentro Scena OBS», #119):
 * what is on air in place of the last roll, «Togli dall'onda», and the way to the Ex Libris page.
 * On a computer (#168) the same card holds the whole Document browser (panel/exbrowse.js), or the
 * way to link the account on the Ex Libris page; what is on air comes from the panel's own data,
 * so it shows even when Ex Libris is down or the key is refused.
 */
function exlibrisBlock(pages) {
  watchExlWidth();
  const doc = pages.document;
  const desk = wideScreen();
  const card = sceneCard(tr('exl.title'), {
    live: doc ? tr('onair.live') : null,
    className: desk ? 'exl-block exl-desk' : 'exl-block',
  });
  card.dataset.card = 'exl';
  const off = () => {
    const b = button(tr('exl.off'), () =>
      busy(b, tr('working'), () =>
        change(
          'DELETE',
          `/api/exlibris/show?chronicle=${encodeURIComponent(doc.chronicle)}`,
          undefined,
          trf('exl.offDone', { name: doc.name }),
        ),
      ),
    );
    b.dataset.focus = 'exl-off';
    return b;
  };
  if (!desk) {
    if (doc) {
      const line = el('p');
      line.append(el('strong', '', doc.name), ' ', el('span', 'quiet small', tr('exl.instead')));
      card.append(line);
    } else card.append(el('p', 'note', tr('exl.none')));
    const row = el('div', 'actions');
    if (doc) row.append(off());
    const open = el('a', 'button', tr('exl.open'));
    open.href = '/exlibris';
    row.append(open);
    card.append(row, el('p', 'note', tr('exl.note')));
    return card;
  }

  if (doc) {
    const strip = el('div', 'exl-onair');
    const text = el('div', 'ex-text');
    text.append(el('strong', '', doc.name), el('span', 'note', tr('exl.insteadShort')));
    strip.append(el('span', 'ex-thumb ex-initial', [...doc.name.trim()][0] ?? '?'), text, off());
    card.append(strip);
  } else card.append(el('p', 'note exl-nothing', tr('exl.none')));

  // Only once Scena OBS is open: Personaggi and Narratore make no Ex Libris call (AC11).
  if (location.hash !== '#scena') return card;
  const exl = exlibrisHome();
  const toPage = (words, className) => {
    const a = el('a', `button ${className}`.trim(), words);
    a.href = '/exlibris';
    return a;
  };
  if (exl.state === 'loading') {
    card.append(el('p', 'note', tr('loading')));
  } else if (exl.state === 'none') {
    const box = el('div', 'exl-link');
    box.append(
      el('p', '', tr('exl.linkIntro')),
      toPage(tr('exl.linkButton'), 'primary'),
      el('p', 'note', tr('exl.linkNote')),
    );
    card.append(box);
  } else if (exl.state === 'invalid') {
    const warn = el('p', 'note warn');
    warn.append(el('strong', '', tr('exl.refusedTitle')), ' ', tr('exl.refusedText'));
    const box = el('div', 'exl-link');
    box.append(warn, toPage(tr('exl.newKey'), 'primary'));
    card.append(box);
  } else if (exl.state === 'failed') {
    const box = el('div', 'exl-msg error');
    box.append(
      el('strong', '', tr('exl.stateFailed')),
      button(tr('retry'), () => loadExlLink()),
    );
    card.append(box);
  } else {
    exl.node ??= exlibrisBrowser();
    // The card on air changed (a roll, the Stream Deck, «Togli dall'onda»): the browser's rows
    // and «Metti in onda» follow.
    const onAir = doc ? `${doc.name}\n${doc.subtitle ?? ''}` : '';
    if (exl.onAir !== undefined && exl.onAir !== onAir) exl.handle.refreshOnAir();
    exl.onAir = onAir;
    const foot = el('p', 'exl-foot');
    const who = el('span');
    who.append(`${tr('exl.linkedAs')} `, el('strong', '', exl.name));
    const account = el('a', '', tr('exl.account'));
    account.href = '/exlibris';
    foot.append(who, account);
    // The browser is the same node at every redraw: its choice, search and list stay as they are.
    const scroll = exl.node.querySelector('.exl-scroll')?.scrollTop ?? 0;
    card.append(exl.node, foot);
    window.requestAnimationFrame(() => {
      const list = exl.node.querySelector('.exl-scroll');
      if (list && list.scrollTop !== scroll) list.scrollTop = scroll;
    });
  }
  return card;
}

/**
 * Ex Libris on In onda at a computer's width (#168): the link state, asked the first time the tab
 * shows there, and the browser, made once and kept across redraws (the poll redraws the tab).
 */
let exlHome = null;

function exlibrisHome() {
  if (!exlHome) {
    exlHome = { state: 'loading' };
    loadExlLink();
  }
  return exlHome;
}

/**
 * Asks whether the account is linked (GET /api/exlibris: the state and the account's name, never
 * the key, P-08), then draws In onda again. A browser already made is dropped when the key is no
 * longer there or no longer accepted.
 */
async function loadExlLink() {
  let next = { state: 'failed' };
  try {
    const response = await fetch('/api/exlibris', { credentials: 'same-origin' });
    if (response.status === 401) {
      location.href = '/';
      return;
    }
    if (response.ok) {
      const link = await response.json();
      next = { state: link.state, name: link.name ?? '' };
    } else if (response.status === 403) next = { state: 'none' };
  } catch {
    // The bot is offline for a moment: «Riprova» asks again.
  }
  if (next.state === 'ok' && exlHome?.state === 'ok') next = { ...exlHome, name: next.name };
  exlHome = next;
  if (sceneTab === 'onair') drawScene();
}

/** The shared browser (panel/exbrowse.js) in its compact form, for In onda's side column. */
function exlibrisBrowser() {
  const E = window.ELDER_EXL;
  const node = el('div', 'exl-home');
  const api = E.client({ lang, csrf: () => me.csrf, onRefused: () => loadExlLink() });
  exlHome.handle = E.browse(node, {
    lang,
    chronicles: me.chronicles,
    api,
    compact: true,
    // The scene changed: the panel's data (the card on air, the preview) is asked again.
    onAirChanged: () => loadPanel(),
  });
  return node;
}

/**
 * Draws In onda again when the window crosses the phone width (the browser on one side, the
 * small card on the other), and asks the link state again when the page comes back into view
 * while the account isn't linked (the person linked it on the Ex Libris page meanwhile, AC6).
 */
let exlWatching = false;
function watchExlWidth() {
  if (exlWatching) return;
  exlWatching = true;
  window.matchMedia('(max-width: 760px)').addEventListener('change', () => {
    if (sceneTab === 'onair' && me?.overlay) drawScene();
  });
  const again = () => {
    if (document.hidden || !exlHome || exlHome.state === 'ok' || exlHome.state === 'loading')
      return;
    exlHome = null;
    if (sceneTab === 'onair' && location.hash === '#scena' && me?.overlay) drawScene();
  };
  document.addEventListener('visibilitychange', again);
  window.addEventListener('pageshow', again);
}

/** Copy of a layout: "Palco (copia)", then "Palco (copia 2)" and on; 32 characters at most. */
function copyName(saved, name) {
  const taken = new Set(saved.map((l) => l.name.toLowerCase()));
  const base = name.replace(/ \([^)]*\)$/, '');
  for (let n = 1; ; n += 1) {
    const tag = ` (${tr('onair.copyName')}${n > 1 ? ` ${n}` : ''})`;
    const candidate =
      [...base]
        .slice(0, 32 - tag.length)
        .join('')
        .trim() + tag;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

/** The layout chosen on In onda ('preset:palco', 'saved:3'): chosen is not on air (AC14). */
let layoutSel = null;

/**
 * The tab «In onda»: what is on air in the preview, every layout as a card. A tap only chooses a
 * layout (2 px blood outline); «Metti in onda» under it changes OBS (the product owner's
 * «Sceglie, poi Metti in onda»). The side column: the Ex Libris Document, the screens, the
 * transition.
 */
function onAirPane(pages) {
  const E = window.ELDER;
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const saved = pages.saved ?? [];
  const players = Math.max(1, Math.min(12, pages.characters.length || 4));
  const hidden = pages.stage.hiddenPresets ?? [];
  const liveRef = pages.activeLayout
    ? `saved:${pages.activeLayout}`
    : `preset:${pages.stage.layout}`;

  const list = [];
  if (E?.presetItems) {
    for (const id of pages.layouts) {
      const ref = `preset:${id}`;
      if (hidden.includes(id) && ref !== liveRef) continue;
      const [name, ...rest] = tr(`layout.${id}`).split(':');
      const text = rest.join(':').trim();
      list.push({
        ref,
        id,
        name,
        sub: text.charAt(0).toUpperCase() + text.slice(1),
        items: E.presetItems(players, id, grid),
      });
    }
  }
  saved.forEach((l, i) => {
    list.push({
      ref: `saved:${l.id}`,
      saved: l,
      index: i,
      name: l.name,
      sub: `${tr('onair.mine')}, ${l.items.players.length} ${tr('editor.frames')}`,
      items: l.items,
    });
  });
  if (!list.some((l) => l.ref === layoutSel)) layoutSel = liveRef;

  if (preview) {
    preview.title.textContent = tr('onair.now');
    preview.tag.hidden = false;
    preview.note.textContent = pages.screen
      ? trf('onair.previewScreen', {
          kind: tr(`screen.${pages.screen.kind}`),
          layout: liveLayoutName(pages),
        })
      : trf('onair.previewNote', { layout: liveLayoutName(pages), theme: liveThemeName(pages) });
  }

  const putOnAir = async (l) => {
    if (l.saved) {
      return change('POST', '/api/stage/layout', { id: l.saved.id }, trf('onair.done', l));
    }
    if (pages.activeLayout) {
      const off = await send('POST', '/api/stage/layout', { id: null });
      if (!off.ok) {
        if (!off.gone) toast(off.message, { error: true, retry: () => putOnAir(l) });
        return false;
      }
    }
    return change('POST', '/api/stage', { layout: l.id }, trf('onair.done', l));
  };
  const edit = (l) => {
    layoutDraft = {
      id: l.saved.id,
      name: l.saved.name,
      items: withMusic(structuredClone(l.saved.items)),
    };
    picked = new Set();
    openSceneTab('editor', true);
  };
  const menu = (l, opener) => {
    const items = [];
    if (l.saved) {
      const { first, last } = UI.moveLimits(l.index, saved.length);
      const move = (delta) => () => change('POST', '/api/stage/order', { id: l.saved.id, delta });
      items.push(
        menuItem(tr('onair.copy'), () =>
          change(
            'POST',
            '/api/stage/layouts',
            { name: copyName(saved, l.name), items: l.saved.items },
            tr('onair.copied'),
          ),
        ),
        menuItem(tr('up'), move(-1), { disabled: first }),
        menuItem(tr('down'), move(1), { disabled: last }),
      );
    } else {
      items.push(
        menuItem(tr('onair.hide'), () =>
          change('POST', '/api/stage', { hiddenPresets: [...hidden, l.id] }),
        ),
      );
    }
    menuSheet({ title: l.name, items, opener });
  };

  const cards = el('div', 'lay-grid');
  for (const l of list) {
    const live = l.ref === liveRef;
    const chosen = l.ref === layoutSel;
    const card = el('div', `lay${chosen ? ' selected' : ''}`);
    card.dataset.card = `lay:${l.ref}`;
    const pick = button(
      '',
      () => {
        layoutSel = l.ref;
        drawScene();
      },
      'lay-pick',
    );
    pick.dataset.focus = 'pick';
    pick.setAttribute('aria-pressed', String(chosen));
    const text = el('span', 'lay-text');
    text.append(el('strong', '', l.name), el('span', 'sub', l.sub));
    pick.append(layoutThumb(l.items, grid), text);
    if (live) pick.append(el('span', 'tag live', tr('onair.live')));
    card.append(pick);
    if (chosen) {
      const row = el('div', 'actions');
      if (!live) {
        const go = button(
          tr('onair.use'),
          () => busy(go, tr('working'), () => putOnAir(l)),
          'primary',
        );
        go.dataset.focus = 'use';
        row.append(go);
      }
      if (l.saved) {
        const b = button(tr('onair.edit'), () => edit(l));
        b.dataset.focus = 'edit';
        row.append(b);
      }
      if (l.saved || !live) {
        const more = button('⋯', () => menu(l, more), 'icon');
        more.setAttribute('aria-label', `${l.name}: ${tr('more')}`);
        more.setAttribute('aria-haspopup', 'dialog');
        more.dataset.focus = 'more';
        row.append(more);
      }
      if (row.childElementCount) card.append(row);
    }
    cards.append(card);
  }

  const head = el('div', 'section-head');
  const add = button(
    tr('onair.new'),
    () => {
      layoutDraft = null;
      picked = new Set();
      openSceneTab('editor', true);
    },
    'ghost',
  );
  head.append(el('h3', '', tr('onair.layouts')), add);
  const main = [head, el('p', 'note', tr('onair.hint')), cards];
  const away = pages.layouts.filter((id) => hidden.includes(id) && `preset:${id}` !== liveRef);
  if (away.length) {
    const line = el('p', 'note hidden-presets', tr('onair.hidden'));
    for (const id of away) {
      const show = button(
        `${tr('onair.show')} ${tr(`layout.${id}`).split(':')[0]}`,
        () => change('POST', '/api/stage', { hiddenPresets: hidden.filter((h) => h !== id) }),
        'small',
      );
      line.append(' ', show);
    }
    main.push(line);
  }
  const layouts = list.map((l) => ({ items: l.items, live: l.ref === liveRef }));
  return {
    main,
    side: [
      exlibrisBlock(pages),
      screenBox(pages),
      ...(layouts.length ? [transitionBox(pages, layouts)] : []),
    ],
  };
}

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

/** The tab "Editor": the scene in big, a row of numbers per frame, and tools for symmetry. */
function editorPane(pages) {
  const E = window.ELDER;
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const saved = pages.saved ?? [];
  const pane = el('div', 'scene-pane');
  if (!E?.presetItems) return pane;

  const defaultPlayers = Math.max(1, Math.min(12, pages.characters.length || 4));
  const fresh = (players = defaultPlayers) => ({
    id: undefined,
    name: '',
    items: withMusic(E.presetItems(players, 'grid', grid)),
  });
  // A draft of a layout that was deleted meanwhile starts again from scratch.
  if (layoutDraft && layoutDraft.id !== undefined && !saved.some((l) => l.id === layoutDraft.id)) {
    layoutDraft = null;
  }
  layoutDraft ??= fresh();
  const draft = layoutDraft;

  // Which layout, its name, how many player frames.
  const which = select(
    'which',
    [{ id: '', name: tr('editor.new') }, ...saved.map((l) => ({ id: String(l.id), name: l.name }))],
    draft.id === undefined ? '' : String(draft.id),
  );
  which.setAttribute('aria-label', tr('editor.which'));
  which.addEventListener('change', () => {
    const found = saved.find((l) => String(l.id) === which.value);
    layoutDraft = found
      ? {
          id: found.id,
          name: found.name,
          items: withMusic(JSON.parse(JSON.stringify(found.items))),
        }
      : fresh();
    picked = new Set();
    drawScene();
  });
  const name = el('input');
  name.maxLength = 32;
  name.placeholder = tr('editor.name');
  name.setAttribute('aria-label', tr('editor.name'));
  name.value = draft.name;
  name.addEventListener('input', () => (draft.name = name.value));
  const players = el('input');
  players.type = 'number';
  players.min = '0';
  players.max = '12';
  players.value = String(draft.items.players.length);
  players.addEventListener('change', () => {
    const n = clamp(Math.trunc(Number(players.value)) || 0, 0, 12);
    const list = draft.items.players;
    // New frames start in the top-left corner, small, ready to be dragged into place.
    while (list.length < n) list.push({ x: 0, y: 0, w: 6, h: 4 });
    list.length = n;
    for (const key of [...picked])
      if (key.startsWith('p') && Number(key.slice(1)) >= n) picked.delete(key);
    draw();
  });
  const head = el('div', 'editor-head');
  head.append(which, name, field(tr('editor.players'), players));
  pane.append(head);

  const presets = el('div', 'actions');
  presets.append(el('span', 'note', tr('editor.startFrom')));
  for (const id of pages.layouts) {
    presets.append(
      button(tr(`layout.${id}`).split(':')[0], () => {
        draft.items = withMusic(E.presetItems(draft.items.players.length, id, grid));
        draw();
      }),
    );
  }

  // Canvas and list: side by side on a wide screen, one above the other on a phone.
  const canvas = el('div', 'grid-canvas');
  canvas.style.setProperty('--cols', String(grid.cols));
  canvas.style.setProperty('--rows', String(grid.rows));
  const list = el('div', 'frames');
  const tools = el('div', 'actions tools');
  const split = el('div', 'editor-split');
  const left = el('div');
  left.append(canvas, el('p', 'note', tr('editor.note')), presets);
  const right = el('div');
  const axes = el('div', 'frow head');
  for (const text of ['', 'X', 'Y', tr('editor.axisW'), tr('editor.axisH'), '']) {
    axes.append(el('span', '', text));
  }
  right.append(axes, list, tools);
  split.append(left, right);
  pane.append(split);

  const entries = () => [
    ...draft.items.players.map((b, i) => ({
      key: `p${i}`,
      b,
      label: `${tr('editor.player')} ${i + 1}`,
    })),
    { key: 'st', b: draft.items.storyteller, label: tr('editor.storyteller'), cls: 'st' },
    { key: 'roll', b: draft.items.roll, label: tr('editor.roll'), cls: 'roll' },
    { key: 'music', b: draft.items.music, label: tr('editor.music'), cls: 'music' },
  ];

  /** Keeps a box inside the grid, at least two cells each way. */
  const fit = (b) => {
    b.w = clamp(Math.round(b.w), 2, grid.cols);
    b.h = clamp(Math.round(b.h), 2, grid.rows);
    b.x = clamp(Math.round(b.x), 0, grid.cols - b.w);
    b.y = clamp(Math.round(b.y), 0, grid.rows - b.h);
  };
  const chosen = () => entries().filter((e) => picked.has(e.key) && !e.b.hidden);

  const tool = (text, minimum, run) => {
    const b = button(text, () => {
      const group = chosen().map((e) => e.b);
      run(group);
      for (const box of group) fit(box);
      draw();
    });
    b.disabled = chosen().length < minimum;
    return b;
  };

  function draw() {
    canvas.replaceChildren(el('div', 'center-line'));
    list.replaceChildren();
    tools.replaceChildren();
    const all = entries();
    for (const entry of all) {
      const { b } = entry;
      const row = el('div', `frow ${entry.cls ?? ''}${b.hidden ? ' off' : ''}`);
      const pick = el('input');
      pick.type = 'checkbox';
      pick.checked = picked.has(entry.key);
      pick.setAttribute('aria-label', `${tr('editor.pick')}: ${entry.label}`);
      pick.addEventListener('change', () => {
        if (pick.checked) picked.add(entry.key);
        else picked.delete(entry.key);
        draw();
      });
      const label = el('label', 'nm');
      label.append(pick, el('span', 'dot'), el('span', '', entry.label));
      row.append(label);
      for (const [prop, axis] of [
        ['x', 'X'],
        ['y', 'Y'],
        ['w', tr('editor.axisW')],
        ['h', tr('editor.axisH')],
      ]) {
        const input = el('input');
        input.type = 'number';
        input.inputMode = 'numeric';
        input.value = String(b[prop]);
        input.setAttribute('aria-label', `${entry.label} ${axis}`);
        input.addEventListener('change', () => {
          b[prop] = Number(input.value) || 0;
          fit(b);
          draw();
        });
        // The letter above the number only shows on a phone, where the list has no header.
        const cell = el('label', 'num');
        cell.append(el('span', '', axis), input);
        row.append(cell);
      }
      const hide = button(b.hidden ? tr('editor.show') : tr('editor.hideBtn'), () => {
        if (b.hidden) delete b.hidden;
        else b.hidden = true;
        draw();
      });
      hide.classList.add('small');
      row.append(hide);
      // A box one cell off the middle is almost always a slip, not a choice.
      const gap = E.gaps(b, grid.cols);
      if (!b.hidden && Math.abs(gap.left - gap.right) === 1) {
        const note = el('div', 'fnote');
        note.append(
          el(
            'span',
            '',
            tr('editor.offCentre')
              .replace('{left}', String(gap.left))
              .replace('{right}', String(gap.right)),
          ),
          button(
            tr('editor.center'),
            () => {
              Object.assign(b, E.centred(b, grid.cols));
              fit(b);
              draw();
            },
            'small',
          ),
        );
        row.append(note);
      }
      list.append(row);
      if (b.hidden) continue;
      const node = el('div', `cell-box ${entry.cls ?? ''}`, entry.label);
      if (picked.has(entry.key)) node.classList.add('picked');
      const overlap = all.some((o) => o !== entry && !o.b.hidden && boxesOverlap(o.b, b));
      if (overlap) node.classList.add('overlap');
      placeBox(node, b, grid);
      const handle = el('span', 'resize');
      node.append(handle);
      drag(node, node, b, false);
      drag(handle, node, b, true);
      canvas.append(node);
    }

    tools.append(
      tool(tr('editor.center'), 1, (group) => {
        for (const b of group) Object.assign(b, E.centred(b, grid.cols));
      }),
      tool(tr('editor.alignLeft'), 2, (group) => E.align(group, 'left')),
      tool(tr('editor.alignRight'), 2, (group) => E.align(group, 'right')),
      tool(tr('editor.alignTop'), 2, (group) => E.align(group, 'top')),
      tool(tr('editor.alignBottom'), 2, (group) => E.align(group, 'bottom')),
      tool(tr('editor.distX'), 3, (group) => E.distribute(group, 'x')),
      tool(tr('editor.distY'), 3, (group) => E.distribute(group, 'y')),
      button(tr('editor.mirror'), () => {
        E.mirror(
          entries().map((e) => e.b),
          grid.cols,
        );
        draw();
      }),
    );
    tools.append(el('p', 'note', tr('editor.toolsNote')));
  }

  /**
   * Moves (or with `resize`, stretches) a box cell by cell while the pointer is down; the
   * overlaps are worked out again when it is let go.
   */
  function drag(target, node, b, resize) {
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      target.setPointerCapture(e.pointerId);
      const rect = canvas.getBoundingClientRect();
      const cw = rect.width / grid.cols;
      const ch = rect.height / grid.rows;
      const start = { ...b, px: e.clientX, py: e.clientY };
      const move = (ev) => {
        const dx = Math.round((ev.clientX - start.px) / cw);
        const dy = Math.round((ev.clientY - start.py) / ch);
        if (resize) {
          b.w = Math.max(2, Math.min(grid.cols - b.x, start.w + dx));
          b.h = Math.max(2, Math.min(grid.rows - b.y, start.h + dy));
        } else {
          b.x = Math.max(0, Math.min(grid.cols - b.w, start.x + dx));
          b.y = Math.max(0, Math.min(grid.rows - b.h, start.y + dy));
        }
        placeBox(node, b, grid);
      };
      const up = () => {
        draw();
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', up);
        target.removeEventListener('pointercancel', up);
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
    });
  }
  draw();

  const save = async (use, b) => {
    const body = { name: draft.name.trim(), items: draft.items };
    if (draft.id !== undefined) body.id = draft.id;
    const result = await send('POST', '/api/stage/layouts', body, {
      duplicate: 'editor.duplicate',
      limit: 'editor.limit',
    });
    if (!result.ok) {
      if (!result.gone) toast(result.message, { error: true });
      return;
    }
    draft.id = result.data.layout.id;
    layoutSel = `saved:${draft.id}`;
    if (use) {
      await change(
        'POST',
        '/api/stage/layout',
        { id: draft.id },
        trf('onair.done', { name: body.name }),
      );
    } else {
      await loadPanel();
      toast(trf('editor.saved', { name: body.name }));
    }
    b?.focus();
  };
  const bar = el('div', 'savebar');
  const saveOnly = button(tr('editor.save'), () =>
    busy(saveOnly, tr('working'), () => save(false)),
  );
  const saveUse = button(
    tr('editor.saveUse'),
    () => busy(saveUse, tr('working'), () => save(true)),
    'primary',
  );
  saveOnly.dataset.focus = 'editor-save';
  saveUse.dataset.focus = 'editor-save-use';
  bar.append(saveOnly, saveUse);
  if (draft.id !== undefined) {
    const gone = button(
      tr('editor.delete'),
      () =>
        confirmSheet({
          title: trf('editor.deleteTitle', { name: draft.name }),
          text: tr('editor.deleteText'),
          action: tr('editor.delete'),
          opener: gone,
          onConfirm: async () => {
            const id = draft.id;
            const ok = await change(
              'DELETE',
              `/api/stage/layouts/${id}`,
              undefined,
              tr('editor.deleted'),
            );
            if (ok) {
              layoutDraft = null;
              picked = new Set();
              drawScene();
            }
            return ok;
          },
        }),
      'ghost push',
    );
    gone.setAttribute('aria-haspopup', 'dialog');
    bar.append(gone);
  }
  pane.append(bar);
  return pane;
}
