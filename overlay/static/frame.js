/* global window, document, EventSource, Image, URL, URLSearchParams, getComputedStyle, setTimeout, ResizeObserver,
   clearTimeout, setInterval, clearInterval */
// OBS Browser Source. /scena draws every frame on one fixed page (1920×1080 or 2560×1440),
// with the background, each player's webcam and the last roll; /frame?pg=<id> (or
// ?pg=storyteller, or ?pg=tiro for the roll box alone) draws one frame that fills the source.
// The same page runs on the overlay program (http://127.0.0.1:7777/scena) and on the bot
// (https://<panel>/overlay/scena?v=<view key>), so every address here is relative.
'use strict';

const {
  CLANS,
  SECTS,
  el,
  sceneLayout,
  customSlots,
  rollBoxRect,
  musicRoom,
  camUrl,
  trackerIcon,
  die,
  portraitBackground,
  sceneChanges,
} = window.ELDER;
const sceneMode = window.location.pathname.endsWith('/scena');
const params = new URLSearchParams(window.location.search);
// The bot's view key; the overlay program needs none.
const view = params.get('v') ? `?v=${encodeURIComponent(params.get('v'))}` : '';
// Absolute, because a url() in a CSS variable resolves against the stylesheet, not the page.
const symbolUrl = (key) => new URL(`symbols/${key}.png${view}`, window.location.href).href;
const pg = params.get('pg') || '';
// Numbers by default; ?stile=caselle draws the boxes of the character sheet instead.
const boxStyle = params.get('stile') === 'caselle';
// ?scala=1.2 makes plates and numbers bigger; the frame always fills the Browser Source.
const scale = Number(params.get('scala'));
if (scale >= 0.3 && scale <= 3)
  document.documentElement.style.setProperty('--scale', String(scale));
// ?webcam=0 leaves the webcams out, for scenes that still capture them another way.
const showCams = params.get('webcam') !== '0';
const root = document.getElementById('root');
const cams = document.getElementById('cams');
const bg = document.getElementById('bg');
/** One iframe per webcam, never moved in the page: moving an iframe reloads the video. */
const camFrames = new Map();
/**
 * Where each webcam ends up while a slide runs (by stream id). The iframe is laid out once at
 * that size and moved and scaled with a transform: resizing an iframe every frame makes
 * VDO.Ninja re-layout and re-scale its video, the jumpy "scale down/up" look. ?camscale=0
 * goes back to resizing the iframe itself.
 */
const camTargets = new Map();
const smoothCams = params.get('camscale') !== '0';
/** The portraits behind the webcams, by address: they show when a webcam is off or missing. */
const portraitImgs = new Map();

/** The address of a character's portrait on the bot, new whenever the image changes. */
const portraitUrl = (c) => {
  const query = view ? `${view}&t=${c.portrait}` : `?t=${c.portrait}`;
  return new URL(`portraits/${encodeURIComponent(c.id)}${query}`, window.location.href).href;
};

let prev = null;
const symbolOk = new Map();

function symbol(key, frame) {
  const i = el('i', 'sym');
  i.hidden = true;
  i.style.setProperty('--m', `url("${symbolUrl(key)}")`);
  const show = () => (i.hidden = false);
  if (symbolOk.get(key) === true) show();
  else if (!symbolOk.has(key)) {
    // Only show the symbol once the PNG exists; otherwise the plate just has the name.
    const img = new Image();
    img.onload = () => {
      symbolOk.set(key, true);
      frame.querySelectorAll('.sym, .medal').forEach((s) => (s.hidden = false));
    };
    img.onerror = () => symbolOk.set(key, false);
    img.src = symbolUrl(key);
  }
  return i;
}

/** Box classes for each tracker, left to right. */
function boxClasses(c) {
  const health = [];
  const usable = c.health.max - c.health.baneful;
  for (let i = 0; i < c.health.max; i++) {
    health.push(i >= usable ? 'bane' : i < c.health.current ? 'on' : '');
  }
  const fill = (t) => Array.from({ length: t.max }, (_, i) => (i < t.current ? 'on' : ''));
  const humanity = Array.from({ length: 10 }, (_, i) =>
    i < c.humanity.rank ? 'on' : i >= 10 - c.humanity.violations ? 'viol' : '',
  );
  const hunger = Array.from({ length: 5 }, (_, i) => (i < c.hunger ? 'on' : ''));
  return { health, vitae: fill(c.vitae), willpower: fill(c.willpower), humanity, hunger };
}

function track(kind, label, classes, before) {
  const boxes = el('div', 'boxes');
  classes.forEach((cls, i) => {
    const hot = before && before[i] !== cls ? ' hot' : '';
    boxes.append(el('i', `b ${cls}${hot}`));
  });
  return el('div', `trk ${kind}`, el('span', '', trackerIcon(kind), label), boxes);
}

function numberCell(kind, label, current, max, note, hot) {
  const value = el('span', 'nv', String(current));
  if (max !== null) value.append(el('small', '', `/${max}`));
  // The label's words in their own span: on a themed frame they scale to fit, or take a short
  // form (frames.js, #126), and the icon stays.
  const words = el('span', 'nlx', label);
  words.dataset.kind = kind;
  return el(
    'div',
    `nb ${kind}${hot ? ' hot' : ''}`,
    el('span', 'nl', el('span', 'nlt', trackerIcon(kind), words)),
    value,
    typeof note === 'string' ? el('span', 'nx', note) : note,
  );
}

/** The Hunger beside Vitae: just its number, faded at 0. */
function hungerDie(c, before) {
  const value = el('b', c.hunger > 0 ? 'hn' : 'hn none', String(c.hunger));
  if (before && before.hunger !== c.hunger) value.classList.add('hot');
  const wrap = el('span', 'nx hunger', value);
  wrap.title = `Hunger ${c.hunger}`;
  return wrap;
}

function numbers(c, b) {
  const h = c.health;
  const usable = h.max - h.baneful;
  const v = c.humanity.violations;
  return el(
    'div',
    'rail num',
    numberCell(
      'health',
      'Health',
      h.current,
      usable,
      h.baneful ? `\u2715${h.baneful}` : '',
      b &&
        (b.health.current !== h.current ||
          b.health.baneful !== h.baneful ||
          b.health.max !== h.max),
    ),
    numberCell(
      'willpower',
      'Willpower',
      c.willpower.current,
      c.willpower.max,
      '',
      b && (b.willpower.current !== c.willpower.current || b.willpower.max !== c.willpower.max),
    ),
    numberCell(
      'vitae',
      'Vitae · Hunger',
      c.vitae.current,
      c.vitae.max,
      hungerDie(c, b),
      b && (b.vitae.current !== c.vitae.current || b.vitae.max !== c.vitae.max),
    ),
    numberCell(
      'humanity',
      'Humanity',
      c.humanity.rank,
      null,
      v ? `\u2715${v}` : '',
      b && (b.humanity.rank !== c.humanity.rank || b.humanity.violations !== v),
    ),
  );
}

function changes(a, b) {
  if (!a || !b) return [];
  const out = [];
  const diff = (before, after, label) => {
    if (before !== after)
      out.push(`${after > before ? '+' : '−'}${Math.abs(after - before)} ${label}`);
  };
  diff(a.health.current, b.health.current, 'Health');
  diff(a.health.baneful, b.health.baneful, 'baneful');
  diff(a.vitae.current, b.vitae.current, 'Vitae');
  diff(a.willpower.current, b.willpower.current, 'Willpower');
  diff(a.humanity.rank, b.humanity.rank, 'Humanity');
  diff(a.humanity.violations, b.humanity.violations, 'violation');
  diff(a.hunger, b.hunger, 'Hunger');
  return out;
}

function toast(frame, text) {
  if (!text) return;
  const t = el('div', 'toast', text);
  frame.append(t);
  window.requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => t.classList.remove('show'), 2600);
}

