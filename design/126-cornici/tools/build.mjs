/* global process */
// Builds the #126 mockups: node design/126-cornici/tools/build.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAME_CSS, FONTS_HREF, FIT_JS, THEMES, GROUPS, lookOf } from './lib.mjs';
import { ST, person } from './people.mjs';
import { panelPages } from './panel.mjs';
import { optionPages, canvas } from './options.mjs';
import { scenePages } from './scenes.mjs';
import { balancePage } from './balance.mjs';
import { boxPages } from './box.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const write = (name, html) => writeFileSync(join(OUT, name), html);

/** A board page for the OBS look: dark, the stream fonts, the frames' CSS. */
export function obsPage(title, intro, body, { width = 1920, extraCss = '' } = {}) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=${width}" />
<title>${title} · #126 Cornici</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="stylesheet" href="${FONTS_HREF}" />
<style>
:root{--bg:#121014;--card:#1d191f;--line:#3a3140;--text:#ece6ee;--quiet:#a99fae;--blood:#b3122e;--ok-text:#7fd18b;--warn:#f0b86e}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,sans-serif;width:${width}px}
h1{font-size:28px;margin:0 0 6px}
h2{font-size:22px;margin:0}
p{margin:0}
.quiet{color:var(--quiet)}
.board-head{padding:32px 48px 8px;max-width:1400px}
.board-head p{max-width:1100px}
.group{padding:24px 48px 8px}
.group-head{display:flex;align-items:baseline;gap:16px;margin-bottom:12px}
.group-head p{color:var(--quiet)}
.cards{display:grid;gap:24px 20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 14px 10px}
.label{display:flex;align-items:baseline;gap:12px;margin-bottom:8px;flex-wrap:wrap}
.code{font:700 22px/1 system-ui,sans-serif;color:#fff;background:var(--blood);border-radius:6px;padding:4px 9px}
.label b{font-size:18px}
.label .en{color:var(--quiet)}
.label .for{flex-basis:100%;color:var(--warn);font-size:13px}
.desc{color:var(--quiet);font-size:13px;margin-top:8px}
.canvas{position:relative;overflow:hidden;border-radius:6px;background:
 radial-gradient(ellipse at 18% 25%,rgba(150,40,50,.35),transparent 55%),
 radial-gradient(ellipse at 85% 75%,rgba(60,70,140,.32),transparent 55%),
 linear-gradient(160deg,#2a2430,#141016 70%)}
.tagline{font-size:13px;color:var(--quiet);margin:6px 0 0}
.chk{display:inline-block;background:#2a2430;border-radius:999px;padding:1px 10px;font-size:13px;margin-right:6px}
${FRAME_CSS}
${extraCss}
</style>
</head>
<body>
<header class="board-head"><h1>${title}</h1>${intro}</header>
${body}
<script>
${FIT_JS}
</script>
</body>
</html>
`;
}

/* ---------- temi.html: every ready theme, grouped, at 1080p scale ---------- */
function temi() {
  const cq = 19.2;
  // The real slot of the Grid layout with 6 frames at 1080p: 3 columns of 640 px.
  const slotW = 632;
  const cast = ['Bruno', 'Lucrezia', 'Ilario', 'Ottavio', 'Marta', 'Selin', 'Corvo', 'Teodora Vasquez-Albescu'];
  let k = 0;
  const groups = GROUPS.map(([g, it, en]) => {
    const list = THEMES.filter((t) => t.group === g);
    const intro = {
      attuali: 'I 6 temi di oggi, con lo stesso aspetto. Le opzioni nuove partono da un valore che non cambia nulla.',
      clan: 'Una famiglia di stile, non un clan: ognuna va bene per più clan, e qualsiasi personaggio può usarla (AC3).',
      sette: 'I colori e i segni delle sette. Come per i clan, solo l’aspetto: nessun limite su chi le usa.',
      atmosfere: 'Atmosfere che non dipendono dal gioco.',
    }[g];
    const cards = list
      .map((t) => {
        let who = person(cast[k++ % cast.length]);
        if (t.id === 'camarilla' || t.id === 'corte') who = { ...ST };
        const look = lookOf(t.id);
        return `<article class="card" id="${t.code}">
<div class="label"><span class="code">${t.code}</span><b>${t.it}</b><span class="en">${t.en}</span>${t.clans ? `<span class="for">Per ${t.clans}, e per chiunque</span>` : ''}</div>
${canvas(look, who, slotW, cq)}
<p class="desc">${t.dit}. <span class="quiet">${t.den}.</span></p>
<p class="tagline">${tags(look)}</p>
</article>`;
      })
      .join('');
    return `<section class="group" id="g-${g}"><div class="group-head"><h2>${it} <span class="quiet">· ${en}</span></h2><p>${intro}</p></div><div class="cards" style="grid-template-columns:repeat(3,${slotW + 58}px)">${cards}</div></section>`;
  }).join('');
  write(
    'temi.html',
    obsPage(
      'Temi pronti: 18 (i 6 di oggi e i 12 nuovi)',
      `<p class="quiet">Ogni tema è disegnato alla grandezza vera di una cornice del layout Griglia a 1080p con 6 cornici (3 colonne da 640 px, 1 cqw = 19,2 px), sopra uno sfondo di scena, con webcam (o ritratto a webcam spenta), targhetta, simbolo del clan e ritratto. Il simbolo è un segnaposto: in OBS è quello di <code>symbols/</code>. v4, decisione del product owner: «Io a questo punto le terrei tutte», quindi i 12 nuovi restano tutti, con i 6 di oggi: 18 temi pronti.</p>`,
      groups,
      { width: 2200 },
    ),
  );
}

export function tags(look) {
  const F = { fell: 'IM Fell English SC', cinzel: 'Cinzel', cormorant: 'Cormorant SC', playfair: 'Playfair Display SC', pirata: 'Pirata One', barlow: 'Barlow Condensed', oswald: 'Oswald' };
  const plate = { name: 'solo il nome', clan: 'nome e clan', player: 'nome e giocatore' }[look.plate];
  const tex = { none: 'nessuna trama', stone: 'pietra', leather: 'cuoio', metal: 'metallo', parchment: 'pergamena', damask: 'damasco', grain: 'grana' }[look.texture];
  return [F[look.nameFont], `nome ${look.nameSize}/5`, plate, look.band === 'none' ? 'senza fascia' : tex, look.motion !== 'none' ? `movimento: ${look.motion}` : '']
    .filter(Boolean)
    .map((x) => `<span class="chk">${x}</span>`)
    .join('');
}

const only = process.argv[2];
if (!only || only === 'temi') temi();
if (!only || only === 'options') optionPages({ obsPage, write, tags });
if (!only || only === 'scenes') scenePages({ obsPage, write });
if (!only || only === 'balance') balancePage({ obsPage, write });
if (!only || only === 'box') boxPages({ obsPage, write });
if (!only || only === 'panel') panelPages({ write, readFileSync, OUT });
