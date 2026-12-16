// Design-only renderer for the #126 mockups: draws OBS frames as static HTML + inline SVG.
// The plate, rail, portrait and band copy overlay/static/overlay.css and frames.js as they are
// today (checked against the real code); only the ornament paths (ORN) and texture tiles are
// new and meant to be ported. It is a reference for shapes and proportions, not production code.

const r2 = (n) => Math.round(n * 100) / 100;

/* ---------- shapes (as frames.js) ---------- */
export function rectPath(x, y, w, h, r, kind) {
  const R = Math.max(0, Math.min(r, w / 2, h / 2));
  const [X, Y, W, H] = [x, y, w, h].map(r2);
  const k = r2(R);
  if (!k || kind === 'square') return `M${X} ${Y}H${r2(X + W)}V${r2(Y + H)}H${X}Z`;
  if (kind === 'chamfer') {
    return (
      `M${r2(X + k)} ${Y}H${r2(X + W - k)}L${r2(X + W)} ${r2(Y + k)}V${r2(Y + H - k)}` +
      `L${r2(X + W - k)} ${r2(Y + H)}H${r2(X + k)}L${X} ${r2(Y + H - k)}V${r2(Y + k)}Z`
    );
  }
  const sweep = kind === 'notch' ? 0 : 1;
  return (
    `M${r2(X + k)} ${Y}H${r2(X + W - k)}A${k} ${k} 0 0 ${sweep} ${r2(X + W)} ${r2(Y + k)}` +
    `V${r2(Y + H - k)}A${k} ${k} 0 0 ${sweep} ${r2(X + W - k)} ${r2(Y + H)}` +
    `H${r2(X + k)}A${k} ${k} 0 0 ${sweep} ${X} ${r2(Y + H - k)}` +
    `V${r2(Y + k)}A${k} ${k} 0 0 ${sweep} ${r2(X + k)} ${Y}Z`
  );
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) =>
    Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))
      .toString(16)
      .padStart(2, '0');
  return `#${mix(n >> 16)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
}
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/* ---------- data ---------- */
export const CLANS = {
  banuhaqim: ['Banu Haqim', '#2f8f83'],
  brujah: ['Brujah', '#c0262d'],
  gangrel: ['Gangrel', '#b0702a'],
  giovanni: ['Giovanni', '#7f8c8d'],
  lasombra: ['Lasombra', '#5a4f8a'],
  malkavian: ['Malkavian', '#6f9c3d'],
  ministry: ['Ministry', '#c99a2e'],
  nosferatu: ['Nosferatu', '#6b7b5a'],
  ravnos: ['Ravnos', '#b4532a'],
  toreador: ['Toreador', '#b3446c'],
  tremere: ['Tremere', '#7d4ab0'],
  tzimisce: ['Tzimisce', '#6d3b5e'],
  ventrue: ['Ventrue', '#3d63b0'],
  caitiff: ['Caitiff', '#8a8580'],
};
const SECT_HUES = { camarilla: '#8f7bd6', anarch: '#d0402a', sabbat: '#9a1b2a' };
const GOLD = '#c9a45c';

/** The fixed list of name fonts: the seven the OBS scene already loads. */
export const FONTS = {
  fell: ["'IM Fell English SC', Georgia, serif", 'IM Fell English SC', 0.6],
  cinzel: ["'Cinzel', Georgia, serif", 'Cinzel', 0.74],
  cormorant: ["'Cormorant SC', Georgia, serif", 'Cormorant SC', 0.6],
  playfair: ["'Playfair Display SC', Georgia, serif", 'Playfair Display SC', 0.7],
  pirata: ["'Pirata One', Georgia, serif", 'Pirata One', 0.5],
  barlow: ["'Barlow Condensed', 'Arial Narrow', sans-serif", 'Barlow Condensed', 0.47],
  oswald: ["'Oswald', 'Arial Narrow', sans-serif", 'Oswald', 0.55],
};
export const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;500;600&family=IM+Fell+English+SC&family=Cinzel:wght@500&family=Cormorant+SC:wght@500&family=Playfair+Display+SC&family=Pirata+One&family=Oswald:wght@500&display=swap';
export const NAME_SIZES = [0.8, 0.9, 1, 1.12, 1.25];
export const ORN_SIZES = [0.6, 0.8, 1, 1.25, 1.5];

const base = {
  corners: 'round', radius: 4, band: 'solid', name: 'left', symbol: 'plate',
  symbolColor: 'clan', portrait: 'round', portraitSize: 3, colorFrom: 'clan',
  colors: ['#c0262d'], accent: 'solid', line: 2, glow: 0, motion: 'none', speed: 3,
  reactions: true,
  // New fields (#126): defaults that draw today's look.
  nameFont: 'fell', nameSize: 3, plate: 'clan', longName: 'cut',
  ornament: 'theme', ornamentSize: 3, texture: 'none',
};
export const BASE = base;

/** Every ready theme: today's six (unchanged) and the twelve proposed. */
export const THEMES = [
  // Attuali (today, unchanged; the new fields keep their defaults)
  { id: 'passe', code: 'T1', group: 'attuali', it: 'Passe-partout', en: 'Passe-partout', dit: 'La cornice di sempre', den: 'The usual frame', band2: ['#100c12', '#100c12'], look: {} },
  { id: 'elysium', code: 'T2', group: 'attuali', it: 'Elysium', en: 'Elysium', dit: 'Filo d’oro, angoli a ricciolo, medaglione', den: 'Gold thread, curled corners, medallion', band2: ['#1e1522', '#0e0a10'], look: { corners: 'notch', radius: 5, name: 'center', symbol: 'medal', symbolColor: 'gold', colorFrom: 'custom', colors: ['#f3dc9c', '#9a7432', '#f3dc9c'], accent: 'gradient' } },
  { id: 'reliq', code: 'T3', group: 'attuali', it: 'Reliquiario', en: 'Reliquary', dit: 'Ferro, angoli smussati, stemma e borchie', den: 'Iron, cut corners, shield and studs', band2: ['#24202a', '#0b0a0d'], look: { corners: 'chamfer', radius: 6, name: 'center', symbol: 'shield', portrait: 'octagon', colorFrom: 'custom', colors: ['#b8c0c8', '#5a626c'], accent: 'gradient', line: 3 } },
  { id: 'filo', code: 'T4', group: 'attuali', it: 'Filo', en: 'Thread', dit: 'Solo una linea, webcam più grande', den: 'Just a line, bigger webcam', band2: ['#100c12', '#100c12'], look: { radius: 6, band: 'none', name: 'tag', portraitSize: 2, accent: 'gradient', line: 3, glow: 1 } },
  { id: 'neon', code: 'T5', group: 'attuali', it: 'Neon', en: 'Neon', dit: 'Tubo luminoso, vetro scuro', den: 'Glowing tube, dark glass', band2: ['#0c0a16', '#06050c'], look: { radius: 7, band: 'glass', symbolColor: 'accent', portrait: 'rounded', colorFrom: 'custom', colors: ['#22e4ff', '#c44cff'], accent: 'gradient', line: 3, glow: 3 } },
  { id: 'vitae', code: 'T6', group: 'attuali', it: 'Vitae', en: 'Vitae', dit: 'Rosso sangue, gocce, simbolo in una goccia', den: 'Blood red, drops, symbol in a drop', band2: ['#3a0a10', '#14040a'], look: { radius: 6, symbol: 'drop', colorFrom: 'custom', colors: ['#b3121c', '#5e0810'], line: 3, glow: 1 } },

  // Clan: style families, each for several clans. Shape choices (corners, name, symbol,
  // portrait, band) differ in at least two from every other theme they could be mistaken for.
  { id: 'gotico', code: 'C1', group: 'clan', it: 'Gotico', en: 'Gothic', clans: 'Lasombra, Tzimisce, Tremere, Giovanni', dit: 'Pietra scura, archi a sesto acuto, luce di luna, angoli rientranti, ritratto ottagonale', den: 'Dark stone, pointed arches, moonlight, notched corners, octagon portrait', band2: ['#15141e', '#07070b'], look: { corners: 'notch', radius: 5, name: 'center', symbol: 'plate', symbolColor: 'white', portrait: 'octagon', colorFrom: 'custom', colors: ['#cdd6f2', '#4a3f7a'], accent: 'gradient', line: 2, nameFont: 'pirata', nameSize: 4, longName: 'fit', texture: 'stone' } },
  { id: 'corte', code: 'C2', group: 'clan', it: 'Corte', en: 'Court', clans: 'Ventrue, Toreador, Ministry', dit: 'Blu notte liscio, alloro d’oro, angoli tondi, medaglione, ritratto smussato', den: 'Smooth midnight blue, gold laurel, round corners, medallion, rounded portrait', band2: ['#121a30', '#070a15'], look: { corners: 'round', radius: 6, name: 'center', symbol: 'medal', symbolColor: 'gold', portrait: 'rounded', colorFrom: 'custom', colors: ['#f0d896', '#a8803a'], accent: 'gradient', line: 2, nameFont: 'playfair', longName: 'fit' } },
  { id: 'bestiale', code: 'C3', group: 'clan', it: 'Bestiale', en: 'Feral', clans: 'Gangrel, Nosferatu, Ravnos, Brujah', dit: 'Cuoio, artigli, colore del clan, nome come etichetta sulla linea', den: 'Leather, claw marks, the clan’s colour, the name as a tag on the line', band2: ['#241a12', '#0e0a07'], look: { corners: 'chamfer', radius: 3, name: 'tag', symbolColor: 'accent', portrait: 'rounded', colorFrom: 'clan', accent: 'gradient', line: 3, nameFont: 'oswald', nameSize: 3, longName: 'fit', texture: 'leather' } },
  { id: 'occulto', code: 'C4', group: 'clan', it: 'Occulto', en: 'Occult', clans: 'Tremere, Giovanni, Banu Haqim, Malkavian, Salubri', dit: 'Vetro viola e verde acqua, sigilli, alone che respira', den: 'Violet and teal glass, sigils, a breathing glow', band2: ['#140d22', '#06040c'], look: { radius: 6, band: 'glass', name: 'center', symbolColor: 'accent', colorFrom: 'custom', colors: ['#a98bff', '#3fc1b0'], accent: 'gradient', line: 2, glow: 2, motion: 'breathe', speed: 2, nameFont: 'cormorant', nameSize: 4, plate: 'clan', longName: 'fit' } },

  // Sette
  { id: 'camarilla', code: 'S1', group: 'sette', it: 'Camarilla', en: 'Camarilla', dit: 'Argento e lavanda, ankh, metallo, angoli netti, stemma', den: 'Silver and lavender, ankhs, brushed metal, square corners, shield', band2: ['#191624', '#08070d'], look: { corners: 'square', radius: 0, name: 'center', symbol: 'shield', symbolColor: 'white', colorFrom: 'custom', colors: ['#e4e0f2', '#8f7bd6'], accent: 'gradient', line: 2, nameFont: 'cinzel', nameSize: 3, longName: 'fit', texture: 'metal' } },
  { id: 'anarch', code: 'S2', group: 'sette', it: 'Anarch', en: 'Anarch', clans: 'Brujah, Caitiff, Thin-blood', dit: 'Cemento, filo spinato, rosso e nero', den: 'Concrete, barbed wire, red and black', band2: ['#1c1b1b', '#0b0b0b'], look: { corners: 'square', radius: 0, symbolColor: 'accent', portrait: 'rounded', colorFrom: 'custom', colors: ['#e0452c'], line: 3, nameFont: 'oswald', nameSize: 4, plate: 'player', longName: 'fit', texture: 'stone' } },
  { id: 'sabbat', code: 'S3', group: 'sette', it: 'Sabbat', en: 'Sabbat', dit: 'Nero, osso e cremisi, spine, cuoio, simbolo in una goccia, ritratto ottagonale', den: 'Black, bone and crimson, thorns, leather, symbol in a drop, octagon portrait', band2: ['#140507', '#050102'], look: { corners: 'chamfer', radius: 6, symbol: 'drop', portrait: 'octagon', colorFrom: 'custom', colors: ['#eadfc8', '#9a1426', '#3a0610'], accent: 'gradient', line: 3, glow: 1, nameFont: 'pirata', nameSize: 4, longName: 'fit', texture: 'leather' } },

  // Atmosfere
  { id: 'barocco', code: 'A1', group: 'atmosfere', it: 'Barocco', en: 'Baroque', dit: 'Oro pesante, volute d’acanto, damasco, nome a sinistra con lo stemma', den: 'Heavy gold, acanthus scrolls, damask, name on the left with the shield', band2: ['#1d1510', '#0a0705'], look: { corners: 'notch', radius: 7, symbol: 'shield', symbolColor: 'gold', colorFrom: 'custom', colors: ['#fbe6a8', '#b8862e', '#fbe6a8'], accent: 'gradient', line: 2, glow: 1, nameFont: 'fell', nameSize: 4, longName: 'fit', ornamentSize: 4, texture: 'damask' } },
  { id: 'industriale', code: 'A2', group: 'atmosfere', it: 'Industriale', en: 'Industrial', dit: 'Acciaio e giallo di sicurezza, bulloni, angoli netti, nome come etichetta', den: 'Steel and safety yellow, bolts, square corners, the name as a tag', band2: ['#22262a', '#0c0e10'], look: { corners: 'square', radius: 0, name: 'tag', symbolColor: 'accent', portrait: 'octagon', colorFrom: 'custom', colors: ['#f2b233', '#7a8088'], accent: 'gradient', line: 2, nameFont: 'barlow', nameSize: 4, plate: 'player', longName: 'fit', texture: 'metal' } },
  { id: 'pergamena', code: 'A3', group: 'atmosfere', it: 'Pergamena', en: 'Parchment', light: true, dit: 'Carta chiara, inchiostro, svolazzi a penna', den: 'Pale paper, ink, pen flourishes', band2: ['#e6d5ad', '#c8b082'], look: { corners: 'notch', radius: 4, symbolColor: 'accent', portrait: 'rounded', colorFrom: 'custom', colors: ['#5a2a1a', '#8c2a1e'], accent: 'gradient', line: 2, nameFont: 'fell', nameSize: 4, longName: 'fit', texture: 'parchment' } },
  { id: 'vetrata', code: 'A4', group: 'atmosfere', it: 'Vetrata', en: 'Stained glass', dit: 'Vetro colorato e piombo agli angoli, angoli smussati, stemma', den: 'Coloured glass and lead in the corners, cut corners, shield', band2: ['#121018', '#08070c'], look: { corners: 'chamfer', radius: 5, band: 'glass', name: 'center', symbol: 'shield', symbolColor: 'white', colorFrom: 'custom', colors: ['#d9443a', '#e8b93a', '#3a7bd5'], accent: 'gradient', line: 3, glow: 1, nameFont: 'cinzel', longName: 'fit', ornamentSize: 4 } },
  { id: 'noir', code: 'A5', group: 'atmosfere', it: 'Noir', en: 'Noir', dit: 'Bianco e nero, ventagli déco, grana di pellicola, nome al centro senza simbolo', den: 'Black and white, deco fans, film grain, centred name, no symbol', band2: ['#141414', '#050505'], look: { corners: 'square', radius: 0, name: 'center', symbol: 'none', portrait: 'rounded', colorFrom: 'custom', colors: ['#ece8e0', '#8a8680'], accent: 'gradient', line: 1, nameFont: 'cormorant', nameSize: 5, plate: 'player', longName: 'fit', texture: 'grain' } },
];
export const GROUPS = [
  ['attuali', 'Attuali', 'Today’s'],
  ['clan', 'Clan', 'Clan'],
  ['sette', 'Sette', 'Sects'],
  ['atmosfere', 'Atmosfere', 'Moods'],
];
export const theme = (id) => THEMES.find((t) => t.id === id);
export const lookOf = (id, over = {}) => {
  const t = theme(id);
  return { ...base, ...t.look, theme: id, ...over };
};
/** The corner ornament each theme brings (ornament: 'theme'). */
export const THEME_ORNAMENT = {
  passe: 'none', elysium: 'curl', reliq: 'studs', filo: 'none', neon: 'none', vitae: 'none',
  gotico: 'arch', corte: 'laurel', bestiale: 'claw', occulto: 'sigil', camarilla: 'ankh',
  anarch: 'barbed', sabbat: 'thorns', barocco: 'acanthus', industriale: 'bolts',
  pergamena: 'flourish', vetrata: 'lead', noir: 'deco',
};
export const ORNAMENTS = [
  ['none', 'Nessuno', 'None'],
  ['theme', 'Del tema', 'The theme’s'],
  ['curl', 'Riccioli', 'Curls'],
  ['studs', 'Borchie', 'Studs'],
  ['arch', 'Archi', 'Arches'],
  ['laurel', 'Alloro', 'Laurel'],
  ['claw', 'Artigli', 'Claws'],
  ['sigil', 'Sigilli', 'Sigils'],
  ['ankh', 'Ankh', 'Ankhs'],
  ['barbed', 'Filo spinato', 'Barbed wire'],
  ['thorns', 'Spine', 'Thorns'],
  ['acanthus', 'Acanto', 'Acanthus'],
  ['bolts', 'Bulloni', 'Bolts'],
  ['flourish', 'Svolazzi', 'Flourishes'],
  ['lead', 'Piombo e vetro', 'Lead and glass'],
  ['deco', 'Ventagli déco', 'Deco fans'],
];
export const TEXTURES = [
  ['none', 'Nessuna', 'None'],
  ['stone', 'Pietra', 'Stone'],
  ['leather', 'Cuoio', 'Leather'],
  ['metal', 'Metallo', 'Metal'],
  ['parchment', 'Pergamena', 'Parchment'],
  ['damask', 'Damasco', 'Damask'],
  ['grain', 'Grana', 'Film grain'],
];
export const FONT_NAMES = [
  ['fell', 'IM Fell English SC'],
  ['cinzel', 'Cinzel'],
  ['cormorant', 'Cormorant SC'],
  ['playfair', 'Playfair Display SC'],
  ['pirata', 'Pirata One'],
  ['barlow', 'Barlow Condensed'],
  ['oswald', 'Oswald'],
];

export function accentColors(look, who) {
  let colors;
  if (look.colorFrom === 'custom') colors = look.colors.slice(0, 3);
  else if (look.colorFrom === 'sect') colors = [SECT_HUES[who.sect] || GOLD];
  else if (look.colorFrom === 'character') colors = [who.own || who.hue];
  else colors = [who.hue];
  if (look.accent !== 'gradient') return [colors[0]];
  if (colors.length === 1) colors = [shade(colors[0], 0.35), colors[0], shade(colors[0], -0.35)];
  return colors;
}

/* ---------- seeded random, for textures ---------- */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ---------- ornaments: drawn for the top-left corner, mirrored for the others ---------- */
// Each returns SVG markup in local units: x to the right, y down, origin on the corner point;
// `s` is the unit (about 1 cqw at size 3), P the accent paint, w the stroke width.
export const ORN = {
  curl(s, P, w) {
    const d =
      `M0 ${s}V${s * 0.25}Q0 0 ${s * 0.25} 0H${s}` +
      `M${s * 0.22} ${s * 1.15}C${s * 0.22} ${s * 0.5} ${s * 0.5} ${s * 0.22} ${s * 1.15} ${s * 0.22}` +
      `M${s * 0.45} ${s * 0.75}C${s * 0.45} ${s * 0.55} ${s * 0.55} ${s * 0.45} ${s * 0.75} ${s * 0.45}`;
    return (
      `<path d="${d}" fill="none" stroke="${P}" stroke-width="${w}" stroke-linecap="round"/>` +
      `<circle cx="${r2(s * 1.15)}" cy="${r2(s * 0.22)}" r="${r2(s * 0.08)}" fill="${P}"/>` +
      `<circle cx="${r2(s * 0.22)}" cy="${r2(s * 1.15)}" r="${r2(s * 0.08)}" fill="${P}"/>`
    );
  },
  studs(s, P) {
    return `<circle cx="${r2(s * 0.1)}" cy="${r2(s * 0.1)}" r="${r2(s * 0.18)}" fill="${P}" stroke="#000" stroke-width="${r2(s * 0.05)}"/>`;
  },
  arch(s, P, w) {
    // An L bracket and two lancet arches along the top, a small rose in the corner.
    let d = `M0 ${r2(s * 1.45)}V0H${r2(s * 2.2)}`;
    for (const x of [0.55, 1.25]) {
      const a = s * x;
      const b = a + s * 0.55;
      const m = (a + b) / 2;
      d += `M${r2(a)} ${r2(s * 1.15)}V${r2(s * 0.62)}Q${r2(a)} ${r2(s * 0.32)} ${r2(m)} ${r2(s * 0.2)}Q${r2(b)} ${r2(s * 0.32)} ${r2(b)} ${r2(s * 0.62)}V${r2(s * 1.15)}`;
    }
    d += `M${r2(s * 0.55)} ${r2(s * 1.15)}H${r2(s * 1.8)}`;
    return (
      `<path d="${d}" fill="none" stroke="${P}" stroke-width="${w}" stroke-linejoin="round"/>` +
      `<circle cx="${r2(s * 0.26)}" cy="${r2(s * 0.26)}" r="${r2(s * 0.13)}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.8)}"/>` +
      `<circle cx="${r2(s * 0.26)}" cy="${r2(s * 0.26)}" r="${r2(s * 0.04)}" fill="${P}"/>`
    );
  },
  laurel(s, P, w) {
    // A branch round the corner, leaves on both sides.
    const p0 = [0, s * 1.5];
    const p1 = [0, 0];
    const p2 = [s * 2.1, 0];
    const at = (t) => [
      (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
      (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
    ];
    const tan = (t) => [
      2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]),
      2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]),
    ];
    let out = `<path d="M${r2(p0[0] + s * 0.18)} ${r2(p0[1])}Q${r2(s * 0.18)} ${r2(s * 0.18)} ${r2(p2[0])} ${r2(s * 0.18)}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.7)}"/>`;
    const L = s * 0.34;
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      const [x0, y0] = at(t);
      const x = x0 + s * 0.18 * (1 - t * 0.0);
      const y = y0 + s * 0.18 * 0.9;
      const [tx, ty] = tan(t);
      const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
      for (const side of [-1, 1]) {
        const a = ang + side * 38;
        out += `<path transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(a)})" d="M0 0Q${r2(L * 0.5)} ${r2(-L * 0.32)} ${r2(L)} 0Q${r2(L * 0.5)} ${r2(L * 0.32)} 0 0Z" fill="${P}"/>`;
      }
    }
    out += `<circle cx="${r2(s * 0.12)}" cy="${r2(s * 0.12)}" r="${r2(s * 0.1)}" fill="${P}"/>`;
    return out;
  },
  claw(s, P, w) {
    // Three tapered slashes across the corner.
    let out = '';
    for (let i = 0; i < 3; i++) {
      const x1 = s * (0.35 + i * 0.42);
      const y1 = s * 0.12;
      const x2 = x1 + s * 0.75;
      const y2 = s * 1.4;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const o = s * 0.11;
      out += `<path d="M${r2(x1)} ${r2(y1)}Q${r2(mx + o)} ${r2(my - o * 0.6)} ${r2(x2)} ${r2(y2)}Q${r2(mx - o * 0.3)} ${r2(my + o * 0.2)} ${r2(x1)} ${r2(y1)}Z" fill="${P}"/>`;
    }
    return out + `<path d="M0 ${r2(s * 1.2)}V0H${r2(s * 0.7)}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.8)}"/>`;
  },
  sigil(s, P, w) {
    const cx = s * 0.75;
    const cy = s * 0.72;
    const R = s * 0.55;
    const tri = [0, 120, 240]
      .map((a) => {
        const t = ((a - 90) * Math.PI) / 180;
        return `${r2(cx + R * 0.8 * Math.cos(t))} ${r2(cy + R * 0.8 * Math.sin(t))}`;
      })
      .join('L');
    let ticks = '';
    for (let a = 0; a < 360; a += 30) {
      const t = (a * Math.PI) / 180;
      ticks += `M${r2(cx + R * Math.cos(t))} ${r2(cy + R * Math.sin(t))}L${r2(cx + R * 1.2 * Math.cos(t))} ${r2(cy + R * 1.2 * Math.sin(t))}`;
    }
    return (
      `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R)}" fill="none" stroke="${P}" stroke-width="${w}"/>` +
      `<path d="M${tri}Z${ticks}M${r2(cx + R * 1.3)} ${r2(cy)}H${r2(s * 2.2)}M${r2(s * 1.95)} ${r2(cy - s * 0.15)}V${r2(cy + s * 0.15)}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.7)}"/>` +
      `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(s * 0.08)}" fill="${P}"/>`
    );
  },
  ankh(s, P, w) {
    const x = s * 0.6;
    return (
      `<ellipse cx="${r2(x)}" cy="${r2(s * 0.38)}" rx="${r2(s * 0.18)}" ry="${r2(s * 0.25)}" fill="none" stroke="${P}" stroke-width="${r2(w * 1.1)}"/>` +
      `<path d="M${r2(x)} ${r2(s * 0.63)}V${r2(s * 1.5)}M${r2(x - s * 0.32)} ${r2(s * 0.76)}H${r2(x + s * 0.32)}" fill="none" stroke="${P}" stroke-width="${r2(w * 1.3)}" stroke-linecap="round"/>` +
      `<path d="M${r2(x + s * 0.5)} ${r2(s * 0.76)}H${r2(s * 2.2)}M${r2(x + s * 0.5)} ${r2(s * 0.9)}H${r2(s * 1.8)}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.6)}" opacity=".8"/>`
    );
  },
  barbed(s, P, w) {
    // Two twisted wires round the corner, with barbs.
    let d = '';
    const L = s * 2.2;
    const V = s * 1.6;
    for (const phase of [0, Math.PI]) {
      d += `M${r2(s * 0.2)} ${r2(V)}`;
      for (let y = V; y >= s * 0.2; y -= s * 0.1) d += `L${r2(s * 0.2 + Math.sin(y / (s * 0.25) + phase) * s * 0.06)} ${r2(y)}`;
      for (let x = s * 0.2; x <= L; x += s * 0.1) d += `L${r2(x)} ${r2(s * 0.2 + Math.sin(x / (s * 0.25) + phase) * s * 0.06)}`;
    }
    let barbs = '';
    const b = s * 0.17;
    for (const x of [0.8, 1.45, 2.05]) {
      const cx = s * x;
      const cy = s * 0.2;
      barbs += `M${r2(cx - b)} ${r2(cy - b)}L${r2(cx + b)} ${r2(cy + b)}M${r2(cx + b)} ${r2(cy - b)}L${r2(cx - b)} ${r2(cy + b)}`;
    }
    barbs += `M${r2(s * 0.2 - b)} ${r2(s * 1.05 - b)}L${r2(s * 0.2 + b)} ${r2(s * 1.05 + b)}M${r2(s * 0.2 + b)} ${r2(s * 1.05 - b)}L${r2(s * 0.2 - b)} ${r2(s * 1.05 + b)}`;
    return `<path d="${d}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.6)}"/><path d="${barbs}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.8)}" stroke-linecap="round"/>`;
  },
  thorns(s, P, w) {
    // A vine round the corner with thorns pointing out.
    const pts = [];
    const p0 = [s * 0.15, s * 1.6];
    const p1 = [s * 0.15, s * 0.15];
    const p2 = [s * 2.2, s * 0.15];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push([
        (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
        (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
        t,
      ]);
    }
    let out = `<path d="M${pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L')}" fill="none" stroke="${P}" stroke-width="${r2(w)}" stroke-linecap="round"/>`;
    pts.forEach(([x, y], i) => {
      if (i % 3 !== 1 || i > 19) return;
      const [nx, ny] = pts[i + 1];
      const ang = Math.atan2(ny - y, nx - x);
      const side = (i / 3) % 2 < 1 ? -1 : 1;
      const len = s * 0.32;
      const n = ang + side * (Math.PI / 2.6);
      const bw = s * 0.08;
      out += `<path d="M${r2(x - Math.cos(ang) * bw)} ${r2(y - Math.sin(ang) * bw)}L${r2(x + Math.cos(n) * len)} ${r2(y + Math.sin(n) * len)}L${r2(x + Math.cos(ang) * bw)} ${r2(y + Math.sin(ang) * bw)}Z" fill="${P}"/>`;
    });
    return out;
  },
  acanthus(s, P, w) {
    const d =
      `M0 ${r2(s * 1.6)}C0 ${r2(s * 0.45)} ${r2(s * 0.45)} 0 ${r2(s * 1.5)} 0` +
      `C${r2(s * 2.35)} 0 ${r2(s * 2.7)} ${r2(s * 0.45)} ${r2(s * 2.35)} ${r2(s * 0.75)}` +
      `C${r2(s * 2.1)} ${r2(s * 0.95)} ${r2(s * 1.78)} ${r2(s * 0.75)} ${r2(s * 1.9)} ${r2(s * 0.5)}` +
      `M${r2(s * 0.32)} ${r2(s * 1.45)}C${r2(s * 0.32)} ${r2(s * 0.75)} ${r2(s * 0.6)} ${r2(s * 0.35)} ${r2(s * 1.15)} ${r2(s * 0.35)}` +
      `C${r2(s * 1.45)} ${r2(s * 0.35)} ${r2(s * 1.55)} ${r2(s * 0.62)} ${r2(s * 1.35)} ${r2(s * 0.72)}`;
    const leaf = (x, y, a, L) =>
      `<path transform="translate(${r2(x)} ${r2(y)}) rotate(${a})" d="M0 0C${r2(L * 0.3)} ${r2(-L * 0.35)} ${r2(L * 0.8)} ${r2(-L * 0.3)} ${r2(L)} 0C${r2(L * 0.7)} ${r2(L * 0.12)} ${r2(L * 0.3)} ${r2(L * 0.2)} 0 0Z" fill="${P}"/>`;
    return (
      `<path d="${d}" fill="none" stroke="${P}" stroke-width="${r2(w * 1.1)}" stroke-linecap="round"/>` +
      leaf(s * 0.12, s * 0.9, -70, s * 0.55) +
      leaf(s * 0.75, s * 0.12, -20, s * 0.55) +
      leaf(s * 2.5, s * 0.3, 40, s * 0.45) +
      `<circle cx="${r2(s * 1.9)}" cy="${r2(s * 0.5)}" r="${r2(s * 0.09)}" fill="${P}"/>` +
      `<circle cx="${r2(s * 1.35)}" cy="${r2(s * 0.72)}" r="${r2(s * 0.07)}" fill="${P}"/>`
    );
  },
  bolts(s, P, w) {
    const hex = (cx, cy, R) =>
      `M${[0, 60, 120, 180, 240, 300]
        .map((a) => {
          const t = ((a + 30) * Math.PI) / 180;
          return `${r2(cx + R * Math.cos(t))} ${r2(cy + R * Math.sin(t))}`;
        })
        .join('L')}Z`;
    const R = s * 0.17;
    return (
      `<path d="M0 0H${r2(s * 1.7)}L${r2(s * 1.3)} ${r2(s * 0.42)}H${r2(s * 0.42)}V${r2(s * 1.3)}L0 ${r2(s * 1.7)}Z" fill="${P}" opacity=".28" stroke="${P}" stroke-width="${r2(w * 0.6)}"/>` +
      [[0.24, 0.24], [1.05, 0.2], [0.2, 1.05]]
        .map(
          ([x, y]) =>
            `<path d="${hex(s * x, s * y, R)}" fill="${P}" stroke="#000" stroke-width="${r2(s * 0.04)}"/><path d="M${r2(s * x - R * 0.55)} ${r2(s * y)}H${r2(s * x + R * 0.55)}" stroke="#000" stroke-width="${r2(s * 0.05)}" opacity=".6"/>`,
        )
        .join('')
    );
  },
  flourish(s, P, w) {
    // A pen swash: thick in the curve, thin at the ends.
    const d1 = `M0 ${r2(s * 1.5)}C0 ${r2(s * 0.4)} ${r2(s * 0.4)} ${r2(s * 0.05)} ${r2(s * 1.1)} ${r2(s * 0.12)}C${r2(s * 1.75)} ${r2(s * 0.2)} ${r2(s * 1.85)} ${r2(s * 0.75)} ${r2(s * 1.45)} ${r2(s * 0.78)}C${r2(s * 1.15)} ${r2(s * 0.8)} ${r2(s * 1.12)} ${r2(s * 0.45)} ${r2(s * 1.42)} ${r2(s * 0.42)}`;
    const d2 = `M${r2(s * 1.1)} ${r2(s * 0.12)}C${r2(s * 1.7)} ${r2(s * 0.03)} ${r2(s * 2)} ${r2(s * 0.05)} ${r2(s * 2.3)} ${r2(s * 0.22)}`;
    return (
      `<path d="${d1}" fill="none" stroke="${P}" stroke-width="${r2(w * 1.2)}" stroke-linecap="round"/>` +
      `<path d="${d2}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.55)}" stroke-linecap="round"/>` +
      `<circle cx="${r2(s * 0.42)}" cy="${r2(s * 0.95)}" r="${r2(s * 0.09)}" fill="${P}"/>`
    );
  },
  lead(s, P, w, colors) {
    // A quarter rose of glass panes in the accent colours, held by dark lead.
    const R1 = s * 0.7;
    const R2 = s * 1.55;
    const pane = (a0, a1, ra, rb) => {
      const p = (r, a) => `${r2(r * Math.cos(a))} ${r2(r * Math.sin(a))}`;
      return `M${p(ra, a0)}L${p(rb, a0)}A${r2(rb)} ${r2(rb)} 0 0 1 ${p(rb, a1)}L${p(ra, a1)}A${r2(ra)} ${r2(ra)} 0 0 0 ${p(ra, a0)}Z`;
    };
    const steps = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2];
    let out = '';
    let k = 0;
    for (let i = 0; i < 3; i++) {
      out += `<path d="${pane(steps[i], steps[i + 1], R1, R2)}" fill="${colors[k++ % colors.length]}" opacity=".75"/>`;
    }
    out += `<path d="M0 0L${r2(R1)} 0A${r2(R1)} ${r2(R1)} 0 0 1 0 ${r2(R1)}Z" fill="${colors[1 % colors.length]}" opacity=".6"/>`;
    let lead = `M0 0H${r2(R2)}M0 0V${r2(R2)}M${r2(R1)} 0A${r2(R1)} ${r2(R1)} 0 0 1 0 ${r2(R1)}M${r2(R2)} 0A${r2(R2)} ${r2(R2)} 0 0 1 0 ${r2(R2)}`;
    for (const a of steps.slice(1, 3)) lead += `M${r2(R1 * Math.cos(a))} ${r2(R1 * Math.sin(a))}L${r2(R2 * Math.cos(a))} ${r2(R2 * Math.sin(a))}`;
    lead += `M${r2(R2)} 0H${r2(s * 2.2)}`;
    out += `<path d="${lead}" fill="none" stroke="#141016" stroke-width="${r2(Math.max(w * 1.6, s * 0.1))}" stroke-linejoin="round"/>`;
    out += `<path d="${lead}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.45)}" opacity=".9"/>`;
    return out;
  },
  deco(s, P, w) {
    let d = `M0 ${r2(s * 1.6)}V0H${r2(s * 2.2)}M${r2(s * 0.22)} ${r2(s * 1.6)}V${r2(s * 0.22)}H${r2(s * 2.2)}`;
    for (let a = 0; a <= 90; a += 15) {
      const t = (a * Math.PI) / 180;
      d += `M${r2(s * 0.22 + s * 0.35 * Math.cos(t))} ${r2(s * 0.22 + s * 0.35 * Math.sin(t))}L${r2(s * 0.22 + s * 1.15 * Math.cos(t))} ${r2(s * 0.22 + s * 1.15 * Math.sin(t))}`;
    }
    d += `M${r2(s * 1.37)} ${r2(s * 0.22)}A${r2(s * 1.15)} ${r2(s * 1.15)} 0 0 1 ${r2(s * 0.22)} ${r2(s * 1.37)}`;
    return `<path d="${d}" fill="none" stroke="${P}" stroke-width="${r2(w * 0.8)}"/>`;
  },
};

