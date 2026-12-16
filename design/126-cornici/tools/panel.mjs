/* global URL */
// The Cornici tab of Scena OBS (AC2, AC10): theme picker grouped, the new options grouped by
// topic, at 375, 700 and 1280 px. Uses design/119's components (base and Scena OBS styles).
import { frame, lookOf, accentColors, THEMES, GROUPS, FONT_NAMES, ORNAMENTS, TEXTURES, FONTS, FONTS_HREF, FRAME_CSS, FIT_JS, theme } from './lib.mjs';
import { ST, person } from './people.mjs';

const cq = 19.2;
/**
 * A frame drawn at its real size and scaled down to `tw` px wide. v4: drawn as the real Grid slot
 * at 1080p with 6 frames (640 px column, 1 cqw = 19.2 px), so its rail has the room it has on
 * stream and no value is clipped; a narrower slot with the scene's cq ran the cells past the rail.
 */
const SLOT = 640 - 0.4 * cq;
function mini(themeId, over, who, tw, slotW = SLOT) {
  who = { ...who, cam: 'blank' };
  const look = lookOf(themeId, over);
  const cw = slotW - 1.7 * cq;
  const h = (cw * 9) / 16 + 6.6 * cq;
  const k = tw / slotW;
  return `<span class="mini" style="width:${tw}px;height:${Math.round(h * k)}px"><span class="mini-in" style="width:${slotW}px;height:${Math.round(h)}px;transform:scale(${k.toFixed(4)})">${frame(look, who, { x: 0, y: 0, w: slotW, h }, cq, { compact: false })}</span></span>`;
}
/** The live preview: the real scene (3 frames, Grid) scaled to the column. */
function preview(themeId, over, tw, cast = [ST, person('Bruno'), person('Lucrezia')]) {
  const look = lookOf(themeId, over);
  const sw = 640;
  const cw = sw - 0.4 * cq - 1.7 * cq;
  const fh = (cw * 9) / 16 + 6.6 * cq;
  const frames = cast.map((who, i) => frame(look, who, { x: i * sw + 0.2 * cq, y: (1080 - fh) / 2, w: sw - 0.4 * cq, h: fh }, cq, { compact: false })).join('');
  const k = tw / 1920;
  return `<div class="stage live" style="height:${Math.round(1080 * k)}px" role="img" aria-label="Anteprima delle cornici ${theme(themeId).it} sul layout in onda"><span class="mini-in" style="width:1920px;height:1080px;transform:scale(${k.toFixed(4)})">${frames}</span></div>`;
}
/**
 * A corner of a frame, at real size, for the ornament and texture tiles. v3: the ornament tiles
 * keep the theme's own symbol and portrait, so a tile shows how much of the ornament the
 * medallion or the shield covers in that corner; the texture tiles hide them (`bare`).
 */
function corner(themeId, over, w, h, scale = 0.62, bare = false) {
  const look = lookOf(themeId, bare ? { symbol: 'none', portrait: 'none', ...over } : over);
  const slotW = SLOT;
  const cw = slotW - 1.7 * cq;
  const fh = (cw * 9) / 16 + 6.6 * cq;
  return `<span class="corner" style="width:${w}px;height:${h}px"><span class="mini-in" style="width:${slotW}px;height:${Math.round(fh)}px;transform:scale(${scale})">${frame(look, { ...person('Bruno'), name: '' }, { x: -4, y: -4, w: slotW, h: fh }, cq, { compact: false })}</span></span>`;
}

/**
 * v4: a chip opens its group, then scrolls to it (the panel does the same). On the responsive
 * page every group opens above 760 px; on a phone only the on-air and the chosen group start open.
 */
const GROUP_JS = `(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.jump .chip');
    if (!a) return;
    var d = document.getElementById(a.getAttribute('href').slice(1));
    if (!d) return;
    e.preventDefault();
    d.open = true;
    d.scrollIntoView({ block: 'start' });
  });
  if (window.matchMedia && window.matchMedia('(min-width: 761px)').matches) [].forEach.call(document.querySelectorAll('details[data-wide-open]'), function (d) { d.open = true; });
})();`;

const TICK = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l4 4 10-10"/></svg>';

