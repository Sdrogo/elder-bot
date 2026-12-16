/* global document, window, structuredClone, setTimeout, clearTimeout */
// Scena OBS, the tab Cornici: the frame themes in groups, the theme editor with its live preview,
// and each character's theme and colour. A classic script; see text.js.

// The tab "Cornici": the theme of the frames around the webcams, with a live preview of the
// real scene. The theme picked, the changes made and the groups open stay across the page's
// redraws; they start from the width of the page (#126: above 760 px more is open).
let framesSel = null;
let framesDraft = null;
let framesOpen = null;
let framesGroupsOpen = null;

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
  // #126: the name, the ornaments and the texture (FrameLook in src/state/frames.ts).
  nameFont: ['fell', 'cinzel', 'cormorant', 'playfair', 'pirata', 'barlow', 'oswald'],
  plate: ['name', 'clan', 'player'],
  longName: ['fit', 'wrap', 'cut'],
  ornament: [
    'none',
    'theme',
    'curl',
    'studs',
    'arch',
    'laurel',
    'claw',
    'sigil',
    'ankh',
    'barbed',
    'thorns',
    'acanthus',
    'bolts',
    'flourish',
    'lead',
    'deco',
  ],
  texture: ['none', 'stone', 'leather', 'metal', 'parchment', 'damask', 'grain'],
};

/** The families of the name fonts, as their tiles show them. */
const FRAME_FONT_NAMES = {
  fell: 'IM Fell English SC',
  cinzel: 'Cinzel',
  cormorant: 'Cormorant SC',
  playfair: 'Playfair Display SC',
  pirata: 'Pirata One',
  barlow: 'Barlow Condensed',
  oswald: 'Oswald',
};

/** The ready themes' groups, in the picker's order (HANDOFF «The Cornici tab»). */
const FRAME_GROUPS = [
  ['attuali', ['passe', 'elysium', 'reliq', 'filo', 'neon', 'vitae']],
  ['clan', ['gotico', 'corte', 'bestiale', 'occulto']],
  ['sette', ['camarilla', 'anarch', 'sabbat']],
  ['atmosfere', ['barocco', 'industriale', 'pergamena', 'vetrata', 'noir']],
];

/** The editor's groups, in order, and whether each starts open (question 5 of #126 PR 2). */
const FRAME_EDIT_GROUPS = ['shape', 'name', 'orn', 'symbol', 'color', 'motion'];

/** The most own themes a Storyteller saves (MAX_FRAME_THEMES in src/state/frames.ts). */
const MAX_OWN_FRAMES = 10;

const sameLook = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const framesWide = () => window.matchMedia('(min-width: 761px)').matches;

/**
 * The names the preview shows on a draft with «Nome e giocatore», by frame (frame.js
 * previewPlate): the players of the Chronicle on air and the Storyteller's own (#126 PR 2).
 */
function framesPreviewNames(F) {
  if (!F) return null;
  const names = {};
  for (const c of F.characters ?? []) if (c.player) names[`pg:${c.scene}`] = c.player;
  if (F.storyteller) names.storyteller = F.storyteller;
  return names;
}

/**
 * A row of tiles to pick one of (fonts, ornaments, textures): role=radiogroup, one Tab stop,
 * the arrows choose (HANDOFF «The Cornici tab»).
 */
function frameTiles(label, ids, render, value, onPick, className = '') {
  const box = el('div', `frame-tiles ${className}`.trim());
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', label);
  const tiles = ids.map((id) => {
    const b = el('button', 'frame-tile');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.id = id;
    b.dataset.focus = `${label}:${id}`;
    render(b, id);
    b.addEventListener('click', () => onPick(id));
    return b;
  });
  const set = (v) => {
    const any = tiles.some((b) => b.dataset.id === v);
    tiles.forEach((b, i) => {
      const on = b.dataset.id === v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (!any && i === 0) ? 0 : -1;
    });
  };
  box.addEventListener('keydown', (event) => {
    const at = tiles.indexOf(document.activeElement);
    if (at < 0) return;
    const to = UI.tabMove(event.key, at, tiles.length);
    if (to === null) return;
    event.preventDefault();
    tiles[to].focus();
    tiles[to].click();
  });
  box.append(...tiles);
  set(value);
  return { box, set, tiles };
}

