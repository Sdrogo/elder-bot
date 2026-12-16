/* global document, window, structuredClone */
// Scena OBS, the tab Cornici: the frame themes, the theme editor with its live preview, and each
// character's theme and colour. A classic script; see text.js.

// The tab "Cornici": the theme of the frames around the webcams, with a live preview of the
// real scene. The theme picked and the changes made stay across the page's redraws.
let framesSel = null;
let framesDraft = null;
let framesOpen = {
  shape: true,
  symbol: false,
  color: true,
  motion: false,
};

const FRAME_CHOICES = {
  corners: ['round', 'chamfer', 'notch', 'square'],
  band: ['solid', 'glass', 'none'],
  name: ['left', 'center', 'tag'],
  symbol: ['plate', 'medal', 'shield', 'drop', 'none'],
  symbolColor: ['clan', 'accent', 'gold', 'white'],
  portrait: ['round', 'octagon', 'rounded', 'none'],
  colorFrom: ['clan', 'sect', 'custom', 'character'],
  accent: ['solid', 'gradient'],
  motion: ['none', 'rotate', 'comet', 'breathe', 'sparkle'],
};

const sameLook = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** A theme drawn small: the band, the line in its colours, the portrait's shape. */
function frameSketch(look) {
  const F = window.ELDER?.frames;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 160 112');
  svg.setAttribute('class', 'frame-sketch');
  svg.setAttribute('aria-hidden', 'true');
  if (!F) return svg;
  const add = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    svg.append(n);
    return n;
  };
  const colors = F.accentColors(look, { clanHue: '#b3446c', sect: 'camarilla', own: null });
  const id = `sk${Math.random().toString(36).slice(2, 8)}`;
  const defs = add('defs', {});
  const g = document.createElementNS(NS, 'linearGradient');
  g.setAttribute('id', id);
  g.setAttribute('x1', '0');
  g.setAttribute('y1', '0');
  g.setAttribute('x2', '1');
  g.setAttribute('y2', '1');
  (colors.length > 1 ? colors : [colors[0], colors[0]]).forEach((c, i, all) => {
    const stop = document.createElementNS(NS, 'stop');
    stop.setAttribute('offset', String(i / (all.length - 1)));
    stop.setAttribute('stop-color', c);
    g.append(stop);
  });
  defs.append(g);
  const corners = look.corners;
  const camKind = corners === 'chamfer' ? 'chamfer' : corners === 'square' ? 'square' : 'round';
  const outerR = look.radius * (corners === 'chamfer' ? 1.6 : 1.1);
  const camR = corners === 'notch' ? 0 : look.radius * (corners === 'chamfer' ? 1.2 : 0.4);
  const cam = F.rectPath(10, 22, 140, 64, camR, camKind);
  add('path', { d: cam, fill: '#3a3344' });
  if (look.band !== 'none') {
    add('path', {
      d: `${F.rectPath(4, 4, 152, 104, outerR, corners)}${cam}`,
      'fill-rule': 'evenodd',
      fill: look.band === 'glass' ? 'rgba(14,10,22,.6)' : '#120e16',
    });
  }
  add('path', {
    d: F.rectPath(9, 21, 142, 66, camR + 1, camKind),
    fill: 'none',
    stroke: `url(#${id})`,
    'stroke-width': 0.8 + look.line * 0.5,
  });
  if (look.band !== 'none' && look.theme !== 'filo' && look.theme !== 'passe') {
    add('path', {
      d: F.rectPath(4.5, 4.5, 151, 103, outerR, corners),
      fill: 'none',
      stroke: `url(#${id})`,
      'stroke-width': 1,
    });
  }
  const nameX = look.name === 'center' ? 80 : look.name === 'tag' ? 34 : 30;
  if (look.name === 'tag')
    add('rect', { x: 14, y: 15, width: 44, height: 12, rx: 6, fill: '#0c0a0f', stroke: colors[0] });
  add('rect', {
    x: nameX - 16,
    y: 9 + (look.name === 'tag' ? 10 : 0),
    width: 32,
    height: 4,
    rx: 2,
    fill: '#ece6dc',
    opacity: 0.85,
  });
  if (look.portrait !== 'none') {
    const s = 10 + look.portraitSize * 3;
    const x = 12;
    const y = 104 - s;
    const attrs = { fill: '#6a5a66', stroke: `url(#${id})`, 'stroke-width': 1.5 };
    if (look.portrait === 'round')
      add('circle', { cx: x + s / 2, cy: y + s / 2, r: s / 2, ...attrs });
    else if (look.portrait === 'rounded')
      add('rect', { x, y, width: s, height: s, rx: s * 0.22, ...attrs });
    else add('path', { d: F.rectPath(x, y, s, s, s * 0.29, 'chamfer'), ...attrs });
  }
  for (let i = 0; i < 4; i++) {
    add('rect', {
      x: 52 + i * 24,
      y: 96,
      width: 16,
      height: 6,
      rx: 1,
      fill: ['#e9dfcc', '#9fb4e6', '#c0262d', '#3fae4a'][i],
      opacity: 0.8,
    });
  }
  return svg;
}