/* ---------- theme picker ---------- */
const ONAIR = 'elysium';
/** The theme's accent as a small swatch, for a closed group's summary. */
function swatch(t) {
  const look = lookOf(t.id);
  const c = accentColors(look, person('Bruno'));
  const bg = c.length > 1 ? `linear-gradient(135deg,${c.join(',')})` : c[0];
  return `<i class="sw" style="background:${bg}" title="${t.it}"></i>`;
}
/**
 * v4: 18 ready themes. Each group is a `details`: on a phone only the group of the theme on air
 * and the group of the chosen theme start open (the others show their names and swatches); the
 * choice is remembered, as the Personalizza groups (framesOpen). A chip opens its group and
 * scrolls to it. Above 760 px every group starts open.
 */
function themeCards(sel, { tw = 150, groups = GROUPS.map((g) => g[0]), selOver = {}, mine = true, jump = true, open = null, here = 1, pre = '', wideOpen = false } = {}) {
  const cast = [person('Bruno'), person('Lucrezia'), person('Ottavio'), person('Corvo')];
  const notes = {
    attuali: '',
    clan: 'Stili pensati per più clan: vanno bene per qualsiasi personaggio.',
    sette: 'Solo l’aspetto: vanno bene con qualsiasi Cronaca.',
    atmosfere: '',
  };
  const isOpen = (g) => (open ? open.includes(g) : true);
  let out = '';
  if (jump) {
    out += `<nav class="jump" aria-label="Gruppi di temi">${[...GROUPS.map(([g, it]) => [g, it, THEMES.filter((t) => t.group === g).length]), ['tuoi', 'Tuoi temi', 1]].map(([g, it, n], i) => `<a class="chip${i === here ? ' here' : ''}" href="#${pre}tg-${g}"${i === here ? ' aria-current="true"' : ''}>${it} <span class="n">${n}</span></a>`).join('')}</nav>`;
  }
  const summary = (g, it, list, count) =>
    `<summary class="tgroup-head"><span class="tg-title"><h3 id="${pre}tgh-${g}">${it}</h3><span class="quiet small">${count}</span></span><span class="tg-peek" aria-hidden="true">${list.map(swatch).join('')}</span><span class="tg-names quiet small">${list.map((t) => t.it).join(' · ')}</span><svg class="chev ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>`;
  for (const g of groups) {
    const [, it] = GROUPS.find((x) => x[0] === g);
    const list = THEMES.filter((t) => t.group === g);
    const onAir = list.some((t) => t.id === ONAIR);
    const count = `${list.length} temi${onAir ? ' · uno in onda' : ''}${list.some((t) => t.id === sel) && sel !== ONAIR ? ' · uno scelto' : ''}`;
    out += `<details class="tgroup" id="${pre}tg-${g}"${isOpen(g) ? ' open' : ''}${wideOpen ? ' data-wide-open' : ''}>${summary(g, it, list, count)}<div class="tg-body">${notes[g] ? `<p class="note">${notes[g]}</p>` : ''}<ul class="tgrid" aria-labelledby="${pre}tgh-${g}">`;
    list.forEach((t, i) => {
      const chosen = t.id === sel;
      out += `<li class="tcard${chosen ? ' is-selected' : ''}"><button type="button" aria-pressed="${chosen}">${mini(t.id, chosen ? selOver : {}, cast[i % cast.length], tw)}<span class="tname"><b>${t.it}</b>${t.id === ONAIR ? '<span class="tag live">In onda</span>' : ''}</span></button></li>`;
      if (chosen) {
        out += `<li class="tcard-actions" role="group" aria-label="${t.it}"><button class="btn primary" type="button">Metti in onda</button><button class="btn" type="button">Personalizza</button><p class="note">«Metti in onda» cambia le cornici in OBS. Fino ad allora cambia solo l’anteprima.</p></li>`;
      }
    });
    out += '</ul></div></details>';
  }
  if (mine) {
    const mineList = [{ id: 'gotico', it: 'Notte gotica' }];
    out += `<details class="tgroup" id="${pre}tg-tuoi"${isOpen('tuoi') ? ' open' : ''}${wideOpen ? ' data-wide-open' : ''}><summary class="tgroup-head"><span class="tg-title"><h3 id="${pre}tgh-tuoi">Tuoi temi</h3><span class="quiet small">1 di 10</span></span><span class="tg-peek" aria-hidden="true"><i class="sw" style="background:linear-gradient(135deg,#c9a45c,#5e1216)"></i></span><span class="tg-names quiet small">${mineList.map((t) => t.it).join(' · ')}</span><svg class="chev ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="tg-body"><ul class="tgrid" aria-labelledby="${pre}tgh-tuoi"><li class="tcard"><button type="button" aria-pressed="false">${mini('gotico', { colors: ['#c9a45c', '#5e1216'], texture: 'leather', ornament: 'thorns' }, person('Marta'), tw)}<span class="tname"><b>Notte gotica</b></span></button></li></ul></div></details>`;
  }
  return out;
}