function renderCharacter(c, before) {
  const frame = el('div', 'frame');
  if (c.cam) frame.dataset.cam = c.cam;
  if (c.portrait) {
    frame.dataset.portrait = portraitUrl(c);
    if (c.portraitCrop) frame.dataset.crop = JSON.stringify(c.portraitCrop);
  }
  frame.style.setProperty('--clan', (CLANS[c.clan] || CLANS.caitiff).hue);
  const now = boxClasses(c);
  const old = before ? boxClasses(before) : null;
  // The clan symbol sits on the plate; the portrait is big, round, in the bottom-left corner.
  const plate = el(
    'div',
    'plate',
    symbol(c.clan, frame),
    el('span', 'nm', c.name),
    el('span', 'cl', (CLANS[c.clan] || CLANS.caitiff).name),
  );
  // The player's Discord name: only sent when the frame's look shows it (P-09); none when not
  // known (#126 AC6), so the plate then has the character's name alone.
  if (c.player) plate.append(el('span', 'pl', c.player));
  let rail;
  if (boxStyle) {
    const vitae = track('vitae', 'Vitae', now.vitae, old && old.vitae);
    vitae.append(hungerDie(c, before));
    rail = el(
      'div',
      'rail',
      track('health', 'Health', now.health, old && old.health),
      track('willpower', 'Willpower', now.willpower, old && old.willpower),
      vitae,
      track('humanity', 'Humanity', now.humanity, old && old.humanity),
    );
  } else rail = numbers(c, before);
  frame.append(el('i', 'pp'), plate, rail);
  if (c.portrait) {
    // The round part chosen in the panel (or the automatic one), as the circle's background.
    const face = el('div', 'face');
    portraitBackground(face, portraitUrl(c), c.portraitCrop, 'face', 1);
    frame.classList.add('has-face');
    frame.append(face);
  }
  toast(frame, changes(before, c)[0]);
  frame.reactKey = `pg:${c.id}`;
  frame.hunger = c.hunger;
  frame.frameOf = (state) => ({
    look: (c.frame && c.frame.look) || tableLook(state),
    who: {
      clanHue: (CLANS[c.clan] || CLANS.caitiff).hue,
      sect: state.chronicle && state.chronicle.sect,
      own: c.frame && c.frame.color,
    },
  });
  return frame;
}

function renderStoryteller(chronicle, before, cam) {
  const frame = el('div', 'frame st');
  if (cam) frame.dataset.cam = cam;
  frame.style.setProperty('--clan', 'var(--gold)');
  const plate = el('div', 'plate', el('span', 'nm', 'Storyteller'));
  if (chronicle.sect !== 'none') {
    plate.prepend(symbol(chronicle.sect, frame));
    plate.append(el('span', 'cl', SECTS[chronicle.sect] || ''));
  }
  // With «Nome e giocatore» the Storyteller's frame shows their own Discord name (#126).
  if (chronicle.storyteller) plate.append(el('span', 'pl', chronicle.storyteller));
  const bar = el('div', 'masqbar');
  for (let i = 0; i < 10; i++) {
    const was = before ? i < before.masquerade : null;
    const on = i < chronicle.masquerade;
    bar.append(el('i', `seg${on ? ' on' : ''}${was !== null && was !== on ? ' hot' : ''}`));
  }
  const masqTrack = el('div', 'trk', el('span', '', 'Masquerade'), bar);
  masqTrack.append(el('span', 'mv', `${chronicle.masquerade}/10`));
  frame.append(el('i', 'pp'), plate, el('div', 'rail', masqTrack));
  frame.reactKey = 'storyteller';
  frame.frameOf = (state) => ({
    look: tableLook(state),
    who: { clanHue: '#c9a45c', sect: chronicle.sect, own: null },
  });
  if (before && before.masquerade !== chronicle.masquerade) {
    const d = chronicle.masquerade - before.masquerade;
    toast(frame, `Masquerade ${d > 0 ? '+' : '−'}${Math.abs(d)} · ${chronicle.masquerade}/10`);
  }
  return frame;
}

const OUTCOME_CLASS = { win: 'win', critical: 'crit', fail: 'fail', bestial: 'beast' };

/** The last roll: what was rolled, each side's dice and successes, the result. */
function renderRoll(roll, before) {
  const box = el('div', 'roll');
  if (!roll) {
    box.classList.add('empty');
    return box;
  }
  if (!before || before.at !== roll.at) box.classList.add('new');
  box.classList.add(OUTCOME_CLASS[roll.tone] || 'neutral');
  const many = roll.sides.reduce((n, s) => n + s.normal.length + s.hunger.length, 0) > 14;
  const sides = el('div', `sides${many ? ' many' : ''}`);
  for (const side of roll.sides) {
    const dice = el('div', 'dice');
    for (const face of side.normal) dice.append(die(face));
    for (const face of side.hunger) dice.append(die(face, { hunger: true }));
    sides.append(
      el(
        'div',
        'side',
        el('span', 'who', side.who),
        dice,
        el('span', 'succ', String(side.successes)),
      ),
    );
  }
  const head = el('div', 'rhead', el('span', 'what', roll.label));
  if (roll.difficulty) head.append(el('span', 'diff', `Difficulty ${roll.difficulty}`));
  box.append(head, sides);
  if (roll.outcome) box.append(el('div', 'outcome', roll.outcome));
  return box;
}

/** The address of the Document image on the bot, new whenever the image changes. */
const documentImageUrl = (d) => {
  const query = view ? `${view}&t=${d.imageTag}` : `?t=${d.imageTag}`;
  return new URL(`document-image${query}`, window.location.href).href;
};

/**
 * A Document from Ex Libris in the roll box's place: favourite image (whole, not cropped),
 * name, subtitle, Tags, a short description and "Played by". Everything is text, never HTML.
 */
function renderDocument(doc, before) {
  const box = el('div', 'roll doc');
  if (!before || before.at !== doc.at) box.classList.add('new');
  if (doc.imageTag) {
    const img = el('img', 'doc-img');
    img.alt = '';
    img.src = documentImageUrl(doc);
    box.append(img);
  }
  // "Room" (everyone sees it) needs no badge; the restricted ones do.
  if (doc.visibilityLabel && doc.visibility !== 'room')
    box.append(el('span', 'doc-badge', doc.visibilityLabel));
  const body = el('div', 'doc-body', el('div', 'doc-name', doc.name));
  if (doc.subtitle) body.append(el('div', 'doc-sub', doc.subtitle));
  if (doc.tags.length) {
    const tags = el('div', 'doc-tags');
    for (const t of doc.tags) tags.append(el('span', '', `#${t.name.replace(/\s+/g, '')}`));
    body.append(tags);
  }
  if (doc.description) body.append(el('div', 'doc-desc', doc.description));
  if (doc.playedBy) body.append(el('div', 'doc-by', `${doc.playedByLabel}: ${doc.playedBy}`));
  box.append(body);
  return box;
}

/**
 * Fits a card to its box: the description takes the room left between the Tags and "Played
 * by" and ends in "…"; a box too small for that drops the description, the Tags, then the
 * subtitle. Before the subtitle the name gives way, down to 70% of its size as frame names do (#134,
 * the product owner's answer on PR #166); if that is not enough it goes back to its size and the
 * subtitle drops.
 */