/** How far (in units of s) each ornament reaches along the top band, so the plate keeps clear. */
// The whole drawing's width, tails included: the text keeps clear of all of it.
export const ORN_REACH = { curl: 1.25, studs: 0.3, arch: 2.25, laurel: 2.3, claw: 2.05, sigil: 2.25, ankh: 2.25, barbed: 2.3, thorns: 2.35, acanthus: 2.9, bolts: 1.75, flourish: 2.35, lead: 2.25, deco: 2.25 };
/** The ornament a look draws, and how far the text must keep from the corner (0 = no ornament). */
export function ornamentOf(look, { countOwn = false } = {}) {
  const kind = look.ornament === 'theme' ? THEME_ORNAMENT[look.theme] : look.ornament;
  // Today's themes keep today's places: their own curls and studs never move the plate. At the
  // rail's end they count (countOwn), so the last cell never runs under the curl or the stud.
  const own = !countOwn && look.ornament === 'theme' && (look.theme === 'elysium' || look.theme === 'reliq');
  return { kind, reach: !kind || kind === 'none' || own ? 0 : ORN_REACH[kind] || 0 };
}
export function ornUnit(look, W, cq, compact) {
  let s = cq * ORN_SIZES[(look.ornamentSize || 3) - 1] * (compact ? 0.75 : 1);
  return Math.min(s, (2.3 * cq) / 1.75, W / 16);
}
/**
 * Inset of the ornament's corner point from the corner it decorates. With a band: from the
 * frame's outer corner, past a chamfer's cut or inside a round or notched corner. Without a
 * band (band 'none'): from the corner of the line around the webcam, by the same rule on the
 * webcam's own (smaller) corner radius, so the ornament sits on the line.
 */
