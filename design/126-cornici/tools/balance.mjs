/* global URL */
// equilibrio.html (v4): v2 against v4 for four themes with very different ornaments, at 1080p
// (Grid with 6 frames, 640 px columns) and on a compact Grid slot (4 columns, 480 px), with the
// two left corners at 2×. v2: a corner piece takes its corner and that ornament is not drawn.
// v3 and v4 (the product owner's decision): every corner draws its ornament, on a layer below the
// portrait and the symbol, which cover it where they overlap. v4 adds: without a band the
// ornaments sit on the frame's outer corners (question 13), and the tracker labels scale to fit.
import { existsSync, readFileSync } from 'node:fs';
import { frame, lookOf, theme } from './lib.mjs';
import { frame as frameV2 } from './lib-v2.mjs';
import { person } from './people.mjs';

const CQ = 19.2;
const PAD = 14;
const SCENES = [
  { key: '1080', label: '1080p, Griglia a 6', col: 640, compact: false },
  { key: 'compact', label: 'Griglia compatta', col: 480, compact: true },
];
/**
 * The four rows: curls, bolts, thorns, deco fans; round, octagon (twice) and rounded portraits;
 * medallion on two, a shield beside a left name on two. `over` are choices made in Personalizza,
 * shown so that each row has a piece in both left corners.
 */
export const BALANCE_ROWS = [
  { id: 'elysium', who: 'Bruno', over: {}, why: 'riccioli; ritratto tondo, medaglione (come il tema)' },
  { id: 'industriale', who: 'Ottavio', over: { name: 'left', symbol: 'shield' }, why: 'bulloni; ritratto ottagonale; stemma accanto al nome a sinistra (scelto in Personalizza: il tema ha il nome sulla linea)' },
  { id: 'sabbat', who: 'Corvo', over: { symbol: 'medal' }, why: 'spine; ritratto ottagonale; medaglione (scelto in Personalizza: il tema ha la goccia)' },
  { id: 'noir', who: 'Lucrezia', over: { name: 'left', symbol: 'shield' }, why: 'ventagli déco; ritratto smussato; stemma accanto al nome a sinistra (scelto in Personalizza: il tema non ha simbolo)' },
];
/** Where the ornament ends up mostly hidden (questions 13 and 14), with question 13's measured alternative. */
export const HIDDEN_ROWS = [
  { key: 'filo-laurel-line', id: 'filo', who: 'Selin', over: { ornament: 'laurel', symbol: 'medal', name: 'center' }, opts: { ornLine: true }, title: 'Senza fascia, v3 (sostituito): ornamenti sulla linea della webcam', note: 'Filo con alloro e medaglione: l’ornamento stava proprio sotto ritratto e medaglione' },
  { key: 'filo-laurel', id: 'filo', who: 'Selin', over: { ornament: 'laurel', symbol: 'medal', name: 'center' }, title: 'Senza fascia, v4 (deciso, domanda 13): ornamenti agli angoli esterni', note: '«Senza fascia gli ornamenti stanno agli angoli esterni della cornice.» Con uno smusso grande (raggio 10) restano coperti anche qui' },
  { key: 'camarilla-left', id: 'camarilla', who: 'Ottavio', over: { name: 'left' }, title: 'Ankh sotto lo stemma (domanda 14, «lasciamo così»)', note: 'Camarilla con il nome a sinistra: l’ankh è un disegno pieno nell’angolo, lo stemma ne copre la maggior parte; stessa grandezza ovunque, come deciso' },
];
const VIS_FILE = new URL('./visible-balance.json', import.meta.url);
const pct = (n) => `${Math.round(n * 100)}%`;

function slotSize(cq, col) {
  const slotW = col - 0.4 * cq;
  const W = slotW - 0.6 * cq;
  const h = ((W - 1.1 * cq) * 9) / 16;
  return { w: slotW, h: Math.round(h + 6 * cq + 0.6 * cq) };
}

/** A window on one corner of the frame drawn at 2×. */
function zoom(draw, look, who, corner, sc) {
  const cq = CQ * 2;
  const s = slotSize(cq, sc.col * 2);
  const ww = sc.compact ? 236 : 316;
  const wh = 300;
  const place = corner === 'bl' ? 'bottom:20px' : 'top:20px';
  return `<div class="zoom" style="width:${ww}px;height:${wh}px"><div class="zin" style="width:${sc.col * 2}px;left:20px;${place};height:${s.h}px">${draw(look, who, { x: 0, y: 0, w: s.w, h: s.h }, cq, { compact: sc.compact })}</div><span class="zl">${corner === 'tl' ? 'alto a sinistra' : 'basso a sinistra'} · 2×</span></div>`;
}