function fitDocuments() {
  for (const body of root.querySelectorAll('.doc-body')) {
    body.classList.remove('no-desc', 'no-tags', 'no-sub');
    const desc = body.querySelector('.doc-desc');
    const name = body.querySelector('.doc-name');
    name.style.fontSize = '';
    const size = parseFloat(getComputedStyle(name).fontSize);
    for (const step of ['', 'no-desc', 'no-tags', 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 'no-sub']) {
      if (typeof step === 'number') {
        if (!body.querySelector('.doc-sub')) continue;
        name.style.fontSize = `${size * step}px`;
      } else if (step === 'no-sub') {
        name.style.fontSize = '';
        body.classList.add(step);
      } else if (step) body.classList.add(step);
      if (desc && !step) {
        // Lines that fit in the space the other parts leave.
        desc.style.webkitLineClamp = '';
        desc.style.maxHeight = '';
        const others = [...body.children].filter((c) => c !== desc && c.offsetParent !== null);
        const gap = parseFloat(getComputedStyle(body).rowGap) || 0;
        const used = others.reduce((n, c) => n + c.offsetHeight + gap, 0);
        const free =
          body.clientHeight -
          parseFloat(getComputedStyle(body).paddingTop) -
          parseFloat(getComputedStyle(body).paddingBottom) -
          used;
        const line = parseFloat(getComputedStyle(desc).lineHeight) || 1;
        const lines = Math.floor(free / line);
        if (lines >= 2) {
          desc.style.webkitLineClamp = String(lines);
          desc.style.maxHeight = `${lines * line}px`;
          break;
        }
        continue;
      }
      if (body.scrollHeight <= body.clientHeight + 1) break;
    }
  }
}

function place(node, r) {
  node.style.left = `${r.x}px`;
  node.style.top = `${r.y}px`;
  node.style.width = `${r.w}px`;
  node.style.height = `${r.h}px`;
  return node;
}

let backgroundTag = null;

/** The background image of the scene, reloaded only when the Storyteller changes it. */
function renderBackground(stage) {
  const tag = stage.background;
  if (tag === backgroundTag) return;
  backgroundTag = tag;
  if (!tag) {
    bg.replaceChildren();
    return;
  }
  const img = el('img');
  img.alt = '';
  const query = view ? `${view}&t=${tag}` : `?t=${tag}`;
  img.src = new URL(`background${query}`, window.location.href).href;
  bg.replaceChildren(img);
}

/** The roll box's content: the Document on air, or else the last roll. */
function rollOrDocument(state) {
  return state.document
    ? renderDocument(state.document, prev && prev.document)
    : renderRoll(state.roll, prev && prev.roll);
}

/**
 * Draws the scene's frames and roll box. Only those whose data changed are made again (#135,
 * `sceneChanges`): the others stay on the page as they are, dressed, with their lights going on.
 * Returns the slots made again, or null when every one was.
 */
function renderScene(state) {
  const stage = state.stage || { width: 1920, height: 1080, layout: 'grid', rollBox: false };
  document.documentElement.style.setProperty('--canvas', `${stage.width}px`);
  document.documentElement.style.setProperty('--canvas-h', `${stage.height}px`);
  renderBackground(stage);
  const redraw = sceneChanges(prev, state);
  const old = new Map([...root.children].map((n) => [n.dataset.key, n]));
  const kept = (key) => (redraw && !redraw.has(key) && old.get(key)) || null;
  // Characters in the order they were added, the Storyteller last; slots never move
  // unless a character is added or removed.
  const keys = [...state.characters.map((c) => `pg:${c.id}`), 'storyteller'];
  const frames = keys.map((key, i) => {
    if (kept(key)) return null;
    const c = state.characters[i];
    if (c) return renderCharacter(c, prev && prev.characters.find((x) => x.id === c.id));
    return renderStoryteller(state.chronicle, prev && prev.chronicle, stage.cam);
  });
  const k = stage.width / 1920;
  let slots;
  let rollRect = stage.rollBox ? rollBoxRect(stage.width) : null;
  if (stage.custom) {
    // A saved layout: each frame where the Storyteller put it; players without a box stay out.
    const grid = stage.grid || {};
    const custom = customSlots(stage.custom.items, state.characters.length, {
      width: stage.width,
      height: stage.height,
      cols: grid.cols,
      rows: grid.rows,
    });
    slots = custom.frames;
    rollRect = custom.roll;
  } else slots = sceneLayout(frames.length, stage);
  const musicRect = musicSpot(state);
  const nodes = [];
  frames.forEach((frame, i) => {
    if (!slots[i]) return;
    if (!frame) return nodes.push(kept(keys[i]));
    const slot = place(el('div', 'slot', frame), slots[i]);
    slot.dataset.key = keys[i];
    if (slots[i].w / k < 540) slot.classList.add('compact');
    nodes.push(slot);
  });
  if (rollRect && kept('roll')) nodes.push(kept('roll'));
  else if (rollRect) {
    const slot = el('div', 'slot roll-slot');
    slot.dataset.key = 'roll';
    if (stage.custom) {
      // A box taller than a strip shows the last rolls one under the other.
      slot.classList.add('custom');
      if (rollRect.w / k < 620) slot.classList.add('narrow');
      if (rollRect.w < rollRect.h * 0.9) slot.classList.add('portrait');
      const tall = rollRect.h > rollRect.w * 0.3;
      const rolls = state.rolls || [];
      if (tall && (rolls.length || state.document)) {
        // The Document on top, the last rolls going on below it.
        const list = el('div', 'roll-history');
        if (state.document) list.append(renderDocument(state.document, prev && prev.document));
        rolls.forEach((r, i) => list.append(renderRoll(r, i === 0 ? prev && prev.roll : r)));
        slot.append(list);
      } else slot.append(rollOrDocument(state));
    } else slot.append(rollOrDocument(state));
    nodes.push(place(slot, rollRect));
  }
  const move = movement(stage, nodes, musicRect);
  // The music block (drawn by renderMusic, outside #root) moves the same way.
  layoutMove = move;
  const fresh = nodes.filter((n) => !kept(n.dataset.key));
  if (move.kind === 'slide') slide(nodes, move.ms);
  else if (redraw && old.size === nodes.length && fresh.every((n) => old.has(n.dataset.key))) {
    // Each new slot takes its old one's place: the slots kept are never taken off the page,
    // so their animations go on (a node put back in the page would start them again).
    for (const slot of fresh) {
      forget(old.get(slot.dataset.key));
      old.get(slot.dataset.key).replaceWith(slot);
    }
    return fresh;
  } else root.replaceChildren(...nodes);
  return null;
}

// Changing layout: the frames slide to their new places, or the scene fades out and back in
// (as the Storyteller chose on the panel). Nothing moves when only trackers or rolls change.

/** Where each frame was after the last drawing, by key: character, Storyteller, roll box. */
let lastRects = null;
/** While a transition runs, the newest state waits here and is drawn when it ends. */
let busy = false;
let queued = null;
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

