/* global window, document */
// Shared by the frame and the dock: clan and sect names, colours, and a tiny DOM helper.
'use strict';

window.ELDER = {
  CLANS: {
    banuhaqim: { name: 'Banu Haqim', hue: '#2f8f83' },
    brujah: { name: 'Brujah', hue: '#c0262d' },
    gangrel: { name: 'Gangrel', hue: '#b0702a' },
    hecata: { name: 'Hecata', hue: '#7f8c8d' },
    lasombra: { name: 'Lasombra', hue: '#5a4f8a' },
    malkavian: { name: 'Malkavian', hue: '#6f9c3d' },
    ministry: { name: 'Ministry', hue: '#c99a2e' },
    nosferatu: { name: 'Nosferatu', hue: '#6b7b5a' },
    ravnos: { name: 'Ravnos', hue: '#b4532a' },
    salubri: { name: 'Salubri', hue: '#d2b45a' },
    toreador: { name: 'Toreador', hue: '#b3446c' },
    tremere: { name: 'Tremere', hue: '#7d4ab0' },
    tzimisce: { name: 'Tzimisce', hue: '#6d3b5e' },
    ventrue: { name: 'Ventrue', hue: '#3d63b0' },
    caitiff: { name: 'Caitiff', hue: '#8a8580' },
    thinblood: { name: 'Thin-blood', hue: '#a8a29a' },
  },
  SECTS: {
    camarilla: 'Camarilla',
    'camarilla-v5': 'Camarilla',
    anarch: 'Anarch',
    sabbat: 'Sabbat',
    none: '',
  },
  /**
   * Slots of the /scena page, one per frame: the characters, then the Storyteller last.
   * Each rectangle is the webcam inside a frame, 16:9 like a webcam; the frame's bands add
   * about 45 px above it (name) and 70 px below it (trackers) on a 1920×1080 canvas.
   * Layouts: 'grid' (all alike, biggest tiles), 'stage' (the Storyteller large on top, the
   * players in a row below), 'sides' (players in columns left and right, the Storyteller at
   * the top centre, the middle left free for the background). Everything is worked out on a
   * 1920×1080 canvas and scaled to `width` (2560 for 2K). With `rollBox`, the bottom centre
   * is kept for the roll box.
   */
  sceneLayout(n, { layout = 'grid', width = 1920, rollBox = false } = {}) {
    const W = 1920;
    const H = 1080;
    const k = width / W;
    const ratio = 16 / 9;
    const bottom = rollBox ? 150 : 0;
    // Best-fitting grid of `count` tiles in a box that includes the frames' bands.
    const grid = (count, box) => {
      const bandTop = 50;
      const bandBottom = 75;
      const gapX = 40;
      const gapY = 135;
      let best = { cols: 1, rows: 1, w: 0, h: 0 };
      for (let cols = 1; cols <= Math.max(1, count); cols++) {
        const rows = Math.ceil(count / cols);
        const maxW = (box.w - (cols - 1) * gapX) / cols;
        const maxH = (box.h - bandTop - bandBottom - (rows - 1) * gapY) / rows;
        const w = Math.floor(Math.min(maxW, maxH * ratio, box.maxW || Infinity));
        if (w > best.w) best = { cols, rows, w, h: Math.floor(w / ratio) };
      }
      const { cols, rows, w, h } = best;
      const gridH = rows * h + (rows - 1) * gapY;
      const y0 = box.y + bandTop + Math.floor((box.h - bandTop - bandBottom - gridH) / 2);
      return Array.from({ length: count }, (_, i) => {
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, count - row * cols);
        const rowW = inRow * w + (inRow - 1) * gapX;
        const x0 = box.x + Math.floor((box.w - rowW) / 2);
        return { x: x0 + (i % cols) * (w + gapX), y: y0 + row * (h + gapY), w, h };
      });
    };
    const area = { x: 30, y: 10, w: W - 60, h: H - 10 - Math.max(bottom, 10) };
    const players = Math.max(0, n - 1);
    let slots;
    if (layout === 'stage' && players > 0) {
      const top = Math.floor(area.h * 0.56);
      slots = [
        ...grid(players, { x: area.x, y: area.y + top, w: area.w, h: area.h - top, maxW: 420 }),
        ...grid(1, { x: area.x, y: area.y, w: area.w, h: top }),
      ];
    } else if (layout === 'sides' && players > 0) {
      const colW = Math.floor(area.w * 0.26);
      const left = Math.ceil(players / 2);
      const full = { y: 10, h: H - 20 };
      slots = [
        ...grid(left, { x: area.x, ...full, w: colW }),
        ...grid(players - left, { x: area.x + area.w - colW, ...full, w: colW }),
        ...grid(1, {
          x: area.x + colW + 40,
          y: area.y,
          w: area.w - 2 * colW - 80,
          h: area.h * 0.6,
        }),
      ];
    } else {
      slots = grid(Math.max(1, n), area);
    }
    const round = (r) => ({
      x: Math.round(r.x * k),
      y: Math.round(r.y * k),
      w: Math.round(r.w * k),
      h: Math.round(r.h * k),
    });
    return slots.slice(0, n).map(round);
  },
  /** The roll box at the bottom centre of the scene, scaled like the slots. */
  rollBoxRect(width = 1920) {
    const k = width / 1920;
    const w = 860;
    const h = 120;
    return {
      x: Math.round(((1920 - w) / 2) * k),
      y: Math.round((1080 - h - 18) * k),
      w: Math.round(w * k),
      h: Math.round(h * k),
    };
  },
  /**
   * How wide the music box at a bottom corner may be while the roll box in its default place
   * shows a roll or a Document (#134): from its 2 cqw margin to 0.6 cqw before the roll box.
   */
  musicRoom(width = 1920) {
    const cqw = width / 100;
    return Math.floor(window.ELDER.rollBoxRect(width).x - 2 * cqw - 0.6 * cqw);
  },
  /**
   * The bands of a frame around its webcam, in px of the scene (1 cqw = width / 100): the
   * name above (2.3 cqw), the trackers below (3.7 cqw), a thin edge on the sides.
   */
  frameBands(width = 1920) {
    const cqw = width / 100;
    return { top: 2.3 * cqw, side: 0.55 * cqw, bottom: 3.7 * cqw };
  },
  /**
   * A saved layout (cells of a cols × rows grid, each box the whole frame) as webcam
   * rectangles in px, like sceneLayout: players in Chronicle order (those without a box, or
   * hidden, get null), then the Storyteller; the roll box (null when hidden); and the music block.
   */
  customSlots(items, players, { width = 1920, height = 1080, cols = 32, rows = 18 } = {}) {
    const cw = width / cols;
    const ch = height / rows;
    const b = window.ELDER.frameBands(width);
    // A thin gap inside each box, so frames in neighbouring cells don't touch.
    const gap = (0.3 * width) / 100;
    const outer = (box) => ({
      x: Math.round(box.x * cw + gap),
      y: Math.round(box.y * ch + gap),
      w: Math.round(box.w * cw - 2 * gap),
      h: Math.round(box.h * ch - 2 * gap),
    });
    const cam = (box) => {
      if (!box || box.hidden) return null;
      const r = outer(box);
      return {
        x: Math.round(r.x + b.side),
        y: Math.round(r.y + b.top),
        w: Math.max(1, Math.round(r.w - 2 * b.side)),
        h: Math.max(1, Math.round(r.h - b.top - b.bottom)),
      };
    };
    const frames = Array.from({ length: players }, (_, i) => cam(items.players[i]));
    frames.push(cam(items.storyteller));
    // music: the block's place; null when this layout hides it; undefined when the layout has none
    // (saved before the block existed), and then the fixed position from the panel applies.
    const music = items.music ? (items.music.hidden ? null : outer(items.music)) : undefined;
    return { frames, roll: items.roll.hidden ? null : outer(items.roll), music };
  },
  /**
   * One of the automatic layouts as a starting point for the editor: each frame's whole box
   * (webcam plus bands) snapped to the cells of the grid, on a 1920×1080 scene.
   */
  presetItems(players, layout, { cols = 32, rows = 18 } = {}) {
    const E = window.ELDER;
    const W = 1920;
    const H = 1080;
    const cw = W / cols;
    const ch = H / rows;
    const b = E.frameBands(W);
    const slots = E.sceneLayout(players + 1, { layout, width: W, rollBox: true });
    // Edges snap to the nearest grid line, so neighbours share a line instead of overlapping.
    const snap = (r) => {
      const x = Math.max(0, Math.min(cols - 2, Math.round(r.x / cw)));
      const y = Math.max(0, Math.min(rows - 2, Math.round(r.y / ch)));
      const right = Math.min(cols, Math.round((r.x + r.w) / cw));
      const bottom = Math.min(rows, Math.round((r.y + r.h) / ch));
      return { x, y, w: Math.max(2, right - x), h: Math.max(2, bottom - y) };
    };
    const outer = (s) => ({
      x: s.x - b.side,
      y: s.y - b.top,
      w: s.w + 2 * b.side,
      h: s.h + b.top + b.bottom,
    });
    // A frame in the middle of the scene stays in the middle on the grid: the grid has an even
    // number of columns, so it takes the narrower of the two cells that are equally close.
    const snapMiddle = (r) => {
      const box = snap(r);
      if (Math.abs(r.x + r.w / 2 - W / 2) > 1) return box;
      return E.centred(box, cols);
    };
    return {
      players: slots.slice(0, players).map((s) => snap(outer(s))),
      storyteller: snapMiddle(outer(slots[players])),
      roll: snapMiddle(E.rollBoxRect(W)),
    };
  },
  /**
   * The cells left free on each side of a box on a grid of `cols` columns. A box is centred
   * when the two are equal; a difference of one cell is what a drag by hand easily leaves.
   */
  gaps(box, cols = 32) {
    return { left: box.x, right: cols - box.x - box.w };
  },
  /** The box moved to the middle of the grid; one cell narrower when its width cannot be centred. */
  centred(box, cols = 32) {
    const w = (cols - box.w) % 2 && box.w > 2 ? box.w - 1 : box.w;
    return { ...box, x: Math.floor((cols - w) / 2), w };
  },
  /** The boxes of a layout flipped left to right (changes them in place). */
  mirror(boxes, cols = 32) {
    for (const b of boxes) b.x = cols - b.x - b.w;
  },
  /**
   * Lines up a group of boxes by one edge: 'left', 'right', 'top' or 'bottom'
   * (changes them in place).
   */
  align(boxes, edge) {
    if (boxes.length < 2) return;
    const lowX = Math.min(...boxes.map((b) => b.x));
    const lowY = Math.min(...boxes.map((b) => b.y));
    const highX = Math.max(...boxes.map((b) => b.x + b.w));
    const highY = Math.max(...boxes.map((b) => b.y + b.h));
    for (const b of boxes) {
      if (edge === 'left') b.x = lowX;
      else if (edge === 'right') b.x = highX - b.w;
      else if (edge === 'top') b.y = lowY;
      else if (edge === 'bottom') b.y = highY - b.h;
    }
  },
  /**
   * Spaces a group of boxes evenly between the two outermost ones, along 'x' (left to right)
   * or 'y' (top to bottom): the same free cells between neighbours, to the nearest whole cell
   * (changes them in place).
   */
  distribute(boxes, axis) {
    if (boxes.length < 3) return;
    const pos = axis === 'x' ? 'x' : 'y';
    const size = axis === 'x' ? 'w' : 'h';
    const sorted = [...boxes].sort((a, b) => a[pos] - b[pos]);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const used = sorted.reduce((sum, b) => sum + b[size], 0);
    const free = last[pos] + last[size] - first[pos] - used;
    let at = first[pos] + first[size];
    sorted.slice(1, -1).forEach((b, i) => {
      const gap =
        Math.round((free * (i + 1)) / (sorted.length - 1)) -
        Math.round((free * i) / (sorted.length - 1));
      at += gap;
      b[pos] = at;
      at += b[size];
    });
  },
  /**
   * The width / height of a portrait, worked out from its framing alone: the cam part is 16:9
   * in pixels, so its share of the width and height gives the image's shape.
   */
  cropAspect(crop) {
    return ((16 / 9) * crop.cam.h) / crop.cam.w;
  },
  /**
   * CSS background size and position (in %) that show `rect` (fractions of the image) in a box
   * of shape `boxAspect` (width / height): the box is always covered, never stretched, and the
   * rect's centre stays in the middle unless that would show past the image's edge.
   */
  cropBackground(rect, imgAspect, boxAspect) {
    // Units: the box is boxAspect × 1; the image, at scale s, imgAspect·s × s.
    const s = Math.max(boxAspect / (rect.w * imgAspect), 1 / rect.h);
    const iw = imgAspect * s;
    const ih = s;
    const left = Math.min(0, Math.max(boxAspect - iw, boxAspect / 2 - (rect.x + rect.w / 2) * iw));
    const top = Math.min(0, Math.max(1 - ih, 0.5 - (rect.y + rect.h / 2) * ih));
    // A background-position of p% puts the image's p% point on the box's p% point.
    const pos = (offset, room) => (Math.abs(room) < 1e-9 ? 50 : (offset / room) * 100);
    return {
      size: `${(iw / boxAspect) * 100}% ${ih * 100}%`,
      position: `${pos(left, boxAspect - iw)}% ${pos(top, 1 - ih)}%`,
    };
  },
  /**
   * Shows a portrait as the background of `node`, a box of shape `boxAspect`. `which` is 'cam'
   * or 'face'; without a saved framing the picture covers the box, faces kept high.
   */
  portraitBackground(node, url, crop, which, boxAspect) {
    node.style.backgroundImage = `url("${url}")`;
    node.style.backgroundRepeat = 'no-repeat';
    if (!crop || !crop[which] || !(boxAspect > 0)) {
      node.style.backgroundSize = 'cover';
      node.style.backgroundPosition = 'center 25%';
      return;
    }
    const bg = window.ELDER.cropBackground(crop[which], window.ELDER.cropAspect(crop), boxAspect);
    node.style.backgroundSize = bg.size;
    node.style.backgroundPosition = bg.position;
  },
  /**
   * Which frames of the OBS scene a new state draws again (#135): null for every one of them,
   * else the keys ('pg:<id>', 'storyteller', 'roll') of those whose own data changed; the others
   * stay on the page as they are. Every frame is drawn again the first time, when the stage
   * changes (size, layout, saved layout, the theme on the table, the Storyteller's webcam), when
   * the Chronicle on air or its sect changes, and when a character joins, leaves or moves. What no
   * frame shows (the background, the transition, the music, the screens, the Chronicle's name) draws
   * none. A field this does not know is compared too, so a new one draws its frame, never less.
   */
  sceneChanges(before, now) {
    if (!before || !before.chronicle || !now.chronicle) return null;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const frameStage = (s) => ({ ...s, background: 0, transition: 0, transitionMs: 0 });
    if (!same(frameStage(before.stage), frameStage(now.stage))) return null;
    const ids = (s) => s.characters.map((c) => c.id);
    if (before.chronicle.slug !== now.chronicle.slug) return null;
    if (before.chronicle.sect !== now.chronicle.sect || !same(ids(before), ids(now))) return null;
    const keys = new Set();
    now.characters.forEach((c, i) => same(c, before.characters[i]) || keys.add(`pg:${c.id}`));
    const plate = (s) => ({ ...s.chronicle, name: 0 });
    if (!same(plate(before), plate(now))) keys.add('storyteller');
    const box = (s) => [s.roll, s.document, s.rolls];
    if (!same(box(before), box(now))) keys.add('roll');
    return keys;
  },
  /** OBS's view of a VDO.Ninja webcam: no buttons, no sound (voices stay on Discord). */
  camUrl(id) {
    return `https://vdo.ninja/?view=${encodeURIComponent(id)}&cleanoutput&cover&noaudio&transparent`;
  },
  /** el('div', 'a b', child, 'text') builds an element; strings become text nodes, never HTML. */
  el(tag, cls, ...children) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    for (const c of children) if (c !== null && c !== undefined) e.append(c);
    return e;
  },
};