export function balancePage({ obsPage, write }) {
  const vis = existsSync(VIS_FILE) ? JSON.parse(readFileSync(VIS_FILE, 'utf8')) : {};
  const rows = BALANCE_ROWS.map((r) => {
    const t = theme(r.id);
    const look = lookOf(r.id, r.over);
    const who = person(r.who);
    const cells = SCENES.flatMap((sc) => {
      const s = slotSize(CQ, sc.col);
      const v = vis[`${r.id}|${sc.key}`];
      const v3note = v
        ? `quattro angoli su quattro; si vede ${pct(v.tl.visible)} dell’ornamento sotto ${v.tl.piece === 'medal' ? 'il medaglione' : 'lo stemma'} e ${pct(v.bl.visible)} di quello sotto il ritratto`
        : 'quattro angoli su quattro';
      return [
        { title: `v2 · ${sc.label}`, note: 'i due angoli di sinistra senza ornamento: la cornice pende a destra', draw: frameV2 },
        { title: `v4 · ${sc.label}`, note: v3note, draw: frame, now: true },
      ].map((c) => `<figure class="cell${c.now ? ' now' : ''}"><figcaption><b>${c.title}</b> <span class="quiet">${c.note}</span></figcaption>
<div class="canvas" style="width:${sc.col + 2 * PAD}px;height:${s.h + 2 * PAD}px">${c.draw(look, who, { x: PAD + 0.2 * CQ, y: PAD, w: s.w, h: s.h }, CQ, { compact: sc.compact })}</div>
<div class="zooms">${zoom(c.draw, look, who, 'tl', sc)}${zoom(c.draw, look, who, 'bl', sc)}</div></figure>`);
    }).join('');
    return `<section class="group" id="eq-${r.id}"><div class="group-head"><h2><span class="code">${t.code}</span> ${t.it}</h2><p>${r.why}</p></div><div class="cells">${cells}</div></section>`;
  }).join('');
  const sc0 = SCENES[0];
  const s0 = slotSize(CQ, sc0.col);
  const hidden = HIDDEN_ROWS.map((r) => {
    const look = lookOf(r.id, r.over);
    const who = person(r.who);
    const v = vis[`${r.key}|1080`];
    const m = v ? ` · si vede ${['tl', 'bl'].filter((q) => v[q] && v[q].piece).map((q) => `${pct(v[q].visible)} ${q === 'tl' ? 'in alto' : 'in basso'}`).join(', ')}` : '';
    const draw = (l, w, sl, c, o) => frame(l, w, sl, c, { ...o, ...(r.opts || {}) });
    return `<figure class="cell"><figcaption><b>${r.title}</b> <span class="quiet">${r.note}${m}</span></figcaption>
<div class="canvas" style="width:${sc0.col + 2 * PAD}px;height:${s0.h + 2 * PAD}px">${draw(look, who, { x: PAD + 0.2 * CQ, y: PAD, w: s0.w, h: s0.h }, CQ, { compact: false })}</div>
<div class="zooms">${zoom(draw, look, who, 'tl', sc0)}${zoom(draw, look, who, 'bl', sc0)}</div></figure>`;
  }).join('');
  const hiddenSection = `<section class="group" id="eq-nascosti"><div class="group-head"><h2>Senza fascia, e l’ankh sotto lo stemma (domande 13 e 14, decise)</h2><p>Nessun tema pronto, solo combinazioni scelte in Personalizza. 1080p, Griglia a 6.</p></div><div class="cells" style="grid-template-columns:repeat(3,${sc0.col + 2 * PAD + 22}px)">${hidden}</div></section>`;
  const intro = `<p class="quiet">v4 (come v3 per gli angoli), la decisione del product owner: <b>«Ogni angolo con il suo ornamento: ogni angolo della cornice ha il suo ornamento, anche quello con l’avatar o il simbolo. l’ornamento passa in un layer inferiore all’avatar e simbolo, che dove si intersecano lo sovrappongono. I margini restano equilibrati»</b>. Ogni angolo disegna lo stesso ornamento, della stessa grandezza e nello stesso punto (specchiato come gli altri); ritratto, medaglione e stemma stanno sopra e lo coprono dove si toccano. Il resto è come v2: G = 0,5 cqw dalla linea interna su entrambi i lati, targhetta e tracciati G dopo il pezzo e mai sopra un ornamento.</p>
<p class="quiet">Per ogni tema: v2 e v4 a 1080p (Griglia a 6, colonne da 640 px) e su uno slot compatto della Griglia (colonne da 480 px); sotto ogni cornice i due angoli di sinistra a 2×. Le percentuali sono misurate da <code>tools/measure.mjs --balance</code>: quanta parte del disegno dell’ornamento resta visibile.</p>`;
  const colW = (sc) => sc.col + 2 * PAD + 22;
  write('equilibrio.html', obsPage('Equilibrio v4: ogni angolo con il suo ornamento (v2 e v4)', intro, rows + hiddenSection, {
    width: SCENES.reduce((a, sc) => a + 2 * colW(sc), 0) + 3 * 16 + 96,
    extraCss: `.cells{display:grid;grid-template-columns:${SCENES.map((sc) => `${colW(sc)}px ${colW(sc)}px`).join(' ')};gap:18px 16px;align-items:start}
.cell{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 10px 12px}
.cell.now{border-color:#7a6a3a}
.cell figcaption{margin:0 0 8px;font-size:14px;min-height:64px}
.zooms{display:flex;gap:10px;margin-top:10px}
.zoom{position:relative;overflow:hidden;border-radius:6px;background:linear-gradient(160deg,#2a2430,#141016 70%);border:1px solid var(--line)}
.zin{position:absolute}
.zin>.ob{left:0}
.zl{position:absolute;right:6px;bottom:4px;font-size:12px;color:var(--quiet);background:#0009;padding:0 6px;border-radius:4px}
.group-head h2 .code{font-size:18px;vertical-align:2px;margin-right:6px}`,
  }));
}
