// box.html (v4, decision 8): the roll box, an Ex Libris Document card and the music box in the
// theme on the table, with its texture and a smaller ornament (never the name font), as
// frames.js dressBox would draw them. 1080p (1 cqw = 19.2 px) unless said.
import { rectPath, theme, lookOf, accentColors, texture, ORN, ORN_SIZES, ornamentOf } from './lib.mjs';

const r2 = (n) => Math.round(n * 100) / 100;
let uid = 0;

/** The box rule, in cqw: what tools/measure.mjs --box checks. */
export const BOX = {
  /** The textured edge strip, inside the outer edge, where no text goes. */
  edge: 0.45,
  /** The texture inside the strip, under the content: a faint field. */
  field: 0.25,
  /** Ornament unit on a box: this × the frame's unit for the same ornamentSize (0.6-1.5 cqw). */
  scale: 0.5,
  /** ... and never more than this share of the box's height (a drawing is about 1.5 units tall). */
  maxH: 0.2,
  /** ... and never more than this (cqw): sizes 3-5 draw alike on a box, 1-2 smaller. */
  max: 0.5,
  /** With an ornament, a Document's text starts this far from the top edge (today 0.8 cqw). */
  docTop: 1.0,
  /** Below this unit the ornament is not drawn: it would be noise. */
  min: 0.28,
  /** The ornament's corner point from the box's corner (plus 0.3 × a round corner, 0.35 × a cut). */
  inset: 0.2,
};

/**
 * v4: where a bar along an edge starts and ends (cqw → px): past the corner and past the corner's
 * ornament. The roll's tone bar and the music strip's progress bar use the same ends.
 */
export function barEnd(R, s, cq) {
  return Math.max(R, 0.35 * cq, s ? BOX.inset * cq + 1.6 * s : 0);
}

/** The box's corner radius in px, as boxChrome draws it. */
const boxR = (look, cq) => look.radius * (look.corners === 'chamfer' ? 0.1 : 0.07) * cq;

/** The ornament unit on a box H px tall (cq px per cqw), or 0 when it is not drawn. */
export function boxUnit(look, H, cq) {
  const s = Math.min(BOX.scale * ORN_SIZES[(look.ornamentSize || 3) - 1] * cq, BOX.maxH * H, BOX.max * cq);
  return s < BOX.min * cq ? 0 : s;
}

/**
 * The box's chrome: an SVG behind the content, `W` × `H` px. Today's dressBox (corners, band,
 * lines, glow, tone bar) plus, new: the texture (full in the edge strip, faint under the
 * content) and the look's ornament on the four corners, smaller.
 */
