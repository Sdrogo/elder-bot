/* global document, window, fetch, FormData, location, createImageBitmap */
// Personaggi: the character cards and their trackers (Narratore's table draws them too), the
// character form, the hand-over, the webcam link and the portrait with its cropper, and the
// drafts of the guided creation. A classic script; see text.js.

/** The form for a new character (no `c`) or for changing one. */
function characterForm(c, onDone) {
  const form = el('form', 'sheet-form');
  const name = el('input');
  name.name = 'name';
  name.required = true;
  name.maxLength = me.options.maxName;
  name.value = c?.name ?? '';
  if (!c && me.guilds.length > 1) {
    form.append(field(tr('server'), select('guild', me.guilds, me.guilds[0].id)));
  }
  form.append(
    field(tr('name'), name),
    field(tr('clan'), select('clan', me.options.clans, c?.clanId)),
    field(tr('tier'), select('tier', me.options.tiers, c?.tierId ?? 'neonate')),
  );
  const attributes = el('div', 'attributes');
  attributes.append(
    field('Stamina', numberInput('stamina', c?.attributes.stamina ?? 2)),
    field('Composure', numberInput('composure', c?.attributes.composure ?? 2)),
    field('Resolve', numberInput('resolve', c?.attributes.resolve ?? 2)),
  );
  form.append(attributes);
  const actions = el('div', 'actions');
  const submit = el('button', 'primary', tr(c ? 'save' : 'create'));
  submit.type = 'submit';
  actions.append(submit, button(tr('cancel'), onDone));
  form.append(actions);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = {
      name: data.get('name'),
      clan: data.get('clan'),
      tier: data.get('tier'),
      stamina: Number(data.get('stamina')),
      composure: Number(data.get('composure')),
      resolve: Number(data.get('resolve')),
    };
    if (!c) body.guild = data.get('guild') ?? me.guilds[0].id;
    submit.disabled = true;
    const ok = await change(
      'POST',
      c ? `/api/characters/${c.id}` : '/api/characters',
      body,
      tr(c ? 'characters.saved' : 'characters.created'),
    );
    submit.disabled = false;
    if (ok) onDone();
  });
  return form;
}

/** The class of each main tracker's colour (panel.css .tracker, the OBS scene's colours). */
const TRACK_CLASS = { health: 'health', willpower: 'will', vitae: 'vitae', humanity: 'human' };
const TRACK_NAME = {
  health: 'Health',
  willpower: 'Willpower',
  vitae: 'Vitae',
  humanity: 'Humanity',
  baneful: 'Baneful',
  violations: 'Violations',
};

/**
 * Steps sent and not answered yet, `${id}:${key}` → delta. They are drawn at once, and the
 * button pressed takes no second tap until the server answers (AC8).
 */
const pendingSteps = new Map();

/** Every copy of a character the panel holds: in the own list and in the Chronicles' tables. */
function copiesOf(id) {
  return [...me.characters, ...me.chronicles.flatMap((ch) => ch.characters)].filter(
    (c) => c.id === id,
  );
}
const characterById = (id) => copiesOf(id)[0];

/**
 * Puts the server's answer (or part of it) into every copy of the character. The tracker answer
 * has no `player`, and only /api/me knows whether its Chronicle is on air: those stay.
 */
function mergeCharacter(fresh) {
  for (const list of [me.characters, ...me.chronicles.map((ch) => ch.characters)]) {
    const i = list.findIndex((c) => c.id === fresh.id);
    if (i >= 0) {
      const old = list[i];
      list[i] = { ...old, ...fresh, player: old.player, chronicleLive: old.chronicleLive };
    }
  }
}

/** Draws again only the cards of one character, in Personaggi and in Narratore (AC8). */
function redrawCharacter(id) {
  for (const node of document.querySelectorAll(`[data-character="${id}"]`)) {
    const scope = node.dataset.scope;
    if (scope === 'mine') {
      const c = me.characters.find((x) => x.id === id);
      if (c) replaceKeepingFocus(node, characterCard(c));
      continue;
    }
    const ch = me.chronicles.find((x) => String(x.id) === scope);
    const c = ch?.characters.find((x) => x.id === id);
    if (c) replaceKeepingFocus(node, tableCard(c, ch));
  }
}

/** The character as drawn now: the saved values plus the steps still on their way. */
function shown(c) {
  let out = c;
  for (const [k, delta] of pendingSteps) {
    const [id, key] = k.split(':');
    if (Number(id) === c.id) out = UI.stepped(out, key, delta);
  }
  return out;
}

/** «6 su 8», «7»: a tracker's value in words, for the toasts. */
function valueWords(key, c) {
  if (key === 'humanity') return String(c.humanity.rank);
  if (key === 'violations') return String(c.humanity.violations);
  if (key === 'baneful') return trf('of', { n: c.health.baneful, max: c.health.max });
  return trf('of', { n: c[key].current, max: c[key].max });
}