const rectOf = (node) => ({
  x: parseFloat(node.style.left),
  y: parseFloat(node.style.top),
  w: parseFloat(node.style.width),
  h: parseFloat(node.style.height),
});
const sameRect = (a, b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/** How the last layout change is shown, for the music block that renderMusic places. */
let layoutMove = { kind: 'none' };

/** Whether the new slots moved any frame since the last drawing, and how to show it. */
function movement(stage, nodes, musicRect) {
  const rects = new Map(nodes.map((n) => [n.dataset.key, rectOf(n)]));
  if (musicRect) rects.set('music', musicRect);
  const before = lastRects;
  lastRects = rects;
  const kind = stage.transition;
  const ms = Number(stage.transitionMs) || 0;
  if (!before || !ms || (kind !== 'slide' && kind !== 'fade')) return { kind: 'none' };
  const keys = new Set([...before.keys(), ...rects.keys()]);
  const moved = [...keys].some((key) => {
    const a = before.get(key);
    const b = rects.get(key);
    return !a || !b || !sameRect(a, b);
  });
  return moved ? { kind, ms, before } : { kind: 'none' };
}

/** Webcams and portraits follow their frames on every animation frame until `until`. */
function followCams(until) {
  const step = () => {
    placeCams();
    if (Date.now() < until) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}

/**
 * Slide: each frame starts where it was and glides to its new place; a frame that comes in
 * fades in, one that goes away fades out where it was.
 */
function slide(nodes, ms) {
  const before = new Map();
  for (const old of root.querySelectorAll('.slot[data-key]')) before.set(old.dataset.key, old);
  const targets = nodes.map(rectOf);
  const ghosts = [...before.entries()]
    .filter(([key]) => !nodes.some((n) => n.dataset.key === key))
    .map(([, node]) => node);
  nodes.forEach((node) => {
    const old = before.get(node.dataset.key);
    if (old) place(node, rectOf(old));
    else node.style.opacity = '0';
  });
  root.replaceChildren(...ghosts, ...nodes);
  // The webcams' final sizes: the frames measured once at their new places.
  camTargets.clear();
  const starts = nodes.map(rectOf);
  nodes.forEach((node, i) => place(node, targets[i]));
  for (const cam of root.querySelectorAll('.frame[data-cam]')) {
    const r = frameRect(cam);
    camTargets.set(cam.dataset.cam, { x: 0, y: 0, w: r.w, h: r.h });
  }
  nodes.forEach((node, i) => {
    if (before.get(node.dataset.key)) place(node, starts[i]);
  });
  void root.offsetWidth; // the start positions take effect before the transition is set
  const props = ['left', 'top', 'width', 'height', 'opacity'];
  const transition = props.map((p) => `${p} ${ms}ms ${EASE}`).join(', ');
  nodes.forEach((node, i) => {
    node.style.transition = transition;
    place(node, targets[i]);
    node.style.opacity = '1';
  });
  for (const ghost of ghosts) {
    ghost.style.transition = `opacity ${ms}ms ${EASE}`;
    ghost.style.opacity = '0';
  }
  busy = true;
  followCams(Date.now() + ms + 50);
  setTimeout(() => {
    for (const ghost of ghosts) ghost.remove();
    for (const node of nodes) {
      node.style.transition = '';
      node.style.opacity = '';
    }
    camTargets.clear();
    fitDocuments();
    placeCams();
    finish();
  }, ms + 60);
}

/**
 * Fade to the background: the frames fade out (the webcams with them, see placeCams), the new
 * layout is drawn, and they fade back in.
 */
function fade(state, ms) {
  busy = true;
  const half = Math.round(ms / 2);
  // The music block fades with the frames when the layout places it.
  const layers = musicNode && musicNode.classList.contains('placed') ? [root, musicLayer] : [root];
  followCams(Date.now() + ms + 100);
  for (const layer of layers) {
    layer.style.transition = `opacity ${half}ms ${EASE}`;
    layer.style.opacity = '0';
  }
  setTimeout(() => {
    draw(state);
    for (const layer of layers) layer.style.opacity = '1';
    setTimeout(() => {
      for (const layer of layers) {
        layer.style.transition = '';
        layer.style.opacity = '';
      }
      placeCams();
      finish();
    }, half + 20);
  }, half + 20);
}

/** A black layer over the whole scene, for the dip to black; made the first time it is used. */
let blackout = null;
function blackLayer() {
  if (!blackout) {
    blackout = el('div', 'blackout');
    document.body.append(blackout);
  }
  return blackout;
}

/** Dip to black: everything (background too) goes black, the new layout comes in from black. */
function dipToBlack(change, ms, done) {
  busy = true;
  const half = Math.round(ms / 2);
  const layer = blackLayer();
  layer.style.transition = `opacity ${half}ms ${EASE}`;
  void layer.offsetWidth;
  layer.style.opacity = '1';
  setTimeout(() => {
    change();
    layer.style.opacity = '0';
    setTimeout(() => {
      layer.style.transition = '';
      (done || finish)();
    }, half + 20);
  }, half + 20);
}

/** Webcams wait at their old places while they fade out (an iframe moved would reload). */
let camsHeld = false;
/** During a cross fade: how visible the webcams are now, in place of the layout's opacity. */
let camFade = null;

/**
 * Cross fade: a still copy of the old frames fades out while the new ones fade in over it.
 * The webcams cannot be copied: they fade out where they were in the first half and fade in
 * at their new places in the second.
 */
function crossFade(state, ms) {
  busy = true;
  const half = Math.round(ms / 2);
  const ghost = root.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.classList.add('ghost-root');
  root.after(ghost);
  // The music block placed by the layout: a still copy fades out, the new one fades in.
  const musicWasPlaced = musicNode && musicNode.classList.contains('placed');
  let musicGhost = null;
  if (musicWasPlaced) {
    musicGhost = musicLayer.cloneNode(true);
    musicGhost.querySelector('.np').removeAttribute('id');
    musicLayer.after(musicGhost);
  }
  // The webcams: out in the first half where they were, in at their new places in the second.
  const start = Date.now();
  const eased = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  camFade = () => {
    const t = Math.min(1, (Date.now() - start) / ms);
    return t < 0.5 ? 1 - eased(t * 2) : eased(t * 2 - 1);
  };
  camsHeld = true;
  followCams(start + ms + 100);
  draw(state);
  const fading = [root];
  if (musicNode && (musicWasPlaced || musicNode.classList.contains('placed'))) {
    fading.push(musicLayer);
  }
  const outgoing = musicGhost ? [ghost, musicGhost] : [ghost];
  for (const layer of fading) {
    layer.style.transition = 'none';
    layer.style.opacity = '0';
  }
  void root.offsetWidth;
  for (const layer of fading) {
    layer.style.transition = `opacity ${ms}ms ${EASE}`;
    layer.style.opacity = '1';
  }
  for (const layer of outgoing) {
    layer.style.transition = `opacity ${ms}ms ${EASE}`;
    layer.style.opacity = '0';
  }
  setTimeout(() => {
    camsHeld = false;
    placeCams();
  }, half);
  setTimeout(() => {
    for (const layer of outgoing) layer.remove();
    camFade = null;
    for (const layer of fading) {
      layer.style.transition = '';
      layer.style.opacity = '';
    }
    placeCams();
    finish();
  }, ms + 120);
}

/** The end of a transition: the newest state that came meanwhile is drawn now. */
function finish() {
  busy = false;
  if (queued) {
    const next = queued;
    queued = null;
    render(next);
  }
}

/** The frame's shape for its webcam and portrait (corners of the theme); none without one. */
const camClip = (frame, r) =>
  frame.camPath && r.w > 0 && r.h > 0 ? `path('${frame.camPath(r.w, r.h)}')` : '';

const frameRect = (frame) => {
  const r = frame.getBoundingClientRect();
  return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
};

/**
 * Puts each webcam under its frame, and each portrait under its webcam: VDO.Ninja is
 * transparent while a webcam is off, so the portrait shows through. Webcams and portraits
 * no longer on air are closed.
 */
function setAlpha(node, a) {
  (node.classList.contains('camwrap') ? node.firstChild : node).style.opacity = a;
}

/**
 * The webcam's iframe sits in a wrapper that has the frame's rectangle and shape. The iframe
 * keeps the size `base` and is scaled (a transform, done by the compositor) to cover it.
 */
function placeCam(wrap, r, base, clip) {
  const iframe = wrap.firstChild;
  place(wrap, r);
  wrap.style.clipPath = clip;
  if (!base || (base.w === r.w && base.h === r.h)) {
    place(iframe, { x: 0, y: 0, w: r.w, h: r.h });
    iframe.style.transform = '';
    return;
  }
  const s = Math.max(r.w / base.w, r.h / base.h);
  place(iframe, { x: 0, y: 0, w: base.w, h: base.h });
  iframe.style.transformOrigin = '0 0';
  iframe.style.transform = `translate(${(r.w - base.w * s) / 2}px, ${(r.h - base.h * s) / 2}px) scale(${s})`;
}

function placeCams() {
  // During a cross fade the webcams stay where they were until they have faded out.
  if (camsHeld) {
    const a = camFade ? camFade() : 1;
    for (const node of cams.children) setAlpha(node, String(a));
    return;
  }
  // Each webcam and portrait is as see-through as its frame: a frame fading out (it left the
  // layout) or the whole layout fading takes its webcam along. Set on each one, not on #cams:
  // OBS does not always pass a parent's opacity on to the webcams' frames.
  const rootAlpha = camFade ? camFade() : Number(getComputedStyle(root).opacity);
  const alphaOf = (frame) => {
    const slot = frame.closest('.slot');
    const own = slot ? Number(getComputedStyle(slot).opacity) : 1;
    return String(Math.round(own * rootAlpha * 1000) / 1000);
  };
  const seen = new Set();
  const seenPortraits = new Set();
  for (const frame of root.querySelectorAll('.frame[data-portrait]')) {
    const src = frame.dataset.portrait;
    seenPortraits.add(src);
    let img = portraitImgs.get(src);
    if (!img) {
      img = el('div', 'portrait');
      portraitImgs.set(src, img);
      cams.prepend(img);
    }
    const r = frameRect(frame);
    place(img, r);
    img.style.opacity = alphaOf(frame);
    // The 16:9 part chosen in the panel, widened to the frame's own shape.
    let crop;
    try {
      crop = frame.dataset.crop ? JSON.parse(frame.dataset.crop) : null;
    } catch {
      crop = null;
    }
    portraitBackground(img, src, crop, 'cam', r.h > 0 ? r.w / r.h : 16 / 9);
    img.style.clipPath = camClip(frame, r);
  }
  if (showCams) {
    for (const frame of root.querySelectorAll('.frame[data-cam]')) {
      const id = frame.dataset.cam;
      seen.add(id);
      let wrap = camFrames.get(id);
      if (!wrap) {
        wrap = el('div', 'camwrap');
        const iframe = el('iframe', 'cam');
        // VDO.Ninja runs its own scripts on its own origin, but may not navigate the scene,
        // open windows or show dialogs inside OBS.
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        iframe.src = camUrl(id);
        iframe.allow = 'autoplay';
        iframe.setAttribute('scrolling', 'no');
        wrap.append(iframe);
        camFrames.set(id, wrap);
        cams.append(wrap);
      }
      const r = frameRect(frame);
      placeCam(wrap, r, smoothCams ? camTargets.get(id) : null, camClip(frame, r));
      wrap.firstChild.style.opacity = alphaOf(frame);
    }
  }
  for (const [id, wrap] of camFrames) {
    if (!seen.has(id)) {
      wrap.remove();
      camFrames.delete(id);
    }
  }
  for (const [src, img] of portraitImgs) {
    if (!seenPortraits.has(src)) {
      img.remove();
      portraitImgs.delete(src);
    }
  }
}

/** Draws a state, through a transition when the layout changed; one at a time. */
function render(state) {
  if (busy) {
    queued = state;
    return;
  }
  if (sceneMode && state.chronicle && fadeNeeded(state)) {
    const ms = Number(state.stage.transitionMs);
    const kind = state.stage.transition;
    if (kind === 'cross') crossFade(state, ms);
    else if (kind === 'black') dipToBlack(() => draw(state), ms);
    else fade(state, ms);
    return;
  }
  draw(state);
}

/**
 * Whether a fade is due: the layout the state asks for differs from the one on the page. The
 * slots are worked out the same way renderScene does it, without touching the page.
 */
function fadeNeeded(state) {
  const stage = state.stage;
  const dips = ['fade', 'cross', 'black'];
  if (!stage || !dips.includes(stage.transition) || !lastRects || !(stage.transitionMs > 0)) {
    return false;
  }
  const keys = [...state.characters.map((c) => `pg:${c.id}`), 'storyteller'];
  const rects = new Map();
  let slots;
  let rollRect = stage.rollBox ? rollBoxRect(stage.width) : null;
  if (stage.custom) {
    const grid = stage.grid || {};
    const custom = customSlots(stage.custom.items, state.characters.length, {
      width: stage.width,
      height: stage.height,
      cols: grid.cols,
      rows: grid.rows,
    });
    slots = custom.frames;
    rollRect = custom.roll;
  } else slots = sceneLayout(keys.length, stage);
  keys.forEach((key, i) => slots[i] && rects.set(key, slots[i]));
  if (rollRect) rects.set('roll', rollRect);
  const musicRect = musicSpot(state);
  if (musicRect) rects.set('music', musicRect);
  const all = new Set([...lastRects.keys(), ...rects.keys()]);
  return [...all].some((key) => {
    const a = lastRects.get(key);
    const b = rects.get(key);
    return !a || !b || !sameRect(a, b);
  });
}

function draw(state) {
  if (!state.chronicle) {
    // No Chronicle on air: nothing to show until the Storyteller puts one on air.
    root.replaceChildren();
    lastRects = null;
    placeCams();
    renderMusic(state);
    prev = null;
    return;
  }
  // The slots drawn again (#135); null when the whole page was.
  let fresh = null;
  if (sceneMode) {
    fresh = renderScene(state);
  } else if (pg === 'storyteller') {
    const cam = state.stage && state.stage.cam;
    root.replaceChildren(renderStoryteller(state.chronicle, prev && prev.chronicle, cam));
  } else if (pg === 'musica') {
    root.replaceChildren();
  } else if (pg === 'tiro') {
    root.replaceChildren(el('div', 'roll-alone', rollOrDocument(state)));
  } else {
    const c = state.characters.find((x) => x.id === pg);
    if (!c) {
      root.replaceChildren(
        el('div', 'missing', pg ? `Nessun personaggio "${pg}"` : 'Manca ?pg= nell’indirizzo'),
      );
    } else {
      const before = prev && prev.characters.find((x) => x.id === pg);
      root.replaceChildren(renderCharacter(c, before));
    }
  }
  // A clan name squeezed to a sliver reads as a stray letter: hide it when it does not fit.
  for (const cl of (fresh || [root]).flatMap((n) => [...n.querySelectorAll('.plate .cl')])) {
    if (cl.scrollWidth > cl.clientWidth + 1) cl.hidden = true;
  }
  const lit =
    sceneMode || (pg && pg !== 'musica' && pg !== 'tiro') ? noticeReactions(prev, state) : null;
  dressFrames(state, fresh);
  if (fresh) {
    // A frame kept as it was still lights up for a roll that concerns it (a Critical Win).
    for (const frame of root.querySelectorAll('.frame')) {
      if (lit && lit.has(frame.reactKey) && !fresh.includes(frame.closest('.slot'))) {
        react(frame, state);
      }
    }
  }
  if (!fresh || fresh.some((n) => n.dataset.key === 'roll')) fitDocuments();
  placeCams();
  // After the frames: the music block follows the same transition as the layout.
  renderMusic(state);
  prev = state;
}

// Themes of the frames (frames.js), from the panel. The panel's preview sends a look being
// changed, shown here in place of the one on the table until the preview closes.
let previewLook = null;
const tableLook = (state) => previewLook || (state.stage && state.stage.frame) || null;
// With the look, the panel sends the players' Discord names (and the Storyteller's), by frame
// ('pg:<id>', 'storyteller'), so a draft with «Nome e giocatore» shows them (#126 PR 2). Only
// the preview listens for them; OBS's scene gets a name from the server, for a look on air.
let previewNames = null;
/** The preview's player line on a frame: added for a draft that shows the player, or removed. */
function previewPlate(frame, look) {
  const plate = frame.querySelector(':scope > .plate');
  if (!plate) return;
  const shown = plate.querySelector('.pl:not([data-preview])');
  let mine = plate.querySelector('.pl[data-preview]');
  // A name the server sent (a look on air that shows it) stays as it is.
  const name =
    previewNames && !shown && look && look.plate === 'player' ? previewNames[frame.reactKey] : '';
  if (typeof name !== 'string' || !name) {
    if (mine) mine.remove();
    return;
  }
  if (!mine) {
    mine = el('span', 'pl');
    mine.dataset.preview = '';
    plate.append(mine);
  }
  mine.textContent = name;
}
let lastState = null;
const frameSizes = new ResizeObserver((entries) => {
  // A frame changed size (a layout sliding, the Browser Source resized): draw it again. Not when
  // it is the size it was just dressed at (#135): the first report after observe() says so.
  for (const entry of entries) {
    const box = entry.borderBoxSize && entry.borderBoxSize[0];
    const size = box ? `${Math.round(box.inlineSize)}x${Math.round(box.blockSize)}` : '';
    if (!size || size !== entry.target.dressedAt) dressOne(entry.target);
  }
  placeCams();
});
function dressOne(frame) {
  if (!lastState || !frame.isConnected || !window.ELDER.frames) return;
  frame.dressedAt = `${frame.offsetWidth}x${frame.offsetHeight}`;
  if (frame.classList.contains('frame')) {
    if (!frame.frameOf) return;
    const { look, who } = frame.frameOf(lastState);
    previewPlate(frame, look);
    if (look) window.ELDER.frames.dressFrame(frame, look, who);
    // Drawn again (a new size): the lights going on are put back where they were.
    react(frame, lastState);
    return;
  }
  // The roll box, a Document, the music block: in the theme on the table.
  const look = tableLook(lastState);
  if (!look) return;
  const who = {
    clanHue: '#c9a45c',
    sect: lastState.chronicle && lastState.chronicle.sect,
    own: null,
  };
  const tone = frame.classList.contains('roll') && !frame.classList.contains('doc');
  // The last rolls in a tall box: the texture and ornaments once, around them all; each roll
  // and the Document in it keeps its own band and lines only (#126 PR 3, question 2).
  const history = frame.classList.contains('roll-history');
  const plain =
    !history && !!frame.parentElement && frame.parentElement.classList.contains('roll-history');
  window.ELDER.frames.dressBox(frame, look, who, { tone, plain });
}
/** The boxes dressed like the frames: rolls and Documents in the scene, and the music. */
const themedBoxes = () => [
  ...root.querySelectorAll('.roll-slot .roll-history, .roll-slot .roll, .roll-alone .roll'),
  ...(musicNode ? [musicNode] : []),
];
/** Dresses every frame and box, or only those in the slots `fresh` drawn again (#135). */
function dressFrames(state, fresh) {
  lastState = state;
  if (!fresh) frameSizes.disconnect();
  const all = [...root.querySelectorAll('.frame'), ...themedBoxes()];
  for (const frame of fresh ? all.filter((f) => fresh.some((n) => n.contains(f))) : all) {
    dressOne(frame);
    frameSizes.observe(frame);
  }
}
/** A slot taken off the page: its frame and box are no longer watched for their size. */
function forget(slot) {
  for (const node of slot.querySelectorAll('.frame, .roll, .roll-history')) {
    frameSizes.unobserve(node);
  }
}

// Reactions to the game, on the frame of whoever it concerns: a Critical Win or a Bestial
// Failure rolled, Health lost or healed, Willpower spent, the Masquerade going up; and the
// Hunger heartbeat, faster and stronger at each level. Each event is its own light: a new one
// starts at once and the ones before carry on to their end. They are kept by frame (character
// or Storyteller) with their start, so a frame drawn again goes on from where each light was.
const REACTIONS = {
  crit: 1800,
  beast: 1600,
  damage: 1100,
  heal: 1600,
  bane: 1500,
  mend: 1600,
  will: 1300,
  resolve: 1300,
  bleed: 1400,
  feed: 1600,
  fall: 1800,
  rise: 1600,
  stain: 1500,
  cleanse: 1400,
  masq: 2000,
  calm: 1600,
};
const reactions = new Map();

/** What changed between two states that deserves a reaction. */
function noticeReactions(before, now) {
  const lit = new Set();
  if (!before || !now || !before.chronicle || !now.chronicle) return lit;
  if (before.chronicle.slug !== now.chronicle.slug) return lit;
  const at = Date.now();
  const add = (key, kind) => {
    lit.add(key);
    const list = (reactions.get(key) || []).filter((r) => at - r.at < REACTIONS[r.kind]);
    list.push({ kind, at });
    reactions.set(key, list);
  };
  for (const c of now.characters) {
    const b = before.characters.find((x) => x.id === c.id);
    if (!b) continue;
    const key = `pg:${c.id}`;
    // Every tracker, both ways: [now, before, light going down, light going up].
    const moves = [
      [c.health.current, b.health.current, 'damage', 'heal'],
      // Baneful (aggravated) damage: more is worse, so its lights go the other way round.
      [b.health.baneful, c.health.baneful, 'bane', 'mend'],
      [c.willpower.current, b.willpower.current, 'will', 'resolve'],
      [c.vitae.current, b.vitae.current, 'bleed', 'feed'],
      [c.humanity.rank, b.humanity.rank, 'fall', 'rise'],
      [b.humanity.violations, c.humanity.violations, 'stain', 'cleanse'],
    ];
    for (const [now, was, down, up] of moves) {
      if (now < was) add(key, down);
      else if (now > was) add(key, up);
    }
  }
  const roll = now.roll;
  const fresh = roll && (!before.roll || before.roll.at !== roll.at);
  // One roller only: in a contest the result belongs to the pair, not to one frame.
  if (fresh && roll.sides.length === 1 && (roll.tone === 'critical' || roll.tone === 'bestial')) {
    const who = roll.sides[0].who;
    const c = now.characters.find((x) => x.name === who);
    if (c) add(`pg:${c.id}`, roll.tone === 'critical' ? 'crit' : 'beast');
  }
  if (now.chronicle.masquerade > before.chronicle.masquerade) add('storyteller', 'masq');
  else if (now.chronicle.masquerade < before.chronicle.masquerade) add('storyteller', 'calm');
  return lit;
}

/** The heartbeat at each Hunger level: one beat every so many ms, and how strong. */
const HUNGER_BEAT = [null, [2200, 0.35], [1800, 0.5], [1400, 0.68], [1050, 0.84], [750, 1]];

/** Puts the reactions going on (and the Hunger heartbeat) on a frame just drawn. */
function react(frame, state) {
  const layer = frame.querySelector(':scope > .layer-fx') || frame;
  layer.querySelectorAll(':scope > .fx, :scope > .hunger-beat').forEach((n) => n.remove());
  const look = frame.frameOf ? frame.frameOf(state).look : null;
  if (!look || look.reactions === false) return;
  const now = Date.now();
  const beat = HUNGER_BEAT[Math.min(5, frame.hunger || 0)];
  if (beat) {
    const [period, strength] = beat;
    const node = el('div', `hunger-beat h${Math.min(5, frame.hunger)}`);
    node.style.opacity = String(strength);
    const pulse = el('i');
    pulse.style.animationDuration = `${period}ms`;
    pulse.style.animationDelay = `-${now % period}ms`;
    node.append(pulse);
    layer.append(node);
  }
  const live = (reactions.get(frame.reactKey) || []).filter((r) => now - r.at < REACTIONS[r.kind]);
  if (live.length) reactions.set(frame.reactKey, live);
  else reactions.delete(frame.reactKey);
  for (const r of live) {
    const fx = el('div', `fx ${r.kind}`);
    fx.style.animationDelay = `-${now - r.at}ms`;
    layer.append(fx);
  }
}
if (params.get('anteprima') === '1') {
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || data.type !== 'elder-frame-look') return;
    previewLook = data.look || null;
    previewNames = data.look && data.names && typeof data.names === 'object' ? data.names : null;
    if (lastState) {
      dressFrames(lastState);
      placeCams();
    }
  });
}