export function boxChrome(look, who, W, H, cq, { tone = null } = {}) {
  const t = theme(look.theme);
  const id = `bx${(uid += 1)}`;
  const colors = boxColors(look, who);
  const A = `url(#${id}a)`;
  const line = Math.max(1, look.line * 0.05 * cq);
  const R = boxR(look, cq);
  const stops = colors.length > 1 ? colors : [colors[0], colors[0]];
  const [b1, b2] = t.light ? ['#1d1712', '#0d0a07'] : t.band2;
  const shape = rectPath(0, 0, W, H, R, look.corners);
  const E = BOX.edge * cq;
  const inner = rectPath(E, E, W - 2 * E, H - 2 * E, Math.max(0, R - E), look.corners);
  let defs = `<linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${r2(W)}" y2="${r2(H)}">${stops.map((c, i) => `<stop offset="${r2(i / (stops.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  defs += `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></linearGradient>`;
  defs += `<clipPath id="${id}k"><path d="${shape}"/></clipPath>`;
  let out = `<path d="${shape}" fill="url(#${id}b)" opacity="${look.band === 'solid' ? 0.92 : look.band === 'glass' ? 0.6 : 0.5}"/>`;
  // The texture, on a box too: the same tile and scale as on the frames (Pergamena's paper is
  // drawn as old vellum here: the box stays dark so the dice and the text stay readable).
  if (look.texture !== 'none') {
    const tex = texture(look.texture, id, cq, colors, false, W, H, shape, false, E / 2);
    defs += tex.defs;
    const strip = `${shape}${inner}`;
    out += `<g clip-path="url(#${id}k)"><g opacity="${BOX.field}">${tex.over}</g><g><clipPath id="${id}s"><path d="${strip}" clip-rule="evenodd"/></clipPath></g><g clip-path="url(#${id}s)">${tex.over}</g></g>`;
    if (look.texture === 'leather') {
      const k = 0.22 * cq;
      out += `<path d="${rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, R - k), look.corners)}" fill="none" stroke="rgba(236,224,200,.42)" stroke-width="${r2(0.05 * cq)}" stroke-dasharray="${r2(0.28 * cq)} ${r2(0.2 * cq)}"/>`;
    }
  }
  const glow = look.glow > 0 ? ` style="filter:drop-shadow(0 0 ${r2(look.glow * 0.12 * cq)}px ${colors[0]})"` : '';
  let lines = `<path d="${rectPath(line / 2, line / 2, W - line, H - line, Math.max(0, R - line / 2), look.corners)}" fill="none" stroke="${A}" stroke-width="${r2(line)}"/>`;
  // The strip's inner edge: the new themes' thin inner line, as on their frames.
  if (look.texture !== 'none') lines += `<path d="${inner}" fill="none" stroke="${A}" stroke-width="${r2(line * 0.4)}" opacity=".5"/>`;
  // The ornament: the look's own, on the four corners, under the content (the cover and the
  // Document's picture lie over it, as the portrait does on a frame).
  const { kind } = ornamentOf(look);
  const s = kind && kind !== 'none' && ORN[kind] ? boxUnit(look, H, cq) : 0;
  let orn = '';
  if (s) {
    const c = BOX.inset * cq + (look.corners === 'chamfer' ? R * 0.35 : look.corners === 'square' ? 0 : R * 0.3);
    const body = ORN[kind](s, A, r2(Math.max(0.8, line * 0.6)), colors);
    orn = [
      [c, c, 1, 1, 'tl'],
      [W - c, c, -1, 1, 'tr'],
      [c, H - c, 1, -1, 'bl'],
      [W - c, H - c, -1, -1, 'br'],
    ]
      .map(([x, y, sx, sy, q]) => `<g data-m="orn-${q}" transform="translate(${r2(x)} ${r2(y)}) scale(${sx} ${sy})">${body}</g>`)
      .join('');
  }
  let bar = '';
  if (tone) {
    // The roll's outcome bar inside the left edge, as today; it starts and ends past the left
    // ornaments, so it never runs over them.
    const x = line + 0.22 * cq;
    const y0 = barEnd(R, s, cq);
    bar = `<path d="M${r2(x)} ${r2(y0)}V${r2(H - y0)}" stroke="${tone}" stroke-width="${r2(0.3 * cq)}" stroke-linecap="round"/>`;
  }
  return `<svg class="bx-chrome" width="${r2(W)}" height="${r2(H)}" viewBox="0 0 ${r2(W)} ${r2(H)}" aria-hidden="true" data-unit="${r2(s / cq)}"><defs>${defs}</defs>${out}<g${glow}>${lines}${orn}</g>${bar}</svg>`;
}

/**
 * The accent on a box. Pergamena's ink is made for its light paper: on the dark box (old vellum)
 * the lines, ornaments, kicker and bar take the paper's two tones instead, so they stay visible.
 */
function boxColors(look, who) {
  const t = theme(look.theme);
  return t.light && look.colorFrom === 'custom' ? [...t.band2] : accentColors(look, who);
}

/** The box's opening tag: its class, its unit (1 cqw) and the accent for the kicker and bar. */
function open(cls, look, who, W, H, cq) {
  return `<div class="bx ${cls}${look.texture !== 'none' ? ' tex' : ''}" style="width:${r2(W)}px;height:${r2(H)}px;--u:${cq}px;--a1:${boxColors(look, who)[0]}">`;
}