export function ornInset(kind, look, cq) {
  const studs = kind === 'studs' ? 0.5 * cq : 0.36 * cq;
  if (look.band === 'none') {
    const camR = look.corners === 'notch' ? 0 : look.radius * (look.corners === 'chamfer' ? 0.15 : 0.05) * cq;
    return (look.corners === 'chamfer' ? camR * 0.35 : look.corners === 'square' ? 0 : camR * 0.3) + 0.2 * cq;
  }
  const outerR = look.radius * (look.corners === 'chamfer' ? 0.2 : 0.14) * cq;
  return (look.corners === 'chamfer' ? outerR * 0.35 : look.corners === 'square' ? 0 : outerR * 0.3) + studs;
}
/** How far from the box's edge a text must start to keep clear of the corner ornament. */
export function ornClear(look, W, cq, compact, opts) {
  const { kind, reach } = ornamentOf(look, opts);
  if (!reach) return 0;
  return ornInset(kind, look, cq) + reach * ornUnit(look, W, cq, compact) + 0.3 * cq;
}

/* ---------- v2: one spacing rule for the corner pieces (portrait, medallion, shield) ---------- */
/** The gap G, in cqw: line to corner piece, corner piece to the next thing, line to the plate. */
export const GAP = 0.5;
/** The clan symbol in the band (plate symbol, the drop's visible height), cqw, every theme. */
export const SYM_H = 1.25;
/** The shield, cqw: G under the line, it reaches no lower into the webcam than today's (1.28). */
export const SHIELD_W = 3.2;
export const SHIELD_H = 2.6;
/**
 * The frame's innermost border line, the one every inset is measured from: its stroke centre
 * is a rectangle inset k from the frame's outer edge, with corner radius (or cut) r and stroke
 * width sw, all px. Without a band there is no border: the reference is the box the band would
 * fill, as a square line placed so that the inset comes out at the webcam line's outer edge.
 */