/** − or + of a tracker; `named` puts the character's name in its label (the Storyteller's table). */
function stepButton(c, key, delta, named) {
  const sign = delta < 0 ? '−' : '+';
  const b = button(sign, () => stepTrack(c.id, key, delta), delta < 0 ? 't-minus' : 't-plus');
  b.dataset.focus = `step:${key}:${delta}`;
  b.setAttribute('aria-label', `${named ? `${c.name}: ` : ''}${TRACK_NAME[key]} ${sign}1`);
  const pending = pendingSteps.get(`${c.id}:${key}`);
  if (pending === delta) b.setAttribute('aria-busy', 'true');
  else if (pending !== undefined) b.disabled = true;
  return b;
}

/**
 * Health, Willpower, Vitae or Humanity (AC4): label, value, − pips +, the pips in the stream's
 * colours. The same element is a row on the Personaggi card and a tile in the Storyteller's table.
 */
function tracker(c, key, named = false) {
  const row = el('div', `tracker ${TRACK_CLASS[key]}`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', UI.trackerLabel(key, c, lang));
  const label = el('span', 't-label', TRACK_NAME[key]);
  if (pendingSteps.has(`${c.id}:${key}`)) label.append(el('span', 'saving', tr('saving')));
  const value = el('span', 't-value');
  if (key === 'humanity') value.textContent = String(c.humanity.rank);
  else value.append(String(c[key].current), el('small', '', `/${c[key].max}`));
  const pips = el('span', 'pips');
  pips.setAttribute('aria-hidden', 'true');
  pips.append(...UI.pipStates(key, c).map((state) => el('i', state)));
  row.append(label, value);
  if (c.editable) row.append(stepButton(c, key, -1, named), pips, stepButton(c, key, 1, named));
  else {
    row.classList.add('readonly');
    row.append(pips);
  }
  return row;
}

/** A label and a value on one line, under «Tutti i tracciati». */
function line(label, value) {
  const row = el('div', 'line');
  row.append(el('span', '', label), typeof value === 'string' ? el('b', '', value) : value);
  return row;
}

/** Baneful or Violations: a small stepper under «Tutti i tracciati». */
function smallStepper(c, key) {
  const value =
    key === 'baneful' ? `${c.health.baneful}/${c.health.max}` : `${c.humanity.violations}/10`;
  if (!c.editable) return line(TRACK_NAME[key], value);
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute(
    'aria-label',
    `${TRACK_NAME[key]} ${
      key === 'baneful'
        ? valueWords('baneful', c)
        : trf('of', { n: c.humanity.violations, max: 10 })
    }`,
  );
  box.append(stepButton(c, key, -1, false), el('output', '', value), stepButton(c, key, 1, false));
  const row = line(TRACK_NAME[key], box);
  if (pendingSteps.has(`${c.id}:${key}`)) {
    row.firstChild.append(' ', el('span', 'saving', tr('saving')));
  }
  return row;
}

/**
 * One step of a tracker: drawn at once, sent, then the card is drawn again from the answer
 * (only that character's cards, never the whole panel). On an error it goes back and says the
 * real value, with «Riprova» (AC8, AC9).
 */
async function stepTrack(id, key, delta) {
  const k = `${id}:${key}`;
  if (pendingSteps.has(k) || !characterById(id)) return;
  pendingSteps.set(k, delta);
  redrawCharacter(id);
  const result = await send('POST', `/api/characters/${id}/track`, { track: key, delta });
  pendingSteps.delete(k);
  if (result.ok && result.data.character) mergeCharacter(result.data.character);
  redrawCharacter(id);
  const c = characterById(id);
  if (!c || result.gone) return;
  const words = { track: TRACK_NAME[key], name: c.name, value: valueWords(key, c) };
  if (result.ok) {
    toast(trf('track.done', words), { detail: c.chronicleLive ? tr('track.onAir') : undefined });
  } else {
    toast(trf('track.failed', words), {
      error: true,
      detail: `${result.message} ${trf('track.still', words)}`,
      retry: () => stepTrack(id, key, delta),
    });
  }
}

/** The Hunger pill: read-only, it follows Vitae (D-05), coloured by level (AC15). */
function hungerPill(c) {
  const pill = asHunger(el('span'), c.hunger);
  pill.append('Hunger ', el('b', '', String(c.hunger)));
  return pill;
}

/** «2 da approvare»: a link to the sheet, where the Storyteller answers. */
function pendingBadge(c) {
  if (!c.pending) return null;
  const words = trf('characters.pendingN', { n: c.pending });
  if (!c.sheet || !c.editable) return el('span', 'tag todo', words);
  const link = el('a', 'tag todo', words);
  link.href = `/scheda?id=${c.id}`;
  return link;
}

/** Cards whose «Tutti i tracciati» is open: they stay open when a card is drawn again. */
const openTrackers = new Set();

/**
 * «Tutti i tracciati»: Hunger (read-only, D-05), Baneful, Violations and Impairment, the same on
 * the card and in the Storyteller's table. With `chronicle`, the Storyteller sets Impairment.
 */
function allTrackers(c, key, chronicle) {
  const box = el('details', 'all');
  box.open = openTrackers.has(key);
  box.addEventListener('toggle', () => {
    if (box.open) openTrackers.add(key);
    else openTrackers.delete(key);
  });
  const summary = el('summary');
  summary.dataset.focus = 'all';
  summary.append(
    el('span', '', tr('characters.allTrackers')),
    el('span', 'what', tr('characters.allWhat')),
    icon('down'),
  );
  const body = el('div', 'all-body');
  const hunger = el('div');
  hunger.append(line('Hunger', `${c.hunger}/5`), el('p', 'note', tr('hunger.note')));
  body.append(
    hunger,
    smallStepper(c, 'baneful'),
    smallStepper(c, 'violations'),
    chronicle ? impairEditor(c, chronicle) : impairLine(c),
  );
  box.append(summary, body);
  return box;
}

/** Webcam and portrait: their own row on the card, each with its state, opening a sheet. */
function mediaRow(c) {
  const row = el('div', 'media');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', trf('media.label', { name: c.name }));
  const item = (kind, title, state, on) => {
    const b = el('button');
    b.type = 'button';
    b.dataset.focus = `media:${kind}`;
    b.setAttribute('aria-haspopup', 'dialog');
    const text = el('span', 'm-text');
    text.append(el('span', '', title), el('span', on ? 'm-state on' : 'm-state', state));
    b.append(icon(kind), text, icon('chevron', 'chev'));
    b.addEventListener('click', () => mediaSheet(c.id, kind, b));
    return b;
  };
  const portraitState = c.portrait
    ? tr(c.portraitCrop ? 'portrait.framedState' : 'portrait.onState')
    : tr('portrait.none');
  row.append(
    item('cam', tr('cam.short'), tr(c.cam ? 'cam.onState' : 'cam.off'), !!c.cam),
    item('portrait', tr('portrait.title'), portraitState, !!c.portrait),
  );
  return row;
}

/**
 * The webcam sheet, the portrait sheet, or both (from the Storyteller's ⋯): today's webcam and
 * portrait boxes, drawn again whenever the panel reloads.
 */
function mediaSheet(id, kind, opener) {
  const c = characterById(id);
  if (!c) return;
  const body = () => {
    const now = characterById(id);
    if (!now) return [el('p', 'note', tr('error.change'))];
    if (kind === 'cam') return camBody(now);
    if (kind === 'portrait') return portraitBody(now);
    return [
      el('h3', 'subhead', tr('cam.short')),
      ...camBody(now),
      el('h3', 'subhead', tr('portrait.title')),
      ...portraitBody(now),
    ];
  };
  const title = {
    cam: 'cam.sheetTitle',
    portrait: 'portrait.sheetTitle',
    both: 'media.sheetTitle',
  };
  openSheet({
    title: trf(title[kind], { name: c.name }),
    body: body(),
    opener,
    refresh: (handle) => handle.content.replaceChildren(...body()),
  });
}

/** The ⋯ of a card in Personaggi: the owner's rarer actions. */
function characterMenu(id, opener) {
  const c = characterById(id);
  if (!c) return;
  const items = [];
  if (c.editable && c.sheet) {
    items.push(
      menuItem(tr('edit.sheet'), async () => {
        // A full sheet changes in the wizard, where every rule is checked again.
        const result = await send('POST', `/api/characters/${c.id}/edit`);
        if (result.ok) location.href = `/crea?bozza=${result.data.draft.id}`;
        else if (!result.gone) toast(result.message, { error: true });
      }),
    );
  } else if (c.editable) {
    items.push(
      menuItem(tr('edit.trackers'), (from) =>
        formSheet(trf('edit.title', { name: c.name }), '', characterForm(c, closeSheet), from),
      ),
    );
  }
  if (c.owned) {
    items.push(
      menuItem(tr('characters.give'), (from) => giveCharacter(c, from)),
      menuItem(trf('delete.item', { name: c.name }), (from) => deleteCharacter(c, from), {
        danger: true,
      }),
    );
  }
  menuSheet({ title: c.name, sub: characterSub(c), items, opener });
}

/** «Brujah, Neonate»; «Gangrel, solo tracciati» for a character without a full sheet. */
const characterSub = (c) => `${c.clan}, ${c.sheet ? c.tier : tr('characters.trackersOnly')}`;

function deleteCharacter(c, opener) {
  const text = [
    c.chronicle ? trf('delete.leaves', { name: c.name, chronicle: c.chronicle }) : '',
    tr(c.sheet ? 'delete.goneSheet' : 'delete.gone'),
  ].filter(Boolean);
  confirmSheet({
    title: trf('delete.title', { name: c.name }),
    text: text.join(' '),
    action: trf('delete.action', { name: c.name }),
    opener,
    onConfirm: () =>
      change('DELETE', `/api/characters/${c.id}`, undefined, trf('delete.done', { name: c.name })),
  });
}

/**
 * Picks who gets a character or a Chronicle (P-10: someone on the same server). Nobody is
 * chosen at the start (AC10); `onPick` gets `{id, name}` or null.
 */
function recipientPicker(guild, onPick) {
  const node = el('div', 'pick-list');
  node.setAttribute('role', 'radiogroup');
  node.setAttribute('aria-label', tr('give.to'));
  const id = el('input');
  id.inputMode = 'numeric';
  id.pattern = '\\d{5,20}';
  const idField = field(tr('give.id'), id);
  const idNote = el('p', 'note', tr('give.idNote'));
  idField.hidden = true;
  idNote.hidden = true;
  const group = `to-${++sheetCount}`;
  let chosen = null;
  const choose = () => {
    const picked = node.querySelector('input[type="radio"]:checked');
    const other = picked?.value === 'other';
    idField.hidden = !other;
    idNote.hidden = !other;
    if (!picked) chosen = null;
    else if (other) {
      const typed = id.value.trim();
      chosen = /^\d{5,20}$/.test(typed) ? { id: typed, name: typed } : null;
    } else chosen = { id: picked.value, name: picked.dataset.name };
    onPick(chosen);
  };
  id.addEventListener('input', choose);
  node.append(el('p', 'note', tr('loading')));
  choicesOf(guild, 'people').then((people) => {
    const rows = [...people, { id: 'other', name: tr('give.other') }].map((p) => {
      const label = el('label', 'pick');
      const input = el('input');
      input.type = 'radio';
      input.name = group;
      input.value = p.id;
      input.dataset.name = p.name;
      input.addEventListener('change', choose);
      label.append(input, el('span', '', p.name));
      return label;
    });
    node.replaceChildren(...rows, idField, idNote);
  });
  return { node, value: () => chosen };
}

/**
 * The hand-over of a character or a Chronicle: the sentence and the button say to whom once a
 * person is chosen (AC10). `words(to)` is the sentence, `to` null before a choice.
 */
function handOver({ guild, title, words, url, done, opener }) {
  let parts;
  const picker = recipientPicker(guild, (to) => {
    parts.go.disabled = !to;
    parts.go.textContent = to ? trf('give.action', { to: to.name }) : tr('give.pick');
    parts.words.textContent = words(to);
  });
  parts = confirmSheet({
    title,
    text: words(null),
    action: tr('give.pick'),
    ready: false,
    before: [picker.node],
    opener,
    onConfirm: async () => {
      const to = picker.value();
      if (!to) return false;
      return change('POST', url, { to: to.id }, done(to));
    },
  });
}

function giveCharacter(c, opener) {
  handOver({
    guild: c.guild,
    title: trf('give.charTitle', { name: c.name }),
    words: (to) =>
      to
        ? trf('give.charText', { name: c.name, to: to.name })
        : trf('give.charTextAny', { name: c.name }),
    url: `/api/characters/${c.id}/give`,
    done: (to) => trf('give.done', { name: c.name, to: to.name }),
    opener,
  });
}

/**
 * A card in Personaggi: name, Hunger, the four trackers always there (AC4), webcam and
 * portrait, «Tutti i tracciati», one main action and ⋯.
 */
function characterCard(saved) {
  const c = shown(saved);
  const card = el('article', 'card pg');
  card.dataset.character = String(c.id);
  card.dataset.scope = 'mine';
  card.dataset.card = `mine:${c.id}`;
  const head = el('header', 'pg-head');
  const who = el('div', 'who');
  who.append(el('h3', '', c.name));
  const sub = el('div', 'sub');
  sub.append(el('span', 'small quiet', characterSub(c)));
  if (c.chronicle) {
    sub.append(
      c.chronicleLive
        ? el('span', 'tag live', trf('characters.onAir', { chronicle: c.chronicle }))
        : el('span', 'tag', c.chronicle),
    );
  } else sub.append(el('span', 'tag', tr('characters.noChronicleTag')));
  const badge = pendingBadge(c);
  if (badge) sub.append(badge);
  who.append(sub);
  head.append(who, hungerPill(c));
  const rows = el('div', 'trackers rows');
  rows.append(...UI.MAIN.map((key) => tracker(c, key)));
  card.append(head, rows);
  if (c.editable) card.append(mediaRow(c));
  card.append(allTrackers(c, `mine:${c.id}`, null));

  // One main button (the sheet, or what the character needs next); the rest under ⋯.
  const foot = el('footer', 'pg-actions');
  if (c.sheet && c.editable) {
    const sheet = el('a', 'button', tr('characters.sheet'));
    sheet.href = `/scheda?id=${c.id}`;
    sheet.dataset.focus = 'sheet';
    foot.append(sheet);
  } else if (c.owned && !c.sheet && c.tierId !== 'ghoul') {
    // Characters made before the wizard have trackers only: the wizard can fill in the rest.
    const complete = el('a', 'button', tr('characters.complete'));
    complete.href = `/crea?personaggio=${c.id}`;
    complete.dataset.focus = 'complete';
    foot.append(complete);
  }
  if (c.editable || c.owned) {
    const more = button('⋯', () => characterMenu(c.id, more), 'icon');
    more.dataset.focus = 'more';
    more.setAttribute('aria-label', trf('more.of', { name: c.name }));
    more.setAttribute('aria-haspopup', 'dialog');
    foot.append(more);
  }
  if (foot.childElementCount) card.append(foot);
  return card;
}

/** A new character with trackers only, in a sheet (AC17: it says what it makes). */
function newCharacterSheet(opener) {
  if (!me?.guilds.length) return toast(tr('noServer'), { error: true });
  formSheet(
    tr('characters.newTitle'),
    tr('characters.newNote'),
    characterForm(undefined, closeSheet),
    opener,
  );
}

/** A new Chronicle, in a sheet: from Narratore, or the first one from Personaggi (AC20). */
function newChronicleSheet(opener) {
  if (!me?.guilds.length) return toast(tr('noServer'), { error: true });
  formSheet(tr('chronicles.new'), '', chronicleForm(undefined, closeSheet), opener);
}

/** Personaggi without characters: the guided creation first, the trackers-only way below. */
function emptyCharacters() {
  const card = el('div', 'card empty-card');
  const guided = el('div', 'way');
  const go = el('a', 'button primary', tr('characters.guided'));
  go.href = '/crea';
  go.prepend(icon('plus'));
  guided.append(el('h3', '', tr('empty.title')), el('p', 'quiet', tr('empty.guided')), go);
  const paper = el('div', 'way');
  const quick = button(tr('empty.trackersButton'), () => newCharacterSheet(quick));
  quick.setAttribute('aria-haspopup', 'dialog');
  paper.append(
    el('h3', 'small', tr('empty.paper')),
    el('p', 'small quiet', tr('empty.trackers')),
    quick,
  );
  card.append(guided, paper);
  return card;
}

/** The Personaggi view from `me`. */
function drawCharacters() {
  const empty = me.characters.length === 0;
  document.getElementById('characters').replaceChildren(...me.characters.map(characterCard));
  const emptyBox = document.getElementById('characters-empty');
  emptyBox.replaceChildren(...(empty ? [emptyCharacters()] : []));
  emptyBox.hidden = !empty;
  document.getElementById('characters-actions').hidden = empty;
  document.getElementById('storyteller-note').hidden = empty || !me.chronicles.length;
  // Who runs no Chronicle can still make the first one, from here (AC20).
  document.getElementById('chronicle-cta').hidden = me.chronicles.length > 0;
}

/** The character's VDO.Ninja link: the player sends their webcam, OBS shows it in the frame. */
function camBody(c) {
  const path = `/api/characters/${c.id}/cam`;
  const out = [el('p', 'note', tr('cam.note'))];
  const actions = el('div', 'actions');
  if (c.cam) {
    out.push(copyField(tr('cam.link'), c.cam.push));
    actions.append(
      confirmButton(tr('cam.renew'), () => change('POST', path)),
      confirmButton(tr('cam.remove'), () => change('DELETE', path)),
    );
  } else {
    actions.append(button(tr('cam.create'), () => change('POST', path), 'primary'));
  }
  out.push(actions);
  return out;
}

/** Scales a photo down to at most 1600 px on its longest side, as WebP (PNG where unsupported). */
async function shrinkImage(file) {
  const MAX = 1600;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return undefined;
  }
  const k = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
}

