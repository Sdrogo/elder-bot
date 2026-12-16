/* global URL, document, console */
// Ring-included portrait insets from the card's outer edge, v1 and v2, for equilibrio.html's captions:
// node design/126-cornici/tools/yard.mjs (from the repo root, with Playwright).
import { createRequire } from 'node:module';
const T = new URL('./', import.meta.url).href;
const { frame, lookOf, FRAME_CSS, FONTS_HREF, innerLine } = await import(T + 'lib.mjs');
const V1 = await import(T + 'lib-v1.mjs');
const { person } = await import(T + 'people.mjs');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const cq = 19.2, col = 640;
const slotW = col - 0.4 * cq, W = slotW - 0.6 * cq, h = ((W - 1.1 * cq) * 9) / 16, slotH = h + 6.6 * cq;
const rows = [['reliq', 'Ilario'], ['corte', 'Ottavio'], ['sabbat', 'Corvo'], ['barocco', 'Lucrezia'], ['elysium', 'Bruno']];
let y = 10, body = '';
for (const [id, who] of rows) for (const [v, f] of [['v1', V1.frame], ['v2', frame]]) {
  body += `<div class="m" data-k="${id} ${v}">${f(lookOf(id), person(who), { x: 10, y, w: slotW, h: slotH }, cq, { compact: false })}</div>`;
  y += slotH + 20;
}
const html = `<!doctype html><html><head><link rel="stylesheet" href="${FONTS_HREF}"><style>body{margin:0;position:relative;height:${y}px}${FRAME_CSS}</style></head><body>${body}</body></html>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 700, height: 900 } });
await p.setContent(html);
const out = await p.evaluate((cq) => [...document.querySelectorAll('.m')].map((m) => {
  const ob = m.querySelector('.ob').getBoundingClientRect();
  const svg = m.querySelector('.ob-ring');
  const shapes = [...svg.querySelectorAll('circle,rect,path')];
  let l = 1e9, bt = -1e9;
  for (const e of shapes) { const r = e.getBoundingClientRect(); const hw = parseFloat(e.getAttribute('stroke-width')) / 2; l = Math.min(l, r.left - hw); bt = Math.max(bt, r.bottom + hw); }
  return [m.dataset.k, ((l - ob.left) / cq).toFixed(2), ((ob.bottom - bt) / cq).toFixed(2)];
}), cq);
for (const [id] of rows) { const il = innerLine(lookOf(id), 1); console.log(id, 'Li', (il.k + il.sw / 2).toFixed(2)); }
console.log(out.map((r) => r.join(' ')).join('\n'));
await b.close();