export function innerLine(look, cq, side = 0.55 * cq) {
  const L = look.line * 0.06 * cq;
  const R = look.radius * (look.corners === 'chamfer' ? 0.2 : 0.14) * cq;
  const G = GAP * cq;
  const kind = look.corners;
  const at = (k, sw, r = R - k) => ({ k, r: Math.max(0, r), sw, kind });
  if (look.band === 'none') return { k: side - L / 2 - G, r: 0, sw: 0, kind: 'square', none: true };
  const own = themeLine(look, cq, L, R, at);
  // The leather texture draws a seam (a dashed line 0.25 cqw in, 0.06 wide): where it is the
  // innermost line you see, it is the reference.
  if (look.texture === 'leather') {
    const seam = { ...at(0.25 * cq, 0.06 * cq), seam: true };
    if (seam.k + seam.sw / 2 > own.k + own.sw / 2) return seam;
  }
  return own;
}
function themeLine(look, cq, L, R, at) {
  switch (look.theme) {
    case 'passe': return at(L / 2, 0.07 * cq, R);
    case 'elysium': return at(0.48 * cq, L * 0.4);
    case 'reliq': return at(0.36 * cq, L * 0.35, R - 0.36 * cq * 0.6);
    case 'neon': case 'vitae': return at(L / 2, L * 0.5, R);
    case 'noir': return at(0.42 * cq, L * 0.6);
    case 'vetrata': return at(L / 2, L * 2.2, R);
    case 'anarch': return at(L / 2, L * 0.8, R);
    case 'pergamena': return at(0.4 * cq, L * 0.3);
    default: return at(0.34 * cq, L * 0.35);
  }
}
/** Where each portrait shape is nearest its box's corner, along the diagonal, × its size. */
const NEAR = { round: 0.1464, octagon: 0.145, rounded: 0.0644, square: 0 };
/**
 * The inset of a corner piece's box (ring included) from the frame's outer edge, the same on
 * both sides of its corner: G from the inner edge of the innermost line, and more only where
 * a round, cut or notched corner comes closer than G along the diagonal.
 */
export function cornerInset(il, D, shape, cq) {
  const d = GAP * cq + il.sw / 2;
  const { k, r, kind } = il;
  let diag = 0;
  if (kind === 'chamfer' && r > 0) diag = k + r / 2 + d / Math.SQRT2;
  else if (kind === 'round' && r > d) diag = k + r - (r - d) / Math.SQRT2;
  else if (kind === 'notch' && r > 0) diag = k + (r + d) / Math.SQRT2;
  return Math.max(k + d, diag - NEAR[shape] * D);
}

/** Puts one ornament on the corners of `box` ({x, y, w, h}) but `skip` ('tl', 'tr', 'bl', 'br'). */
function ornaments(kind, look, W, box, cq, P, line, colors, { small = false, skip = [] } = {}) {
  const draw = ORN[kind];
  if (!draw) return '';
  // Never taller than the top band, never wider than a sixteenth of the frame.
  const s = ornUnit(look, W, cq, small);
  const c = ornInset(kind, look, cq);
  const width = r2(Math.max(1, line * 0.7));
  const body = draw(s, P, width, colors);
  const { x, y, w, h } = box;
  return [
    [x + c, y + c, 1, 1, 'tl'],
    [x + w - c, y + c, -1, 1, 'tr'],
    [x + c, y + h - c, 1, -1, 'bl'],
    [x + w - c, y + h - c, -1, -1, 'br'],
  ]
    .filter((q) => !skip.includes(q[4]))
    .map(([px, py, sx, sy, q]) => `<g data-m="orn-${q}" transform="translate(${r2(px)} ${r2(py)}) scale(${sx} ${sy})">${body}</g>`)
    .join('');
}