/** The character's portrait for the overlay: a thumbnail, framing, upload and remove. */
function portraitBody(c) {
  const out = [];
  const path = `/api/characters/${c.id}/portrait`;
  if (c.portrait) {
    // The round part chosen with "Frame", as on the overlay plate.
    const thumb = el('div', 'portrait-thumb');
    thumb.setAttribute('role', 'img');
    thumb.setAttribute('aria-label', tr('portrait.title'));
    window.ELDER?.portraitBackground(thumb, `${path}?t=${c.portrait}`, c.portraitCrop, 'face', 1);
    out.push(thumb);
  }
  out.push(el('p', 'note', tr('portrait.note')));
  const file = portraitPicker(c);
  const actions = el('div', 'actions');
  if (c.portrait) {
    actions.append(
      button(
        tr('portrait.frame'),
        () => {
          closeSheet();
          openCropper(c);
        },
        'primary',
      ),
    );
  }
  actions.append(
    button(tr(c.portrait ? 'portrait.change' : 'portrait.upload'), () => file.click()),
    file,
  );
  if (c.portrait)
    actions.append(confirmButton(tr('portrait.remove'), () => change('DELETE', path)));
  out.push(actions);
  return out;
}

/**
 * A hidden file field that uploads a new portrait for `c` (owner or Storyteller), then opens
 * the framing editor on it. Call its click() to ask for the file.
 */