const DIE = (n, kind = '') => `<span class="die ${kind}"><svg class="art" viewBox="0 0 24 24"><path d="M12 1.5l9.5 5.5v10L12 22.5 2.5 17V7z"/></svg><b>${n}</b></span>`;

/** The roll box: what was rolled, the dice, the result (overlay.css .roll). */
export function rollBox(look, who, cq, { w = 30, h = 6.4 } = {}) {
  const W = w * cq;
  const H = h * cq;
  const tone = '#3fae4a';
  return `${open('roll', look, who, W, H, cq)}${boxChrome(look, who, W, H, cq, { tone })}<div class="rhead"><span class="what">Bruno · Forza + Rissa</span><span class="diff">Difficoltà 3</span></div><div class="sides"><div class="side"><span class="who">Bruno</span><span class="dice">${DIE(9, 'ten')}${DIE(7)}${DIE(6)}${DIE(3)}${DIE(10, 'hunger ten')}${DIE(2, 'hunger')}</span><span class="succ">4</span></div></div><div class="outcome">Successo</div></div>`;
}

/** A Document from Ex Libris in the roll box (overlay.css .roll.doc). */
export function docCard(look, who, cq, { w = 30, h = 12, lines = 3 } = {}) {
  const W = w * cq;
  const H = h * cq;
  // The picture stops at the edge strip, so the right-hand corners keep their ornament and the
  // texture shows all round; the badge keeps clear of the top-right ornament.
  const E = BOX.edge * cq;
  const s = boxUnit(look, H, cq);
  const { kind, reach } = ornamentOf(look, { countOwn: true });
  const badgeR = Math.max(0.9 * cq, s && reach ? BOX.inset * cq + reach * s + 0.3 * cq : 0);
  return `${open('doc', look, who, W, H, cq)}${boxChrome(look, who, W, H, cq)}<span class="doc-img" aria-hidden="true" style="inset:${r2(E)}px ${r2(E)}px ${r2(E)}px auto"></span><span class="doc-badge" data-orn="${kind || 'none'}" style="right:${r2(badgeR)}px">Pubblico</span><div class="doc-body"${s ? ` style="padding-top:${r2(BOX.docTop * cq)}px;padding-bottom:${r2(BOX.docTop * cq)}px"` : ''}><div class="doc-name">Lettera del Principe</div><div class="doc-sub">Ritrovata nell’Elysium, 3 notti fa</div><div class="doc-tags"><span>Camarilla</span><span>Ventrue</span></div><div class="doc-desc" style="--lines:${lines}">Sigillata con cera nera. Chi l’ha aperta sa che il Principe non è più in città, e che qualcuno parla al suo posto.</div></div></div>`;
}

/** The music box (overlay.css .np), full or as a strip. */
export function musicBox(look, who, cq, { strip = false, w = 30 } = {}) {
  const W = w * cq;
  // Full: as tall as its text column (kicker, title, artist, bar: about 5.2 cqw) plus padding.
  const H = (strip ? 3.1 : 6.4) * cq;
  const s = boxUnit(look, H, cq);
  const { reach } = ornamentOf(look, { countOwn: true });
  const dressed = s || look.texture !== 'none';
  let barStyle = '';
  if (strip && dressed) {
    // v4: on a dressed strip the progress bar leaves the outer edge: it runs just inside the
    // strip's inner line, from the text's start (so the cover never hides it) to the same end as
    // the roll's tone bar, past the bottom-right ornament.
    const end = barEnd(boxR(look, cq), s, cq);
    const textStart = (0.5 + 2.4 + 0.7) * cq; // padding, cover, gap (.bx.np.strip)
    barStyle = ` style="left:${r2(Math.max(end, textStart))}px;right:${r2(end)}px;bottom:${r2(BOX.edge * cq)}px;border-radius:9px"`;
  } else if (!strip && s && reach) {
    // v4: the full box's track stops before the bottom-right ornament.
    const clearR = BOX.inset * cq + reach * s + 0.3 * cq;
    barStyle = ` style="margin-right:${r2(Math.max(0, clearR - 1.3 * cq))}px"`;
  }
  return `${open(strip ? 'np strip' : 'np', look, who, W, H, cq)}${boxChrome(look, who, W, H, cq)}<span class="np-cover" aria-hidden="true"></span><div class="np-text">${strip ? '' : '<div class="np-kicker">Ora in riproduzione</div>'}<div class="np-title">Lacrimosa</div><div class="np-artist">Wojciech Kilar</div><div class="np-bar"${barStyle}><i style="width:38%"></i></div></div></div>`;
}