/**
 * The tab «Cornici» (scena-cornici): the preview on top shows the theme chosen; a tap on a theme
 * only chooses it and posts its look to the preview, which never reloads. «Metti in onda» under
 * the chosen theme's row changes OBS. The side column changes the chosen theme, and each
 * character's.
 */
function framesPane(pages) {
  const F = pages.frames;
  if (!F) return { main: [] };
  const P = window.ELDER.frames;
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
  const wide = framesWide();
  const words = { name: 'Corvo', player: tr('frames.samplePlayer') };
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

  // The themes: four groups of ready ones, then the Storyteller's own, each a <details>.
  const mine = F.saved.map((t) => `saved:${t.id}`);
  const groups = [
    ...FRAME_GROUPS.map(([id, refs]) => [id, refs.filter((r) => F.presets[r])]),
    ['tuoi', mine],
  ];
  const groupOf = (ref) => groups.find(([, list]) => list.includes(ref))?.[0];
  if (!framesGroupsOpen) {
    // Above 760 px every group starts open; on a phone the one on air and the chosen one.
    framesGroupsOpen = Object.fromEntries(
      groups.map(([id]) => [id, wide || id === groupOf(F.onAir) || id === groupOf(framesSel)]),
    );
  }
  const swatchOf = (look) => {
    const colors = P.accentColors(look, {
      clanHue: window.ELDER.CLANS.brujah?.hue || '#b8352c',
      sect: 'camarilla',
      own: null,
    });
    const sw = el('i', 'sw');
    sw.style.background =
      colors.length > 1 ? `linear-gradient(135deg, ${colors.join(', ')})` : colors[0];
    return sw;
  };
  const chosenActions = el('div', 'frames-pick-actions');
  let chosenPic = null;
  const chips = el('nav', 'frames-chips');
  chips.setAttribute('aria-label', tr('frames.groupsLabel'));
  const groupBoxes = groups.map(([id, list]) => {
    const d = el('details', 'tgroup');
    d.id = `frames-group-${id}`;
    d.open = !!framesGroupsOpen[id];
    const summary = el('summary', 'tgroup-head');
    const title = el('span', 'tg-title');
    const onAirHere = list.includes(F.onAir);
    const chosenHere = list.includes(framesSel);
    const count =
      id === 'tuoi'
        ? trf('frames.ofTen', { n: list.length })
        : trf(list.length === 1 ? 'frames.countOne' : 'frames.count', { n: list.length });
    const extra = onAirHere ? tr('frames.oneOnAir') : chosenHere ? tr('frames.oneChosen') : '';
    title.append(
      el('strong', '', tr(`frames.group.${id}`)),
      el('span', 'note', extra ? `${count} · ${extra}` : count),
    );
    const peek = el('span', 'tg-peek');
    peek.setAttribute('aria-hidden', 'true');
    peek.append(...list.map((ref) => swatchOf(lookOf(ref))));
    const names = el('span', 'tg-names note', list.map(themeName).join(' · '));
    summary.append(title, peek, names);
    const body = el('div', 'tg-body');
    if (id === 'clan' || id === 'sette') body.append(el('p', 'note', tr(`frames.groupNote.${id}`)));
    if (id === 'tuoi' && !list.length) body.append(el('p', 'note', tr('frames.noMine')));
    const grid = el('div', 'frames-cards');
    for (const ref of list) {
      const chosen = ref === framesSel;
      const pick = el('button', `frames-card${chosen ? ' selected' : ''}`);
      pick.type = 'button';
      pick.dataset.card = `theme:${ref}`;
      pick.dataset.focus = 'pick';
      pick.setAttribute('aria-pressed', String(chosen));
      if (F.presets[ref]) pick.title = tr(`frames.desc.${ref}`);
      pick.addEventListener('click', () => {
        framesSel = ref;
        framesDraft = structuredClone(lookOf(ref));
        drawScene();
      });
      const pic = P.thumbnail(structuredClone(chosen ? framesDraft : lookOf(ref)), words);
      if (chosen) chosenPic = pic;
      const name = el('span', 'frames-text');
      name.append(el('strong', '', themeName(ref)));
      if (ref === F.onAir) name.append(el('span', 'tag live', tr('onair.live')));
      pick.append(pic, name);
      grid.append(pick);
      // The actions span the grid's row under the chosen card (dense packing fills the rest of
      // its row with the cards after it).
      if (chosen) grid.append(chosenActions);
    }
    body.append(grid);
    d.append(summary, body);
    d.addEventListener('toggle', () => (framesGroupsOpen[id] = d.open));
    const chip = button('', () => {
      d.open = true;
      d.scrollIntoView({ block: 'start', behavior: 'smooth' });
      summary.focus({ preventScroll: true });
    });
    chip.className = 'chip';
    chip.append(tr(`frames.group.${id}`), el('span', 'n', String(list.length)));
    if (chosenHere) chip.setAttribute('aria-current', 'true');
    chips.append(chip);
    return d;
  });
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
  // The tiles of the ornaments and textures draw the draft too: at most once per moment, since
  // a colour picker sends a change for every step of the drag.
  const tilePics = [];
  let tileTimer = 0;
  const drawTiles = () => {
    clearTimeout(tileTimer);
    tileTimer = setTimeout(() => {
      for (const [pic, over] of tilePics) pic.draw({ ...structuredClone(framesDraft), ...over });
    }, 120);
  };
  const changed = () => {
    sendPreviewLook();
    status.textContent = dirty() ? tr('frames.changed') : '';
    for (const sync of controls) sync();
    drawActions();
    drawChosenActions();
    showPreviewWords();
    if (chosenPic) chosenPic.draw(structuredClone(framesDraft));
    drawTiles();
  };
  const fieldOf = (key, control) => {
    const wrap = el('div', 'field');
    wrap.append(el('span', '', tr(`frames.${key}`)), control);
    return wrap;
  };
  const seg = (key, ids = FRAME_CHOICES[key]) => {
    const choice = choiceSeg(
      tr(`frames.${key}`),
      ids.map((id) => [id, tr(`frames.${key}.${id}`)]),
      framesDraft[key],
      (id) => {
        framesDraft[key] = id;
        changed();
      },
    );
    controls.push(() => choice.set(framesDraft[key]));
    return fieldOf(key, choice.box);
  };
  // Sizes 1-5: a .seg of five, each with «Grandezza N di 5» (HANDOFF).
  const sizes = (key, face) => {
    const choice = choiceSeg(
      tr(`frames.${key}`),
      [1, 2, 3, 4, 5].map((n) => [String(n), face(n)]),
      String(framesDraft[key]),
      (id) => {
        framesDraft[key] = Number(id);
        changed();
      },
    );
    choice.box.classList.add('frames-sizes');
    choice.buttons.forEach((b, i) => {
      b.setAttribute('aria-label', trf('frames.sizeOf', { n: i + 1 }));
    });
    controls.push(() => choice.set(String(framesDraft[key])));
    return { field: fieldOf(key, choice.box), choice };
  };
  // − value + (the mockups' steppers, #126 PR 2): corner size, line, glow, portrait, speed.
  const stepper = (key, min, max) => {
    const s = sceneStepper(
      tr(`frames.${key}`),
      framesDraft[key],
      { min, max, step: 1 },
      String,
      (v) => {
        framesDraft[key] = v;
        s.set(v);
        changed();
      },
    );
    s.box.classList.add('frames-stepper');
    s.minus.setAttribute('aria-label', `${tr(`frames.${key}`)}: ${tr('frames.less')}`);
    s.plus.setAttribute('aria-label', `${tr(`frames.${key}`)}: ${tr('frames.more')}`);
    controls.push(() => s.set(framesDraft[key]));
    const wrap = el('div', 'field-line');
    wrap.append(el('span', '', tr(`frames.${key}`)), s.box);
    return wrap;
  };
  const row = (...items) => {
    const r = el('div', 'frames-row');
    r.append(...items);
    return r;
  };
  if (!framesOpen) {
    framesOpen = Object.fromEntries(
      FRAME_EDIT_GROUPS.map((id) => [
        id,
        id === 'shape' || (wide && (id === 'name' || id === 'orn')),
      ]),
    );
  }
  const group = (id, ...items) => {
    const d = el('details', 'slots frames-group');
    d.open = framesOpen[id];
    d.addEventListener('toggle', () => (framesOpen[id] = d.open));
    const summary = el('summary');
    summary.append(
      el('strong', '', tr(`frames.groupEdit.${id}`)),
      el('span', 'note', tr(`frames.groupHint.${id}`)),
    );
    d.append(summary, ...items);
    return d;
  };

  // The name: font tiles, size, position, plate and long names.
  const fonts = frameTiles(
    tr('frames.nameFont'),
    FRAME_CHOICES.nameFont,
    (b, id) => {
      const sample = el('span', 'tile-font', 'Corvo');
      sample.style.fontFamily = window.ELDER.framekit.NAME_FONTS[id];
      b.append(sample, el('span', 'tile-name', FRAME_FONT_NAMES[id]));
    },
    framesDraft.nameFont,
    (id) => {
      framesDraft.nameFont = id;
      changed();
    },
    'fonts',
  );
  controls.push(() => fonts.set(framesDraft.nameFont));
  const nameSize = sizes('nameSize', () => 'A');
  const syncSizeFont = () => {
    const family = window.ELDER.framekit.NAME_FONTS[framesDraft.nameFont];
    nameSize.choice.buttons.forEach((b, i) => {
      b.style.fontFamily = family;
      b.style.fontSize = `${12 + i * 2.5}px`;
    });
  };
  controls.push(syncSizeFont);
  // What the plate says: radio rows with a hint on a phone, a .seg and one note above 760 px.
  let plateField;
  if (wide) {
    plateField = seg('plate');
  } else {
    const list = el('div', 'frames-radios');
    list.setAttribute('role', 'radiogroup');
    list.setAttribute('aria-label', tr('frames.plate'));
    const inputs = FRAME_CHOICES.plate.map((id) => {
      const label = el('label', 'radio-row');
      const input = el('input');
      input.type = 'radio';
      input.name = 'frames-plate';
      input.value = id;
      input.addEventListener('change', () => {
        framesDraft.plate = id;
        changed();
      });
      const text = el('span');
      text.append(
        el('strong', '', tr(`frames.plate.${id}`)),
        el('span', 'note', tr(`frames.plateHint.${id}`)),
      );
      label.append(input, text);
      list.append(label);
      return input;
    });
    controls.push(() => inputs.forEach((i) => (i.checked = i.value === framesDraft.plate)));
    plateField = fieldOf('plate', list);
  }
  const plateNote = el('p', 'note warn', tr(wide ? 'frames.playerNoteWide' : 'frames.playerNote'));
  controls.push(() => (plateNote.hidden = framesDraft.plate !== 'player'));
  const longHint = el('p', 'note');
  controls.push(() => (longHint.textContent = tr(`frames.longNameHint.${framesDraft.longName}`)));

  // Ornaments and texture: tiles that draw the real top-left corner of the draft.
  const ornLabel = (id) => {
    if (id !== 'theme') return tr(`frames.ornament.${id}`);
    const own = window.ELDER.framekit.ornamentOf(
      { ...framesDraft, ornament: 'theme' },
      { countOwn: true },
    );
    return own.kind === 'none' ? tr('frames.ornament.themeNone') : tr('frames.ornament.theme');
  };
  const ornaments = frameTiles(
    tr('frames.ornament'),
    FRAME_CHOICES.ornament,
    (b, id) => {
      const over = { ornament: id };
      const pic = P.cornerTile({ ...structuredClone(framesDraft), ...over }, words);
      tilePics.push([pic, over]);
      const name = el('span', 'tile-name', ornLabel(id));
      b.append(pic, name);
      if (id === 'theme') controls.push(() => (name.textContent = ornLabel(id)));
    },
    framesDraft.ornament,
    (id) => {
      framesDraft.ornament = id;
      changed();
    },
    'corners',
  );
  controls.push(() => ornaments.set(framesDraft.ornament));
  const ornNote = el('p', 'note', tr('frames.ornamentNoBand'));
  controls.push(() => (ornNote.hidden = framesDraft.band !== 'none'));
  const textures = frameTiles(
    tr('frames.texture'),
    FRAME_CHOICES.texture,
    (b, id) => {
      // Texture tiles leave the symbol out, so the band shows (HANDOFF).
      const over = { texture: id, symbol: 'none' };
      const pic = P.cornerTile({ ...structuredClone(framesDraft), ...over }, words);
      tilePics.push([pic, over]);
      b.append(pic, el('span', 'tile-name', tr(`frames.texture.${id}`)));
    },
    framesDraft.texture,
    (id) => {
      framesDraft.texture = id;
      changed();
    },
    'corners',
  );
  controls.push(() => textures.set(framesDraft.texture));
  const textureField = fieldOf('texture', textures.box);
  // With no band there is no texture: a note in its place; the value stays (AC8).
  const textureNote = el('p', 'note', tr('frames.textureNoBand'));
  controls.push(() => {
    const none = framesDraft.band === 'none';
    textureField.hidden = none;
    textureNote.hidden = !none;
  });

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
  const speedRow = row(stepper('speed', 1, 5));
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
    group('shape', seg('corners'), seg('band'), el('div', 'frames-steppers')),
    group(
      'name',
      fieldOf('nameFont', fonts.box),
      nameSize.field,
      seg('name'),
      plateField,
      plateNote,
      seg('longName'),
      longHint,
    ),
    group(
      'orn',
      fieldOf('ornament', ornaments.box),
      ornNote,
      sizes('ornamentSize', (n) => String(n)).field,
      textureField,
      textureNote,
    ),
    group(
      'symbol',
      seg('symbol'),
      seg('symbolColor'),
      seg('portrait'),
      row(stepper('portraitSize', 1, 5)),
      el('p', 'note', tr('frames.portraitNote')),
    ),
    group('color', seg('colorFrom'), colorsField, characterNote, seg('accent')),
    group('motion', seg('motion'), speedRow, motionNote, reactionsCheck),
  );
  editorBox
    .querySelector('.frames-steppers')
    .append(stepper('radius', 0, 10), stepper('line', 1, 5), stepper('glow', 0, 3));

  // Save the own theme (and put it on air), save as a new theme, undo, delete.
  const actions = el('div', 'frames-actions');
  const drawActions = () => {
    const own = savedTheme();
    const changedNow = dirty();
    const full = F.saved.length >= MAX_OWN_FRAMES;
    const items = [];
    const buttons = [];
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
      buttons.push(save);
    }
    if (changedNow || !own) {
      const name = el('input');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = tr('frames.newName');
      name.disabled = full;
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
        changedNow && !own && !full ? 'primary' : '',
      );
      // Ten own themes: no new one until one is deleted (question 4); «Salva» still works.
      saveNew.disabled = full;
      items.push(field(tr('frames.newName'), name));
      buttons.push(saveNew);
    }
    if (changedNow) {
      buttons.push(
        button(
          tr('frames.undo'),
          () => {
            framesDraft = structuredClone(lookOf(framesSel));
            drawColors();
            changed();
          },
          'ghost',
        ),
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
      buttons.push(remove);
    }
    const line = el('div', 'actions');
    line.append(...buttons);
    if (buttons.length) items.push(line);
    if (changedNow || !own) {
      items.push(el('p', 'note', tr(full ? 'frames.limitNote' : 'frames.saveNote')));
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
    const option = (value, label) => {
      const o = el('option', '', label);
      o.value = value;
      if ((c.theme ?? '') === value) o.selected = true;
      return o;
    };
    themeSelect.append(option('', tr('frames.tableTheme')));
    // The themes in the picker's groups (question 7).
    for (const [id, list] of groups) {
      if (!list.length) continue;
      const og = el('optgroup');
      og.label = tr(`frames.group.${id}`);
      og.append(...list.map((r) => option(r, themeName(r))));
      themeSelect.append(og);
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
    main: [el('h3', 'frames-title', tr('frames.themes')), chips, ...groupBoxes, deckLine],
    side: [editorBox, charactersBox],
  };
}