function portraitPicker(c) {
  const path = `/api/characters/${c.id}/portrait`;
  const file = el('input');
  file.type = 'file';
  file.accept = 'image/png,image/jpeg,image/webp';
  file.hidden = true;
  file.addEventListener('change', async () => {
    const picked = file.files?.[0];
    if (!picked) return;
    const image = await shrinkImage(picked);
    if (!image) return toast(tr('portrait.bad'), { error: true });
    const response = await fetch(path, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': image.type, 'X-CSRF-Token': me.csrf },
      body: image,
    });
    if (!response.ok) {
      return toast(tr(response.status === 415 ? 'portrait.bad' : 'error.change'), { error: true });
    }
    const data = await response.json().catch(() => ({}));
    await loadPanel();
    closeSheet();
    // A new picture starts with the automatic framing: offer to frame it straight away.
    if (data.portrait) openCropper({ ...c, portrait: data.portrait, portraitCrop: null });
  });
  return file;
}

/** A small round avatar (the framed face), or nothing without a portrait. */
function miniAvatar(c, size = 32) {
  if (!c.portrait) return null;
  const face = el('span', 'mini-avatar');
  face.style.width = `${size}px`;
  face.style.height = `${size}px`;
  window.ELDER?.portraitBackground(
    face,
    `/api/characters/${c.id}/portrait?t=${c.portrait}`,
    c.portraitCrop,
    'face',
    1,
  );
  return face;
}