/** CSS for the boxes: the content as overlay.css draws it today, sizes in --cq. */
export const BOX_CSS = `
.bx{position:relative;color:#ece6dc;font-family:'Barlow Condensed','Arial Narrow',sans-serif;isolation:isolate;flex:none}
.bx>.bx-chrome{position:absolute;left:0;top:0;z-index:-1;overflow:visible}
.bx.roll{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'head head' 'sides outcome';align-items:center;column-gap:calc(1.2 * var(--u));row-gap:calc(.3 * var(--u));padding:calc(.6 * var(--u)) calc(1.3 * var(--u)) calc(.7 * var(--u));box-sizing:border-box;align-content:center}
.rhead{grid-area:head;display:flex;align-items:baseline;gap:calc(.8 * var(--u));min-width:0}
.rhead .what{font-family:'IM Fell English SC',Georgia,serif;font-size:calc(1.2 * var(--u));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.rhead .diff{font-size:calc(.75 * var(--u));letter-spacing:.14em;text-transform:uppercase;color:#b3abbb;white-space:nowrap}
.sides{grid-area:sides;display:grid;min-width:0}
.side{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:calc(.7 * var(--u))}
.side .who{font-size:calc(.85 * var(--u));letter-spacing:.12em;text-transform:uppercase;color:#b3abbb}
.side .succ{font-weight:600;font-size:calc(1.9 * var(--u));line-height:1}
.dice{display:flex;gap:calc(.2 * var(--u))}
.die{position:relative;display:inline-block;width:calc(2 * var(--u));height:calc(2 * var(--u));color:#2e9a40}
.die .art{position:absolute;inset:0;width:100%;height:100%;fill:currentColor}
.die>b{position:absolute;right:-6%;bottom:-4%;font:700 calc(.95 * var(--u))/1 'Barlow Condensed',sans-serif;color:#fff;text-shadow:0 0 2px #1e1f22,0 0 2px #1e1f22}
.die.ten{color:#3df065}.die.hunger{color:#b71c1c}
.outcome{grid-area:outcome;justify-self:end;font-family:'IM Fell English SC',Georgia,serif;font-size:calc(1.5 * var(--u));color:#3fae4a;white-space:nowrap}
.bx.doc{overflow:hidden}
.bx.doc .doc-img{position:absolute;top:0;right:0;bottom:0;width:52%;background:radial-gradient(ellipse at 60% 40%,#6a5a48,#211a14 70%);-webkit-mask-image:linear-gradient(to right,transparent 0%,#000 55%);mask-image:linear-gradient(to right,transparent 0%,#000 55%)}
.doc-badge{position:absolute;top:calc(.7 * var(--u));right:calc(.9 * var(--u));z-index:1;padding:calc(.1 * var(--u)) calc(.7 * var(--u));border-radius:calc(.3 * var(--u));background:rgba(16,12,18,.72);font-size:calc(.85 * var(--u));font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.doc-body{position:relative;z-index:1;box-sizing:border-box;width:58%;height:100%;padding:calc(.8 * var(--u)) calc(.6 * var(--u)) calc(.7 * var(--u)) calc(1.4 * var(--u));display:flex;flex-direction:column;gap:calc(.3 * var(--u));overflow:hidden}
.doc-name{font-family:'IM Fell English SC',Georgia,serif;font-size:calc(1.5 * var(--u));line-height:1.1}
.doc-sub{font-size:calc(.95 * var(--u));line-height:1.1;color:#b3abbb}
.doc-tags{display:flex;gap:calc(.6 * var(--u));font-size:calc(.95 * var(--u));font-weight:500;color:#e0383f}
.doc-desc{font-size:calc(1.15 * var(--u));line-height:1.3;color:#b9b0c6;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--lines,3);overflow:hidden}
.bx.np{display:flex;align-items:center;gap:calc(.9 * var(--u));padding:calc(.6 * var(--u)) calc(1.3 * var(--u)) calc(.6 * var(--u)) calc(.6 * var(--u));box-sizing:border-box}
.np-cover{flex:none;width:calc(4.6 * var(--u));height:calc(4.6 * var(--u));border-radius:calc(.35 * var(--u));background:linear-gradient(135deg,#5e1216,#1a0d10 60%,#c9a45c);position:relative;z-index:1}
.np-text{min-width:0;flex:1}
.np-kicker{margin-bottom:calc(.2 * var(--u));font:500 calc(.8 * var(--u)) 'IM Fell English SC',Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:var(--a1,#c9a45c)}
.np-title{font:600 calc(1.5 * var(--u))/1.15 'Barlow Condensed',sans-serif}
.np-artist{margin-top:calc(.15 * var(--u));font:500 calc(1.15 * var(--u))/1.2 'Barlow Condensed',sans-serif;color:#b3abbb}
.np-bar{margin-top:calc(.45 * var(--u));height:calc(.28 * var(--u));border-radius:9px;background:rgb(255 255 255 / 13%);overflow:hidden}
.np-bar i{display:block;height:100%;background:var(--a1,#c9a45c)}
.bx.np.strip{padding:calc(.35 * var(--u)) calc(1.2 * var(--u)) calc(.35 * var(--u)) calc(.5 * var(--u));gap:calc(.7 * var(--u))}
.bx.np.strip .np-cover{width:calc(2.4 * var(--u));height:calc(2.4 * var(--u))}
.bx.np.strip .np-text{display:flex;align-items:baseline;gap:calc(.6 * var(--u))}
.bx.np.strip .np-title{font-size:calc(1.2 * var(--u))}
.bx.np.strip .np-artist{margin:0;font-size:calc(1.05 * var(--u))}
.bx.np.strip .np-bar{position:absolute;left:0;right:0;bottom:0;margin:0;height:calc(.2 * var(--u))}
.bx.tex .rhead,.bx.tex .side,.bx.tex .outcome,.bx.tex .np-text,.bx.tex .doc-body{text-shadow:0 0 .25em #000,0 0 .6em #000}
`;