/* ---------- the editor ---------- */
function seg(label, items, value, { id } = {}) {
  return `<div class="field-block"><span class="flabel" id="${id}">${label}</span><div class="seg" role="radiogroup" aria-labelledby="${id}">${items.map(([v, t, a]) => `<button type="button" role="radio" aria-checked="${v === value}" tabindex="${v === value ? 0 : -1}"${a ? ` aria-label="${a}"` : ''}>${t}</button>`).join('')}</div></div>`;
}
let rn = 0;
function radios(label, items, value, id) {
  id = `${id}${(rn += 1)}`;
  return `<fieldset class="radios"><legend class="flabel">${label}</legend>${items.map(([v, t, hint]) => `<label class="radio"><input type="radio" name="${id}" ${v === value ? 'checked' : ''}/><span>${t}${hint ? `<span class="quiet small">${hint}</span>` : ''}</span></label>`).join('')}</fieldset>`;
}
function group(title, sub, open, body) {
  return `<details class="grp"${open ? ' open' : ''}><summary><span>${title}<span class="quiet small">${sub}</span></span><svg class="chev ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="grp-body">${body}</div></details>`;
}
function nameGroup(look, { phone = true } = {}) {
  const fonts = `<div class="field-block"><span class="flabel" id="lf">Font del nome</span><div class="tiles fonts" role="radiogroup" aria-labelledby="lf">${FONT_NAMES.map(([id, nm]) => `<button type="button" role="radio" class="tile" aria-checked="${id === look.nameFont}" tabindex="${id === look.nameFont ? 0 : -1}"><span class="fs" style="font-family:${FONTS[id][0]}">Corvo</span><small>${nm}</small></button>`).join('')}</div></div>`;
  const sizes = seg('Grandezza del nome', [1, 2, 3, 4, 5].map((n) => [n, `<span style="font:600 ${10 + n * 2.5}px/1 ${FONTS[look.nameFont][0]}">A</span>`, `Grandezza ${n} di 5`]), look.nameSize, { id: 'ls' });
  const plateItems = [
    ['name', 'Solo il nome', ''],
    ['clan', 'Nome e clan', 'Il Narratore: nome e setta'],
    ['player', 'Nome e giocatore', 'Il nome Discord su questo server. Se Discord non risponde, solo il nome del personaggio.'],
  ];
  const plate = phone ? radios('Cosa dice la targhetta', plateItems, look.plate, 'pl') : seg('Cosa dice la targhetta', plateItems.map(([v, t]) => [v, t]), look.plate, { id: 'lp' }) + '';
  const longName = seg('Nome lungo', [['fit', 'Rimpicciolisci'], ['wrap', 'Va a capo'], ['cut', 'Taglia']], look.longName, { id: 'll' });
  const pos = seg('Posizione', [['left', 'A sinistra'], ['center', 'Al centro'], ['tag', 'Etichetta sulla linea']], look.name, { id: 'lpos' });
  const pnote = look.plate === 'player' ? (phone ? '<p class="note warn">Il nome del giocatore si vede in diretta, sullo stream.</p>' : '<p class="note warn">Il nome Discord del giocatore su questo server si vede in diretta. Se Discord non risponde, la targhetta mostra solo il personaggio.</p>') : '';
  return group('Nome', 'Font, grandezza, targhetta', true, fonts + sizes + pos + plate + pnote + longName);
}
function ornGroup(look, { open = true } = {}) {
  const tiles = ORNAMENTS.map(([id, it]) => `<button type="button" role="radio" class="tile orn" aria-checked="${id === look.ornament}" tabindex="${id === look.ornament ? 0 : -1}">${corner(look.theme, { ornament: id, ornamentSize: 4, texture: 'none', band: look.band, symbol: look.symbol, name: look.name, portrait: look.portrait }, 92, 40)}<small>${it}</small></button>`).join('');
  const size = seg('Grandezza ornamenti', [1, 2, 3, 4, 5].map((n) => [n, String(n), `Grandezza ${n} di 5`]), look.ornamentSize, { id: 'os' });
  let tex;
  if (look.band === 'none') {
    tex = `<div class="field-block"><span class="flabel">Trama della fascia</span><p class="note">Senza fascia non c’è trama. Scegli Fascia «Piena» o «Vetro» in Forma per vederla.</p></div>`;
  } else {
    tex = `<div class="field-block"><span class="flabel" id="ot">Trama della fascia</span><div class="tiles tex" role="radiogroup" aria-labelledby="ot">${TEXTURES.map(([id, it]) => `<button type="button" role="radio" class="tile" aria-checked="${id === look.texture}" tabindex="${id === look.texture ? 0 : -1}">${corner(look.theme, { texture: id, ornament: 'none' }, 92, 32, 1, true)}<small>${it}</small></button>`).join('')}</div></div>`;
  }
  // With band none the ornaments stay (on the frame's outer corners, v4); only the texture gives way (AC8).
  const ornBlock = `<div class="field-block"><span class="flabel" id="oo">Ornamenti agli angoli</span><div class="tiles orns" role="radiogroup" aria-labelledby="oo">${tiles}</div>${look.band === 'none' ? '<p class="note">Senza fascia gli ornamenti stanno agli angoli esterni della cornice.</p>' : ''}</div>${size}`;
  return group('Ornamenti e trama', 'Angoli, trama della fascia', open, ornBlock + tex);
}
function shapeGroup(look, open = false) {
  return group('Forma', 'Angoli, fascia, linea', open,
    seg('Angoli', [['round', 'Tondi'], ['chamfer', 'Smussati'], ['notch', 'Rientranti'], ['square', 'Netti']], look.corners, { id: 'fc' }) +
    seg('Fascia', [['solid', 'Piena'], ['glass', 'Vetro'], ['none', 'Nessuna']], look.band, { id: 'fb' }) +
    `<div class="steppers">${[['Grandezza angoli', look.radius, '0–10'], ['Spessore linea', look.line, '1–5'], ['Alone', look.glow, '0–3']].map(([t, v, r]) => `<div class="field-line"><span>${t} <span class="quiet small">${r}</span></span><div class="stepper"><button type="button" aria-label="Meno">−</button><output>${v}</output><button type="button" aria-label="Più">+</button></div></div>`).join('')}</div>`);
}
const closed = (t, s) => group(t, s, false, '');
function editor(look, { status = '', phone = true, open = ['name', 'orn'], actions = '' } = {}) {
  const t = theme(look.theme);
  return `<section class="card editor" aria-labelledby="ed-h"><div class="card-head"><h2 id="ed-h">Personalizza: ${t.it}</h2>${status}</div>
${open.includes('shape') ? shapeGroup(look, true) : closed('Forma', 'Angoli, fascia, linea')}
${open.includes('name') ? nameGroup(look, { phone }) : closed('Nome', 'Font, grandezza, targhetta')}
${open.includes('orn') ? ornGroup(look) : closed('Ornamenti e trama', 'Angoli, trama della fascia')}
${closed('Simbolo e ritratto', 'Simbolo del clan, ritratto')}
${closed('Colore', 'Colore della linea, effetto')}
${closed('Movimento e reazioni', 'Movimento dell’accento, reazioni al gioco')}
${actions}</section>`;
}
const saveActions = (state = 'dirty') => {
  const btn =
    state === 'busy'
      ? '<button class="btn primary" type="button" aria-busy="true">Salvo…</button>'
      : '<button class="btn primary" type="button">Salva come nuovo tema</button>';
  return `<div class="save-box"><label class="field">Nome del tema<input type="text" value="${state === 'empty' ? '' : 'Notte gotica'}" maxlength="40" placeholder="Nome del tema"/></label><div class="actions">${btn}<button class="btn ghost" type="button">Annulla modifiche</button></div><p class="note">Il tema nuovo va anche in onda. Puoi salvarne fino a 10.</p></div>`;
};

