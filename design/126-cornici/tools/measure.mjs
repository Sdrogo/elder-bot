/* global process, console, document, getComputedStyle, Image, NodeFilter, URL */
// Measures the v2 spacing rule in every theme: node design/126-cornici/tools/measure.mjs
// (from the repo root, with Playwright). Each theme is drawn by lib.mjs at 1080p single (Grid
// with 6 frames, 640 px columns), 1440p single (the same slot, 853 px) and a compact Grid slot
// (1080p, 4 columns of 480 px, zoom 0.8 rail); the script reads the boxes in the browser and
// prints the insets in cqw. Add --md for the Markdown table of HANDOFF.md, --v1 to measure v1.
import { createRequire } from 'node:module';
import { THEMES, lookOf, FRAME_CSS, FONTS_HREF, FIT_JS, GAP, LABEL_MIN, ornamentOf } from './lib.mjs';
import { writeFileSync } from 'node:fs';
import * as V1 from './lib-v1.mjs';
import { person } from './people.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const md = process.argv.includes('--md');
const useV1 = process.argv.includes('--v1');
const draw = useV1 ? V1.frame : (await import('./lib.mjs')).frame;
const TOL = 0.1;

const SCEN = [
  { id: '1080', label: '1080p', cq: 19.2, col: 640, compact: false },
  { id: '1440', label: '1440p', cq: 25.6, col: 853.33, compact: false },
  { id: 'compact', label: 'Grid compatta', cq: 19.2, col: 480, compact: true },
];
const cast = ['Bruno', 'Lucrezia', 'Ilario', 'Ottavio', 'Marta', 'Selin'];

// --stress: every corner kind × radius 0, 5, 10 × portrait shape × size 1 and 5 × band, on a
// new theme's lines (Gotico) and on today's (Passe-partout), with the medallion on.
const stress = process.argv.includes('--stress');
// --size=N: every theme with portraitSize N (1-5) instead of its own.
const sizeArg = (process.argv.find((x) => x.startsWith('--size=')) || '').slice(7);
// --orn: v3, every ornament × portrait shape × portrait size 1, 3, 5 × ornament size 1, 3, 5,
// with the medallion and with a left shield, on Gotico's lines: how much of each ornament shows
// under the corner pieces, and that no text runs over one.
const ornSweep = process.argv.includes('--orn');
const ORN_KINDS = ['curl', 'studs', 'arch', 'laurel', 'claw', 'sigil', 'ankh', 'barbed', 'thorns', 'acanthus', 'bolts', 'flourish', 'lead', 'deco'];
// --balance: the four rows of equilibrio.html (with their Personalizza choices), at 1080p and on
// the compact slot; writes tools/visible-balance.json for the page's captions.
const balance = process.argv.includes('--balance');
// --worst (v4): every character with two-digit traits, the widest values: Health 10/10,
// Willpower 10/10, Vitae 10/10, Hunger 5, Humanity 10. Without it the cast rotates the sample
// values of people.mjs (one-digit Health, Willpower and Humanity, Vitae x/10).
const worst = process.argv.includes('--worst');
const WORST = { h: [10, 10], w: [10, 10], v: [10, 10], hu: 5, m: 10 };
const { BALANCE_ROWS, HIDDEN_ROWS } = balance ? await import('./balance.mjs') : { BALANCE_ROWS: [], HIDDEN_ROWS: [] };
const only = process.env.ONLY ? (t) => t.tag.includes(process.env.ONLY) : () => true;
const CASES0 = balance
  ? [...BALANCE_ROWS.map((r) => ({ id: r.id, tag: r.id, over: r.over })), ...HIDDEN_ROWS.map((r) => ({ id: r.id, tag: r.key, over: r.over, opts: r.opts }))]
  : ornSweep
  ? ORN_KINDS.flatMap((ornament) => ['round', 'octagon', 'rounded'].flatMap((portrait) => [1, 3, 5].flatMap((portraitSize) => [1, 3, 5].flatMap((ornamentSize) => [['medal', 'center'], ['shield', 'left']].map(([symbol, name]) => ({ id: 'gotico', tag: `${ornament} ${portrait} p${portraitSize} o${ornamentSize} ${symbol}`, over: { ornament, portrait, portraitSize, ornamentSize, symbol, name } }))))))
  : stress
  ? ['gotico', 'passe'].flatMap((id) => ['round', 'chamfer', 'notch', 'square'].flatMap((corners) => [0, 5, 10].flatMap((radius) => ['round', 'octagon', 'rounded'].flatMap((portrait) => [1, 5].flatMap((portraitSize) => ['solid', 'glass', 'none'].flatMap((band) => [1, 5].map((line) => ({ id, tag: `${id} ${corners} ${radius} ${portrait} ${portraitSize} ${band} line${line}`, over: { corners, radius, portrait, portraitSize, band, line, symbol: 'medal', name: 'center' } }))))))))
  : THEMES.map((t) => ({ id: t.id, tag: t.id, over: sizeArg ? { portraitSize: +sizeArg } : {} }));