/** The four themes of the page: different textures and ornaments. */
export const BOX_THEMES = [
  ['gotico', 'pietra, archi'],
  ['bestiale', 'cuoio, artigli'],
  ['barocco', 'damasco, acanto (ornamenti 4)'],
  ['pergamena', 'pergamena (vellum scuro), svolazzi'],
];

export function boxPages({ obsPage, write }) {
  const cq = 19.2;
  const who = { hue: '#c9a45c', sect: 'camarilla' };
  const rows = BOX_THEMES.map(([id, what]) => {
    const t = theme(id);
    const look = lookOf(id);
    return `<section class="group" id="bx-${id}"><div class="group-head"><h2><span class="code">${t.code}</span> ${t.it}</h2><p>${what}</p></div>
<div class="boxrow canvas">
<figure><figcaption>Riquadro del tiro · 30 × 6,4 cqw</figcaption>${(rollBox(look, who, cq))}</figure>
<figure><figcaption>Documento di Ex Libris · 30 × 12 cqw</figcaption>${(docCard(look, who, cq))}</figure>
<figure><figcaption>Musica · 30 × 6,4 cqw, e «striscia» 3,1 cqw</figcaption>${(musicBox(look, who, cq))}<div style="height:14px"></div>${(musicBox(look, who, cq, { strip: true }))}</figure>
</div></section>`;
  }).join('');
  // How the ornament scales: one look, boxes of every height, ornament size 1, 3, 5; the frame's
  // own corner for comparison.
  const scaleRows = ['barocco', 'gotico'].map((id) => {
    const cells = [1, 2, 3, 5].map((n) => {
      const look = lookOf(id, { ornamentSize: n });
      const sz = (h) => {
        const u = boxUnit(look, h * cq, cq) / cq;
        return u ? `unità ${u.toFixed(2).replace('.', ',')} cqw` : 'non disegnato (troppo piccolo)';
      };
      return `<figure class="scalecell"><figcaption><b>Grandezza ornamenti ${n}</b> <span class="quiet">cornice: unità ${(ORN_SIZES[n - 1]).toFixed(2).replace('.', ',')} cqw · striscia ${sz(3.1)} · musica ${sz(6.4)} · tiro ${sz(6.4)} · documento ${sz(12)}</span></figcaption>
${(musicBox(look, who, cq, { strip: true, w: 22 }))}<div style="height:10px"></div>${(musicBox(look, who, cq, { w: 22 }))}<div style="height:10px"></div>${(docCard(look, who, cq, { w: 22, h: 12, lines: 2 }))}</figure>`;
    }).join('');
    return `<section class="group" id="bx-scala-${id}"><div class="group-head"><h2>Come scala l’ornamento · ${theme(id).it}</h2><p>Unità = ${String(BOX.scale).replace('.', ',')} × quella della cornice, al massimo ${Math.round(BOX.maxH * 100)}% dell’altezza del riquadro e ${String(BOX.max).replace('.', ',')} cqw (così dalla grandezza 3 in su è uguale: più grande toccherebbe il titolo del Documento); sotto ${String(BOX.min).replace('.', ',')} cqw non si disegna. Con un ornamento il testo del Documento sta a ${String(BOX.docTop).replace('.', ',')} cqw dal bordo in alto e in basso (oggi 0,8 e 0,7), la descrizione si chiude coi puntini sulle righe che ci stanno e l’etichetta «Pubblico» si sposta oltre l’ornamento in alto a destra.</p></div><div class="boxrow canvas">${cells}</div></section>`;
  }).join('');
  const intro = `<p class="quiet">v4, decisione 8: il riquadro del tiro, la scheda Documento di Ex Libris e il riquadro della musica prendono la <b>trama</b> del tema e un <b>ornamento più piccolo</b> agli angoli, non il font del nome. Come oggi prendono angoli, fascia, linee e alone. La trama è piena nella striscia del bordo (${String(BOX.edge).replace('.', ',')} cqw, dove non c’è testo) e leggera (${Math.round(BOX.field * 100)}%) sotto il contenuto; l’ornamento sta sotto la copertina e l’immagine del Documento, come sotto il ritratto, e mai sotto un testo (<code>tools/measure.mjs --box</code>). 1080p, 1 cqw = 19,2 px.</p>`;
  write('box.html', obsPage('Riquadri nel tema: tiro, Documento, musica', intro, rows + scaleRows, {
    width: 2040,
    extraCss: `${BOX_CSS}
.boxrow{display:flex;gap:28px;align-items:flex-start;padding:24px;flex-wrap:wrap}
.boxrow figure{margin:0}
.boxrow figcaption{font-size:13px;color:var(--quiet);margin-bottom:8px;max-width:600px}
.scalecell figcaption{max-width:430px;min-height:58px}
.group-head h2 .code{font-size:18px;vertical-align:2px;margin-right:6px}`,
  }));
}