/* ---------- pages ---------- */
const EXTRA = `
.mini,.corner{position:relative;display:block;overflow:hidden;flex:none}
.mini-in{position:absolute;left:0;top:0;transform-origin:0 0}
.stage.live{position:relative;aspect-ratio:auto;width:100%}
.stage.live .mini-in{pointer-events:none}
.jump{display:flex;flex-wrap:wrap;gap:var(--s2)}
.jump .chip{text-decoration:none;color:var(--quiet)}
.jump .chip.here{background:var(--raise);color:var(--text);font-weight:600}
.tgroup{border-top:1px solid var(--line)}
.tgroup>summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:'t p c' 'n n n';align-items:center;column-gap:var(--s2);row-gap:2px;min-height:var(--tap);padding:var(--s2) 0}
.tgroup>summary::-webkit-details-marker{display:none}
.tg-title{grid-area:t;display:flex;align-items:baseline;gap:var(--s2);min-width:0}
.tg-title h3{margin:0;font-size:15px}
.tg-peek{grid-area:p;display:flex;gap:3px}
.tg-peek .sw{width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.6)}
.tgroup>summary .chev{grid-area:c}
.tg-names{grid-area:n;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgroup[open]>summary .chev{transform:rotate(180deg)}
.tgroup[open] .tg-names,.tgroup[open] .tg-peek{display:none}
.tg-body{display:grid;gap:var(--s2);padding-bottom:var(--s3)}
.jump .chip .n{color:var(--quiet);font-weight:400;margin-left:2px}
.tgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s2);margin:0;padding:0;list-style:none}
.tcard{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);min-width:0}
.tcard>button{display:grid;gap:var(--s1);width:100%;padding:var(--s2);border:0;border-radius:var(--r-lg);background:transparent;color:var(--text);text-align:left;cursor:pointer;min-height:var(--tap)}
.tcard>button:hover{background:var(--raise)}
.tcard .mini{border-radius:var(--r-sm);background:var(--field);margin:0 auto}
.stage.live.resp{height:auto!important;aspect-ratio:16/9}
@media (max-width:760px){.stage.live.resp .mini-in{transform:scale(.348)!important}}
@media (max-width:520px){.stage.live.resp .mini-in{transform:scale(.1786)!important}}
.tname{display:flex;align-items:center;gap:var(--s1);flex-wrap:wrap;min-height:22px}
.tname b{font-weight:600;font-size:14px}
.tcard-actions{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:var(--s2);padding:var(--s1) 0 var(--s2)}
.tcard-actions .btn.primary{flex:1 1 auto}
.tcard-actions .note{flex-basis:100%;margin:0}
.is-selected{outline:2px solid var(--blood);outline-offset:-1px}
.editor{display:grid;gap:0}
.editor .card-head{margin-bottom:var(--s2)}
.grp{border-top:1px solid var(--line)}
.grp>summary{display:flex;align-items:center;gap:var(--s2);min-height:48px;padding:var(--s2) 0;cursor:pointer;list-style:none;font-weight:600}
.grp>summary::-webkit-details-marker{display:none}
.grp>summary>span{flex:1 1 auto;display:grid}
.grp>summary .quiet{font-weight:400}
.grp[open]>summary .chev{transform:rotate(180deg)}
.grp-body{display:grid;gap:var(--s4);padding:var(--s1) 0 var(--s4)}
.field-block{display:grid;gap:var(--s1);min-width:0}
.flabel{color:var(--quiet);font-size:13px}
.field-block .seg{display:flex;width:100%}
.field-block .seg button{flex:1 1 auto}
.tiles{display:grid;gap:var(--s2);grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}
.tile{display:grid;justify-items:center;align-content:center;gap:2px;min-height:var(--tap);padding:6px 4px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--field);color:var(--text);cursor:pointer;min-width:0}
.tile small{font-size:12px;color:var(--quiet);text-align:center;line-height:1.25}
.tile[aria-checked='true']{border-color:var(--blood);box-shadow:inset 0 0 0 1px var(--blood);background:var(--blood-soft)}
.tile[aria-checked='true'] small{color:var(--text)}
.tile .fs{font-size:24px;line-height:1.1;color:var(--text)}
.tile .corner{border-radius:4px}
.radios{display:grid;gap:var(--s1);border:0;margin:0;padding:0;min-width:0}
.radios legend{padding:0;margin-bottom:var(--s1)}
.radio{display:flex;gap:var(--s3);align-items:flex-start;min-height:var(--tap);padding:var(--s2) var(--s3);border:1px solid var(--line);border-radius:var(--r-md);background:var(--field);cursor:pointer}
.radio input{margin:3px 0 0;width:18px;height:18px;flex:none;accent-color:var(--blood)}
.radio>span{display:grid}
.radio:has(input:checked){border-color:var(--blood)}
.steppers{display:grid;gap:var(--s2)}
.save-box{display:grid;gap:var(--s2);padding-top:var(--s3);border-top:1px solid var(--line)}
.save-box .actions{display:flex;flex-wrap:wrap;gap:var(--s2)}
.status-dirty{color:var(--warn);font-size:13px}
.save-status{display:inline-flex;align-items:center;gap:var(--s1);font-size:13px;color:var(--ok-text)}
.save-status.busy{color:var(--quiet)}
.save-status.failed{color:var(--blood-text)}
.save-status .ico{width:16px;height:16px}
.frame .tile,.frame .radio{min-height:var(--tap)}
.frame .grp>summary{min-height:var(--tap)}
.preview .note{margin:0}
/* Desktop page */
.page{max-width:1100px;margin:0 auto;padding:var(--s4)}
.desk2{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:var(--s5);align-items:start}
.desk2 .tgrid{grid-template-columns:repeat(3,minmax(0,1fr))}
.desk2 .editor{position:sticky;top:var(--s4)}
@media (max-width:760px){.desk2{grid-template-columns:minmax(0,1fr)}.desk2 .tgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.desk2 .editor{position:static}
 .tile,.radio,.grp>summary,.jump .chip{min-height:var(--tap)}}
${FRAME_CSS}
`;