/* ---------- textures: SVG patterns, painted over the band ---------- */
export function texture(kind, id, cq, colors, light, W, H, band, compact = false, Li = 0.45 * cq) {
  if (kind === 'none') return { defs: '', over: '' };
  const a = colors[0];
  const ink = light ? 'rgba(70,40,15,' : 'rgba(0,0,0,';
  const hi = light ? 'rgba(255,250,235,' : 'rgba(255,245,230,';
  const R = rng(kind.length * 977 + 13);
  // On compact slots stone and grain get a little more contrast, to stay apart from leather.
  const k = compact ? 1.3 : 1;
  let tile = '';
  let tw;
  let th;
  if (kind === 'stone') {
    tw = 3.2 * cq;
    th = 2.2 * cq;
    const m = r2(0.07 * cq * k);
    tile =
      `<path d="M0 0H${r2(tw)}M0 ${r2(th / 2)}H${r2(tw)}M0 0V${r2(th / 2)}M${r2(tw / 2)} 0V${r2(th / 2)}M${r2(tw / 4)} ${r2(th / 2)}V${r2(th)}M${r2((tw * 3) / 4)} ${r2(th / 2)}V${r2(th)}" stroke="${ink}.85)" stroke-width="${r2(m * 1.4)}" fill="none"/>` +
      `<path d="M0 ${r2(m * 1.4)}H${r2(tw)}M0 ${r2(th / 2 + m * 1.4)}H${r2(tw)}" stroke="${hi}${r2(0.13 * k)})" stroke-width="${m}" fill="none"/>`;
    for (let i = 0; i < 26; i++) {
      tile += `<circle cx="${r2(R() * tw)}" cy="${r2(R() * th)}" r="${r2((0.02 + R() * 0.05) * cq)}" fill="${R() > 0.5 ? `${hi}${r2(0.16 * k)})` : `${ink}.5)`}"/>`;
    }
    tile += `<path d="M${r2(tw * 0.6)} ${r2(th * 0.1)}l${r2(cq * 0.2)} ${r2(cq * 0.15)}l${r2(-cq * 0.05)} ${r2(cq * 0.2)}" stroke="${ink}.4)" stroke-width="${r2(m * 0.6)}" fill="none"/>`;
  } else if (kind === 'leather') {
    tw = 1.2 * cq;
    th = 1.2 * cq;
    for (let i = 0; i < 40; i++) {
      const rx = (0.03 + R() * 0.05) * cq;
      tile += `<ellipse cx="${r2(R() * tw)}" cy="${r2(R() * th)}" rx="${r2(rx)}" ry="${r2(rx * (0.5 + R() * 0.5))}" fill="${R() > 0.35 ? `${ink}.45)` : `${hi}.1)`}"/>`;
    }
  } else if (kind === 'metal') {
    tw = 8 * cq;
    th = 0.9 * cq;
    for (let i = 0; i < 22; i++) {
      const y = r2(R() * th);
      const x = R() * tw;
      tile += `<path d="M${r2(x)} ${y}h${r2((1 + R() * 4) * cq)}" stroke="${R() > 0.5 ? `${hi}${r2(0.07 + R() * 0.1)})` : `${ink}.4)`}" stroke-width="${r2(0.05 * cq)}"/>`;
    }
  } else if (kind === 'parchment') {
    // Paper, not stains: long fibres, a few pale clouds, and (on dark bands) the aged edge
    // that the band adds below. Made for light bands; on a dark band it reads as old vellum.
    tw = 9 * cq;
    th = 4.6 * cq;
    for (let i = 0; i < 5; i++) {
      tile += `<ellipse cx="${r2(R() * tw)}" cy="${r2(R() * th)}" rx="${r2((1.2 + R() * 1.6) * cq)}" ry="${r2((0.5 + R() * 0.6) * cq)}" fill="url(#${id}pb)"/>`;
    }
    for (let i = 0; i < 60; i++) {
      const x = R() * tw;
      const y = R() * th;
      const len = (0.4 + R() * 1.1) * cq;
      const tilt = (R() - 0.5) * 0.18 * cq;
      tile += `<path d="M${r2(x)} ${r2(y)}q${r2(len / 2)} ${r2(tilt)} ${r2(len)} ${r2(tilt * 0.4)}" stroke="${light ? ink + '.16)' : hi + (R() > 0.4 ? '.13)' : '.07)')}" stroke-width="${r2((0.025 + R() * 0.025) * cq)}" fill="none" stroke-linecap="round"/>`;
    }
  } else if (kind === 'damask') {
    tw = 2.6 * cq;
    th = 2.6 * cq;
    const motif = (x, y) => {
      const k = cq * 0.55;
      return `<path transform="translate(${r2(x)} ${r2(y)})" d="M0 ${r2(-k)}C${r2(k * 0.45)} ${r2(-k * 0.5)} ${r2(k * 0.45)} ${r2(k * 0.1)} 0 ${r2(k * 0.45)}C${r2(-k * 0.45)} ${r2(k * 0.1)} ${r2(-k * 0.45)} ${r2(-k * 0.5)} 0 ${r2(-k)}ZM${r2(-k * 0.9)} 0C${r2(-k * 0.6)} ${r2(-k * 0.4)} ${r2(-k * 0.3)} ${r2(-k * 0.1)} ${r2(-k * 0.25)} ${r2(k * 0.25)}C${r2(-k * 0.55)} ${r2(k * 0.15)} ${r2(-k * 0.8)} ${r2(k * 0.15)} ${r2(-k * 0.9)} 0ZM${r2(k * 0.9)} 0C${r2(k * 0.6)} ${r2(-k * 0.4)} ${r2(k * 0.3)} ${r2(-k * 0.1)} ${r2(k * 0.25)} ${r2(k * 0.25)}C${r2(k * 0.55)} ${r2(k * 0.15)} ${r2(k * 0.8)} ${r2(k * 0.15)} ${r2(k * 0.9)} 0Z" fill="${rgba(a, 0.22)}"/>`;
    };
    tile = motif(0, 0) + motif(tw, 0) + motif(0, th) + motif(tw, th) + motif(tw / 2, th / 2);
  } else if (kind === 'grain') {
    tw = 1.6 * cq;
    th = 1.6 * cq;
    const g = r2(0.06 * cq * (compact ? 1.25 : 1));
    for (let i = 0; i < 110; i++) {
      tile += `<rect x="${r2(R() * tw)}" y="${r2(R() * th)}" width="${g}" height="${g}" fill="${R() > 0.5 ? `${hi}${r2(0.2 * k)})` : `${ink}.6)`}"/>`;
    }
  }
  let defs = `<pattern id="${id}t" patternUnits="userSpaceOnUse" width="${r2(tw)}" height="${r2(th)}">${tile}</pattern>`;
  if (kind === 'parchment') {
    defs += `<radialGradient id="${id}pb"><stop offset="0" stop-color="${light ? 'rgba(120,70,20,.22)' : 'rgba(236,226,204,.09)'}"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>`;
  }
  // The accent tints every texture a little, so it follows the chosen colour.
  let over = `<path d="${band}" fill="url(#${id}t)" fill-rule="evenodd"/>`;
  if (kind === 'metal') {
    defs += `<linearGradient id="${id}sh" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".09"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    over += `<path d="${band}" fill="url(#${id}sh)" fill-rule="evenodd"/>`;
  }
  if (kind === 'parchment' && !light) {
    // The worn edge of a sheet: lighter just inside the outer edge and round the webcam.
    // It stops at the frame's innermost line (stroke 2 × Li, half of it outside the band), so
    // it reads as a lighter field outside the line, not as a line of its own.
    over += `<path d="${band}" fill="none" stroke="rgba(236,226,204,.10)" stroke-width="${r2(2 * Li)}"/>`;
  }
  if (kind !== 'damask' && kind !== 'parchment') over += `<path d="${band}" fill="${rgba(a, light ? 0.05 : 0.07)}" fill-rule="evenodd"/>`;
  return { defs, over };
}

/** The leather texture brings its stitching: a dashed seam inside the outer edge and the ring. */
function stitches(W, H, cq, outerR, corners, ix, iy, w, h, camR, camKind, light, isRef) {
  const k = 0.25 * cq;
  const dash = `${r2(0.32 * cq)} ${r2(0.22 * cq)}`;
  const col = light ? 'rgba(60,30,10,.5)' : 'rgba(236,224,200,.42)';
  return (
    `<path d="${rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, outerR - k), corners)}" fill="none" stroke="${col}" stroke-width="${r2(0.06 * cq)}" stroke-dasharray="${dash}"${isRef ? ' data-m="line"' : ''}/>` +
    `<path d="${rectPath(ix - k * 1.3, iy - k * 1.3, w + k * 2.6, h + k * 2.6, camR + k, camKind)}" fill="none" stroke="${col}" stroke-width="${r2(0.06 * cq)}" stroke-dasharray="${dash}"/>`
  );
}

/* ---------- placeholders: webcam, portrait, clan symbol ---------- */
let uid = 0;
function camArt(hue, w, h, off) {
  const id = `c${(uid += 1)}`;
  if (off === 'blank') {
    return `<svg width="100%" height="100%" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3344"/><stop offset="1" stop-color="#221d28"/></linearGradient></defs><rect width="160" height="90" fill="url(#${id})"/><ellipse cx="80" cy="40" rx="13" ry="16" fill="#4a4254"/><path d="M52 92C54 70 66 61 80 61S106 70 108 92Z" fill="#4a4254"/></svg>`;
  }
  if (off) {
    // The portrait fills the frame when the webcam is off: a painted bust.
    return `<svg width="100%" height="100%" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${shade(hue, -0.15)}"/><stop offset="1" stop-color="#0b0709"/></radialGradient></defs><rect width="160" height="90" fill="url(#${id})"/><path d="M40 92C44 66 62 57 80 57S116 66 120 92Z" fill="${shade(hue, -0.6)}"/><rect x="74" y="48" width="12" height="12" fill="#b89a84"/><ellipse cx="80" cy="36" rx="13" ry="17" fill="#d9bfa9"/><path d="M66 34Q66 16 80 16T94 34Q90 24 80 24T66 34Z" fill="#2a1c16"/></svg>`;
  }
  return `<svg width="100%" height="100%" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4f5c"/><stop offset="1" stop-color="#1d1f26"/></linearGradient><radialGradient id="${id}l" cx=".78" cy=".2" r=".5"><stop offset="0" stop-color="#f1d9a8" stop-opacity=".35"/><stop offset="1" stop-color="#f1d9a8" stop-opacity="0"/></radialGradient></defs><rect width="160" height="90" fill="url(#${id})"/><rect width="160" height="90" fill="url(#${id}l)"/><rect x="10" y="8" width="34" height="46" fill="#2a2d36"/><rect x="118" y="40" width="30" height="50" fill="#262830"/><ellipse cx="82" cy="40" rx="14" ry="17" fill="#c9a891"/><path d="M50 92C52 68 66 60 82 60S112 68 114 92Z" fill="#2b2f3a"/><path d="M68 34Q70 20 82 20T96 34Q92 26 82 27T68 34Z" fill="#3a2a22"/></svg>`;
}
function faceArt(hue) {
  const id = `f${(uid += 1)}`;
  return `<svg width="100%" height="100%" viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="${id}" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="${shade(hue, 0.3)}"/><stop offset="1" stop-color="${shade(hue, -0.6)}"/></radialGradient></defs><rect width="40" height="40" fill="url(#${id})"/><ellipse cx="20" cy="17" rx="7" ry="9" fill="#e6cfbd" opacity=".85"/><path d="M6 42C8 30 14 27 20 27S32 30 34 42Z" fill="${shade(hue, -0.45)}"/><path d="M13 15Q14 7 20 7T27 15Q24 11 20 11T13 15Z" fill="#2a1c16"/></svg>`;
}
/** A neutral placeholder for the clan symbol (the real ones are PNG masks in symbols/). */
function symArt(color, size) {
  return `<svg width="${r2(size)}" height="${r2(size)}" viewBox="0 0 20 20" aria-hidden="true" class="ob-sym"><path d="M10 1L18 10L10 19L2 10Z" fill="none" stroke="${color}" stroke-width="2"/><circle cx="10" cy="10" r="3.2" fill="${color}"/></svg>`;
}

/* ---------- the frame ---------- */
/**
 * One frame, as HTML positioned at (x, y) in a canvas where 1 cqw = `cq` px. `slot` is the
 * outer box (band included); `who` = { name, clan, player, hue, st, cam: 'on'|'off', own }.
 */