const CASES = CASES0.filter(only);
function pageHtml(sc) {
  let y = 10;
  const body = CASES.map((t, i) => {
    const cq = sc.cq;
    const slotW = sc.col - 0.4 * cq;
    const W = slotW - 0.6 * cq;
    const w = W - 1.1 * cq;
    const h = (w * 9) / 16;
    const slotH = h + 6 * cq + 0.6 * cq;
    const look = lookOf(t.id, t.over);
    const who = { ...person(cast[i % cast.length]), ...(worst ? { trackers: WORST } : {}) };
    const html = draw(look, who, { x: 10, y, w: slotW, h: slotH }, cq, { compact: sc.compact, ornLine: !!process.env.ORN_LINE || !!(t.opts && t.opts.ornLine) });
    y += slotH + 20;
    return `<div class="m" data-theme="${t.tag}" data-cq="${cq}" data-line="${look.line * 0.06 * cq}" data-band="${look.band}" data-sym="${look.symbol}" data-name="${look.name}" data-orn="${ornamentOf(look).kind || 'none'}" data-portrait="${look.portrait}">${html}</div>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${FONTS_HREF}"><style>body{margin:0;background:#111;position:relative;width:${sc.col + 40}px;height:${y}px}.m>.ob{position:absolute}${FRAME_CSS}.m>.ob{contain:layout}</style></head><body>${body}</body></html>`;
}

async function inBrowser() {
  const out = [];
  // v3: how much of each corner ornament shows. Each ornament is drawn alone (every paint made
  // solid) on a canvas at 2×; its pixels are then tested against the corner piece's shape (the
  // portrait's ring, the medallion's ring, the shield's outline) and against the text boxes.
  // Only the ornament's own box is drawn (o: {l, t, w, h} in the frame's coordinates).
  const raster = (g, o, k) =>
    new Promise((res) => {
      const c = g.cloneNode(true);
      for (const e of [c, ...c.querySelectorAll('*')]) {
        for (const a of ['fill', 'stroke']) if (e.getAttribute(a) && e.getAttribute(a) !== 'none') e.setAttribute(a, '#000');
        e.removeAttribute('opacity');
        e.removeAttribute('fill-opacity');
        e.removeAttribute('stroke-opacity');
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(o.w * k)}" height="${Math.ceil(o.h * k)}" viewBox="${o.l} ${o.t} ${Math.ceil(o.w * k) / k} ${Math.ceil(o.h * k) / k}">${c.outerHTML}</svg>`;
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = Math.ceil(o.w * k);
        cv.height = Math.ceil(o.h * k);
        const x = cv.getContext('2d');
        x.drawImage(img, 0, 0);
        res(x.getImageData(0, 0, cv.width, cv.height));
      };
      img.onerror = () => res(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  for (const m of document.querySelectorAll('.m')) {
    const cq = +m.dataset.cq;
    const L = +m.dataset.line;
    const u = (n) => n / cq;
    const ob = m.querySelector('.ob');
    const box = ob.getBoundingClientRect();
    const r = { theme: m.dataset.theme, band: m.dataset.band, sym: m.dataset.sym, name: m.dataset.name };
    // The reference: the inner edge of the innermost line; without a band, the frame's box.
    const lineEl = ob.querySelector('[data-m="line"]');
    let ref;
    let lineSw = 0;
    if (lineEl && m.dataset.band !== 'none') {
      lineSw = parseFloat(lineEl.getAttribute('stroke-width'));
      const b = lineEl.getBoundingClientRect();
      ref = { l: b.left + lineSw / 2, t: b.top + lineSw / 2, r: b.right - lineSw / 2, b: b.bottom - lineSw / 2 };
    } else ref = { l: box.left, t: box.top, r: box.right, b: box.bottom };
    const ringEl = ob.querySelector('[data-m="ring"]');
    const ringTop = ringEl.getBoundingClientRect().top - L / 2;
    // Points along an SVG shape, on the page.
    const pts = (el, n = 720) => {
      const len = el.getTotalLength();
      const M = el.getScreenCTM();
      const a = [];
      for (let i = 0; i < n; i++) {
        const p = el.getPointAtLength((len * i) / n).matrixTransform(M);
        a.push([p.x, p.y]);
      }
      return a;
    };
    const linePts = lineEl && m.dataset.band !== 'none' ? pts(lineEl, 2400) : null;
    const clearance = (shapePts, half, corner) => {
      if (!linePts) return null;
      let best = Infinity;
      const near = linePts.filter(([x, y]) => (corner === 'bl' ? x < box.left + box.width / 3 && y > box.bottom - box.height / 3 : x < box.left + box.width / 3 && y < box.top + box.height / 3));
      for (const [x, y] of shapePts) for (const [a, b] of near) best = Math.min(best, Math.hypot(x - a, y - b));
      return u(best - half - lineSw / 2);
    };
    const faceSvg = ob.querySelector('[data-m="face"]');
    let faceR = null;
    if (faceSvg) {
      // The whole drawing counts: the outermost of the ring's shapes, its stroke included
      // (Elysium draws a second, thin ring around the first).
      const shapes = [...faceSvg.querySelectorAll('circle, rect, path')];
      const shape = shapes.reduce((m, e) => (e.getBoundingClientRect().width > m.getBoundingClientRect().width ? e : m));
      const half = parseFloat(shape.getAttribute('stroke-width')) / 2;
      const b = shape.getBoundingClientRect();
      faceR = { l: b.left - half, t: b.top - half, r: b.right + half, b: b.bottom + half };
      r.faceStart = u(faceR.l - ref.l);
      r.faceBottom = u(ref.b - faceR.b);
      r.faceCorner = clearance(pts(shape, 360), half, 'bl');
    }
    const firstCell = ob.querySelector('.ob-rail .nb');
    const railBox = ob.querySelector('.ob-rail');
    const boxed = getComputedStyle(railBox).backgroundColor !== 'rgba(0, 0, 0, 0)';
    if (faceR && railBox) {
      const start = boxed ? railBox.getBoundingClientRect().left : firstCell.getBoundingClientRect().left;
      r.railGap = u(start - faceR.r);
      if (boxed) r.railBottom = u(ref.b - railBox.getBoundingClientRect().bottom);
    }
    const symEl = ob.querySelector('[data-m="sym"]');
    if (symEl) {
      const b = symEl.getBoundingClientRect();
      const ring = +(symEl.dataset.ring || 0);
      const s = { l: b.left - ring, t: b.top - ring, r: b.right + ring, b: b.bottom + ring };
      if (symEl.classList.contains('ob-drop')) {
        // A square turned 45°: its box is the diagonal; the drop's round sides stop at half
        // the side from the centre, only the sharp corner (on top) reaches the box.
        const side = b.height / Math.SQRT2;
        const k = (Math.SQRT1_2 - 0.5) * side;
        s.b -= k;
        s.l += k;
        s.r -= k;
      }
      r.symStart = u(s.l - ref.l);
      r.symTop = u(s.t - ref.t);
      r.symUnder = u(ringTop - s.b);
      r.symH = u(s.b - s.t);
      // How far the symbol reaches into the webcam (the shield hangs over it).
      r.symOver = u(s.b - ob.querySelector('.ob-cam').getBoundingClientRect().top);
      if (m.dataset.sym === 'medal') {
        const cx = (s.l + s.r) / 2;
        const cy = (s.t + s.b) / 2;
        const rad = (s.r - s.l) / 2;
        const circle = [];
        for (let i = 0; i < 360; i++) circle.push([cx + rad * Math.cos((i * Math.PI) / 180), cy + rad * Math.sin((i * Math.PI) / 180)]);
        r.symCorner = clearance(circle, 0, 'tl');
      }
    }
    // The rail's cells, up and down: from the webcam line's outer edge and from the line.
    const cells = [...ob.querySelectorAll('.ob-rail .nb')];
    if (cells.length && !boxed) {
      const camLine = ringEl.getBoundingClientRect().bottom + L / 2;
      const cb = cells.map((c) => c.getBoundingClientRect());
      r.cellUp = u(Math.min(...cb.map((c) => c.top)) - camLine);
      r.cellDown = u(ref.b - Math.max(...cb.map((c) => c.bottom)));
    }
    // The bottom-right ornament against the last cell (overlap in cqw, 0 = clear).
    const ornBr = ob.querySelector('[data-m="orn-br"]');
    if (ornBr && cells.length) {
      const o = ornBr.getBoundingClientRect();
      const c = cells[cells.length - 1].getBoundingClientRect();
      const ox = Math.min(o.right, c.right) - Math.max(o.left, c.left);
      const oy = Math.min(o.bottom, c.bottom) - Math.max(o.top, c.top);
      r.ornOver = ox > 0 && oy > 0 ? u(Math.min(ox, oy)) : 0;
    }
    // v3: every corner's ornament, and how much of it the corner piece leaves visible.
    r.orn = m.dataset.orn;
    const orns = [...ob.querySelectorAll('[data-m^="orn-"]')];
    r.ornCorners = orns.map((g) => g.dataset.m.slice(4));
    r.ornVis = {};
    r.ornText = [];
    if (orns.length) {
      const K = 2;
      // The corner pieces, in the frame's coordinates.
      const pieces = [];
      if (faceR) {
        const f = { l: faceR.l - box.left, t: faceR.t - box.top, r: faceR.r - box.left, b: faceR.b - box.top };
        const shape = m.dataset.portrait;
        pieces.push({ corner: 'bl', what: shape, inside: (x, y) => {
          const w = f.r - f.l;
          const cx = (f.l + f.r) / 2;
          const cy = (f.t + f.b) / 2;
          const dx = Math.abs(x - cx);
          const dy = Math.abs(y - cy);
          if (dx > w / 2 || dy > w / 2) return false;
          if (shape === 'round') return Math.hypot(dx, dy) <= w / 2;
          if (shape === 'octagon') return dx + dy <= w / 2 + w / 2 - 0.29 * w;
          const rr = 0.22 * w;
          const ex = dx - (w / 2 - rr);
          const ey = dy - (w / 2 - rr);
          return ex <= 0 || ey <= 0 || Math.hypot(ex, ey) <= rr;
        } });
      }
      if (symEl && m.dataset.sym === 'medal') {
        const b = symEl.getBoundingClientRect();
        const ring = +(symEl.dataset.ring || 0);
        const cx = (b.left + b.right) / 2 - box.left;
        const cy = (b.top + b.bottom) / 2 - box.top;
        const rad = b.width / 2 + ring;
        pieces.push({ corner: 'tl', what: 'medal', inside: (x, y) => Math.hypot(x - cx, y - cy) <= rad });
      }
      if (symEl && m.dataset.sym === 'shield' && m.dataset.name === 'left') {
        const b = symEl.getBoundingClientRect();
        const l = b.left - box.left;
        const t = b.top - box.top;
        const w = b.width;
        const h = b.height;
        // clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)
        pieces.push({ corner: 'tl', what: 'shield', inside: (x, y) => {
          const u = (x - l) / w;
          const v = (y - t) / h;
          if (u < 0 || u > 1 || v < 0 || v > 1) return false;
          if (v <= 0.62) return true;
          return v <= 0.62 + 0.38 * (1 - Math.abs(u - 0.5) / 0.5);
        } });
      }
      const texts = [...ob.querySelectorAll('.ob-nm, .ob-sub, .ob-rail .nb, .ob-masq')].map((e) => {
        const b = e.getBoundingClientRect();
        return { l: b.left - box.left, t: b.top - box.top, r: b.right - box.left, b: b.bottom - box.top, what: e.className };
      });
      for (const g of orns) {
        const q = g.dataset.m.slice(4);
        const gb = g.getBoundingClientRect();
        const o = { l: Math.floor(gb.left - box.left - 3), t: Math.floor(gb.top - box.top - 3), w: gb.width + 6, h: gb.height + 6 };
        const data = await raster(g, o, K);
        if (!data) continue;
        const piece = pieces.find((p) => p.corner === q);
        let all = 0;
        let hid = 0;
        let onText = 0;
        for (let py = 0; py < data.height; py++) {
          for (let px = 0; px < data.width; px++) {
            if (data.data[(py * data.width + px) * 4 + 3] < 64) continue;
            all += 1;
            const x = o.l + (px + 0.5) / K;
            const y = o.t + (py + 0.5) / K;
            if (piece && piece.inside(x, y)) hid += 1;
            else if (texts.some((t) => x >= t.l && x <= t.r && y >= t.t && y <= t.b)) onText += 1;
          }
        }
        r.ornVis[q] = { visible: all ? (all - hid) / all : 1, piece: piece ? piece.what : null };
        if (onText) r.ornText.push(`${q} ${onText}`);
      }
    }
    const cut = [...ob.querySelectorAll('.nl')].map((n) => n.querySelector('.nlt') || n).filter((n) => n.scrollWidth > n.clientWidth + 0.5);
    r.clipped = cut.map((n) => n.textContent.trim());
    // v4: the labels' size (one per rail, cqw on screen) and form (0 whole, 1 «Vitae», 2 «Will»
    // and «Hum.», 3 icon alone), as FIT_JS left them.
    if (railBox && railBox.dataset.label) {
      r.labelSize = +railBox.dataset.label;
      r.labelForm = railBox.dataset.form === 'fail' ? 'fail' : +railBox.dataset.form;
      r.noMax = railBox.dataset.nomax === '1';
    }
    // How much wider the rail would have to be for every label to show whole.
    r.short = u(cut.reduce((a, n) => a + n.scrollWidth - n.clientWidth, 0));
    // v3: each cell's value (and Vitae's Hunger number) stays inside its own cell: the inked
    // box of the value's text against the cell's right edge, and against the next cell's line.
    const cellsV = [...ob.querySelectorAll('.ob-rail .nb')];
    r.valOver = [];
    cellsV.forEach((c, i) => {
      const cb = c.getBoundingClientRect();
      const next = cellsV[i + 1] ? cellsV[i + 1].getBoundingClientRect().left : cb.right;
      let right = -Infinity;
      for (const v of c.querySelectorAll('.nv, .nx')) {
        const rg = document.createRange();
        rg.selectNodeContents(v);
        right = Math.max(right, rg.getBoundingClientRect().right);
      }
      const over = right - Math.min(cb.right, next);
      if (over > 0.5) r.valOver.push(`${c.querySelector('.nl').textContent.trim()} ${Math.round(over)} px`);
    });
    const railEl = ob.querySelector('.ob-rail');
    if (cellsV.length && railEl) {
      const past = cellsV[cellsV.length - 1].getBoundingClientRect().right - railEl.getBoundingClientRect().right;
      if (past > 0.5) r.valOver.push(`last cell ${Math.round(past)} px past the rail`);
    }
    out.push(r);
  }
  return out;
}

// --box (v4, decision 8): the roll box, the Document card and the music box (full and strip) in
// every theme and with every ornament at sizes 1, 3 and 5: the ornament on 4 corners where it is
// drawn, its unit, and no text over it (the same pixel test as the frames).
if (process.argv.includes('--box')) {
  const B = await import('./box.mjs');
  const kinds = [...new Set(THEMES.map((t) => ornamentOf(lookOf(t.id)).kind).filter((k) => k && k !== 'none')), 'curl', 'studs'];
  const looks = [
    ...THEMES.map((t) => [t.id, {}]),
    ...kinds.flatMap((ornament) => [1, 3, 5].map((ornamentSize) => ['gotico', { ornament, ornamentSize }])),
  ];
  const cq = 19.2;
  const who = { hue: '#c9a45c', sect: 'camarilla' };
  let body = '';
  for (const [id, over] of looks) {
    const look = lookOf(id, over);
    const tag = `${id}${over.ornament ? ` ${over.ornament} o${over.ornamentSize}` : ''}`;
    for (const [what, html] of [['roll', B.rollBox(look, who, cq)], ['doc', B.docCard(look, who, cq)], ['music', B.musicBox(look, who, cq)], ['strip', B.musicBox(look, who, cq, { strip: true })], ['doc22', B.docCard(look, who, cq, { w: 22, h: 12, lines: 2 })]]) {
      body += `<div class="m" data-k="${tag} ${what}" data-orn="${ornamentOf(look).kind || 'none'}" data-edge="${look.texture === 'none' ? 0 : B.BOX.edge * cq}" style="padding:10px">${html}</div>`;
    }
  }
  const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${FONTS_HREF}"><style>body{margin:0;background:#111}${B.BOX_CSS}</style></head><body>${body}</body></html>`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 700, height: 1000 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const res = await page.evaluate(async () => {
    const raster = (g, o, k) =>
      new Promise((ok) => {
        const c = g.cloneNode(true);
        for (const e of [c, ...c.querySelectorAll('*')]) {
          for (const a of ['fill', 'stroke']) if (e.getAttribute(a) && e.getAttribute(a) !== 'none') e.setAttribute(a, '#000');
          e.removeAttribute('opacity');
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(o.w * k)}" height="${Math.ceil(o.h * k)}" viewBox="${o.l} ${o.t} ${Math.ceil(o.w * k) / k} ${Math.ceil(o.h * k) / k}">${c.outerHTML}</svg>`;
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement('canvas');
          cv.width = Math.ceil(o.w * k);
          cv.height = Math.ceil(o.h * k);
          const x = cv.getContext('2d');
          x.drawImage(img, 0, 0);
          ok(x.getImageData(0, 0, cv.width, cv.height));
        };
        img.onerror = () => ok(null);
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    const out = [];
    for (const m of document.querySelectorAll('.m')) {
      const bx = m.querySelector('.bx');
      const box = bx.getBoundingClientRect();
      const svgEl = bx.querySelector('.bx-chrome');
      const orns = [...bx.querySelectorAll('[data-m^="orn-"]')];
      // Text: every text run, by its inked line boxes (Range rects), not the element's box.
      const texts = [];
      const walk = document.createTreeWalker(bx, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        if (!n.textContent.trim() || n.parentElement.closest('svg')) continue;
        const rg = document.createRange();
        rg.selectNodeContents(n);
        // Clipped by an ancestor with overflow hidden (a clamped description): only what shows.
        let clip = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
        for (let a = n.parentElement; a && a !== bx; a = a.parentElement) {
          if (getComputedStyle(a).overflow === 'visible') continue;
          const c = a.getBoundingClientRect();
          clip = { l: Math.max(clip.l, c.left), t: Math.max(clip.t, c.top), r: Math.min(clip.r, c.right), b: Math.min(clip.b, c.bottom) };
        }
        for (const b of rg.getClientRects()) {
          const q = { l: Math.max(b.left, clip.l), t: Math.max(b.top, clip.t), r: Math.min(b.right, clip.r), b: Math.min(b.bottom, clip.b) };
          if (q.r - q.l < 1 || q.b - q.t < 1) continue;
          texts.push({ l: q.l - box.left, t: q.t - box.top, r: q.r - box.left, b: q.b - box.top, s: n.textContent.slice(0, 12) });
        }
      }
      let onText = 0;
      let outside = 0;
      for (const g of orns) {
        const gb = g.getBoundingClientRect();
        const o = { l: Math.floor(gb.left - box.left - 2), t: Math.floor(gb.top - box.top - 2), w: gb.width + 4, h: gb.height + 4 };
        const data = await raster(g, o, 2);
        if (!data) continue;
        for (let py = 0; py < data.height; py++)
          for (let px = 0; px < data.width; px++) {
            if (data.data[(py * data.width + px) * 4 + 3] < 64) continue;
            const x = o.l + (px + 0.5) / 2;
            const y = o.t + (py + 0.5) / 2;
            if (texts.some((t) => x >= t.l && x <= t.r && y >= t.t && y <= t.b)) onText += 1;
            if (x < -0.5 || y < -0.5 || x > box.width + 0.5 || y > box.height + 0.5) outside += 1;
          }
      }
      // No text in the textured edge strip (E px from the box's edge), or past the box.
      const E = +m.dataset.edge;
      const strip = texts.filter((t) => t.l < E - 0.5 || t.t < E - 0.5 || t.r > box.width - E + 0.5 || t.b > box.height - E + 0.5);
      const inStrip = strip.length ? strip.map((t) => `«${t.s}» ${Math.round(Math.max(E - t.l, E - t.t, t.r - box.width + E, t.b - box.height + E))} px`).join(', ') : '';
      out.push({ k: m.dataset.k, orn: m.dataset.orn, corners: orns.length, unit: +svgEl.dataset.unit, onText, outside, inStrip, h: box.height });
    }
    return out;
  });
  await browser.close();
  let failed = 0;
  for (const r of res) {
    const bad = [];
    if (r.orn !== 'none' && r.unit > 0 && r.corners !== 4) bad.push(`ornament on ${r.corners} corners`);
    if (r.onText) bad.push(`text over an ornament (${r.onText} px at 2×)`);
    if (r.outside) bad.push(`ornament outside the box (${r.outside} px at 2×)`);
    if (r.inStrip) bad.push(`text in the edge strip: ${r.inStrip}`);
    if (bad.length) failed += 1;
    if (bad.length || !process.argv.includes('--quiet')) console.log(r.k, r.orn, `unit ${r.unit.toFixed(2)}`, `${r.corners}/4`, bad.join('; ') || 'ok');
  }
  const units = {};
  for (const r of res) {
    const w = r.k.split(' ').pop();
    (units[w] ||= []).push(r.unit);
  }
  console.log(`\nboxes: ${res.length}, ${failed} failed (4 corners, no text over an ornament, no text in the edge strip, ornaments inside the box).`);
  for (const [w, a] of Object.entries(units)) console.log(`${w}: unit ${Math.min(...a).toFixed(2)}-${Math.max(...a).toFixed(2)} cqw`);
  process.exit(0);
}

const f = (n) => (n == null ? '–' : n.toFixed(2));
/** v4: the labels over the run: least size per scene, how many rails in each form, none clipped. */
function labelSummary() {
  for (const sc of [...new Set(all.map((r) => r.sc))]) {
    const rs = all.filter((r) => r.sc === sc && r.labelSize != null);
    const forms = FORMS.map((x, i) => `${x} ${rs.filter((r) => r.labelForm === i).length}`).join(', ');
    const fail = rs.filter((r) => r.labelForm === 'fail').length;
    const noMax = rs.filter((r) => r.noMax).map((r) => r.theme);
    console.log(`labels ${sc}: ${rs.length} rails, size ${f(Math.min(...rs.map((r) => r.labelSize)))}-${f(Math.max(...rs.map((r) => r.labelSize)))} cqw; ${forms}; did not fit ${fail}; clipped ${rs.filter((r) => r.clipped.length).length}; «/max» dropped ${noMax.length}${noMax.length && noMax.length <= 6 ? ` (${noMax.join(', ')})` : ''}`);
  }
}
const FORMS = ['whole', '«Vitae»', '«Will», «Hum.»', 'icons'];
const labelText = (r) => (r.labelSize == null ? '–' : `${f(r.labelSize)} · ${r.labelForm === 'fail' ? 'DID NOT FIT' : FORMS[r.labelForm]}${r.noMax ? ' · no «/max»' : ''}${r.clipped.length ? ` · CUT ${r.clipped.join(', ')}` : ''}`);
const browser = await chromium.launch();
const all = [];
for (const sc of SCEN.filter((x) => !balance || x.id !== '1440')) {
  const page = await browser.newPage({ viewport: { width: Math.ceil(sc.col + 40), height: 1000 } });
  await page.setContent(pageHtml(sc), { timeout: 0 });
  await page.evaluate(() => document.fonts.ready);
  // The label rule (FIT_JS) runs once the fonts are in, as frames.js will.
  if (!useV1) await page.addScriptTag({ content: FIT_JS });
  await page.waitForTimeout(300);
  for (const r of await page.evaluate(inBrowser)) all.push({ ...r, sc: sc.label, scId: sc.id });
  await page.close();
}
await browser.close();

let fails = 0;
const check = (r) => {
  const bad = [];
  if (r.faceStart != null) {
    if (Math.abs(r.faceStart - r.faceBottom) > TOL) bad.push('portrait start ≠ bottom');
    if (r.faceStart < GAP - TOL && r.band !== 'none') bad.push('portrait < G from the line');
    if (r.faceCorner != null && r.faceCorner < GAP - TOL) bad.push('portrait < G from the corner');
    if (r.railGap != null && Math.abs(r.railGap - GAP) > TOL) bad.push('rail gap ≠ G');
  }
  if (r.cellUp != null && Math.min(r.cellUp, r.cellDown) < GAP / 2 - TOL / 2) bad.push('rail cell < G/2 from a line');
  if (r.ornOver) bad.push('ornament box inside the last cell');
  // v4: every label whole (never clipped), and never smaller than LABEL_MIN.
  if (r.clipped && r.clipped.length) bad.push(`label clipped (${r.clipped.join(', ')})`);
  if (r.labelForm === 'fail') bad.push('rail does not fit even with icons at LABEL_MIN');
  if (r.labelSize != null && r.labelSize < LABEL_MIN - 0.005) bad.push(`label ${r.labelSize.toFixed(2)} cqw < ${LABEL_MIN}`);
  if (r.orn !== 'none' && r.ornCorners.length !== 4) bad.push(`ornament on ${r.ornCorners.length} corners, not 4`);
  if (r.valOver && r.valOver.length) bad.push(`value past its cell (${r.valOver.join(', ')})`);
  if (r.ornText.length) bad.push(`text over an ornament (${r.ornText.join(', ')} px at 2×)`);
  if (r.sym === 'plate' || r.sym === 'drop') {
    if (r.name !== 'tag' && Math.abs(r.symTop - r.symUnder) > TOL) bad.push('symbol not centred in the band');
    if (r.name !== 'tag' && Math.min(r.symTop, r.symUnder) < GAP / 2 - TOL) bad.push('symbol < G/2 from a line');
  }
  if (r.sym === 'medal') {
    if (Math.abs(r.symStart - r.symTop) > TOL) bad.push('medal start ≠ top');
    if (r.symCorner != null && r.symCorner < GAP - TOL) bad.push('medal < G from the corner');
  }
  if (r.sym === 'shield') {
    if (r.name === 'left' && Math.abs(r.symStart - r.symTop) > TOL) bad.push('shield start ≠ top');
    if (r.symTop < GAP - TOL) bad.push('shield < G from the line');
  }
  if (bad.length) fails += 1;
  return bad;
};
const symText = (r) => {
  if (r.sym === 'none') return 'none';
  if (r.sym === 'medal') return `medal start ${f(r.symStart)} · top ${f(r.symTop)} · corner ${f(r.symCorner)}`;
  if (r.sym === 'shield') return `shield top ${f(r.symTop)}${r.name === 'left' ? ` · start ${f(r.symStart)}` : ''} · over the webcam ${f(r.symOver)}`;
  if (r.name === 'tag') return `${r.sym} in the tag`;
  return `${r.sym} ${f(r.symH)} tall · above ${f(r.symTop)} · below ${f(r.symUnder)}`;
};
// v3: the ornament on every corner and how much of it shows (100% = nothing covers it).
const pct = (n) => `${Math.round(n * 100)}%`;
const ornText = (r) => {
  if (r.orn === 'none') return 'none';
  const v = r.ornVis;
  const part = ['tl', 'bl'].filter((q) => v[q] && v[q].piece).map((q) => `${q === 'tl' ? 'top-left' : 'bottom-left'} ${pct(v[q].visible)} (${v[q].piece})`);
  return `${r.orn} · ${r.ornCorners.length}/4${part.length ? ` · visible ${part.join(', ')}` : ''}`;
};
if (process.argv.includes('--json')) {
  const vis = {};
  for (const r of all) vis[`${r.theme}|${r.sc}`] = { orn: r.orn, corners: r.ornCorners, vis: r.ornVis };
  writeFileSync(new URL('./visible.json', import.meta.url), JSON.stringify(vis, null, 1));
}
if (md) {
  console.log('| Theme | Scene | Portrait start | Portrait bottom | Corner | Rail gap | Cells up · down | Symbol | Ornament · corners · visible | Labels: size · form | Check |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
}
if (balance) {
  const out = {};
  for (const r of all) out[`${r.theme}|${r.scId}`] = r.ornVis;
  writeFileSync(new URL('./visible-balance.json', import.meta.url), JSON.stringify(out, null, 1));
  for (const r of all) console.log(r.theme, r.sc, ornText(r), check(r).join('; ') || 'ok');
  process.exit(0);
}
if (ornSweep) {
  const bad = all.map((r) => [r, check(r).filter((b) => !b.startsWith('portrait') && !b.startsWith('rail gap'))]).filter(([, b]) => b.length);
  console.log(`ornament sweep: ${all.length} frames, ${bad.length} failed (4 corners, no text over an ornament).`);
  const by = {};
  for (const r of all) {
    const [kind, shape] = r.theme.split(' ');
    for (const [q, v] of Object.entries(r.ornVis)) {
      if (!v.piece) continue;
      const k = `${kind}|${q === 'bl' ? shape : v.piece}`;
      (by[k] ||= []).push([v.visible, `${r.theme} ${r.sc}`]);
    }
  }
  console.log('| Ornament | ' + ['round', 'octagon', 'rounded', 'medal', 'shield'].join(' | ') + ' |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  for (const kind of ORN_KINDS) {
    const cells = ['round', 'octagon', 'rounded', 'medal', 'shield'].map((p) => {
      const a = (by[`${kind}|${p}`] || []).map(([v]) => v);
      return a.length ? `${pct(Math.min(...a))}-${pct(Math.max(...a))}` : '–';
    });
    console.log(`| ${kind} | ${cells.join(' | ')} |`);
  }
  if (process.argv.includes('--json')) writeFileSync(new URL('./visible-sweep.json', import.meta.url), JSON.stringify(by));
  const worst = Object.values(by).flat().sort((a, b) => a[0] - b[0]).slice(0, 12);
  console.log('least visible:', worst.map(([v, t]) => `${t} ${pct(v)}`).join('; '));
  for (const [r, b] of bad.slice(0, 20)) console.log('FAIL', r.theme, r.sc, b.join('; '));
  labelSummary();
  process.exit(bad.length ? 1 : 0);
}
if (stress) {
  const bad = all.map((r) => [r, check(r)]).filter(([, b]) => b.length);
  const min = (k) => Math.min(...all.map((r) => r[k]).filter((n) => n != null));
  const spread = Math.max(...all.filter((r) => r.faceStart != null).map((r) => Math.abs(r.faceStart - r.faceBottom)));
  console.log(`stress: ${all.length} frames (${CASES.length} looks × ${SCEN.length} scenes), ${bad.length} failed.`);
  console.log(`portrait: |start − bottom| ≤ ${f(spread)}; least start ${f(min('faceStart'))}; least corner clearance ${f(min('faceCorner'))}; medal least corner clearance ${f(min('symCorner'))} (cqw)`);
  const vis = all.flatMap((r) => Object.values(r.ornVis).filter((v) => v.piece).map((v) => v.visible));
  console.log(`ornaments: ${all.filter((r) => r.orn !== 'none' && r.ornCorners.length === 4).length} of ${all.filter((r) => r.orn !== 'none').length} frames with an ornament draw it on all 4 corners; under a corner piece ${pct(Math.min(...vis))}-${pct(Math.max(...vis))} of it shows`);
  // The least visible ornaments under a corner piece, grouped by band.
  for (const band of ['solid', 'glass', 'none'].flatMap((b) => [[b, 'medal'], [b, 'portrait']])) {
    const v = all.filter((r) => r.band === band[0]).flatMap((r) => Object.values(r.ornVis).filter((x) => x.piece && (x.piece === 'medal') === (band[1] === 'medal')).map((x) => [x.visible, `${r.theme} ${r.sc} (${x.piece})`]));
    if (!v.length) continue;
    v.sort((a, b) => a[0] - b[0]);
    console.log(`band ${band}: ${pct(v[0][0])}-${pct(v[v.length - 1][0])}; least: ${v.slice(0, 4).map(([x, t]) => `${t} ${pct(x)}`).join('; ')}`);
  }
  for (const [r, b] of bad.slice(0, 20)) console.log('FAIL', r.theme, r.sc, b.join('; '));
  labelSummary();
  process.exit(bad.length ? 1 : 0);
}
for (const r of all) {
  const bad = check(r);
  const cells = [r.theme, r.sc, f(r.faceStart), f(r.faceBottom), f(r.faceCorner), `${f(r.railGap)}${r.railBottom != null ? ` (box ${f(r.railBottom)} up)` : ''}`, r.cellUp != null ? `${f(r.cellUp)} · ${f(r.cellDown)}` : 'boxed', symText(r), ornText(r), labelText(r), bad.length ? bad.join('; ') : 'ok'];
  console.log(md ? `| ${cells.join(' | ')} |` : cells.join('  '));
}
console.log(`\n${all.length} frames, ${fails} with a failed check. G = ${GAP} cqw, tolerance ${TOL} cqw.`);
labelSummary();
if (fails) process.exitCode = 1;
