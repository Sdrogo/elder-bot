/* global console, document, process, window */
// Screenshots of every mockup: node design/126-cornici/tools/shoot.mjs (from the repo root,
// with Playwright installed); then python3 design/126-cornici/tools/quantize.py design/126-cornici/*.png
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright is a tool of this machine, not a dependency of the repo: found through NODE_PATH.
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const jobs = [];
const el = (file, sel, out, w = 1920) => jobs.push({ file, sel, out, w, h: 1080 });
const full = (file, out, w, h) => jobs.push({ file, out, w, h, full: true });
for (const g of ['attuali', 'clan', 'sette', 'atmosfere']) el('temi.html', `#g-${g}`, `temi-${g}.png`, 2200);
for (const [s, o] of [['n-font', 'font'], ['n-size', 'grandezza'], ['n-plate', 'targhetta'], ['n-long', 'lungo'], ['n-scale', 'scala']]) el('opzioni-nome.html', `#${s}`, `opzioni-nome-${o}.png`);
for (const [s, o] of [['o-all', 'tutti'], ['o-size', 'grandezza'], ['o-shape', 'angoli'], ['o-accent', 'accento'], ['o-sizes', 'misure']]) el('opzioni-ornamenti.html', `#${s}`, `opzioni-ornamenti-${o}.png`);
for (const [s, o] of [['t-all', 'tutte'], ['t-side', 'affiancate'], ['t-tint', 'accento'], ['t-shape', 'angoli'], ['t-none', 'senza']]) el('opzioni-trame.html', `#${s}`, `opzioni-trame-${o}.png`);
for (const r of ['elysium', 'industriale', 'sabbat', 'noir', 'nascosti']) el('equilibrio.html', `#eq-${r}`, `equilibrio-${r}.png`, 2700);
for (const r of ['gotico', 'bestiale', 'barocco', 'pergamena', 'scala-barocco', 'scala-gotico']) el('box.html', `#bx-${r}`, `box-${r}.png`, 2040);
for (const s of ['scena-1080-gotico', 'scena-1080-anarch', 'scena-1080-pergamena']) jobs.push({ file: `${s}.html`, out: `${s}.png`, w: 1920, h: 1080 });
for (const s of ['scena-1440-corte', 'scena-1440-vetrata']) jobs.push({ file: `${s}.html`, out: `${s}.png`, w: 2560, h: 1440 });
for (const p of ['cornici-temi', 'cornici-nome', 'cornici-ornamenti', 'cornici-stati', 'cornici-desktop']) {
  full(`${p}.html`, `${p}-375.png`, 375, 800);
  full(`${p}.html`, `${p}-1280.png`, 1280, 900);
}
full('cornici-desktop.html', 'cornici-desktop-700.png', 700, 900);
const b = await chromium.launch();
for (const j of jobs) {
  const p = await b.newPage({ viewport: { width: j.w, height: j.h } });
  p.on('pageerror', (e) => console.log('page error', j.file, e.message));
  await p.goto('file://' + path.join(D, j.file));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  // The label rule once more, with every font in (as frames.js after document.fonts.ready).
  await p.evaluate(() => window.elderFit && window.elderFit());
  const out = path.join(D, j.out);
  if (j.sel) await p.locator(j.sel).first().screenshot({ path: out });
  else await p.screenshot({ path: out, fullPage: !!j.full });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  if (sw > j.w) console.log('sideways scroll', j.file, j.w, sw);
  // v4: a rail where not even the icons fit at LABEL_MIN (FIT_JS marks it data-form="fail"),
  // or whose last cell runs past it, fails the run: a thumbnail must not clip a value.
  const over = await p.evaluate(() =>
    [...document.querySelectorAll('.ob-rail[data-cq]:not(.st)')].filter((r) => {
      if (r.closest('details:not([open])')) return false; // fitted when its group opens
      const cells = r.querySelectorAll('.nb');
      const last = cells[cells.length - 1];
      return r.dataset.form === 'fail' || r.scrollWidth > r.clientWidth + 0.5 || (last && last.getBoundingClientRect().right > r.getBoundingClientRect().right + 0.5);
    }).length,
  );
  if (over) {
    console.log('rail does not fit', j.file, over);
    process.exitCode = 1;
  }
  await p.close();
}
await b.close();