export function frame(look, who, slot, cq, opts = {}) {
  const t = theme(look.theme);
  const light = !!t.light && look.theme === 'pergamena';
  const compact = opts.compact ?? slot.w / (cq / 19.2) < 540;
  const top = 2.3 * cq;
  const side = 0.55 * cq;
  const bottom = 3.7 * cq;
  const margin = 0.3 * cq;
  const W = slot.w - 2 * margin;
  const H = slot.h - 2 * margin;
  const ix = side;
  const iy = top;
  const w = W - 2 * side;
  const h = H - top - bottom;
  const colors = accentColors(look, who);
  const id = `ob${(uid += 1)}`;
  const A = `url(#${id}a)`;
  const line = look.line * 0.06 * cq;
  const outerR = look.radius * (look.corners === 'chamfer' ? 0.2 : 0.14) * cq;
  const camKind = look.corners === 'chamfer' ? 'chamfer' : look.corners === 'square' ? 'square' : 'round';
  const camR = look.corners === 'notch' ? 0 : look.radius * (look.corners === 'chamfer' ? 0.15 : 0.05) * cq;
  const outer = rectPath(line / 2, line / 2, W - line, H - line, outerR, look.corners);
  const inner = rectPath(ix, iy, w, h, camR, camKind);
  const ring = rectPath(ix - line / 2, iy - line / 2, w + line, h + line, camR + line / 2, camKind);
  const bandPath = `${rectPath(0, 0, W, H, outerR, look.corners)}${inner}`;
  const stops = colors.length > 1 ? colors : [colors[0], colors[0]];
  let defs = `<linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${r2(W)}" y2="${r2(H)}">${stops.map((c, i) => `<stop offset="${r2(i / (stops.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  let under = '';
  let lines = '';
  const th = look.theme;
  // v2 layout: the corner pieces and their inset (cornerInset), one rule for every theme.
  // opts.layout 'straddle' = the alternative shown in equilibrio.html: the corner pieces cross
  // the outer edge by X on both sides of their corner.
  const straddle = opts.layout === 'straddle';
  const X = 1 * cq;
  const G = GAP * cq;
  const il = innerLine(look, cq, side);
  const Li = il.k + il.sw / 2;
  const isStEarly = !!who.st;
  const hasFace = look.portrait !== 'none' && !isStEarly;
  const medalOn = look.symbol === 'medal';
  const shieldStart = look.symbol === 'shield' && look.name === 'left';
  if (look.band !== 'none') {
    const [b1, b2] = t.band2;
    defs +=
      th === 'vitae'
        ? `<radialGradient id="${id}b" cx=".5" cy="0" r="1.1"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></radialGradient>`
        : `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></linearGradient>`;
    const glassOp = light ? 0.8 : 0.6;
    under += `<path d="${bandPath}" fill="url(#${id}b)" fill-rule="evenodd" opacity="${look.band === 'glass' ? glassOp : 0.94}"/>`;
    if (th === 'vetrata' && look.band === 'glass') {
      // Glass tinted by the accent colours.
      defs += `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0">${colors.map((c, i) => `<stop offset="${r2(i / Math.max(1, colors.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
      under += `<path d="${bandPath}" fill="url(#${id}g)" fill-rule="evenodd" opacity=".16"/>`;
    }
    const tex = texture(look.texture, id, cq, colors, light, W, H, bandPath, compact, Li);
    defs += tex.defs;
    // The texture keeps out of the band and out of the text boxes (the mask, made below once
    // the plate and the rail are placed): no motif ever runs under a letter or a number.
    if (tex.over) {
      defs += `<clipPath id="${id}k"><path d="${bandPath}" clip-rule="evenodd"/></clipPath>`;
      under += `<g clip-path="url(#${id}k)" mask="url(#${id}m)" opacity="${look.band === 'glass' ? 0.6 : 1}">${tex.over}</g>`;
    }
    if (look.texture === 'leather') under += stitches(W, H, cq, outerR, look.corners, ix, iy, w, h, camR, camKind, light, !!il.seam);
  }
  const stroke = (d, width, extra = '') =>
    `<path d="${d}" fill="none" stroke="${A}" stroke-width="${r2(width)}" ${extra}/>`;
  const at = (k, rr = outerR - k) => rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, rr), look.corners);
  if (look.band !== 'none' && th !== 'filo') {
    if (th === 'passe') {
      under += `<path d="${outer}" fill="none" stroke="rgba(236,230,220,.4)" stroke-width="${r2(0.07 * cq)}" data-m="line"/>`;
    } else if (th === 'elysium') {
      lines += stroke(at(0.28 * cq), line * 0.8) + stroke(at(0.48 * cq), line * 0.4, 'opacity=".7" data-m="line"');
    } else if (th === 'reliq') {
      lines += stroke(outer, line) + stroke(at(0.36 * cq, outerR - 0.36 * cq * 0.6), line * 0.35, 'opacity=".6" data-m="line"');
    } else if (th === 'neon' || th === 'vitae') {
      lines += stroke(outer, line * 0.5, th === 'vitae' ? 'opacity=".8" data-m="line"' : 'data-m="line"');
    } else if (th === 'noir') {
      lines += stroke(at(0.2 * cq), line) + stroke(at(0.42 * cq), line * 0.6, 'opacity=".7" data-m="line"');
    } else if (th === 'vetrata') {
      lines += `<path d="${outer}" fill="none" stroke="#141016" stroke-width="${r2(line * 2.2)}" data-m="line"/>` + stroke(outer, line * 0.6);
    } else if (th === 'anarch') {
      lines += stroke(outer, line * 0.8, 'data-m="line"');
    } else if (th === 'pergamena') {
      lines += stroke(at(0.22 * cq), line * 0.7) + stroke(at(0.4 * cq), line * 0.3, 'opacity=".6" data-m="line"');
    } else {
      // The new themes' default: a line on the edge and a thin one inside it.
      lines += stroke(outer, line * 0.8) + stroke(at(0.34 * cq), line * 0.35, 'opacity=".55" data-m="line"');
    }
  }
  // Elysium's crest under a centred name stays the theme's own.
  if (th === 'elysium' && look.band !== 'none' && look.name === 'center') {
    const y = iy - 0.3 * cq;
    const half = Math.min(7.8 * cq, W * 0.3);
    const gap = 0.95 * cq;
    const d = 0.32 * cq;
    lines += stroke(`M${r2(W / 2 - half)} ${r2(y)}H${r2(W / 2 - gap)}M${r2(W / 2 + gap)} ${r2(y)}H${r2(W / 2 + half)}`, line * 0.5, 'opacity=".6"');
    lines += `<path d="M${r2(W / 2)} ${r2(y - d)}L${r2(W / 2 + d)} ${r2(y)}L${r2(W / 2)} ${r2(y + d)}L${r2(W / 2 - d)} ${r2(y)}Z" fill="${A}"/>`;
  }
  const { kind: orn } = ornamentOf(look);
  if (orn && orn !== 'none') {
    // v4 (decided, question 13): with or without a band, on the frame's outer corners. Without a
    // band they sit on the corners of the box the band would fill, outside the webcam's line, so
    // the portrait and the medallion cover no more of them than with a band. opts.ornLine draws
    // v3's placement (on the line round the webcam), kept only for equilibrio.html's comparison.
    const box = look.band === 'none' && opts.ornLine ? { x: ix, y: iy, w, h } : { x: 0, y: 0, w: W, h: H };
    // v3: every corner draws its ornament, the corners with a corner piece too (same shape,
    // size and place). The ornaments are in the frame's SVG, a layer below the portrait, the
    // medallion and the shield, which cover them where they overlap.
    lines += ornaments(orn, look, W, box, cq, A, line, colors, { small: compact });
  }
  const clear = ornClear(look, W, cq, compact);
  lines += stroke(ring, line, 'data-m="ring"');
  if (th === 'neon') lines += `<path d="${ring}" fill="none" stroke="#fff" stroke-width="${r2(line * 0.3)}" opacity=".85"/>`;
  if (th === 'vitae') {
    [[0.09, 0.85], [0.27, 1.55], [0.52, 1.05], [0.71, 1.95], [0.9, 0.75]].forEach(([fx, len], k) => {
      const x = ix + w * fx;
      const y = iy;
      const L = len * cq;
      const dw = (0.2 + (k % 2) * 0.1) * cq;
      lines += `<path d="M${r2(x - dw)} ${r2(y)}C${r2(x - dw)} ${r2(y + L * 0.6)} ${r2(x - dw * 0.6)} ${r2(y + L)} ${r2(x)} ${r2(y + L)}C${r2(x + dw * 0.6)} ${r2(y + L)} ${r2(x + dw)} ${r2(y + L * 0.6)} ${r2(x + dw)} ${r2(y)}Z" fill="${A}"/>`;
    });
  }
  // Motion is drawn still in a mockup: the breathe glow at its brightest point.
  let motion = '';
  if (look.motion === 'breathe') {
    motion = `<path d="${rectPath(ix - line * 2.6, iy - line * 2.6, w + line * 5.2, h + line * 5.2, camR + line * 2.6, camKind)}${inner}" fill="${A}" fill-rule="evenodd" opacity=".45" style="filter:blur(${r2(0.25 * cq)}px)"/>`;
  }
  const glow = look.glow > 0 ? ` style="filter:drop-shadow(0 0 ${r2(look.glow * 0.15 * cq)}px ${colors[0]})"` : '';

  // The plate: symbol, name, and the second line (clan or player). Placement as overlay.css:
  // .plate fills the top band (left/right 0.5 cqw from the webcam's edge); a centred name is a
  // 3-column grid one band tall (grid-template-rows: 100%), so the name and the clan sit in the
  // middle of the band and only the shield overflows it.
  const fontFamily = FONTS[look.nameFont][0];
  const charW = FONTS[look.nameFont][2];
  let size = 1.45 * cq * NAME_SIZES[look.nameSize - 1] * (compact ? 0.92 : 1);
  if (look.name === 'tag') size = 1.25 * cq * NAME_SIZES[look.nameSize - 1];
  const symC = look.symbolColor === 'accent' ? colors[0] : look.symbolColor === 'white' ? (light ? '#2b1d10' : '#ece6dc') : look.symbolColor === 'gold' ? GOLD : who.hue;
  const isSt = !!who.st;
  let sub = '';
  let subIsPlayer = false;
  if (look.plate === 'clan') sub = isSt ? who.sect || 'Camarilla' : CLANS[who.clan][0];
  else if (look.plate === 'player' && who.player) {
    sub = who.player;
    subIsPlayer = true;
  }
  const subSize = 0.72 * cq;
  const gap = 0.6 * cq;
  const shield = look.symbol === 'shield';
  // v2: the plate fills the band between the innermost line and the webcam line, and what is
  // in it is centred there, at least G/2 from both (so never taller than the band less G).
  const plateTop = look.band === 'none' ? 0 : Li;
  const plateH = iy - line - plateTop;
  const symMax = plateH - G;
  // One size for every theme: SYM_H (the smallest band less G of the ready themes), so the
  // symbol is the same on every frame; a thicker line shrinks it to keep G/2 above and below.
  const plateSym = look.name === 'tag' ? 1.4 * cq : Math.min(SYM_H * cq, symMax);
  // The drop is a square with one sharp corner turned up: its box is 1.207 × its side tall.
  const DROP_BOX = 1.207;
  const dropS = look.name === 'tag' ? 1.4 * cq : Math.min(SYM_H * cq, symMax) / DROP_BOX;
  const symW = look.symbol === 'plate' ? plateSym : look.symbol === 'drop' ? dropS : shield ? SHIELD_W * cq : 0;
  // The corner pieces (cornerInset): medallion top-left, a shield beside a left name top-left.
  const medalD = (3.6 + 2 * 0.46) * cq;
  const bMedal = straddle ? -X : cornerInset(il, medalD, 'round', cq);
  const bShield = straddle ? -X : cornerInset(il, SHIELD_W * cq, 'square', cq);
  // Start and end of the plate: G from the line, or past the corner ornament, or G after a
  // corner piece (a centred name keeps both ends equal, so it stays on the frame's centre).
  const baseIn = Math.max(Li + G, clear);
  let pinL = baseIn;
  let pinR = baseIn;
  if (medalOn) {
    pinL = Math.max(baseIn, bMedal + medalD + G);
    if (look.name === 'center') pinR = pinL;
  } else if (shieldStart) pinL = bShield;
  // v3: with a left shield the name starts G after it, or past the top-left ornament (now drawn
  // under the shield), whichever is further: the text never runs over an ornament.
  const shieldGap = shieldStart ? Math.max(G, clear - (bShield + SHIELD_W * cq)) : G;
  const pin = pinL;
  const plateW = look.name === 'tag' ? W * 0.7 - 1.4 * cq : W - pinL - pinR;
  // Long names, in this order: (1) the clan gives way first (it shortens with an ellipsis and
  // can vanish: .cl flex-shrink 20, or the side column of the centred grid); (2) then the name
  // shrinks to 70% ('fit') or goes to two smaller lines ('wrap'); (3) then the ellipsis.
  // So the room the name may take is the plate without the clan.
  const nameRoom =
    look.name === 'center'
      ? shield
        ? (plateW - symW) / 2 - gap
        : plateW - 2 * (symW ? symW + gap : 0)
      : plateW - (symW ? symW + gap : 0) - (look.name === 'tag' ? 1.4 * cq : 0);
  const est = who.name.length * size * charW;
  let nameSize = size;
  let wrap = false;
  if (look.longName === 'fit' && est > nameRoom) nameSize = size * Math.max(0.7, nameRoom / est);
  else if (look.longName === 'wrap' && est > nameRoom) {
    wrap = true;
    nameSize = Math.min(size, 0.98 * cq);
  }
  const nameW = wrap ? Math.min(nameRoom, (est * nameSize) / size / 1.6) : Math.min(nameRoom, (est * nameSize) / size);
  const subW = sub ? sub.length * subSize * (subIsPlayer ? 0.5 : 0.62) : 0;
  const nameStyle = `font-family:${fontFamily};font-size:${r2(nameSize)}px`;
  const textColor = light ? '#2b1d10' : '#ece6dc';
  const subColor = light ? '#6a4a2a' : '#b3abbb';
  const shieldTop = shieldStart ? bShield - plateTop : Li + G - plateTop;
  const symHtml = look.symbol === 'none' || look.symbol === 'medal' ? '' : shield ? `<span class="ob-badge" data-m="sym" style="width:${r2(SHIELD_W * cq)}px;height:${r2(SHIELD_H * cq)}px;align-self:start;margin-top:${r2(shieldTop)}px;background:linear-gradient(160deg,${colors[0]},${shade(colors[0], -0.6)})"><i style="inset:${r2(0.14 * cq)}px"></i>${symArt(symC, 1.5 * cq)}</span>` : look.symbol === 'drop' ? `<span class="ob-drop" data-m="sym" style="width:${r2(dropS)}px;height:${r2(dropS)}px;translate:0 ${r2(dropS * (DROP_BOX - 1) / 2)}px">${symArt('#1a0508', 0.625 * dropS)}</span>` : symArt(symC, plateSym).replace('class="ob-sym"', 'class="ob-sym" data-m="sym"');
  const nm = `<span class="ob-nm${wrap ? ' wrap' : ''}" style="${nameStyle};color:${textColor}${th === 'neon' ? `;text-shadow:0 0 ${r2(0.5 * cq)}px ${colors[0]},0 0 ${r2(0.1 * cq)}px #fff` : th === 'vitae' ? `;text-shadow:0 0 ${r2(0.6 * cq)}px #7a0c12` : look.band === 'none' && look.name !== 'tag' ? `;text-shadow:0 0 ${r2(0.3 * cq)}px #000,0 0 ${r2(0.8 * cq)}px #000` : ''}">${who.name}</span>`;
  const subHtml = sub ? `<span class="ob-sub${subIsPlayer ? ' player' : ''}" style="font-size:${r2(subIsPlayer ? subSize * 1.12 : subSize)}px;color:${subColor}">${sub}</span>` : '';
  let plateStyle = `left:${r2(pinL)}px;right:${r2(pinR)}px;top:${r2(plateTop)}px;height:${r2(plateH)}px;gap:${r2(shieldStart ? shieldGap : gap)}px`;
  const plateCls = `ob-plate pos-${look.name}`;
  // Centred name without the shield: the side columns keep at least the symbol's room, so a
  // long name never covers the symbol and really wraps ('wrap') or shrinks ('fit') in the
  // middle; the clan on the right gives way first (proposal for overlay.css, see HANDOFF).
  if (look.name === 'center' && !shield && symW) plateStyle += `;grid-template-columns:minmax(${r2(symW + gap)}px,1fr) minmax(0,auto) minmax(${r2(symW + gap)}px,1fr)`;
  if (look.name === 'tag') {
    // The tag sits on the line, 1.1 cqw from the webcam's edge, or past the ornament.
    plateStyle = `left:${r2(Math.max(side + 1.1 * cq, look.band === 'none' && clear && opts.ornLine ? ix + clear : clear))}px;top:${r2(iy - 1.05 * cq)}px;height:${r2(2.1 * cq)}px;max-width:70%;padding:0 ${r2(0.9 * cq)}px 0 ${r2(0.5 * cq)}px;gap:${r2(0.5 * cq)}px;background:rgba(12,10,15,.94);box-shadow:0 0 0 ${r2(0.1 * cq)}px ${colors[0]},0 ${r2(0.2 * cq)}px ${r2(0.8 * cq)}px #000a`;
  }
  let plateInner;
  if (look.name === 'center') {
    if (shield) plateInner = `<span class="c1">${nm}</span><span class="c2" style="align-self:start">${symHtml}</span><span class="c3">${subHtml}</span>`;
    else plateInner = `<span class="c1">${symHtml}</span><span class="c2">${nm}</span><span class="c3">${subHtml}</span>`;
  } else plateInner = symHtml + nm + subHtml;
  const plate = `<div class="${plateCls}" style="${plateStyle}">${plateInner}</div>`;
  const medal = look.symbol === 'medal' ? `<div class="ob-medal" data-m="sym" data-ring="${r2(0.46 * cq)}" style="left:${r2(bMedal + 0.46 * cq)}px;top:${r2(bMedal + 0.46 * cq)}px;width:${r2(3.6 * cq)}px;height:${r2(3.6 * cq)}px;box-shadow:0 0 0 ${r2(0.14 * cq)}px #0c080e,0 0 0 ${r2(0.26 * cq)}px ${colors[0]},0 0 0 ${r2(0.38 * cq)}px #0c080e,0 0 0 ${r2(0.46 * cq)}px ${colors[0]},0 ${r2(0.3 * cq)}px ${r2(0.9 * cq)}px #000a">${symArt(symC, 2.3 * cq)}</div>` : '';

  // Text boxes the texture keeps out of (the plate's text, the trackers' cells).
  const holes = [];
  const hole = (x, y, bw, bh) => holes.push([x - 0.35 * cq, y, bw + 0.7 * cq, bh]);
  // Holes run the band's full height and fade out at their ends, so they read as a calm
  // field behind the words, not as boxes.
  const textH = top;
  const ty = 0;
  if (look.name === 'left') {
    hole(pin, ty, (symW ? symW + gap : 0) + nameW + (subW ? gap + subW : 0), textH);
  } else if (look.name === 'center') {
    const mid = W / 2;
    if (shield) hole(mid - symW / 2 - gap - nameW, ty, nameW + gap + symW + gap + subW, textH);
    else hole(mid - nameW / 2 - (symW ? symW + gap : 0), ty, nameW + 2 * (symW ? symW + gap : 0) + (subW ? gap + subW : 0), textH);
  }

  // The portrait in the bottom-left corner. The Storyteller's frame has none (frame.js).
  const fs = (compact ? 4.8 : 5.8) * cq * [0.66, 0.83, 1, 1.17, 1.34][look.portraitSize - 1];
  // v2: the ring's outer edge is the corner piece's box: the same inset on the start side and
  // at the bottom (cornerInset), whatever the shape, size, corners or band.
  const fw = r2(Math.max(1.5, look.line * 0.07 * cq));
  // Elysium's round portrait has a second, thin ring (r = fs/2 + 2.4 fw, stroke fw/2.5): the
  // corner piece is the whole drawing, so its outer edge counts, 2.6 fw from the picture.
  const ringOut = th === 'elysium' && look.portrait === 'round' ? fw * 2.6 : fw;
  const faceD = fs + 2 * ringOut;
  const bFace = straddle ? -X : cornerInset(il, faceD, look.portrait === 'none' ? 'round' : look.portrait, cq);
  const faceLeft = bFace + ringOut;
  const faceTop = H - bFace - ringOut - fs;
  let face = '';
  if (hasFace) {
    const shape = look.portrait === 'octagon' ? 'clip-path:polygon(29% 0,71% 0,100% 29%,100% 71%,71% 100%,29% 100%,0 71%,0 29%)' : look.portrait === 'rounded' ? 'border-radius:22%' : 'border-radius:50%';
    let ringSvg;
    const pad = 0.6 * cq;
    if (look.portrait === 'round') {
      ringSvg = `<circle cx="${r2(fs / 2)}" cy="${r2(fs / 2)}" r="${r2(fs / 2 + fw / 2)}" fill="none" stroke="${A}" stroke-width="${fw}"/>`;
      if (th === 'elysium') ringSvg += `<circle cx="${r2(fs / 2)}" cy="${r2(fs / 2)}" r="${r2(fs / 2 + fw * 2.4)}" fill="none" stroke="${A}" stroke-width="${r2(fw / 2.5)}" opacity=".8"/>`;
    } else if (look.portrait === 'rounded') {
      ringSvg = `<rect x="${r2(-fw / 2)}" y="${r2(-fw / 2)}" width="${r2(fs + fw)}" height="${r2(fs + fw)}" rx="${r2(fs * 0.22 + fw / 2)}" fill="none" stroke="${A}" stroke-width="${fw}"/>`;
    } else {
      const a = 0.29 * fs;
      const k = fw / 2;
      const s = k * 0.41;
      ringSvg = `<path d="M${r2(a - s)} ${r2(-k)}H${r2(fs - a + s)}L${r2(fs + k)} ${r2(a - s)}V${r2(fs - a + s)}L${r2(fs - a + s)} ${r2(fs + k)}H${r2(a - s)}L${r2(-k)} ${r2(fs - a + s)}V${r2(a - s)}Z" fill="none" stroke="${A}" stroke-width="${fw}"/>`;
    }
    face =
      `<div class="ob-face" style="left:${r2(faceLeft)}px;top:${r2(faceTop)}px;width:${r2(fs)}px;height:${r2(fs)}px;${shape}">${faceArt(who.hue)}</div>` +
      `<svg class="ob-ring" data-m="face" data-fw="${fw}" data-out="${r2(ringOut)}" style="left:${r2(faceLeft - pad)}px;top:${r2(faceTop - pad)}px" width="${r2(fs + 2 * pad)}" height="${r2(fs + 2 * pad)}" viewBox="${r2(-pad)} ${r2(-pad)} ${r2(fs + 2 * pad)} ${r2(fs + 2 * pad)}"${glow}>${ringSvg}</svg>`;
  }

  // The bottom band: the trackers as overlay.css draws them (.rail.num: four .nb cells with
  // icon and full label, 0.72 cqw; value 2 cqw; Hunger #ff6b70 at 1.6 cqw), or the
  // Storyteller's Masquerade row (.st .trk). Compact slots zoom the rail to 0.8, as today.
  // Its left and right: 0.5 cqw from the webcam (past the portrait), or past the ornament.
  const z = compact ? 0.8 : 1;
  const boxed = light || look.band === 'none';
  const edge = boxed ? 1.1 * cq : th === 'elysium' ? 1.6 * cq : 0.5 * cq;
  // v2: the first cell's line (or the box, without a band) starts G after the portrait's ring;
  // both ends otherwise G from the line or past the ornament. Unboxed, the rail fills the band
  // between the webcam line and the innermost line; boxed, it rests G above the bottom, level
  // with the portrait.
  void edge;
  const padX = boxed ? 0 : 0.2 * cq;
  // The rail's ends keep clear of the bottom ornaments, the theme's own curls and studs too. v3:
  // the bottom-left one is drawn under the portrait, so the first cell starts G after the ring or
  // past that ornament, whichever is further (the portrait is wider at every size measured).
  const railClear = ornClear(look, W, cq, compact, { countOwn: true });
  const railL = (hasFace ? Math.max(bFace + faceD + G, railClear) : Math.max(baseIn, railClear)) - padX;
  const railR = Math.max(Li + G, railClear) - padX;
  const tr = who.trackers || { h: [8, 8], w: [5, 5], v: [10, 10], hu: 0, m: 6 };
  const ICON = {
    health: '<path d="M12 21.3s-8.3-5-10-10.3C.8 7 3.4 3.4 7 3.4c2.1 0 3.8 1.1 5 2.8 1.2-1.7 2.9-2.8 5-2.8 3.6 0 6.2 3.6 5 7.6-1.7 5.3-10 10.3-10 10.3z"/>',
    willpower: '<circle cx="8" cy="8.5" r="4.6"/><circle cx="16" cy="8.5" r="4.6"/><circle cx="5.4" cy="13.4" r="4"/><circle cx="18.6" cy="13.4" r="4"/><circle cx="9.4" cy="16" r="3.8"/><circle cx="14.6" cy="16" r="3.8"/><path class="fold" d="M12 4.6v15M8.2 7.1c1.3.3 2 1.3 1.9 2.6M4.1 12.6c1.4-.6 2.9-.3 3.8.8M7.5 17.1c.4-1.3 1.6-2 2.9-1.9M15.8 7.1c-1.3.3-2 1.3-1.9 2.6M19.9 12.6c-1.4-.6-2.9-.3-3.8.8M16.5 17.1c-.4-1.3-1.6-2-2.9-1.9"/>',
    vitae: '<path d="M12 1.8C12 1.8 4.6 10 4.6 15.1a7.4 7.4 0 0 0 14.8 0C19.4 10 12 1.8 12 1.8z"/><path class="shine" d="M8.6 14.6c0 2.1 1.2 3.8 3 4.4-.3.3-.9.4-1.4.3-1.6-.5-2.7-2.3-2.5-4.3.1-.9.4-1.8.9-2.6.1.7 0 1.5 0 2.2z"/>',
    humanity: '<path d="M9.4 22.4c.3-2 .2-3.4-.9-4.6C6.6 15.9 5.3 13.6 5.3 10.6 5.3 6 8.8 2.3 13.4 2.3c3.6 0 6.2 2.2 6.5 5.5l.1.9 1.7 3.2c.2.4 0 .8-.4.9l-1.2.3v1.7c0 .4-.2.6-.5.7l-.4.1.4.6c.2.3 0 .7-.3.8l-.3.1.2 1c.2 1-.5 1.9-1.6 2l-2.6.1.5 2.2z"/>',
  };
  const TC = { health: '#e9dfcc', willpower: '#9fb4e6', vitae: '#c0262d', humanity: '#3fae4a' };
  // v4: the short forms, used only when the whole label does not fit at LABEL_MIN (FIT_JS).
  const SHORT = { health: ['Health', 'Health'], willpower: ['Willpower', 'Will'], vitae: ['Vitae', 'Vitae'], humanity: ['Humanity', 'Hum.'] };
  const railW = W - railL - railR;
  const railTop = iy + h + line; // the webcam line's outer edge (the ring is centred at + line/2)
  const railBottom = hasFace ? bFace : look.band === 'none' ? side - line / 2 : Li + G;
  let railInner;
  if (isSt) {
    let boxes = '';
    for (let i = 0; i < 10; i++) boxes += `<i class="${i < 3 ? 'on' : ''}"></i>`;
    railInner = `<div class="ob-masq" style="gap:${r2(0.5 * cq * z)}px"><span style="font-size:${r2(1 * cq * z)}px">Masquerade</span><span class="bar" style="gap:${r2(0.3 * cq * z)}px;--seg:${r2(1.9 * cq * z)}px;--segh:${r2(0.9 * cq * z)}px">${boxes}</span><b style="font-size:${r2(1.6 * cq * z)}px;margin-left:${r2(0.8 * cq * z)}px">3/10</b></div>`;
    hole(railL, iy + h, railW - 0.7 * cq, bottom);
  } else {
    const cells = [
      ['health', 'Health', tr.h[0], `/${tr.h[1]}`, ''],
      ['willpower', 'Willpower', tr.w[0], `/${tr.w[1]}`, ''],
      ['vitae', 'Vitae · Hunger', tr.v[0], `/${tr.v[1]}`, `<span class="nx hunger"><b class="hn${tr.hu ? '' : ' none'}" style="font-size:${r2(1.6 * cq * z)}px">${tr.hu}</b></span>`],
      ['humanity', 'Humanity', tr.m, '', ''],
    ];
    // v3: every value shows whole in its own cell (a cell is never narrower than its value). v4:
    // whether the cells drop their «/max» is decided by measuring, in FIT_JS (the four values, with
    // Hunger, plus 3 × RAIL_GAP against the rail's inner width, after the fonts have loaded), not here.
    // v2: content-sized columns spread over the rail (space-between), so the long label
    // (Vitae · Hunger) takes the room the short ones leave; it only clips when all four do not fit.
    const est = cells.map(([, label, val, max, extra]) => Math.max((1.55 + label.length * 0.62) * 0.72 * cq * z, (String(val).length * 1.0 + (max ? max.length * 0.5 : 0) + (extra ? 1.1 : 0)) * cq * z + 0.7 * cq * z));
    const free = Math.max(0, (railW - 2 * padX - est.reduce((a, b) => a + b, 0)) / 3);
    let cx = railL + padX;
    railInner = cells
      .map(([kind, label, val, max, extra], i) => {
        hole(cx, iy + h, est[i], bottom);
        cx += est[i] + free;
        return `<div class="nb" style="border-left:${r2(0.16 * cq * z)}px solid ${TC[kind]};padding-left:${r2(0.55 * cq * z)}px;column-gap:${r2(0.4 * cq * z)}px"><span class="nl" style="font-size:${r2(0.72 * cq * z)}px"><span class="nlt"><svg class="ico" viewBox="0 0 24 24" style="color:${TC[kind]}" aria-hidden="true">${ICON[kind]}</svg><span class="nlx" data-full="${label}" data-s1="${SHORT[kind][0]}" data-s2="${SHORT[kind][1]}">${label}</span></span></span><span class="nv" style="font-size:${r2(2 * cq * z)}px;color:${TC[kind]}">${val}${max ? `<small style="font-size:${r2(1.05 * cq * z)}px;margin-left:${r2(0.15 * cq * z)}px">${max}</small>` : ''}</span>${extra}</div>`;
      })
      .join('');
  }
  const railStyle = boxed
    ? `left:${r2(railL)}px;right:${r2(railR)}px;bottom:${r2(railBottom)}px;padding:${r2(0.35 * cq)}px ${r2(0.6 * cq)}px;border-radius:${r2(0.8 * cq)}px;background:rgba(12,10,15,.9);box-shadow:0 0 0 ${r2(0.08 * cq)}px ${rgba(colors[0], 0.7)}`
    : `left:${r2(railL)}px;right:${r2(railR)}px;top:${r2(railTop)}px;height:${r2(H - Li - railTop)}px;padding:0 ${r2(padX)}px`;
  const rail = `<div class="ob-rail${isSt ? ' st' : ''}" data-m="rail" data-cq="${r2(cq)}" data-z="${z}" style="${railStyle};gap:0 ${r2((isSt ? 1 : RAIL_GAP) * cq * z)}px">${railInner}</div>`;

  // The mask that keeps the texture out of the text boxes.
  if (look.band !== 'none' && look.texture !== 'none') {
    defs += `<linearGradient id="${id}f"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="#000"/><stop offset=".78" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>`;
    defs += `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${r2(W)}" height="${r2(H)}"><rect width="${r2(W)}" height="${r2(H)}" fill="#fff"/>${holes.map(([x, y, bw, bh]) => `<rect x="${r2(x - 0.8 * cq)}" y="${r2(y)}" width="${r2(Math.max(0, bw) + 1.6 * cq)}" height="${r2(bh)}" fill="url(#${id}f)"/>`).join('')}</mask>`;
  }

  const camOff = who.cam === 'off';
  // Webcam off: VDO.Ninja is transparent, so the 16:9 portrait under it fills the frame; the
  // round portrait stays in its corner. The dashed note is the mockup's, not the stream's.
  const offNote = camOff ? `<span class="ob-offnote" style="font-size:${r2(Math.max(11, 0.62 * cq))}px">Webcam spenta: ritratto 16:9</span>` : '';
  const cam = `<div class="ob-cam${camOff ? ' off' : ''}" style="left:${r2(ix)}px;top:${r2(iy)}px;width:${r2(w)}px;height:${r2(h)}px;clip-path:path('${rectPath(0, 0, w, h, camR, camKind)}')">${camArt(who.hue, w, h, who.cam === 'blank' ? 'blank' : camOff)}${offNote}</div>`;
  const svg = `<svg class="ob-chrome" width="${r2(W)}" height="${r2(H)}" viewBox="0 0 ${r2(W)} ${r2(H)}" aria-hidden="true"><defs>${defs}</defs>${under}${motion}<g${glow}>${lines}</g></svg>`;
  return `<div class="ob v2 th-${th}${compact ? ' compact' : ''}${look.texture !== 'none' && look.band !== 'none' && !light ? ' tex' : ''}" style="left:${r2(slot.x + margin)}px;top:${r2(slot.y + margin)}px;width:${r2(W)}px;height:${r2(H)}px">${cam}${svg}${plate}${medal}${face}${rail}</div>`;
}