function panelPage(title, intro, body, { readFileSync }) {
  const base = readFileSync(new URL('./parts/base.css', import.meta.url), 'utf8');
  const scena = readFileSync(new URL('./parts/scena.css', import.meta.url), 'utf8');
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} · #126 Cornici</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="stylesheet" href="${FONTS_HREF}" />
<style id="base">
${base}
</style>
<style>
${scena}
</style>
<style>
${EXTRA}
</style>
</head>
<body>
<header class="board-head"><h1>${title}</h1><p class="quiet">${intro}</p></header>
${body}
<script>
${FIT_JS}
${GROUP_JS}
</script>
</body>
</html>
`;
}

export function panelPages({ write, readFileSync, OUT }) {
  const top = readFileSync(new URL('./parts/top.html', import.meta.url), 'utf8');
  const tabs = readFileSync(new URL('./parts/tabs.html', import.meta.url), 'utf8');
  const phone = (cls, inner) => `<div class="frame ${cls}">${top}<main class="stack">${tabs}${inner}</main></div>`;
  const shot = (h, p, inner) => `<figure class="shot"><figcaption><h2>${h}</h2><p>${p}</p></figcaption>${inner}</figure>`;
  const prev = (id, over, note = 'In OBS ci sono ancora le cornici Elysium.') => `<section class="sticky preview" aria-labelledby="fp-h"><div class="preview-head"><h2 id="fp-h">Anteprima: ${theme(id).it}</h2></div>${preview(id, over, 343)}<p class="note">${note}</p></section>`;
  const ctx = { readFileSync, OUT };

  // 1. Theme picker on a phone.
  const temi = shot('18 temi, gruppi richiudibili', 'Sul telefono si aprono solo il gruppo del tema in onda (Attuali: Elysium) e quello del tema scelto (Clan: Gotico). Gli altri restano chiusi su una riga: nome, quanti temi, i loro colori e i nomi. Un tocco sul titolo apre o chiude; il pannello ricorda la scelta.',
    phone('tall', prev('gotico', {}) + `<section class="stack-sm" aria-labelledby="th-h"><div class="section-head"><h2 id="th-h">Temi</h2></div>${themeCards('gotico', { tw: 145, open: ['attuali', 'clan'], here: 1, pre: 'a-' })}</section>`));
  const temi2 = shot('Tutto chiuso, poi un chip', 'Con tutti i gruppi chiusi i 18 temi stanno in una schermata. Il chip «Atmosfere» apre il suo gruppo e ci porta; i temi propri restano in fondo, come oggi.',
    phone('tall', prev('gotico', {}) + `<section class="stack-sm" aria-labelledby="th-h2"><div class="section-head"><h2 id="th-h2">Temi</h2></div>${themeCards('gotico', { tw: 145, open: ['atmosfere'], here: 3, pre: 'b-' })}</section><div class="addr-hint"><p class="note">I tasti Stream Deck delle cornici sono in Indirizzi, anche per i temi nuovi.</p><button class="btn small" type="button">Apri Indirizzi</button></div>`));
  write('cornici-temi.html', panelPage('Cornici sul telefono: i temi', 'AC2 e AC10, v4: 18 temi pronti in quattro gruppi, più i tuoi temi. Sul telefono i gruppi si chiudono, così l’elenco non è lungo cinque schermate; ogni tema aperto ha un’anteprima piccola ma riconoscibile a 375 px. Scegli, poi «Metti in onda» (#119).', `<div class="board">${temi}${temi2}</div>`, ctx));

  // 2. Name options on a phone.
  const gl = lookOf('gotico');
  const nome1 = shot('Personalizza → Nome', 'Il font si sceglie da 7 riquadri col nome scritto in quel font. Ogni scelta cambia subito l’anteprima, che non si ricarica.',
    phone('tall', prev('gotico', {}, 'Modificato: non ancora in onda.') + editor(gl, { open: ['name'], status: '<span class="status-dirty">Modificato: non ancora in onda</span>' })));
  const gp = lookOf('gotico', { plate: 'player', nameFont: 'cinzel', nameSize: 3 });
  const nome2 = shot('Nome e giocatore, Cinzel', 'Con «Nome e giocatore» un avviso dice che il nome del giocatore va in diretta. Chi non ha un nome noto mostra solo il personaggio.',
    phone('tall', prev('gotico', { plate: 'player', nameFont: 'cinzel', nameSize: 3 }, 'Modificato: non ancora in onda.') + editor(gp, { open: ['name'], status: '<span class="status-dirty">Modificato: non ancora in onda</span>' })));
  write('cornici-nome.html', panelPage('Cornici sul telefono: il nome', 'AC4, AC5, AC6, AC10. Il gruppo Nome raccoglie posizione (oggi in Forma), font, grandezza, targhetta e nome lungo.', `<div class="board">${nome1}${nome2}</div>`, ctx));

  // 3. Ornaments and texture on a phone.
  const go = lookOf('gotico', { ornament: 'theme' });
  const orn1 = shot('Personalizza → Ornamenti e trama', 'Ogni riquadro mostra l’angolo vero della cornice con quell’ornamento e quella trama, nei colori del tema scelto.',
    phone('tall', prev('gotico', {}, 'In OBS ci sono ancora le cornici Elysium.') + editor(go, { open: ['orn'] })));
  const gn = lookOf('gotico', { band: 'none' });
  const orn2 = shot('Fascia «Nessuna»', 'Senza fascia gli ornamenti restano, agli angoli esterni della cornice (decisione v4). Solo la trama non c’è: al suo posto una nota che dice come riaverla. La trama scelta resta salvata.',
    phone('tall', prev('gotico', { band: 'none' }, 'Modificato: non ancora in onda.') + editor(gn, { open: ['shape', 'orn'], status: '<span class="status-dirty">Modificato: non ancora in onda</span>' })));
  write('cornici-ornamenti.html', panelPage('Cornici sul telefono: ornamenti e trama', 'AC7, AC8, AC10. Riquadri da almeno 40 px, due per riga a 375 px (tre o più da 700 px), nessuno scorrimento laterale.', `<div class="board">${orn1}${orn2}</div>`, ctx));

  // 4. Save states.
  const gs = lookOf('gotico', { colors: ['#c9a45c', '#5e1216'], texture: 'leather', ornament: 'thorns' });
  const st1 = shot('Modificato', 'Un tema pronto modificato si salva come tema nuovo; il nome è già proposto. Lo stato accanto al titolo.',
    phone('tall', editor(gs, { open: [], status: '<span class="status-dirty">Modificato: non ancora in onda</span>', actions: saveActions('dirty') })));
  const st2 = shot('Salvo…', 'Il pulsante resta dov’è, con «Salvo…»; un secondo tocco non fa nulla.',
    phone('tall', editor(gs, { open: [], status: '<span class="save-status busy">Salvo…</span>', actions: saveActions('busy') })));
  const st3 = shot('Salvato e in onda', 'Il tema nuovo compare in «Tuoi temi» con «In onda»; l’avviso sopra la barra sparisce da solo.',
    `<div class="frame h560">${top}<main class="stack">${tabs}<section class="card editor"><div class="card-head"><h2>Personalizza: Notte gotica</h2><span class="save-status">${TICK}Salvato</span></div>${closed('Forma', 'Angoli, fascia, linea')}${closed('Nome', 'Font, grandezza, targhetta')}${closed('Ornamenti e trama', 'Angoli, trama della fascia')}</section></main><div class="toast" role="status"><span class="t-text"><b>Notte gotica in onda</b><span class="quiet small">OBS mostra le nuove cornici.</span></span></div></div>`);
  const st4 = shot('Non salvato', 'Errore accanto al titolo e avviso con «Riprova»; le modifiche restano nell’anteprima.',
    `<div class="frame h560">${top}<main class="stack">${tabs}${editor(gs, { open: [], status: '<span class="save-status failed">Non salvato. Riprova.</span>', actions: saveActions('dirty') })}</main><div class="toast error" role="alert"><span class="t-text"><b>Tema non salvato</b><span class="quiet small">Il pannello non risponde. Le modifiche sono ancora qui.</span></span><button class="btn small" type="button">Riprova</button></div></div>`);
  write('cornici-stati.html', panelPage('Cornici sul telefono: salvataggio', 'AC10, AC11. Come oggi: le modifiche sono una bozza nell’anteprima finché non si salva; lo stato del salvataggio sta accanto al titolo della scheda.', `<div class="board">${st1}${st2}${st3}${st4}</div>`, ctx));

  // 5. The whole tab, responsive (1280 / 700 / 375).
  const dl = lookOf('corte', { plate: 'player' });
  const desk = `<div class="frame-desk">${top.replace('class="top"', 'class="top"')}<main class="page stack">${tabs}<div class="desk2"><div class="stack">${`<section class="preview" aria-labelledby="dp-h"><div class="preview-head"><h2 id="dp-h">Anteprima: Corte</h2></div>${preview('corte', { plate: 'player' }, 600).replace('class="stage live"', 'class="stage live resp"')}<p class="note">Modificato: non ancora in onda. In OBS ci sono ancora le cornici Elysium.</p></section>`}<section class="stack-sm" aria-labelledby="dt-h"><div class="section-head"><h2 id="dt-h">Temi</h2></div>${themeCards('corte', { tw: 144, selOver: { plate: 'player' }, open: ['attuali', 'clan'], wideOpen: true })}</section></div>${editor(dl, { phone: false, open: ['name', 'orn'], status: '<span class="status-dirty">Modificato: non ancora in onda</span>', actions: saveActions('dirty') })}</div></main></div>`;
  write('cornici-desktop.html', panelPage('Cornici: la scheda intera', 'AC10. Sopra 760 px due colonne: anteprima e temi a sinistra, «Personalizza» a destra, che resta in vista. Fino a 760 px una colonna, come sul telefono.', desk, ctx));
}