// The Starting and Pause screens: they cover the whole scene, background aside, with a
// countdown. The frames and webcams stay on the page underneath (a webcam taken off the page
// would have to reload), only hidden once the screen has faded in.
const SCREEN_WORDS = {
  starting: { title: 'Si comincia tra poco', done: 'Si comincia!' },
  pause: { title: 'Pausa', done: 'Si riparte!' },
};
const SCREEN_FADE_MS = 700;
const SCREEN_FONTS = {
  fell: "'IM Fell English SC', Georgia, serif",
  cinzel: "'Cinzel', Georgia, serif",
  cormorant: "'Cormorant SC', Georgia, serif",
  playfair: "'Playfair Display SC', Georgia, serif",
  pirata: "'Pirata One', Georgia, serif",
  barlow: "'Barlow Condensed', 'Arial Narrow', sans-serif",
  oswald: "'Oswald', 'Arial Narrow', sans-serif",
};
let screenNow = null;
let screenNode = null;
let screenTimer = null;
let screenHide = null;

/** mm:ss, or h:mm:ss past an hour. */
function clock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`;
}

/** The countdown, a few times a second; the clock of the PC running OBS counts. */
function tickScreen() {
  if (!screenNode || !screenNow) return;
  const end = screenNode.querySelector('.scr-end');
  const count = end.querySelector('.scr-count');
  if (screenNow.until === null) {
    end.hidden = true;
    return;
  }
  const left = screenNow.until - Date.now();
  end.hidden = false;
  // At zero the clock fades away and the closing words fade in, in the same place.
  if (left > 0) count.textContent = clock(left);
  end.classList.toggle('done', left <= 0);
}

function renderScreen(state) {
  if (!sceneMode) return;
  const next = state.screen || null;
  const same = JSON.stringify(next) === JSON.stringify(screenNow);
  const chronicle = state.chronicle ? state.chronicle.name : '';
  const look = `${chronicle}|${Boolean(state.stage && state.stage.background)}`;
  // Only the clock changes between two equal states: nothing to redraw.
  if (same && (!screenNode || screenNode.dataset.look === look)) return;
  screenNow = next;
  // The screen comes and goes with the scene's own transition: at once, dipping to black, or
  // fading over the scene (every other kind).
  const kind = (state.stage && state.stage.transition) || 'fade';
  const ms =
    kind === 'none' ? 0 : Number(state.stage && state.stage.transitionMs) || SCREEN_FADE_MS;
  const black = kind === 'black' && ms > 0 && !busy;
  if (!next) {
    if (!screenNode) return;
    clearTimeout(screenHide);
    clearInterval(screenTimer);
    screenTimer = null;
    const leaving = screenNode;
    screenNode = null;
    if (black) {
      dipToBlack(() => {
        document.body.classList.remove('screen-on');
        leaving.remove();
      }, ms);
      return;
    }
    // Back to the scene: show it again under the screen, then fade the screen out.
    document.body.classList.remove('screen-on');
    leaving.style.transition = `opacity ${ms}ms ease`;
    leaving.classList.remove('in');
    setTimeout(() => leaving.remove(), ms + 20);
    return;
  }
  const words = SCREEN_WORDS[next.kind] || SCREEN_WORDS.pause;
  if (!screenNode) {
    screenNode = el('div', 'screen');
    screenNode.id = 'screen';
    const picture = el('img', 'scr-img');
    picture.alt = '';
    screenNode.append(
      picture,
      el('div', 'scr-shade'),
      el(
        'div',
        'scr-box',
        el('div', 'scr-chron'),
        el('div', 'scr-rule'),
        el('div', 'scr-title'),
        el('div', 'scr-end', el('div', 'scr-count'), el('div', 'scr-sub')),
      ),
    );
    document.body.append(screenNode);
    const coming = screenNode;
    clearTimeout(screenHide);
    if (black) {
      coming.style.transition = 'none';
      dipToBlack(() => {
        coming.classList.add('in');
        document.body.classList.add('screen-on');
      }, ms);
    } else {
      // One frame in the page before the class, so the fade runs.
      coming.style.transition = `opacity ${ms}ms ease`;
      coming.getBoundingClientRect();
      coming.classList.add('in');
      screenHide = setTimeout(() => document.body.classList.add('screen-on'), ms);
    }
  }
  // The screen's own image, or else the scene's background through it. Without either the
  // page is see-through in OBS: the screen then covers it all.
  const style = next.style || {};
  const own = next.image
    ? new URL(
        `screen-image${view ? `${view}&` : '?'}kind=${next.kind}&t=${next.image}`,
        window.location.href,
      ).href
    : '';
  const solid = !own && !(state.stage && state.stage.background);
  const shown = screenNode.classList.contains('in');
  screenNode.className = `screen${shown ? ' in' : ''} ${next.kind} at-${style.place || 'center'} align-${style.align || 'center'}${solid ? ' solid' : ''}${own ? ' own' : ''}`;
  const css = screenNode.style;
  css.setProperty('--scr-text', style.text || '#ece6dc');
  css.setProperty('--scr-accent', style.accent || '#c9a45c');
  css.setProperty('--scr-font', SCREEN_FONTS[style.font] || SCREEN_FONTS.fell);
  css.setProperty('--scr-count-font', SCREEN_FONTS[style.countFont] || SCREEN_FONTS.barlow);
  const scale = (n) => String((n ?? 100) / 100);
  css.setProperty('--scr-size', scale(style.size));
  css.setProperty('--scr-chron-size', scale(style.chronicleSize));
  css.setProperty('--scr-title-size', scale(style.titleSize));
  css.setProperty('--scr-count-size', scale(style.countSize));
  css.setProperty('--scr-sub-size', scale(style.subSize));
  css.setProperty('--scr-dim', `${style.dim ?? 55}%`);
  css.setProperty('--scr-gap', scale(style.gap));
  css.setProperty('--scr-count-space', String((style.countSpace ?? 0) / 100));
  css.setProperty('--scr-track', `${(style.tracking ?? 0) / 100}em`);
  css.setProperty('--scr-outline', `${(style.outline ?? 0) * 0.04}cqw`);
  css.setProperty('--scr-shadow', String((style.shadow ?? 80) / 100));
  css.setProperty('--scr-x', `${style.x ?? 50}%`);
  css.setProperty('--scr-y', `${style.y ?? 50}%`);
  css.setProperty('--scr-fit', style.fit === 'contain' ? 'contain' : 'cover');
  const picture = screenNode.querySelector('.scr-img');
  if (own && picture.dataset.src !== own) {
    picture.dataset.src = own;
    picture.src = own;
  }
  picture.hidden = !own;
  screenNode.querySelector('.scr-chron').hidden = style.chronicle === false;
  screenNode.dataset.look = look;
  screenNode.querySelector('.scr-chron').textContent = chronicle;
  screenNode.querySelector('.scr-title').textContent = next.title || words.title;
  screenNode.querySelector('.scr-sub').textContent = words.done;
  screenTimer ??= setInterval(tickScreen, 250);
  tickScreen();
}

// Now playing: the Storyteller's Spotify track in a box over the scene (or alone, with
// ?pg=musica). It sits outside #root, so layout changes don't touch it; the bar runs by itself
// from the start time the bot works out, corrected by the bot's clock (event "time").
const MUSIC_SHOWN_MS = 8000;
const MUSIC_FADE_MS = 350;
/** How long the box takes to narrow beside a roll box, or widen back (#134). */
const MUSIC_ROOM_MS = 500;
let clockSkew = 0;
let musicNode = null;
let musicTrackId = null;
let musicLastId = null;
let musicUntil = 0;
let musicShowTimer = null;
let musicBarTimer = null;
let musicNow = null;
/** The music block's own layer: layout fades act on it, the block's own show and hide on .np. */
let musicLayer = null;
/** Where the layout put the block last time, to slide it from there. */
let musicRectNow = null;

/** Whether the music block has something to show for this state (not counting the layout). */
function musicShown(state) {
  const m = state.music;
  const t = m && m.track;
  const alone = pg === 'musica';
  return Boolean(
    m &&
    t &&
    t.startedAt &&
    (alone || (state.chronicle && !(m.settings.hideOnScreens && state.screen))),
  );
}

/**
 * The music block's place in a saved layout: a rectangle, null when that layout hides it, or
 * undefined when it keeps the fixed corner chosen in the Musica tab.
 */
function musicSpot(state) {
  const stage = state.stage;
  if (pg === 'musica' || !stage || !stage.custom || !stage.custom.items.music) return undefined;
  if (!musicShown(state)) return undefined;
  const grid = stage.grid || {};
  return customSlots(stage.custom.items, state.characters.length, {
    width: stage.width,
    height: stage.height,
    cols: grid.cols,
    rows: grid.rows,
  }).music;
}

function musicBox() {
  const host = document.querySelector('.virt');
  if (!musicNode) {
    musicLayer = el('div', 'music-layer');
    musicNode = el('div', 'np');
    musicNode.id = 'music';
    const cover = el('img', 'np-cover');
    cover.alt = '';
    const bar = el('div', 'np-bar', el('i'));
    musicNode.append(
      cover,
      el(
        'div',
        'np-text',
        el('div', 'np-kicker', 'Ora in riproduzione'),
        el('div', 'np-title'),
        el('div', 'np-artist'),
        bar,
      ),
    );
    musicLayer.append(musicNode);
    host.append(musicLayer);
  }
  return musicNode;
}

function tickMusic() {
  const t = musicNow && musicNow.track;
  if (!musicNode || !t || !t.startedAt || !t.durationMs) return;
  const elapsed = Date.now() + clockSkew - t.startedAt;
  const done = Math.min(1, Math.max(0, elapsed / t.durationMs));
  const fill = musicNode.querySelector('.np-bar i');
  fill.style.width = `${(done * 100).toFixed(1)}%`;
}

function renderMusic(state) {
  if (!sceneMode && pg !== 'musica') return;
  musicNow = state.music || null;
  const m = musicNow;
  const t = m && m.track;
  const alone = pg === 'musica';
  // Nothing to show: no connection, nothing playing (a pause hides the box), the Starting and
  // Pause screens (if asked), or no Chronicle on air.
  if (!musicShown(state)) {
    if (musicNode) musicNode.classList.remove('on');
    musicLastId = t ? musicLastId : null;
    clearInterval(musicBarTimer);
    musicBarTimer = null;
    return;
  }
  // A saved layout with a music block puts it there; hidden in that layout, it stays off.
  const spot = musicSpot(state);
  if (spot === null) {
    if (musicNode) musicNode.classList.remove('on');
    musicRectNow = null;
    return;
  }
  const node = musicBox();
  const set = m.settings;
  const place = alone ? 'tl' : set.position;
  node.className = `np ${set.style} ${spot ? 'placed' : `pos-${place}`}${alone ? ' alone' : ''}${node.classList.contains('on') ? ' on' : ''}${t.cover ? ' has-cover' : ''}`;
  // At a bottom corner, the box stays put and narrows so it ends 0.6 cqw before the roll box in
  // its default place while that shows a roll or a Document (#134), and widens again when they go.
  // A layout's own boxes never change.
  const stage = state.stage;
  const corner = !alone && !spot && (place === 'bl' || place === 'br');
  const beside =
    corner && stage && stage.rollBox && !stage.custom && (state.roll || state.document);
  node.classList.toggle('beside', Boolean(beside));
  if (beside) node.style.setProperty('--room', `${musicRoom(stage.width)}px`);
  // Sliding layouts take the block along at the same pace as the frames; otherwise it jumps
  // (fades and cuts hide the jump).
  const glide =
    spot && musicRectNow && layoutMove.kind === 'slide' && !sameRect(spot, musicRectNow);
  node.style.transition = [
    `opacity ${MUSIC_FADE_MS}ms ease`,
    `max-width ${MUSIC_ROOM_MS}ms ${EASE}`,
    ...(glide
      ? ['left', 'top', 'width', 'height', '--bh'].map((p) => `${p} ${layoutMove.ms}ms ${EASE}`)
      : []),
  ].join(', ');
  musicRectNow = spot || null;
  if (spot) {
    node.style.left = `${spot.x}px`;
    node.style.top = `${spot.y}px`;
    node.style.width = `${spot.w}px`;
    node.style.height = `${spot.h}px`;
    node.style.setProperty('--bh', `${spot.h}px`);
  } else {
    for (const prop of ['left', 'top', 'width', 'height']) node.style.removeProperty(prop);
    node.style.removeProperty('--bh');
  }
  node.classList.toggle('no-bar', !set.progress);
  // "Only at a new track": the box stays a few seconds, then goes.
  let visible = true;
  if (set.mode === 'change' && !alone) {
    if (t.id !== musicLastId) musicUntil = Date.now() + MUSIC_SHOWN_MS;
    visible = Date.now() < musicUntil;
    clearTimeout(musicShowTimer);
    if (visible)
      musicShowTimer = setTimeout(() => musicNow && renderMusic(state), MUSIC_SHOWN_MS + 50);
  }
  const fill = () => {
    node.querySelector('.np-title').textContent = t.title;
    node.querySelector('.np-artist').textContent = t.artist;
    const cover = node.querySelector('.np-cover');
    cover.hidden = !t.cover;
    if (t.cover && cover.getAttribute('src') !== t.cover) cover.src = t.cover;
    musicTrackId = t.id;
    tickMusic();
  };
  if (musicTrackId !== t.id && node.classList.contains('on')) {
    // A new track while the box is up: out, change the words, back in.
    node.classList.remove('on');
    setTimeout(() => {
      fill();
      if (musicNow && musicNow.track && musicNow.track.id === t.id) node.classList.add('on');
    }, MUSIC_FADE_MS);
  } else {
    fill();
    // One frame in the page before the class, so the fade runs.
    node.getBoundingClientRect();
    node.classList.toggle('on', visible);
  }
  musicLastId = t.id;
  musicBarTimer ??= setInterval(tickMusic, 500);
  // In the frames' theme; drawn again whenever its size changes (new words, a layout).
  lastState = lastState || state;
  frameSizes.observe(node);
  dressOne(node);
}

window.addEventListener('resize', placeCams);
// Web fonts change the text's size: look again at what fits once they are in. A name font is
// fetched the first time a frame uses it: the frames are measured again then (#126).
let refit = 0;
const fontsIn = () => {
  window.clearTimeout(refit);
  refit = window.setTimeout(() => {
    fitDocuments();
    if (lastState) dressFrames(lastState);
  }, 50);
};
if (document.fonts) {
  document.fonts.ready.then(fontsIn);
  document.fonts.addEventListener('loadingdone', fontsIn);
}

// EventSource reconnects by itself if the overlay program or the bot restarts.
const events = new EventSource(`events${view}`);
// After a deploy the stream reconnects with the new files' version: load them.
let build = null;
events.addEventListener('version', (e) => {
  if (build && build !== e.data) window.location.reload();
  build = e.data;
});
// The bot's clock, so the progress bar is right even if this PC's clock is not.
events.addEventListener('time', (e) => {
  const ms = Number(e.data);
  if (Number.isFinite(ms)) clockSkew = ms - Date.now();
});
events.onmessage = (e) => {
  const state = JSON.parse(e.data);
  renderScreen(state);
  render(state);
};