/**
 * v4, the label rule (decided, question 9: «scalerei le label per renderle visibili nel block»).
 * The four tracker labels of a rail share one size: the largest, up to today's 0.72 cqw (× 0.8
 * on compact slots), at which every label shows whole in its cell and the rail does not overflow.
 * The values keep their size. Never below LABEL_MIN (0.5 cqw on screen: 9.6 px at 1080p, 12.8 px
 * at 1440p, compact slots included). Only if the whole labels do not fit at LABEL_MIN, a short
 * form, step by step, each step from the full size again: (1) «Vitae · Hunger» → «Vitae» (the
 * Hunger number stays, red, beside the value); (2) «Willpower» → «Will», «Humanity» → «Hum.»;
 * (3) the icon alone. Never a clipped label. frames.js does the same once per draw, after the
 * fonts have loaded (document.fonts.ready), with scrollWidth / clientWidth.
 */
export const LABEL_MIN = 0.5;
/** v4: the least room between two tracker cells (space-between spreads the rest), cqw × zoom; was 1. */
export const RAIL_GAP = 0.6;
export const FIT_JS = `(function () {
  function fit(rail) {
    var cq = +rail.dataset.cq, z = +rail.dataset.z, base = 0.72 * cq * z, min = ${LABEL_MIN} * cq;
    var nls = [].slice.call(rail.querySelectorAll('.nl'));
    if (!nls.length) return;
    function set(f) { nls.forEach(function (n) { n.style.fontSize = f + 'px'; }); }
    function ok() {
      return nls.every(function (n) { var t = n.querySelector('.nlt'); return t.scrollWidth <= t.clientWidth + 0.5; }) && rail.scrollWidth <= rail.clientWidth + 0.5;
    }
    function form(lv) {
      nls.forEach(function (n) { var x = n.querySelector('.nlx'); x.textContent = lv === 0 ? x.dataset.full : lv === 1 ? (x.dataset.full.indexOf('Vitae') === 0 ? x.dataset.s1 : x.dataset.full) : lv === 2 ? x.dataset.s2 : ''; });
    }
    function done(f, lv) { rail.dataset.label = (f / cq).toFixed(3); rail.dataset.form = lv; }
    // v4, «/max» (decision 5): decided by layout, not by an estimate. With the labels at their
    // smallest (the icon alone at LABEL_MIN), the four cells with their values, «/max» and the
    // Hunger number, and the rail's three least gaps, must fit the rail's inner width
    // (rail.scrollWidth <= clientWidth). If they do not, every cell drops its «/max».
    var maxes = [].slice.call(rail.querySelectorAll('.nv small'));
    maxes.forEach(function (m) { m.style.display = ''; });
    form(3);
    set(min);
    var noMax = !ok();
    if (noMax) maxes.forEach(function (m) { m.style.display = 'none'; });
    rail.dataset.nomax = noMax ? '1' : '0';
    for (var lv = 0; lv < 4; lv++) {
      form(lv);
      set(base);
      if (ok()) return done(base, lv);
      set(min);
      if (!ok()) continue;
      var lo = min, hi = base;
      for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; set(mid); if (ok()) lo = mid; else hi = mid; }
      set(lo);
      return done(lo, lv);
    }
    // Not even the icons fit at LABEL_MIN: the frame is drawn too narrow for its rail. Never
    // hidden: measure.mjs and shoot.mjs fail on it, and ELDER.frames.thumbnail must not do this.
    done(min, 'fail');
  }
  // A rail inside a closed details is not laid out: it is fitted when its group opens.
  function run() { [].forEach.call(document.querySelectorAll('.ob-rail[data-cq]:not(.st)'), function (r) { if (!r.closest('details:not([open])')) fit(r); }); document.documentElement.dataset.fitted = '1'; }
  document.addEventListener('toggle', function (e) { if (e.target.open) run(); }, true);
  run();
  // Again once the fonts are in (fonts.ready can resolve before a font has started to load).
  if (document.fonts) { document.fonts.ready.then(run); document.fonts.addEventListener('loadingdone', run); }
  window.elderFit = run;
})();`;