/**
 * The tab «Cornici» (scena-cornici): the preview on top shows the theme chosen; a tap on a theme
 * only chooses it and posts its look to the preview, which never reloads. «Metti in onda» under
 * the chosen theme changes OBS. The side column changes the chosen theme, and each character's.
 */
function framesPane(pages) {
  const F = pages.frames;
  if (!F) return { main: [] };
  const lookOf = (ref) => {
    if (F.presets[ref]) return F.presets[ref];
    const id = Number(String(ref).slice('saved:'.length));
    return F.saved.find((t) => t.id === id)?.look;
  };
  if (!framesSel || !lookOf(framesSel)) {
    framesSel = F.onAir;
    framesDraft = null;
  }
  if (!framesDraft) framesDraft = structuredClone(lookOf(framesSel));
  const savedTheme = () =>
    String(framesSel).startsWith('saved:')
      ? F.saved.find((t) => `saved:${t.id}` === framesSel)
      : undefined;
  const themeName = (ref) =>
    F.presets[ref]
      ? tr(`frames.theme.${ref}`)
      : (F.saved.find((t) => `saved:${t.id}` === ref)?.name ?? '');
  const dirty = () => !sameLook(framesDraft, lookOf(framesSel));
  const editorBox = sceneCard(`${tr('frames.edit')}: ${themeName(framesSel)}`, {
    className: 'frames-editor',
  });
  editorBox.id = 'frames-editor';
  editorBox.tabIndex = -1;

  const showPreviewWords = () => {
    if (!preview) return;
    preview.title.textContent = trf('frames.previewOf', { name: themeName(framesSel) });
    preview.tag.hidden = true;
    preview.note.textContent =
      framesSel === F.onAir && !dirty()
        ? tr('frames.previewSame')
        : trf('frames.previewStill', { name: liveThemeName(pages) });
  };

  // The themes: the six ready ones, then the Storyteller's own.
  const refs = [...F.themes, ...F.saved.map((t) => `saved:${t.id}`)];
  const cards = el('div', 'frames-cards');
  const chosenActions = el('div', 'frames-pick-actions');
  for (const ref of refs) {
    const chosen = ref === framesSel;
    const item = el('div', `frames-item${chosen ? ' selected' : ''}`);
    item.dataset.card = `theme:${ref}`;
    const pick = button(
      '',
      () => {
        framesSel = ref;
        framesDraft = structuredClone(lookOf(ref));
        drawScene();
      },
      'frames-card',
    );
    pick.dataset.focus = 'pick';
    pick.setAttribute('aria-pressed', String(chosen));
    const text = el('span', 'frames-text');
    text.append(el('strong', '', themeName(ref)));
    if (F.presets[ref]) text.append(el('span', 'note', tr(`frames.desc.${ref}`)));
    else text.append(el('span', 'note', tr('frames.mineDesc')));
    pick.append(frameSketch(chosen ? framesDraft : lookOf(ref)), text);
    if (ref === F.onAir) pick.append(el('span', 'tag live', tr('onair.live')));
    item.append(pick);
    if (chosen) item.append(chosenActions);
    cards.append(item);
  }
  const drawChosenActions = () => {
    const items = [];
    const edit = button(tr('frames.edit'), () => {
      editorBox.scrollIntoView({ block: 'start', behavior: 'smooth' });
      editorBox.focus({ preventScroll: true });
    });
    edit.dataset.focus = 'edit';
    if (dirty()) {
      chosenActions.replaceChildren(el('p', 'note', tr('frames.dirtyNote')), edit);
      return;
    }
    if (framesSel !== F.onAir) {
      const go = button(
        tr('frames.put'),
        () =>
          busy(go, tr('working'), () =>
            change(
              'POST',
              '/api/stage/frame',
              { theme: framesSel },
              {
                title: trf('frames.done', { name: themeName(framesSel) }),
                detail: tr('frames.doneDetail'),
              },
            ),
          ),
        'primary',
      );
      go.dataset.focus = 'use';
      items.push(go);
    }
    items.push(edit);
    const row = el('div', 'actions');
    row.append(...items);
    chosenActions.replaceChildren(
      row,
      ...(framesSel !== F.onAir ? [el('p', 'note', tr('frames.putNote'))] : []),
    );
  };

  // Changes to the theme chosen: seen at once in the preview, on the scene only when saved.
  const status = el('span', 'note frames-status');
  editorBox.querySelector('.scene-card-head').append(status);
  const controls = [];
  const changed = () => {
    sendPreviewLook();
    status.textContent = dirty() ? tr('frames.changed') : '';
    for (const sync of controls) sync();
    drawActions();
    drawChosenActions();
    showPreviewWords();
    const sketch = cards.querySelector('.frames-item.selected .frame-sketch');
    if (sketch) sketch.replaceWith(frameSketch(framesDraft));
  };
  const seg = (key) => {
    const choice = choiceSeg(
      tr(`frames.${key}`),
      FRAME_CHOICES[key].map((id) => [id, tr(`frames.${key}.${id}`)]),
      framesDraft[key],
      (id) => {
        framesDraft[key] = id;
        changed();
      },
    );
    controls.push(() => choice.set(framesDraft[key]));
    const wrap = el('div', 'field');
    wrap.append(el('span', '', tr(`frames.${key}`)), choice.box);
    return wrap;
  };
  const number = (key, min, max) => {
    const input = el('input');
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.inputMode = 'numeric';
    input.addEventListener('input', () => {
      const v = Math.round(Number(input.value));
      if (Number.isFinite(v) && v >= min && v <= max) {
        framesDraft[key] = v;
        changed();
      }
    });
    input.addEventListener('change', () => {
      input.value = String(framesDraft[key]);
    });
    controls.push(() => {
      if (document.activeElement !== input) input.value = String(framesDraft[key]);
    });
    return field(tr(`frames.${key}`), input);
  };
  const row = (...items) => {
    const r = el('div', 'frames-row');
    r.append(...items);
    return r;
  };
  const group = (id, label, ...items) => {
    const d = el('details', 'slots');
    d.open = framesOpen[id];
    d.addEventListener('toggle', () => (framesOpen[id] = d.open));
    d.append(el('summary', '', tr(label)), ...items);
    return d;
  };

  // Colours: one to three, for a chosen colour; their own row of pickers.
  const colorRow = el('div', 'frames-colors');
  const drawColors = () => {
    colorRow.replaceChildren(
      ...framesDraft.colors.map((c, i) => {
        const input = el('input');
        input.type = 'color';
        input.value = c;
        input.setAttribute('aria-label', `${tr('frames.colors')} ${i + 1}`);
        input.addEventListener('input', () => {
          framesDraft.colors[i] = input.value;
          changed();
        });
        return input;
      }),
    );
    if (framesDraft.colors.length < 3) {
      colorRow.append(
        button(
          tr('frames.addColor'),
          () => {
            framesDraft.colors.push(framesDraft.colors.at(-1));
            drawColors();
            changed();
          },
          'small',
        ),
      );
    }
    if (framesDraft.colors.length > 1) {
      colorRow.append(
        button(
          tr('frames.removeColor'),
          () => {
            framesDraft.colors.pop();
            drawColors();
            changed();
          },
          'small',
        ),
      );
    }
  };
  drawColors();
  const colorsField = el('div', 'field');
  colorsField.append(el('span', '', tr('frames.colors')), colorRow);
  controls.push(() => {
    colorsField.hidden = framesDraft.colorFrom !== 'custom';
  });
  // Movement and reactions: the speed only matters with a movement chosen.
  const speedRow = row(number('speed', 1, 5));
  const motionNote = el('p', 'note', tr('frames.motionNote'));
  controls.push(() => {
    speedRow.hidden = framesDraft.motion === 'none';
  });
  const reactions = el('input');
  reactions.type = 'checkbox';
  reactions.addEventListener('change', () => {
    framesDraft.reactions = reactions.checked;
    changed();
  });
  controls.push(() => {
    reactions.checked = framesDraft.reactions !== false;
  });
  const reactionsCheck = el('label', 'check');
  reactionsCheck.append(reactions, el('span', '', tr('frames.reactions')));
  const characterNote = el('p', 'note', tr('frames.characterNote'));
  controls.push(() => {
    characterNote.hidden = framesDraft.colorFrom !== 'character';
  });

  editorBox.append(
    group(
      'shape',
      'frames.shape',
      seg('corners'),
      seg('band'),
      seg('name'),
      row(number('radius', 0, 10), number('line', 1, 5), number('glow', 0, 3)),
    ),
    group(
      'symbol',
      'frames.symbolPortrait',
      seg('symbol'),
      seg('symbolColor'),
      seg('portrait'),
      row(number('portraitSize', 1, 5)),
      el('p', 'note', tr('frames.portraitNote')),
    ),
    group('color', 'frames.color', seg('colorFrom'), colorsField, characterNote, seg('accent')),
    group('motion', 'frames.motionGroup', seg('motion'), speedRow, motionNote, reactionsCheck),
  );

  // Save the own theme (and put it on air), save as a new theme, undo, delete.
  const actions = el('div', 'actions frames-actions');
  const drawActions = () => {
    const own = savedTheme();
    const changedNow = dirty();
    const items = [];
    if (changedNow && own) {
      const save = button(
        tr('frames.save'),
        () =>
          busy(save, tr('working'), () =>
            change(
              'POST',
              '/api/stage/frame-themes',
              { id: own.id, name: own.name, look: framesDraft, use: true },
              trf('frames.done', { name: own.name }),
            ),
          ),
        'primary',
      );
      items.push(save);
    }
    if (changedNow || !own) {
      const name = el('input');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = tr('frames.newName');
      name.setAttribute('aria-label', tr('frames.newName'));
      const saveNew = button(
        tr('frames.saveNew'),
        () =>
          busy(saveNew, tr('working'), async () => {
            const text = name.value.trim();
            if (!text) return name.focus();
            const result = await send(
              'POST',
              '/api/stage/frame-themes',
              { name: text, look: framesDraft, use: true },
              { duplicate: 'frames.duplicate', limit: 'frames.limit' },
            );
            if (!result.ok) {
              if (!result.gone) toast(result.message, { error: true });
              return;
            }
            framesSel = `saved:${result.data.theme.id}`;
            framesDraft = null;
            await loadPanel();
            toast(trf('frames.done', { name: text }));
          }),
        changedNow && !own ? 'primary' : '',
      );
      const saveBox = el('div', 'frames-save');
      saveBox.append(name, saveNew);
      items.push(saveBox);
    }
    if (changedNow) {
      items.push(
        button(tr('frames.undo'), () => {
          framesDraft = structuredClone(lookOf(framesSel));
          drawColors();
          changed();
        }),
      );
    }
    if (own && !changedNow) {
      const remove = button(
        tr('frames.delete'),
        () =>
          confirmSheet({
            title: trf('frames.deleteTitle', { name: own.name }),
            text: tr('frames.deleteText'),
            action: tr('frames.delete'),
            opener: remove,
            onConfirm: async () => {
              const ok = await change(
                'DELETE',
                `/api/stage/frame-themes/${own.id}`,
                undefined,
                tr('frames.deleted'),
              );
              if (ok) {
                framesSel = null;
                framesDraft = null;
                drawScene();
              }
              return ok;
            },
          }),
        'ghost',
      );
      remove.setAttribute('aria-haspopup', 'dialog');
      items.push(remove);
    }
    actions.replaceChildren(...items);
  };
  editorBox.append(actions);

  // Each character's own theme and colour, saved at once.
  const people = el('div', 'frames-people');
  const peopleStatus = saveStatus();
  if (!F.characters.length) people.append(el('p', 'note', tr('frames.noCharacters')));
  for (const c of F.characters) {
    const line = el('div', 'frames-person');
    const themeSelect = el('select');
    themeSelect.setAttribute('aria-label', `${c.name}: ${tr('frames.themes')}`);
    const options = [['', tr('frames.tableTheme')], ...refs.map((r) => [r, themeName(r)])];
    for (const [value, label] of options) {
      const o = el('option', '', label);
      o.value = value;
      if ((c.theme ?? '') === value) o.selected = true;
      themeSelect.append(o);
    }
    themeSelect.addEventListener('change', async () => {
      const theme = themeSelect.value || null;
      const body = { id: c.id, theme };
      if (await saveSetting(peopleStatus, '/api/stage/frame-character', body, [themeSelect])) {
        c.theme = theme;
      } else themeSelect.value = c.theme ?? '';
    });
    const clanHue = window.ELDER.CLANS[c.clan]?.hue || '#8a8580';
    const color = el('input');
    color.type = 'color';
    color.value = c.color ?? clanHue;
    color.setAttribute('aria-label', `${c.name}: ${tr('frames.colors')}`);
    const reset = button(
      tr('frames.clanColor'),
      async () => {
        const body = { id: c.id, color: null };
        if (await saveSetting(peopleStatus, '/api/stage/frame-character', body, [reset])) {
          c.color = null;
          color.value = clanHue;
          reset.hidden = true;
        }
      },
      'small',
    );
    color.addEventListener('change', async () => {
      const body = { id: c.id, color: color.value };
      if (await saveSetting(peopleStatus, '/api/stage/frame-character', body, [color])) {
        c.color = color.value;
        reset.hidden = false;
      } else color.value = c.color ?? clanHue;
    });
    reset.hidden = !c.color;
    const who = el('div', 'frames-who');
    who.append(
      el('strong', '', c.name),
      el('span', 'note', window.ELDER.CLANS[c.clan]?.name ?? ''),
    );
    line.append(who, themeSelect, color, reset);
    people.append(line);
  }
  const charactersBox = sceneCard(tr('frames.characters'), { status: peopleStatus });
  charactersBox.append(el('p', 'note', tr('frames.charactersNote')), people);

  // The Stream Deck keys of the frames are in Indirizzi, with every other key (AC18).
  const deckLine = el('div', 'deck-line');
  const toLinks = button(tr('frames.toLinks'), () => {
    deckOpen = 'frames';
    openSceneTab('links', true);
  });
  deckLine.append(el('p', 'note', tr('frames.deckWhere')), toLinks);

  changed();
  return {
    main: [el('h3', 'frames-title', tr('frames.themes')), cards, deckLine],
    side: [editorBox, charactersBox],
  };
}
