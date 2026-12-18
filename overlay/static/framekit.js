/* global window */
// The frames' measures and drawings without the page (#126): the spacing rule G, the corner
// ornaments, the band textures and the tracker labels' fit. Pure functions, in cqw and px; the
// drawings are lists of [tag, attributes] for frames.js to make with the DOM (no markup from
// strings, Invariant 3). design/126-cornici/HANDOFF.md is the spec; tools/lib.mjs the source of
// the ornament paths and texture tiles ported here. Loaded before frames.js, and in Node by
// tests/frameKit.test.ts.
'use strict';

(() => {
  const r2 = (n) => Math.round(n * 100) / 100;
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };

  /** The gap G, cqw: from the innermost frame line to a corner piece, and after it (rule G). */
  const GAP = 0.5;
  /** The clan symbol in the band (the drop's visible height too), cqw, on every theme. */
  const SYM_H = 1.25;
  /** The drop is a square with one sharp corner up: its box is this many times its side. */
  const DROP_BOX = 1.207;
  /** The shield, cqw: it reaches no lower into the webcam than before (HANDOFF rule 6). */
  const SHIELD_W = 3.2;
  const SHIELD_H = 2.6;
  /** The medallion's picture and the ring of box-shadow around it, cqw. */
  const MEDAL = 3.6;
  const MEDAL_RING = 0.46;
  /** The smallest tracker label on screen, cqw: 9.6 px at 1080p, 12.8 px at 1440p. */
  const LABEL_MIN = 0.5;
  /** Today's tracker label, cqw (× the rail's zoom on compact slots). */
  const LABEL_MAX = 0.72;
  /** The least room between two tracker cells, cqw × zoom (space-between spreads the rest). */
  const RAIL_GAP = 0.6;
  /** The name's size steps, × 1.45 cqw (1.25 on a tag); and the ornament's, × 1 cqw. */
  const NAME_SIZES = [0.8, 0.9, 1, 1.12, 1.25];
  const ORN_SIZES = [0.6, 0.8, 1, 1.25, 1.5];
  /** The name fonts (FRAME_NAME_FONTS): the seven families the scene loads already (AC15). */
  const NAME_FONTS = {
    fell: "'IM Fell English SC', Georgia, serif",
    cinzel: "'Cinzel', Georgia, serif",
    cormorant: "'Cormorant SC', Georgia, serif",
    playfair: "'Playfair Display SC', Georgia, serif",
    pirata: "'Pirata One', Georgia, serif",
    barlow: "'Barlow Condensed', 'Arial Narrow', sans-serif",
    oswald: "'Oswald', 'Arial Narrow', sans-serif",
  };

  /** The corner ornament each ready theme brings (`ornament: 'theme'`). */
  const THEME_ORNAMENT = {
    passe: 'none',
    elysium: 'curl',
    reliq: 'studs',
    filo: 'none',
    neon: 'none',
    vitae: 'none',
    gotico: 'arch',
    corte: 'laurel',
    bestiale: 'claw',
    occulto: 'sigil',
    camarilla: 'ankh',
    anarch: 'barbed',
    sabbat: 'thorns',
    barocco: 'acanthus',
    industriale: 'bolts',
    pergamena: 'flourish',
    vetrata: 'lead',
    noir: 'deco',
  };
  /** Each drawing's whole width in units, tails included: text keeps clear of all of it. */
  const ORN_REACH = {
    curl: 1.25,
    studs: 0.3,
    arch: 2.25,
    laurel: 2.3,
    claw: 2.05,
    sigil: 2.25,
    ankh: 2.25,
    barbed: 2.3,
    thorns: 2.35,
    acanthus: 2.9,
    bolts: 1.75,
    flourish: 2.35,
    lead: 2.25,
    deco: 2.25,
  };

  /** The band's corner radius (or cut), px: as frames.js has always drawn it. */
  const outerRadius = (look, cq) => look.radius * (look.corners === 'chamfer' ? 0.2 : 0.14) * cq;
  /** The webcam's own corner, px, and its kind (a notch is drawn round inside). */
  const camRadius = (look, cq) =>
    look.corners === 'notch' ? 0 : look.radius * (look.corners === 'chamfer' ? 0.15 : 0.05) * cq;

  /**
   * The ornament a look draws and how far, in units, text keeps from its corner (0: none). The
   * theme's own curls and studs never moved the plate (Elysium, Reliquiario): they count 0 there,
   * and count at the rail's end (`countOwn`), so the last cell never runs under them.
   */
  function ornamentOf(look, { countOwn = false } = {}) {
    const kind = look.ornament === 'theme' ? THEME_ORNAMENT[look.theme] || 'none' : look.ornament;
    const own =
      !countOwn &&
      look.ornament === 'theme' &&
      (look.theme === 'elysium' || look.theme === 'reliq');
    return { kind, reach: !kind || kind === 'none' || own ? 0 : ORN_REACH[kind] || 0 };
  }

  /** The ornament's unit, px: 1 cqw at size 3, × 0.75 on compact slots, never too big. */
  function ornUnit(look, W, cq, compact) {
    const s = cq * ORN_SIZES[(look.ornamentSize || 3) - 1] * (compact ? 0.75 : 1);
    return Math.min(s, (2.3 * cq) / 1.75, W / 16);
  }

  /**
   * How far the ornament's corner point sits in from the frame box's corner, px: past a cut
   * corner, inside a round or notched one. Without a band the box is the same (the ornaments
   * sit on its outer corners, decision 2), measured on the webcam's smaller corner.
   */
  function ornInset(kind, look, cq) {
    if (look.band === 'none') {
      const camR = camRadius(look, cq);
      const k = look.corners === 'chamfer' ? 0.35 : look.corners === 'square' ? 0 : 0.3;
      return camR * k + 0.2 * cq;
    }
    const k = look.corners === 'chamfer' ? 0.35 : look.corners === 'square' ? 0 : 0.3;
    return outerRadius(look, cq) * k + (kind === 'studs' ? 0.5 : 0.36) * cq;
  }

  /** From the frame box's edge, px, where text must start to keep clear of the ornament. */
  function ornClear(look, W, cq, compact, opts) {
    const { kind, reach } = ornamentOf(look, opts);
    if (!reach) return 0;
    return ornInset(kind, look, cq) + reach * ornUnit(look, W, cq, compact) + 0.3 * cq;
  }

  /**
   * The frame's innermost border line, which every inset is measured from: its stroke centre is
   * inset `k` px from the frame box's edge, with corner `r` and stroke width `sw` (HANDOFF rule
   * 1). Without a band the reference sits so that G from it lands on the webcam line's centre.
   * With leather its seam is the reference where it is the innermost line.
   */
  function innerLine(look, cq, side = 0.55 * cq) {
    const L = look.line * 0.06 * cq;
    const R = outerRadius(look, cq);
    const G = GAP * cq;
    const kind = look.corners;
    const at = (k, sw, r = R - k) => ({ k, r: Math.max(0, r), sw, kind });
    if (look.band === 'none') return { k: side - L / 2 - G, r: 0, sw: 0, kind: 'square' };
    let own;
    switch (look.theme) {
      case 'passe':
        own = at(L / 2, 0.07 * cq, R);
        break;
      case 'filo':
        own = at(0, 0, R);
        break;
      case 'elysium':
        own = at(0.48 * cq, L * 0.4);
        break;
      case 'reliq':
        own = at(0.36 * cq, L * 0.35, R - 0.36 * cq * 0.6);
        break;
      case 'neon':
      case 'vitae':
        own = at(L / 2, L * 0.5, R);
        break;
      case 'noir':
        own = at(0.42 * cq, L * 0.6);
        break;
      case 'vetrata':
        own = at(L / 2, L * 2.2, R);
        break;
      case 'anarch':
        own = at(L / 2, L * 0.8, R);
        break;
      case 'pergamena':
        own = at(0.4 * cq, L * 0.3);
        break;
      default:
        own = at(0.34 * cq, L * 0.35);
    }
    if (look.texture === 'leather') {
      const seam = { ...at(0.25 * cq, 0.06 * cq), seam: true };
      if (seam.k + seam.sw / 2 > own.k + own.sw / 2) return seam;
    }
    return own;
  }

  /** Where each portrait shape comes nearest its box's corner, along the diagonal, × its size. */
  const NEAR = { round: 0.1464, octagon: 0.145, rounded: 0.0644, square: 0 };

  /**
   * The inset, px, of a corner piece's box (ring included, `D` px wide) from the frame box's
   * edge, the same on both sides of its corner: G past the inner edge of the innermost line, and
   * more only where a round, cut or notched corner comes nearer than G along the diagonal
   * (HANDOFF rule 3).
   */
  function cornerInset(il, D, shape, cq) {
    const d = GAP * cq + il.sw / 2;
    const { k, r, kind } = il;
    let diag = 0;
    if (kind === 'chamfer' && r > 0) diag = k + r / 2 + d / Math.SQRT2;
    else if (kind === 'round' && r > d) diag = k + r - (r - d) / Math.SQRT2;
    else if (kind === 'notch' && r > 0) diag = k + (r + d) / Math.SQRT2;
    return Math.max(k + d, diag - (NEAR[shape] ?? 0) * D);
  }

  /** The four corners' places for an ornament on `box`, mirrored from the top-left one. */
  function ornamentCorners(box, inset) {
    const { x, y, w, h } = box;
    return [
      { corner: 'tl', x: x + inset, y: y + inset, sx: 1, sy: 1 },
      { corner: 'tr', x: x + w - inset, y: y + inset, sx: -1, sy: 1 },
      { corner: 'bl', x: x + inset, y: y + h - inset, sx: 1, sy: -1 },
      { corner: 'br', x: x + w - inset, y: y + h - inset, sx: -1, sy: -1 },
    ];
  }

  /**
   * Where everything in a themed frame goes (HANDOFF «The spacing rule G»), px, from the frame
   * box's top-left corner (the box the band fills, W × H; the webcam is at side, top). `g`:
   * {W, H, top, side, bottom, cq, compact, face (picture size, 0 for none), st (Storyteller)}.
   */
  function frameLayout(look, g) {
    const { W, H, top, side, bottom, cq, compact } = g;
    const G = GAP * cq;
    const L = look.line * 0.06 * cq;
    const il = innerLine(look, cq, side);
    const Li = il.k + il.sw / 2;
    const light = look.theme === 'pergamena';
    const none = look.band === 'none';
    // A centred name moves nothing when both ends keep clear of the theme's own curls or studs
    // too, and a long one then never reaches them; a left name keeps today's place.
    const clear = ornClear(look, W, cq, compact, { countOwn: look.name === 'center' });
    const railClear = ornClear(look, W, cq, compact, { countOwn: true });
    const baseIn = Math.max(Li + G, clear);

    // The plate fills the band from the innermost line to the webcam line's outer edge.
    const plateTop = none ? 0 : Li;
    const plateH = top - L - plateTop;
    const symMax = Math.max(0, plateH - G);
    const tag = look.name === 'tag';
    const sym = tag ? 1.4 * cq : Math.min(SYM_H * cq, symMax);
    const drop = (tag ? 1.4 * cq : Math.min(SYM_H * cq, symMax)) / DROP_BOX;

    const medalD = (MEDAL + 2 * MEDAL_RING) * cq;
    const bMedal = cornerInset(il, medalD, 'round', cq);
    const bShield = cornerInset(il, SHIELD_W * cq, 'square', cq);
    const medal = look.symbol === 'medal';
    const shieldStart = look.symbol === 'shield' && look.name === 'left';
    let pinL = baseIn;
    let pinR = baseIn;
    if (medal && !tag) {
      pinL = Math.max(baseIn, bMedal + medalD + G);
      if (look.name === 'center') pinR = pinL;
    } else if (shieldStart) pinL = bShield;
    const shieldGap = shieldStart ? Math.max(G, clear - (bShield + SHIELD_W * cq)) : 0;
    const shieldTop = shieldStart ? bShield - plateTop : Li + G - plateTop;

    // The portrait: its whole drawing G from the line on both sides of its corner.
    const fw = Math.max(1.5, look.line * 0.07 * cq);
    // The whole drawing counts: Elysium's second ring (r + 2.4 fw, stroke fw / 2.5) and
    // Reliquiario's second octagon (2.2 fw out, stroke fw / 3).
    const ringOut =
      look.theme === 'elysium' && look.portrait === 'round'
        ? fw * 2.6
        : look.theme === 'reliq' && look.portrait === 'octagon'
          ? fw * 2.37
          : fw;
    const hasFace = !!g.face && look.portrait !== 'none' && !g.st;
    const faceD = hasFace ? g.face + 2 * ringOut : 0;
    const bFace = hasFace ? cornerInset(il, faceD, look.portrait, cq) : 0;

    // The rail: from G after the portrait (or the line, or past an ornament) to the end.
    const boxed = light || none;
    const padX = boxed ? 0 : 0.2 * cq;
    const railL = (hasFace ? bFace + faceD + G : Math.max(Li + G, railClear)) - padX;
    const railStart = hasFace ? Math.max(railL, railClear - padX) : railL;
    const railR = Math.max(Li + G, railClear) - padX;
    const railTop = top + (H - top - bottom) + L;
    const railBottom = hasFace ? bFace : none ? side - L / 2 : Li + G;
    // The tag's start: 1.1 cqw from the webcam's edge, or past the ornament, or G after the
    // medallion's outer ring (the medallion sits over the tag's line in the corner).
    const tagLeft = Math.max(side + 1.1 * cq, clear, medal && tag ? bMedal + medalD + G : 0);
    return {
      il,
      Li,
      G,
      L,
      boxed,
      clear,
      plate: { top: plateTop, h: plateH, left: pinL, right: pinR, tagLeft, shieldGap, shieldTop },
      sym,
      drop,
      medal: { at: bMedal + MEDAL_RING * cq, d: medalD },
      shield: { b: bShield },
      face: hasFace ? { b: bFace, ring: ringOut, d: faceD, fw } : null,
      rail: {
        left: railStart,
        right: railR,
        top: railTop,
        h: H - Li - railTop,
        bottom: railBottom,
        padX,
      },
    };
  }

  /* ---------- the ornaments: lists of [tag, attributes] for the top-left corner ---------- */
  // Local units: x right, y down, the corner point at 0 0; `s` the unit, `P` the accent paint,
  // `w` the line width, `colors` the accent colours (for the stained glass).
  const path = (d, attrs) => ['path', { d, ...attrs }];
  const ORN = {
    curl(s, P, w) {
      const d =
        `M0 ${r2(s)}V${r2(s * 0.25)}Q0 0 ${r2(s * 0.25)} 0H${r2(s)}` +
        `M${r2(s * 0.22)} ${r2(s * 1.15)}C${r2(s * 0.22)} ${r2(s * 0.5)} ${r2(s * 0.5)} ${r2(s * 0.22)} ${r2(s * 1.15)} ${r2(s * 0.22)}` +
        `M${r2(s * 0.45)} ${r2(s * 0.75)}C${r2(s * 0.45)} ${r2(s * 0.55)} ${r2(s * 0.55)} ${r2(s * 0.45)} ${r2(s * 0.75)} ${r2(s * 0.45)}`;
      return [
        path(d, { fill: 'none', stroke: P, 'stroke-width': w, 'stroke-linecap': 'round' }),
        ['circle', { cx: r2(s * 1.15), cy: r2(s * 0.22), r: r2(s * 0.08), fill: P }],
        ['circle', { cx: r2(s * 0.22), cy: r2(s * 1.15), r: r2(s * 0.08), fill: P }],
      ];
    },
    studs(s, P) {
      return [
        [
          'circle',
          {
            cx: r2(s * 0.1),
            cy: r2(s * 0.1),
            r: r2(s * 0.18),
            fill: P,
            stroke: '#000',
            'stroke-width': r2(s * 0.05),
          },
        ],
      ];
    },
    arch(s, P, w) {
      let d = `M0 ${r2(s * 1.45)}V0H${r2(s * 2.2)}`;
      for (const x of [0.55, 1.25]) {
        const a = s * x;
        const b = a + s * 0.55;
        const m = (a + b) / 2;
        d += `M${r2(a)} ${r2(s * 1.15)}V${r2(s * 0.62)}Q${r2(a)} ${r2(s * 0.32)} ${r2(m)} ${r2(s * 0.2)}Q${r2(b)} ${r2(s * 0.32)} ${r2(b)} ${r2(s * 0.62)}V${r2(s * 1.15)}`;
      }
      d += `M${r2(s * 0.55)} ${r2(s * 1.15)}H${r2(s * 1.8)}`;
      return [
        path(d, { fill: 'none', stroke: P, 'stroke-width': w, 'stroke-linejoin': 'round' }),
        [
          'circle',
          {
            cx: r2(s * 0.26),
            cy: r2(s * 0.26),
            r: r2(s * 0.13),
            fill: 'none',
            stroke: P,
            'stroke-width': r2(w * 0.8),
          },
        ],
        ['circle', { cx: r2(s * 0.26), cy: r2(s * 0.26), r: r2(s * 0.04), fill: P }],
      ];
    },
    laurel(s, P, w) {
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
      const out = [
        path(
          `M${r2(p0[0] + s * 0.18)} ${r2(p0[1])}Q${r2(s * 0.18)} ${r2(s * 0.18)} ${r2(p2[0])} ${r2(s * 0.18)}`,
          { fill: 'none', stroke: P, 'stroke-width': r2(w * 0.7) },
        ),
      ];
      const L = s * 0.34;
      for (let i = 1; i <= 9; i++) {
        const t = i / 10;
        const [x0, y0] = at(t);
        const x = x0 + s * 0.18;
        const y = y0 + s * 0.18 * 0.9;
        const [tx, ty] = tan(t);
        const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
        for (const side of [-1, 1]) {
          out.push(
            path(
              `M0 0Q${r2(L * 0.5)} ${r2(-L * 0.32)} ${r2(L)} 0Q${r2(L * 0.5)} ${r2(L * 0.32)} 0 0Z`,
              { transform: `translate(${r2(x)} ${r2(y)}) rotate(${r2(ang + side * 38)})`, fill: P },
            ),
          );
        }
      }
      out.push(['circle', { cx: r2(s * 0.12), cy: r2(s * 0.12), r: r2(s * 0.1), fill: P }]);
      return out;
    },
    claw(s, P, w) {
      const out = [];
      for (let i = 0; i < 3; i++) {
        const x1 = s * (0.35 + i * 0.42);
        const y1 = s * 0.12;
        const x2 = x1 + s * 0.75;
        const y2 = s * 1.4;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const o = s * 0.11;
        out.push(
          path(
            `M${r2(x1)} ${r2(y1)}Q${r2(mx + o)} ${r2(my - o * 0.6)} ${r2(x2)} ${r2(y2)}Q${r2(mx - o * 0.3)} ${r2(my + o * 0.2)} ${r2(x1)} ${r2(y1)}Z`,
            { fill: P },
          ),
        );
      }
      out.push(
        path(`M0 ${r2(s * 1.2)}V0H${r2(s * 0.7)}`, {
          fill: 'none',
          stroke: P,
          'stroke-width': r2(w * 0.8),
        }),
      );
      return out;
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
      return [
        [
          'circle',
          { cx: r2(cx), cy: r2(cy), r: r2(R), fill: 'none', stroke: P, 'stroke-width': w },
        ],
        path(
          `M${tri}Z${ticks}M${r2(cx + R * 1.3)} ${r2(cy)}H${r2(s * 2.2)}M${r2(s * 1.95)} ${r2(cy - s * 0.15)}V${r2(cy + s * 0.15)}`,
          { fill: 'none', stroke: P, 'stroke-width': r2(w * 0.7) },
        ),
        ['circle', { cx: r2(cx), cy: r2(cy), r: r2(s * 0.08), fill: P }],
      ];
    },
    ankh(s, P, w) {
      const x = s * 0.6;
      return [
        [
          'ellipse',
          {
            cx: r2(x),
            cy: r2(s * 0.38),
            rx: r2(s * 0.18),
            ry: r2(s * 0.25),
            fill: 'none',
            stroke: P,
            'stroke-width': r2(w * 1.1),
          },
        ],
        path(
          `M${r2(x)} ${r2(s * 0.63)}V${r2(s * 1.5)}M${r2(x - s * 0.32)} ${r2(s * 0.76)}H${r2(x + s * 0.32)}`,
          { fill: 'none', stroke: P, 'stroke-width': r2(w * 1.3), 'stroke-linecap': 'round' },
        ),
        path(
          `M${r2(x + s * 0.5)} ${r2(s * 0.76)}H${r2(s * 2.2)}M${r2(x + s * 0.5)} ${r2(s * 0.9)}H${r2(s * 1.8)}`,
          { fill: 'none', stroke: P, 'stroke-width': r2(w * 0.6), opacity: 0.8 },
        ),
      ];
    },
    barbed(s, P, w) {
      let d = '';
      const L = s * 2.2;
      const V = s * 1.6;
      for (const phase of [0, Math.PI]) {
        d += `M${r2(s * 0.2)} ${r2(V)}`;
        for (let y = V; y >= s * 0.2; y -= s * 0.1) {
          d += `L${r2(s * 0.2 + Math.sin(y / (s * 0.25) + phase) * s * 0.06)} ${r2(y)}`;
        }
        for (let x = s * 0.2; x <= L; x += s * 0.1) {
          d += `L${r2(x)} ${r2(s * 0.2 + Math.sin(x / (s * 0.25) + phase) * s * 0.06)}`;
        }
      }
      let barbs = '';
      const b = s * 0.17;
      for (const x of [0.8, 1.45, 2.05]) {
        const cx = s * x;
        const cy = s * 0.2;
        barbs += `M${r2(cx - b)} ${r2(cy - b)}L${r2(cx + b)} ${r2(cy + b)}M${r2(cx + b)} ${r2(cy - b)}L${r2(cx - b)} ${r2(cy + b)}`;
      }
      barbs += `M${r2(s * 0.2 - b)} ${r2(s * 1.05 - b)}L${r2(s * 0.2 + b)} ${r2(s * 1.05 + b)}M${r2(s * 0.2 + b)} ${r2(s * 1.05 - b)}L${r2(s * 0.2 - b)} ${r2(s * 1.05 + b)}`;
      return [
        path(d, { fill: 'none', stroke: P, 'stroke-width': r2(w * 0.6) }),
        path(barbs, {
          fill: 'none',
          stroke: P,
          'stroke-width': r2(w * 0.8),
          'stroke-linecap': 'round',
        }),
      ];
    },
    thorns(s, P, w) {
      const pts = [];
      const p0 = [s * 0.15, s * 1.6];
      const p1 = [s * 0.15, s * 0.15];
      const p2 = [s * 2.2, s * 0.15];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        pts.push([
          (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
          (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
        ]);
      }
      const out = [
        path(`M${pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L')}`, {
          fill: 'none',
          stroke: P,
          'stroke-width': r2(w),
          'stroke-linecap': 'round',
        }),
      ];
      pts.forEach(([x, y], i) => {
        if (i % 3 !== 1 || i > 19) return;
        const [nx, ny] = pts[i + 1];
        const ang = Math.atan2(ny - y, nx - x);
        const side = (i / 3) % 2 < 1 ? -1 : 1;
        const len = s * 0.32;
        const n = ang + side * (Math.PI / 2.6);
        const bw = s * 0.08;
        out.push(
          path(
            `M${r2(x - Math.cos(ang) * bw)} ${r2(y - Math.sin(ang) * bw)}L${r2(x + Math.cos(n) * len)} ${r2(y + Math.sin(n) * len)}L${r2(x + Math.cos(ang) * bw)} ${r2(y + Math.sin(ang) * bw)}Z`,
            { fill: P },
          ),
        );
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
        path(
          `M0 0C${r2(L * 0.3)} ${r2(-L * 0.35)} ${r2(L * 0.8)} ${r2(-L * 0.3)} ${r2(L)} 0C${r2(L * 0.7)} ${r2(L * 0.12)} ${r2(L * 0.3)} ${r2(L * 0.2)} 0 0Z`,
          { transform: `translate(${r2(x)} ${r2(y)}) rotate(${a})`, fill: P },
        );
      return [
        path(d, {
          fill: 'none',
          stroke: P,
          'stroke-width': r2(w * 1.1),
          'stroke-linecap': 'round',
        }),
        leaf(s * 0.12, s * 0.9, -70, s * 0.55),
        leaf(s * 0.75, s * 0.12, -20, s * 0.55),
        leaf(s * 2.5, s * 0.3, 40, s * 0.45),
        ['circle', { cx: r2(s * 1.9), cy: r2(s * 0.5), r: r2(s * 0.09), fill: P }],
        ['circle', { cx: r2(s * 1.35), cy: r2(s * 0.72), r: r2(s * 0.07), fill: P }],
      ];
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
      const out = [
        path(
          `M0 0H${r2(s * 1.7)}L${r2(s * 1.3)} ${r2(s * 0.42)}H${r2(s * 0.42)}V${r2(s * 1.3)}L0 ${r2(s * 1.7)}Z`,
          { fill: P, opacity: 0.28, stroke: P, 'stroke-width': r2(w * 0.6) },
        ),
      ];
      for (const [x, y] of [
        [0.24, 0.24],
        [1.05, 0.2],
        [0.2, 1.05],
      ]) {
        out.push(
          path(hex(s * x, s * y, R), { fill: P, stroke: '#000', 'stroke-width': r2(s * 0.04) }),
          path(`M${r2(s * x - R * 0.55)} ${r2(s * y)}H${r2(s * x + R * 0.55)}`, {
            stroke: '#000',
            'stroke-width': r2(s * 0.05),
            opacity: 0.6,
          }),
        );
      }
      return out;
    },
    flourish(s, P, w) {
      const d1 = `M0 ${r2(s * 1.5)}C0 ${r2(s * 0.4)} ${r2(s * 0.4)} ${r2(s * 0.05)} ${r2(s * 1.1)} ${r2(s * 0.12)}C${r2(s * 1.75)} ${r2(s * 0.2)} ${r2(s * 1.85)} ${r2(s * 0.75)} ${r2(s * 1.45)} ${r2(s * 0.78)}C${r2(s * 1.15)} ${r2(s * 0.8)} ${r2(s * 1.12)} ${r2(s * 0.45)} ${r2(s * 1.42)} ${r2(s * 0.42)}`;
      const d2 = `M${r2(s * 1.1)} ${r2(s * 0.12)}C${r2(s * 1.7)} ${r2(s * 0.03)} ${r2(s * 2)} ${r2(s * 0.05)} ${r2(s * 2.3)} ${r2(s * 0.22)}`;
      return [
        path(d1, {
          fill: 'none',
          stroke: P,
          'stroke-width': r2(w * 1.2),
          'stroke-linecap': 'round',
        }),
        path(d2, {
          fill: 'none',
          stroke: P,
          'stroke-width': r2(w * 0.55),
          'stroke-linecap': 'round',
        }),
        ['circle', { cx: r2(s * 0.42), cy: r2(s * 0.95), r: r2(s * 0.09), fill: P }],
      ];
    },
    lead(s, P, w, colors) {
      const R1 = s * 0.7;
      const R2 = s * 1.55;
      const p = (r, a) => `${r2(r * Math.cos(a))} ${r2(r * Math.sin(a))}`;
      const pane = (a0, a1, ra, rb) =>
        `M${p(ra, a0)}L${p(rb, a0)}A${r2(rb)} ${r2(rb)} 0 0 1 ${p(rb, a1)}L${p(ra, a1)}A${r2(ra)} ${r2(ra)} 0 0 0 ${p(ra, a0)}Z`;
      const steps = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2];
      const out = [];
      for (let i = 0; i < 3; i++) {
        out.push(
          path(pane(steps[i], steps[i + 1], R1, R2), {
            fill: colors[i % colors.length],
            opacity: 0.75,
          }),
        );
      }
      out.push(
        path(`M0 0L${r2(R1)} 0A${r2(R1)} ${r2(R1)} 0 0 1 0 ${r2(R1)}Z`, {
          fill: colors[1 % colors.length],
          opacity: 0.6,
        }),
      );
      let lead = `M0 0H${r2(R2)}M0 0V${r2(R2)}M${r2(R1)} 0A${r2(R1)} ${r2(R1)} 0 0 1 0 ${r2(R1)}M${r2(R2)} 0A${r2(R2)} ${r2(R2)} 0 0 1 0 ${r2(R2)}`;
      for (const a of steps.slice(1, 3)) {
        lead += `M${r2(R1 * Math.cos(a))} ${r2(R1 * Math.sin(a))}L${r2(R2 * Math.cos(a))} ${r2(R2 * Math.sin(a))}`;
      }
      lead += `M${r2(R2)} 0H${r2(s * 2.2)}`;
      out.push(
        path(lead, {
          fill: 'none',
          stroke: '#141016',
          'stroke-width': r2(Math.max(w * 1.6, s * 0.1)),
          'stroke-linejoin': 'round',
        }),
        path(lead, { fill: 'none', stroke: P, 'stroke-width': r2(w * 0.45), opacity: 0.9 }),
      );
      return out;
    },
    deco(s, P, w) {
      let d = `M0 ${r2(s * 1.6)}V0H${r2(s * 2.2)}M${r2(s * 0.22)} ${r2(s * 1.6)}V${r2(s * 0.22)}H${r2(s * 2.2)}`;
      for (let a = 0; a <= 90; a += 15) {
        const t = (a * Math.PI) / 180;
        d += `M${r2(s * 0.22 + s * 0.35 * Math.cos(t))} ${r2(s * 0.22 + s * 0.35 * Math.sin(t))}L${r2(s * 0.22 + s * 1.15 * Math.cos(t))} ${r2(s * 0.22 + s * 1.15 * Math.sin(t))}`;
      }
      d += `M${r2(s * 1.37)} ${r2(s * 0.22)}A${r2(s * 1.15)} ${r2(s * 1.15)} 0 0 1 ${r2(s * 0.22)} ${r2(s * 1.37)}`;
      return [path(d, { fill: 'none', stroke: P, 'stroke-width': r2(w * 0.8) })];
    },
  };

  /** One ornament's drawing for the top-left corner; empty for none or an unknown kind. */
  function ornament(kind, s, paint, width, colors) {
    const draw = ORN[kind];
    return draw ? draw(s, paint, width, colors) : [];
  }

  /* ---------- the textures: one tile each, for a <pattern> ---------- */
  /** A seeded random sequence: a texture's tile is the same on every frame and every draw. */
  function rng(seed) {
    let n = seed >>> 0 || 1;
    return () => {
      n = (n * 1664525 + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }

  /**
   * A texture's tile (HANDOFF «Textures»), in px for `cq`: {w, h, shapes, cloud?, sheen?, edge?,
   * tint}. Light bands (Pergamena) get ink in place of shade. On compact slots stone and grain
   * get more contrast. `tint` is the accent's wash over the band (none for damask and parchment).
   */
  function textureTile(kind, cq, colors, { light = false, compact = false } = {}) {
    if (!kind || kind === 'none') return null;
    const a = colors[0];
    const ink = light ? 'rgba(70,40,15,' : 'rgba(0,0,0,';
    const hi = light ? 'rgba(255,250,235,' : 'rgba(255,245,230,';
    const R = rng(kind.length * 977 + 13);
    const k = compact ? 1.3 : 1;
    const shapes = [];
    const out = { kind, shapes, tint: rgba(a, light ? 0.05 : 0.07) };
    if (kind === 'stone') {
      const tw = 3.2 * cq;
      const th = 2.2 * cq;
      const m = r2(0.07 * cq * k);
      shapes.push(
        path(
          `M0 0H${r2(tw)}M0 ${r2(th / 2)}H${r2(tw)}M0 0V${r2(th / 2)}M${r2(tw / 2)} 0V${r2(th / 2)}M${r2(tw / 4)} ${r2(th / 2)}V${r2(th)}M${r2((tw * 3) / 4)} ${r2(th / 2)}V${r2(th)}`,
          { stroke: `${ink}.85)`, 'stroke-width': r2(m * 1.4), fill: 'none' },
        ),
        path(`M0 ${r2(m * 1.4)}H${r2(tw)}M0 ${r2(th / 2 + m * 1.4)}H${r2(tw)}`, {
          stroke: `${hi}${r2(0.13 * k)})`,
          'stroke-width': m,
          fill: 'none',
        }),
      );
      for (let i = 0; i < 26; i++) {
        const cx = r2(R() * tw);
        const cy = r2(R() * th);
        const r = r2((0.02 + R() * 0.05) * cq);
        const fill = R() > 0.5 ? `${hi}${r2(0.16 * k)})` : `${ink}.5)`;
        shapes.push(['circle', { cx, cy, r, fill }]);
      }
      shapes.push(
        path(
          `M${r2(tw * 0.6)} ${r2(th * 0.1)}l${r2(cq * 0.2)} ${r2(cq * 0.15)}l${r2(-cq * 0.05)} ${r2(cq * 0.2)}`,
          { stroke: `${ink}.4)`, 'stroke-width': r2(m * 0.6), fill: 'none' },
        ),
      );
      Object.assign(out, { w: tw, h: th });
    } else if (kind === 'leather') {
      const tw = 1.2 * cq;
      const th = 1.2 * cq;
      for (let i = 0; i < 40; i++) {
        const rx = (0.03 + R() * 0.05) * cq;
        const cx = r2(R() * tw);
        const cy = r2(R() * th);
        const ry = r2(rx * (0.5 + R() * 0.5));
        const fill = R() > 0.35 ? `${ink}.45)` : `${hi}.1)`;
        shapes.push(['ellipse', { cx, cy, rx: r2(rx), ry, fill }]);
      }
      Object.assign(out, { w: tw, h: th });
    } else if (kind === 'metal') {
      const tw = 8 * cq;
      const th = 0.9 * cq;
      for (let i = 0; i < 22; i++) {
        const y = r2(R() * th);
        const x = R() * tw;
        const len = (1 + R() * 4) * cq;
        const stroke = R() > 0.5 ? `${hi}${r2(0.07 + R() * 0.1)})` : `${ink}.4)`;
        shapes.push(path(`M${r2(x)} ${y}h${r2(len)}`, { stroke, 'stroke-width': r2(0.05 * cq) }));
      }
      Object.assign(out, { w: tw, h: th, sheen: true });
    } else if (kind === 'parchment') {
      const tw = 9 * cq;
      const th = 4.6 * cq;
      for (let i = 0; i < 5; i++) {
        const cx = r2(R() * tw);
        const cy = r2(R() * th);
        const rx = r2((1.2 + R() * 1.6) * cq);
        const ry = r2((0.5 + R() * 0.6) * cq);
        shapes.push(['ellipse', { cx, cy, rx, ry, fill: 'cloud' }]);
      }
      for (let i = 0; i < 60; i++) {
        const x = R() * tw;
        const y = R() * th;
        const len = (0.4 + R() * 1.1) * cq;
        const tilt = (R() - 0.5) * 0.18 * cq;
        const stroke = light ? `${ink}.16)` : `${hi}${R() > 0.4 ? '.13)' : '.07)'}`;
        const width = r2((0.025 + R() * 0.025) * cq);
        shapes.push(
          path(`M${r2(x)} ${r2(y)}q${r2(len / 2)} ${r2(tilt)} ${r2(len)} ${r2(tilt * 0.4)}`, {
            stroke,
            'stroke-width': width,
            fill: 'none',
            'stroke-linecap': 'round',
          }),
        );
      }
      Object.assign(out, {
        w: tw,
        h: th,
        cloud: light ? 'rgba(120,70,20,.22)' : 'rgba(236,226,204,.09)',
        edge: !light,
        tint: null,
      });
    } else if (kind === 'damask') {
      const tw = 2.6 * cq;
      const th = 2.6 * cq;
      const m = cq * 0.55;
      const motif = (x, y) =>
        path(
          `M0 ${r2(-m)}C${r2(m * 0.45)} ${r2(-m * 0.5)} ${r2(m * 0.45)} ${r2(m * 0.1)} 0 ${r2(m * 0.45)}C${r2(-m * 0.45)} ${r2(m * 0.1)} ${r2(-m * 0.45)} ${r2(-m * 0.5)} 0 ${r2(-m)}ZM${r2(-m * 0.9)} 0C${r2(-m * 0.6)} ${r2(-m * 0.4)} ${r2(-m * 0.3)} ${r2(-m * 0.1)} ${r2(-m * 0.25)} ${r2(m * 0.25)}C${r2(-m * 0.55)} ${r2(m * 0.15)} ${r2(-m * 0.8)} ${r2(m * 0.15)} ${r2(-m * 0.9)} 0ZM${r2(m * 0.9)} 0C${r2(m * 0.6)} ${r2(-m * 0.4)} ${r2(m * 0.3)} ${r2(-m * 0.1)} ${r2(m * 0.25)} ${r2(m * 0.25)}C${r2(m * 0.55)} ${r2(m * 0.15)} ${r2(m * 0.8)} ${r2(m * 0.15)} ${r2(m * 0.9)} 0Z`,
          { transform: `translate(${r2(x)} ${r2(y)})`, fill: rgba(a, 0.22) },
        );
      shapes.push(motif(0, 0), motif(tw, 0), motif(0, th), motif(tw, th), motif(tw / 2, th / 2));
      Object.assign(out, { w: tw, h: th, tint: null });
    } else if (kind === 'grain') {
      const tw = 1.6 * cq;
      const th = 1.6 * cq;
      const gs = r2(0.06 * cq * (compact ? 1.25 : 1));
      for (let i = 0; i < 110; i++) {
        const x = r2(R() * tw);
        const y = r2(R() * th);
        const fill = R() > 0.5 ? `${hi}${r2(0.2 * k)})` : `${ink}.6)`;
        shapes.push(['rect', { x, y, width: gs, height: gs, fill }]);
      }
      Object.assign(out, { w: tw, h: th });
    } else return null;
    return out;
  }

  /* ---------- the tracker labels' fit (HANDOFF «The label rule») ---------- */
  /** The label's forms, from the whole one to the icon alone (stream text, English). */
  const LABEL_FORMS = {
    health: ['Health', 'Health', 'Health', ''],
    willpower: ['Willpower', 'Willpower', 'Will', ''],
    vitae: ['Vitae · Hunger', 'Vitae', 'Vitae', ''],
    humanity: ['Humanity', 'Humanity', 'Hum.', ''],
  };

  /**
   * The smallest the values (and the icons with them) shrink to on a rail too narrow for them
   * at their own size, × their size: 2 cqw → 1.3 cqw, × 0.8 on the compact slots where it
   * happens (Palco's row): 20 px at 1080p and 27 px at 1440p, about the size of a Hunger number
   * today; the icons at LABEL_MIN × this, 6.2 px at 1080p.
   */
  const VALUE_FIT_MIN = 0.65;
  /**
   * The browser lays out in 1/64 px: the last cell that `space-between` puts flush with the
   * rail's end can read up to that much past it (0.011 px measured under the compact rail's
   * 0.8 zoom at 1440p). Only the rail's fit allows it; a name gets no slack.
   */
  const LAYOUT_UNIT = 1 / 64;
  /** A text shows whole: no wider than its box, in fractional px; none in a 0 px box does. */
  const whole = (n) => n.text <= n.box;
  const fits = (n) => n.text <= n.box + LAYOUT_UNIT;

  /**
   * Fits one rail's four labels: «/max» goes only when the values do not fit even with the
   * labels at their smallest (the icon alone at `min`); then, form by form from the whole label,
   * the largest size up to `max` at which every label shows whole, found by halving (14 tries),
   * never under `min`. When even the icons alone at `min` and no «/max» do not fit (the
   * product owner's decision on #130), the values and the icons shrink together, by halving, to
   * the largest scale that fits, down to VALUE_FIT_MIN. `ui`: {setSize(px), setForm(level),
   * setMax(shown), setValues(k), labels, contents, rail}, where each label, each cell's content
   * (the value with «/max», the note «✕N», the Hunger number: a note squeezed inside an earlier
   * cell never moves the last cell's end, so it is read on its own and «/max» goes, then the
   * values shrink, before the aggravated damage is cut) and the rail have `text` (the
   * texts' width; the rail's: up to its last cell's end) and `box` (the inner width), in
   * fractional px read afresh each time (scrollWidth counted the rail's padding as room and
   * let the last value run up to 3.6 px past its inner end). Gives {size, form (0 whole … 3 icons, or 'fail'), noMax, values}. A rail that does
   * not fit even at the floor is a frame drawn too narrow: 'fail' at the floor, never hidden.
   */
  function fitLabels(ui, max, min) {
    const ok = () => ui.labels.every(fits) && (ui.contents || []).every(fits) && fits(ui.rail);
    ui.setValues(1);
    ui.setMax(true);
    ui.setForm(3);
    ui.setSize(min);
    const noMax = !ok();
    if (noMax) ui.setMax(false);
    for (let form = 0; form < 4; form++) {
      ui.setForm(form);
      ui.setSize(max);
      if (ok()) return { size: max, form, noMax, values: 1 };
      ui.setSize(min);
      if (!ok()) continue;
      let lo = min;
      let hi = max;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        ui.setSize(mid);
        if (ok()) lo = mid;
        else hi = mid;
      }
      ui.setSize(lo);
      return { size: lo, form, noMax, values: 1 };
    }
    const scale = (k) => {
      ui.setValues(k);
      ui.setSize(min * k);
      return ok();
    };
    if (!scale(VALUE_FIT_MIN))
      return { size: min * VALUE_FIT_MIN, form: 'fail', noMax, values: VALUE_FIT_MIN };
    let lo = VALUE_FIT_MIN;
    let hi = 1;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (scale(mid)) lo = mid;
      else hi = mid;
    }
    scale(lo);
    return { size: min * lo, form: 3, noMax, values: lo };
  }

  /** The smallest a long name shrinks with `fit`, of its size (HANDOFF «long name»). */
  const NAME_FIT_MIN = 0.7;
  /**
   * The px a shrunk name leaves free in its box: the browser draws text to 1/64 px and the font
   * size to 0.01 px, so a name shrunk to the box's exact width can end a fraction past it.
   */
  const NAME_FIT_SPARE = 0.5;
  /**
   * A long name (HANDOFF `longName`). `ui`: {name, subs, setScale(k), setWrap()}, where name and
   * subs (the clan, the player's name) have `text` (the text's width), `box` (its box's inner
   * width), both in fractional px, read afresh each time, and hidden. Whole px (the DOM's
   * scrollWidth and clientWidth) read a text up to 1 px too wide as fitting, under «…».
   * First every sub that does not show whole vanishes, even one flex squeezed to nothing, so it
   * cannot take back the room the name gives up; then `fit` shrinks the name (to 70% at most) to
   * its box less NAME_FIT_SPARE, measuring again until it shows whole; `wrap` puts it on two
   * lines; `cut` leaves the ellipsis.
   */
  function fitName(ui, mode) {
    for (const s of ui.subs) s.hidden = false;
    for (const s of ui.subs) if (!whole(s)) s.hidden = true;
    if (!ui.name.box || whole(ui.name)) return { scale: 1, wrap: false };
    if (mode === 'wrap') {
      ui.setWrap();
      return { scale: 1, wrap: true };
    }
    if (mode !== 'fit') return { scale: 1, wrap: false };
    let scale = 1;
    for (let i = 0; i < 4 && scale > NAME_FIT_MIN && !whole(ui.name); i++) {
      const room = Math.max(0, ui.name.box - NAME_FIT_SPARE);
      scale = Math.max(NAME_FIT_MIN, (scale * room) / ui.name.text);
      ui.setScale(scale);
    }
    return { scale, wrap: false };
  }

  /**
   * A centred name beside a shield (Vetrata, #134): the name and the clan (or the player) sit in
   * two equal columns either side of it. A name too wide for its column borrows the room the
   * clan's column does not use, as much as it needs (with NAME_FIT_SPARE), never more than is
   * free (keeping 1 px, so the clan is never judged cut by a rounding): the px to move from the
   * clan's column to the name's. 0 when the name already shows whole (it would not shrink, so the
   * plate keeps its equal columns) or nothing is free. Whatever is still missing, the name's own
   * fit (fitName) takes from its size.
   */
  function nameLoan(name, sub, subColumn) {
    if (whole(name)) return 0;
    const need = name.text + NAME_FIT_SPARE - name.box;
    const free = subColumn - sub - 1;
    return free > 0 ? Math.min(need, free) : 0;
  }

  /** The box rule (HANDOFF «The box rule», design/126-cornici/tools/box.mjs `BOX`), in cqw. */
  const BOX = {
    /** The textured strip inside the outer edge, where no text goes. */
    edge: 0.45,
    /** The texture under the content: a faint field. */
    field: 0.25,
    /** Ornament unit: this × the frame's for the same size, ≤ maxH × the box's height, ≤ max. */
    scale: 0.5,
    maxH: 0.2,
    max: 0.5,
    /** Below this unit the ornament is not drawn. */
    min: 0.28,
    /** With an ornament, a Document's text starts this far from the top and bottom edges. */
    docTop: 1.0,
    /** The ornament's corner point from the box's corner (plus a share of the corner). */
    inset: 0.2,
    /** Pergamena on a box: old dark vellum, so the dice and the words stay readable. */
    vellum: ['#1d1712', '#0d0a07'],
  };

  /**
   * The box rule (#126 decision 8, HANDOFF «The box rule»): the ornament's unit on a box H px
   * tall, half the frame's for that size, at most 20% of the box and 0.5 cqw; 0 under 0.28 cqw.
   */
  function boxUnit(look, H, cq) {
    const s = Math.min(
      BOX.scale * (ORN_SIZES[(look.ornamentSize || 3) - 1] ?? 1) * cq,
      BOX.maxH * H,
      BOX.max * cq,
    );
    return s < BOX.min * cq ? 0 : s;
  }
  /**
   * Where a bar along an edge starts and ends, px: past the corner and its ornament (1.6 units,
   * or the drawing's reach when it is longer: acanthus, lead).
   */
  const barEnd = (R, s, cq, reach = 0, share = 0) =>
    Math.max(R, 0.35 * cq, s ? (BOX.inset + 0.15) * cq + share + Math.max(1.6, reach) * s : 0);
  /** How far from the left and right edges the words of a box start, past the ornaments. */
  const clearOf = (s, reach, cq, share = 0) =>
    s ? BOX.inset * cq + share + Math.max(1.6, reach) * s + 0.3 * cq : 0;
  /** The share of a round or cut corner that moves the ornament in from the box's corner. */
  const cornerShare = (look, R) =>
    look.corners === 'chamfer' ? R * 0.35 : look.corners === 'square' ? 0 : R * 0.3;

  const kit = {
    GAP,
    SYM_H,
    DROP_BOX,
    SHIELD_W,
    SHIELD_H,
    MEDAL,
    MEDAL_RING,
    LABEL_MIN,
    LABEL_MAX,
    RAIL_GAP,
    NAME_SIZES,
    ORN_SIZES,
    BOX,
    boxUnit,
    barEnd,
    clearOf,
    cornerShare,
    NAME_FONTS,
    THEME_ORNAMENT,
    ORN_REACH,
    LABEL_FORMS,
    VALUE_FIT_MIN,
    outerRadius,
    camRadius,
    ornamentOf,
    ornUnit,
    ornInset,
    ornClear,
    innerLine,
    cornerInset,
    ornamentCorners,
    frameLayout,
    ornament,
    textureTile,
    fitLabels,
    fitName,
    nameLoan,
  };
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.ELDER = root.ELDER || {};
  root.ELDER.framekit = kit;
})();