/** CSS for the frames above, to inline once per page. */
export const FRAME_CSS = `
.ob{position:absolute;line-height:normal}
.ob>*{position:absolute}
.ob-cam{overflow:hidden;background:#000}
.ob-cam>svg{display:block}
.ob-chrome{left:0;top:0;overflow:visible;pointer-events:none}
.ob-plate{display:flex;align-items:center;min-width:0;z-index:2}
.ob-plate.pos-center{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:100%;align-items:center}
.ob-plate.pos-center>.c1{justify-self:end;display:flex;align-items:center;min-width:0;max-width:100%;overflow:hidden}
.ob-plate.pos-center>.c3{overflow:hidden;max-width:100%}
.ob.tex .ob-nm,.ob.tex .ob-sub{text-shadow:0 0 .25em #000,0 0 .6em #000}
.ob-plate.pos-center>.c2{display:flex;align-items:center;justify-content:center;min-width:0}
.ob-plate.pos-center>.c3{justify-self:start;display:flex;align-items:center;min-width:0}
.ob-plate.pos-tag{border-radius:99px;right:auto}
.ob-nm{line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;letter-spacing:.01em}
.ob-nm.wrap{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.02;overflow-wrap:anywhere}
.ob-sub{font-family:'Barlow Condensed','Arial Narrow',sans-serif;letter-spacing:.18em;text-transform:uppercase;white-space:nowrap;flex-shrink:20;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ob-sub.player{text-transform:none;letter-spacing:.04em;font-weight:500}
.ob-sym{flex:none;display:block}
.ob-badge{position:relative;flex:none;display:grid;place-items:center;clip-path:polygon(0 0,100% 0,100% 62%,50% 100%,0 62%)}
.ob-badge>i{position:absolute;background:linear-gradient(#24202a,#0c0a0e);clip-path:polygon(0 0,100% 0,100% 62%,50% 100%,0 62%)}
.ob-badge>svg{position:relative;margin-bottom:22%}
.ob-drop{flex:none;border-radius:50% 0 50% 50%;rotate:-45deg;display:grid;place-items:center;background:radial-gradient(circle at 35% 35%,#e0303a,#6a0810)}
.ob-drop>svg{rotate:45deg}
.ob-medal{z-index:4;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 40% 35%,#2a1f2e,#0c080e)}
.ob-face{z-index:3;overflow:hidden;background:#120f15;box-shadow:0 0 12px rgba(0,0,0,.7)}
.ob-face>svg{display:block}
.ob-ring{z-index:4;overflow:visible}
.ob-rail{z-index:2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-content:center;font-family:'Barlow Condensed','Arial Narrow',sans-serif;color:#ece6dc}
.ob-rail.st{grid-template-columns:1fr}
.ob.v2 .ob-rail:not(.st){grid-template-columns:repeat(4,minmax(0,auto));justify-content:space-between}
/* v3: a cell is never narrower than its value (and Vitae's Hunger number); only the label clips.
   The label's own grid makes its min-content 0 and its max-content the whole label, so the
   content-sized columns still give the long label the room the short ones leave. */
.ob.v2 .ob-rail:not(.st):has(.nlt){grid-template-columns:repeat(4,auto)}
.ob.v2 .nb:has(.nlt){min-width:auto}
.nl:has(>.nlt){display:grid;grid-template-columns:minmax(0,max-content);overflow:visible}
.nl>.nlt{overflow:hidden;white-space:nowrap}
.ob.v2 .nl{line-height:1}
.ob.v2 .nv,.ob.v2 .nx{line-height:.8}
.nb{display:grid;grid-template-columns:auto 1fr;grid-template-areas:'l l' 'v x';align-items:baseline;min-width:0}
.nl{grid-area:l;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-transform:uppercase;opacity:.85;line-height:1.2}
.nl .ico{width:1em;height:1em;fill:currentColor;vertical-align:-.14em;margin-right:.3em;font-size:1.25em}
.nl .ico .shine{fill:rgba(255,255,255,.35)}
.nl .ico .fold{fill:none;stroke:rgba(0,0,0,.55);stroke-width:1.3;stroke-linecap:round}
.nv{grid-area:v;white-space:nowrap;font-weight:600;line-height:.95;font-variant-numeric:tabular-nums;text-shadow:0 0 .2em #000}
.nv small{font-weight:500;color:#ece6dc;opacity:.6}
.nx.hunger{grid-area:x;align-self:end;justify-self:start;margin-left:.2em}
.nx.hunger .hn{font-weight:600;color:#ff6b70;font-variant-numeric:tabular-nums;text-shadow:0 0 .25em #000}
.nx.hunger .hn.none{opacity:.4}
.ob-masq{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center}
.ob-masq>span:first-child{letter-spacing:.12em;text-transform:uppercase;opacity:.85;text-shadow:0 0 .3em #000;white-space:nowrap}
.ob-masq .bar{display:flex;min-width:0}
.ob-masq .bar i{flex:1 1 0;min-width:0;max-width:var(--seg);height:var(--segh);background:rgba(255,255,255,.12)}
.ob-masq .bar i.on{background:linear-gradient(90deg,#c9a45c,#c0262d)}
.ob-masq b{font-weight:600;font-variant-numeric:tabular-nums}
.ob-cam.off .ob-offnote{position:absolute;right:.6em;bottom:.6em;padding:.15em .6em;border:1px dashed #f0b86e;border-radius:4px;background:rgba(18,16,20,.85);color:#f0b86e;font:600 1em/1.3 system-ui,sans-serif;white-space:nowrap}
`;