/**
 * The framing of a portrait (all in fractions of the image): `cam` is a 16:9 rect, `face` a
 * square one. Without a saved framing it starts as the overlay showed it so far: as large as
 * fits, centred across and a quarter of the way down.
 */
function autoCrop(aspect) {
  const fit = (ratio) => {
    // ratio = the rect's height / width, both as fractions of the image.
    const w = Math.min(1, 1 / ratio);
    const h = w * ratio;
    return { x: (1 - w) / 2, y: (1 - h) * 0.25, w, h };
  };
  return { cam: fit((aspect * 9) / 16), face: fit(aspect) };
}

/**
 * The portrait editor: the picture stays still and two guides sit over it, the 16:9 cam frame
 * and the round avatar. The one picked on top moves with a drag, resizes from its corners, the
 * mouse wheel or a pinch, or by the numbers. Only the framing is saved, never a new image.
 */
async function openCropper(c) {
  const url = `/api/characters/${c.id}/portrait?t=${c.portrait}`;
  const picture = new window.Image();
  picture.src = url;
  try {
    await picture.decode();
  } catch {
    return toast(tr('error.change'), { error: true });
  }
  const aspect = picture.naturalWidth / picture.naturalHeight;
  // h / w of each rect, in fractions of the image, so that it keeps its shape in pixels.
  const RATIO = { cam: (aspect * 9) / 16, face: aspect };
  const start = c.portraitCrop ?? autoCrop(aspect);
  const crop = { cam: { ...start.cam }, face: { ...start.face } };
  let mode = 'cam';

  const maxW = (which) => Math.min(1, 1 / RATIO[which]);
  /** Keeps a rect's shape, size limits and place inside the image. */
  function settle(which, cx, cy, w) {
    w = Math.min(maxW(which), Math.max(0.05, w));
    const h = w * RATIO[which];
    const x = Math.min(1 - w, Math.max(0, cx - w / 2));
    const y = Math.min(1 - h, Math.max(0, cy - h / 2));
    crop[which] = { x, y, w, h };
    draw();
  }
  const centre = (r) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2 });

  const dialog = el('dialog', 'crop-dialog');
  const head = el('div', 'crop-head');
  const title = el('h2', '', `${tr('crop.title')} `);
  title.append(el('span', 'quiet', `· ${c.name}`));
  const close = button('✕', () => dialog.close());
  close.setAttribute('aria-label', tr('crop.close'));
  head.append(title, close);

  const body = el('div', 'crop-body');
  const left = el('div', 'crop-left');
  const seg = el('div', 'seg');
  seg.setAttribute('role', 'tablist');
  const tabs = {};
  for (const [which, label] of [
    ['cam', 'crop.cam'],
    ['face', 'crop.face'],
  ]) {
    const tab = button('', () => {
      mode = which;
      draw();
    });
    tab.setAttribute('role', 'tab');
    tab.append(el('i', which === 'face' ? 'c' : ''), tr(label));
    tabs[which] = tab;
    seg.append(tab);
  }
  const stage = el('div', 'crop-stage');
  const img = el('img');
  img.src = url;
  img.alt = '';
  img.draggable = false;
  stage.append(img);
  const guides = {};
  for (const which of ['cam', 'face']) {
    const g = el('div', `guide ${which}`);
    g.dataset.which = which;
    g.append(el('span', 'lab', tr(which === 'cam' ? 'crop.cam' : 'crop.faceShort')));
    if (which === 'cam') {
      for (const f of [1, 2]) {
        const v = el('i', 'third v');
        v.style.left = `${(f * 100) / 3}%`;
        const h = el('i', 'third h');
        h.style.top = `${(f * 100) / 3}%`;
        g.append(v, h);
      }
    }
    for (const corner of ['nw', 'ne', 'sw', 'se']) {
      const handle = el('i', `handle ${corner}`);
      handle.dataset.corner = corner;
      g.append(handle);
    }
    g.append(el('i', 'cross'));
    guides[which] = g;
    stage.append(g);
  }
  const touch = window.matchMedia('(pointer: coarse)').matches;
  left.append(seg, stage, el('p', 'hint', tr(touch ? 'crop.hintTouch' : 'crop.hint')));

  const side = el('div', 'crop-side');
  const previews = el('div', 'pv-wrap');
  const sceneBox = el('div');
  const scene = el('div', 'pv');
  const sceneBg = el('div', 'pv-bg');
  const sceneFace = el('div', 'pv-face');
  const plate = el('div', 'pv-plate');
  plate.append(el('b', '', c.name), ` · ${c.clan}`);
  scene.append(sceneBg, sceneFace, plate);
  sceneBox.append(el('h3', '', tr('crop.preview')), scene);
  const round = el('div', 'pv-round');
  const roundRow = el('div', 'pv-row');
  roundRow.append(round, el('span', 'hint', tr('crop.previewFace')));
  previews.append(sceneBox, roundRow);
  const subtitle = el('h3', 'crop-sub');
  const numbers = el('div', 'crop-nums');
  /** A number with − and +, typed or stepped; `set` gets the new value. */
  const field = (label, step, set) => {
    const input = el('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.step = String(step);
    input.addEventListener('change', () => {
      const n = Number(input.value);
      if (Number.isFinite(n)) set(n);
    });
    const id = `crop-${label}`;
    input.id = id;
    const name = el('label', '', tr(`crop.${label}`));
    name.htmlFor = id;
    const wrap = el('div', 'num');
    wrap.append(
      button('−', () => set(Number(input.value) - step)),
      input,
      el('span', 'unit', '%'),
      button('+', () => set(Number(input.value) + step)),
    );
    numbers.append(name, wrap);
    return input;
  };
  // Zoom 100 % = the largest rect that fits; 200 % = half as wide, and so on.
  const zoomField = field('zoom', 10, (z) => {
    const { cx, cy } = centre(crop[mode]);
    settle(mode, cx, cy, maxW(mode) / (Math.max(100, z) / 100));
  });
  const xField = field('x', 1, (v) => {
    const { cy } = centre(crop[mode]);
    settle(mode, v / 100, cy, crop[mode].w);
  });
  const yField = field('y', 1, (v) => {
    const { cx } = centre(crop[mode]);
    settle(mode, cx, v / 100, crop[mode].w);
  });
  const tools = el('div', 'crop-tools');
  side.append(previews, subtitle, numbers, tools);
  body.append(left, side);

  const foot = el('div', 'crop-foot');
  const save = async (framing) => {
    const ok = await change('PUT', `/api/characters/${c.id}/portrait/crop`, framing);
    if (ok !== false) dialog.close();
  };
  const buttons = el('div', 'btns');
  buttons.append(
    button(tr('crop.reset'), () => save(null)),
    button(tr('crop.cancel'), () => dialog.close()),
    button(tr('crop.save'), () => save(crop), 'primary'),
  );
  foot.append(el('p', 'note', tr('crop.note')), buttons);
  dialog.append(head, body, foot);

  /** Fits the picture in the space left for it, keeping its shape. */
  function sizeStage() {
    const phone = window.matchMedia('(max-width: 760px)').matches;
    const maxH = phone
      ? Math.min(360, window.innerHeight * 0.45)
      : Math.min(560, window.innerHeight * 0.62);
    const room = Math.max(160, left.clientWidth || window.innerWidth - 24);
    let h = maxH;
    let w = h * aspect;
    if (w > room) {
      w = room;
      h = w / aspect;
    }
    stage.style.width = `${w}px`;
    stage.style.height = `${h}px`;
  }

  function draw() {
    for (const which of ['cam', 'face']) {
      const r = crop[which];
      const g = guides[which];
      g.style.left = `${r.x * 100}%`;
      g.style.top = `${r.y * 100}%`;
      g.style.width = `${r.w * 100}%`;
      g.style.height = `${r.h * 100}%`;
      g.classList.toggle('on', which === mode);
      tabs[which].classList.toggle('on', which === mode);
      tabs[which].setAttribute('aria-selected', String(which === mode));
    }
    // The picked guide on top, so its corners can always be grabbed.
    stage.append(guides[mode]);
    const r = crop[mode];
    const { cx, cy } = centre(r);
    zoomField.value = String(Math.round((maxW(mode) / r.w) * 100));
    xField.value = String(Math.round(cx * 100));
    yField.value = String(Math.round(cy * 100));
    subtitle.textContent = tr(mode === 'cam' ? 'crop.camBox' : 'crop.face');
    tools.replaceChildren(
      button(tr('crop.centre'), () => settle(mode, 0.5, centre(crop[mode]).cy, crop[mode].w)),
      ...(mode === 'cam'
        ? [
            button(tr('crop.fullWidth'), () => settle('cam', 0.5, centre(crop.cam).cy, 1)),
            button(tr('crop.onFace'), () => {
              const f = centre(crop.face);
              settle('cam', f.cx, f.cy, crop.cam.w);
            }),
          ]
        : [
            button(tr('crop.inCam'), () => {
              const k = centre(crop.cam);
              settle('face', k.cx, k.cy, crop.face.w);
            }),
          ]),
    );
    const show = window.ELDER.portraitBackground;
    show(sceneBg, url, crop, 'cam', 16 / 9);
    show(sceneFace, url, crop, 'face', 1);
    show(round, url, crop, 'face', 1);
  }

  // Dragging: one finger or the mouse moves the picked guide (or resizes it from a corner);
  // two fingers pinch it bigger or smaller.
  const pointers = new Map();
  let gesture = null;
  const toImage = (e) => {
    const box = stage.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, (a.y - b.y) / aspect);
  };
  stage.addEventListener('pointerdown', (e) => {
    const target = e.target instanceof window.Element ? e.target : null;
    // A tap on the other guide picks it.
    const other = target?.closest('.guide');
    if (other && other.dataset.which !== mode) {
      mode = other.dataset.which;
      draw();
    }
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, toImage(e));
    const r = crop[mode];
    if (pointers.size === 2) {
      gesture = { kind: 'pinch', spread: spread(), w: r.w, ...centre(r) };
    } else if (target?.dataset.corner && target.closest('.guide')?.dataset.which === mode) {
      // Resize around the opposite handle: a corner of the cam frame, a point at 45° on the
      // circle. `fx`, `fy` place that handle along the rect's width and height.
      const corner = target.dataset.corner;
      const k = mode === 'face' ? Math.SQRT1_2 : 1;
      const fx = corner.includes('w') ? (1 + k) / 2 : (1 - k) / 2;
      const fy = corner.includes('n') ? (1 + k) / 2 : (1 - k) / 2;
      gesture = { kind: 'resize', k, fx, fy, ax: r.x + r.w * fx, ay: r.y + r.h * fy };
    } else {
      gesture = { kind: 'move', from: toImage(e), ...centre(r) };
    }
    e.preventDefault();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    const p = toImage(e);
    pointers.set(e.pointerId, p);
    if (gesture.kind === 'pinch' && pointers.size === 2) {
      settle(mode, gesture.cx, gesture.cy, gesture.w * (gesture.spread / Math.max(0.01, spread())));
    } else if (gesture.kind === 'move') {
      settle(
        mode,
        gesture.cx + p.x - gesture.from.x,
        gesture.cy + p.y - gesture.from.y,
        crop[mode].w,
      );
    } else if (gesture.kind === 'resize') {
      // The width follows the pointer, across or down, whichever asks for more; the
      // opposite handle stays where it is.
      const { k, fx, fy, ax, ay } = gesture;
      const span = Math.max(Math.abs(p.x - ax), Math.abs(p.y - ay) / RATIO[mode]) / k;
      const w = Math.min(maxW(mode), Math.max(0.05, span));
      const h = w * RATIO[mode];
      settle(mode, ax - w * fx + w / 2, ay - h * fy + h / 2, w);
    }
  });
  const lift = (e) => {
    pointers.delete(e.pointerId);
    // After a pinch the finger left behind goes on moving.
    if (pointers.size === 1) {
      const [p] = pointers.values();
      gesture = { kind: 'move', from: p, ...centre(crop[mode]) };
    } else if (!pointers.size) gesture = null;
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const r = crop[mode];
      const { cx, cy } = centre(r);
      settle(mode, cx, cy, r.w * (e.deltaY > 0 ? 1.06 : 1 / 1.06));
    },
    { passive: false },
  );

  const resize = () => sizeStage();
  window.addEventListener('resize', resize);
  dialog.addEventListener('close', () => {
    window.removeEventListener('resize', resize);
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  sizeStage();
  draw();
}

/** A sheet in progress from the guided creation, with links to go on or throw it away. */
function draftCard(draft) {
  const card = el('div', 'card');
  const data = draft.data;
  card.append(el('h3', '', data.name || tr('drafts.untitled')));
  const tier = data.tier.charAt(0).toUpperCase() + data.tier.slice(1);
  const when = new Date(draft.updatedAt).toLocaleDateString(lang);
  const meta = [
    tier,
    data.clan ? clanName(data.clan) : '',
    data.editing ? tr('drafts.editing') : '',
    `${tr('drafts.updated')} ${when}`,
  ];
  card.append(el('div', 'meta', meta.filter(Boolean).join(' · ')));
  const actions = el('div', 'actions');
  const go = el('a', 'button', tr('drafts.continue'));
  go.href = `/crea?bozza=${draft.id}`;
  const name = data.name || tr('drafts.untitled');
  // Deleting a draft can't be undone: a confirmation says so (AC10).
  const remove = button(tr('delete'), () =>
    confirmSheet({
      title: trf('draft.deleteTitle', { name }),
      text: tr('draft.deleteText'),
      action: tr('draft.deleteAction'),
      opener: remove,
      onConfirm: () => change('DELETE', `/api/drafts/${draft.id}`, undefined, tr('draft.deleted')),
    }),
  );
  remove.setAttribute('aria-haspopup', 'dialog');
  actions.append(go, remove);
  card.append(actions);
  return card;
}

/** Alpha 2.0 clans are the bot's own, but for Giovanni (the bot still says Hecata). */
const clanName = (id) =>
  me.options.clans.find((c) => c.id === id)?.name ?? (id === 'giovanni' ? 'Giovanni' : id);
