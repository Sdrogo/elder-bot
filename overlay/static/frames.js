/* global window, document, getComputedStyle, ResizeObserver */
// The frames around the webcams, drawn from the theme chosen on the panel: one SVG per frame
// with the band, its texture, the lines and the corner ornaments, the webcam and portrait cut
// to the same shape, the clan symbol and the portrait dressed to match and placed by the
// spacing rule G (framekit.js). Without a theme (the overlay
// program on the PC) the frames keep the plain look of overlay.css.
'use strict';

(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const { el } = window.ELDER;
  /** The measures and drawings (framekit.js, loaded before this file). */
  const K = window.ELDER.framekit;
  let ids = 0;

  const svgEl = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (parent) parent.append(n);
    return n;
  };
  const r2 = (n) => Math.round(n * 100) / 100;

  /** A rectangle with round, cut (chamfer), inward round (notch) or sharp corners. */
  function rectPath(x, y, w, h, r, kind) {
    const R = Math.max(0, Math.min(r, w / 2, h / 2));
    const [X, Y, W, H] = [x, y, w, h].map(r2);
    const k = r2(R);
    if (!k || kind === 'square') return `M${X} ${Y}H${X + W}V${Y + H}H${X}Z`;
    if (kind === 'chamfer') {
      return (
        `M${X + k} ${Y}H${r2(X + W - k)}L${X + W} ${Y + k}V${r2(Y + H - k)}` +
        `L${r2(X + W - k)} ${Y + H}H${X + k}L${X} ${r2(Y + H - k)}V${Y + k}Z`
      );
    }
    const sweep = kind === 'notch' ? 0 : 1;
    return (
      `M${X + k} ${Y}H${r2(X + W - k)}A${k} ${k} 0 0 ${sweep} ${X + W} ${Y + k}` +
      `V${r2(Y + H - k)}A${k} ${k} 0 0 ${sweep} ${r2(X + W - k)} ${Y + H}` +
      `H${X + k}A${k} ${k} 0 0 ${sweep} ${X} ${r2(Y + H - k)}` +
      `V${Y + k}A${k} ${k} 0 0 ${sweep} ${X + k} ${Y}Z`
    );
  }

  /** Colours of the sects, for a theme coloured by the Chronicle's sect. */
  const SECT_HUES = {
    camarilla: '#8f7bd6',
    'camarilla-v5': '#8f7bd6',
    anarch: '#d0402a',
    sabbat: '#9a1b2a',
    none: '#c9a45c',
  };
  const GOLD = '#c9a45c';

  /** `hex` mixed with white (amount > 0) or black (amount < 0). */
  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const mix = (c) =>
      Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))
        .toString(16)
        .padStart(2, '0');
    return `#${mix(n >> 16)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
  }

  /**
   * The accent colours of one frame: the clan's (gold for the Storyteller), the sect's, the
   * theme's own or the character's own; a gradient gets a second stop when it has one colour.
   */
  function accentColors(look, who) {
    let colors;
    if (look.colorFrom === 'custom') colors = look.colors.slice(0, 3);
    else if (look.colorFrom === 'sect') colors = [SECT_HUES[who.sect] || GOLD];
    else if (look.colorFrom === 'character') colors = [who.own || who.clanHue];
    else colors = [who.clanHue];
    if (look.accent !== 'gradient') return [colors[0]];
    if (colors.length === 1) colors = [shade(colors[0], 0.35), colors[0], shade(colors[0], -0.35)];
    return colors;
  }

  /** The band's paint, by theme, when it is solid; glass is the same dark, see-through. */
  const BAND = {
    passe: ['#100c12', '#100c12'],
    elysium: ['#1e1522', '#0e0a10'],
    reliq: ['#24202a', '#0b0a0d'],
    filo: ['#100c12', '#100c12'],
    neon: ['#0c0a16', '#06050c'],
    vitae: ['#3a0a10', '#14040a'],
    gotico: ['#15141e', '#07070b'],
    corte: ['#121a30', '#070a15'],
    bestiale: ['#241a12', '#0e0a07'],
    occulto: ['#140d22', '#06040c'],
    camarilla: ['#191624', '#08070d'],
    anarch: ['#1c1b1b', '#0b0b0b'],
    sabbat: ['#140507', '#050102'],
    barocco: ['#1d1510', '#0a0705'],
    industriale: ['#22262a', '#0c0e10'],
    pergamena: ['#e6d5ad', '#c8b082'],
    vetrata: ['#121018', '#08070c'],
    noir: ['#141414', '#050505'],
  };

  /** One Elysium corner ornament on a box (dressBox), mirrored for the other corners. */
  function curl(g, x, y, sx, sy, s, paint, width) {
    const t = svgEl('g', { transform: `translate(${r2(x)} ${r2(y)}) scale(${sx} ${sy})` }, g);
    for (const [tag, attrs] of K.ornament('curl', s, paint, width)) svgEl(tag, attrs, t);
  }

  /** The inline styles dressFrame sets, cleared before each draw (a look may not set them). */
  const PLACED = [
    'left',
    'right',
    'top',
    'bottom',
    'height',
    'gap',
    'padding',
    'gridTemplateColumns',
  ];
  const place = (node, styles) => {
    if (!node) return;
    for (const k of PLACED) node.style[k] = '';
    Object.assign(node.style, styles);
  };
  const px = (n) => `${r2(n)}px`;

  /**
   * A node's inner box, left and right, in fractional px on screen: its box less its padding
   * and border, which getComputedStyle gives before a zoom (the compact rail's 0.8) or a
   * transform, so they are scaled as the box is.
   */
  function innerBox(node) {
    const cs = getComputedStyle(node);
    const r = node.getBoundingClientRect();
    const edge = (side) =>
      (parseFloat(cs[`padding${side}`]) || 0) + (parseFloat(cs[`border${side}Width`]) || 0);
    const edges = edge('Left') + edge('Right');
    const css = (parseFloat(cs.width) || 0) + (cs.boxSizing === 'border-box' ? 0 : edges);
    const k = css > 0 ? r.width / css : 1;
    return { left: r.left + edge('Left') * k, right: r.right - edge('Right') * k, width: r.width };
  }

  /**
   * A plate text or a tracker label as framekit.js reads it: its text's width (a Range, which
   * counts the text under the ellipsis too) and its box's inner width, in fractional px, never
   * the DOM's whole-px scrollWidth and clientWidth.
   */
  function measured(node) {
    const range = document.createRange();
    return {
      get text() {
        range.selectNodeContents(node);
        return range.getBoundingClientRect().width;
      },
      get box() {
        const b = innerBox(node);
        return b.width && Math.max(0, b.right - b.left);
      },
      get hidden() {
        return node.hidden;
      },
      set hidden(v) {
        node.hidden = v;
      },
    };
  }

  /**
   * A centred name beside a shield (Vetrata, #134): too wide for its column, it takes the room
   * the clan (or the player) leaves in theirs (framekit.js nameLoan), so the plate is no longer
   * two equal columns. With no clan shown the columns stay equal. Only on Vetrata (#134 AC7):
   * Camarilla and the Reliquary share the layout but keep their equal columns.
   */
  function lendName(plate, nm, look) {
    // The plate was just placed (place() clears the columns lent at the last dressing).
    if (look.theme !== 'vetrata' || look.name !== 'center' || look.symbol !== 'shield') return;
    const subs = [...plate.querySelectorAll('.cl, .pl')];
    for (const s of subs) s.hidden = false;
    const sub = subs.find((s) => s.getClientRects().length);
    const cs = getComputedStyle(plate);
    const cols = cs.gridTemplateColumns.split(' ').map(parseFloat);
    if (!sub || cols.length !== 3) return;
    // The page's px (a scaled scene) to the plate's own.
    const z = plate.getBoundingClientRect().width / (parseFloat(cs.width) || 1) || 1;
    const name = measured(nm);
    const loan = K.nameLoan(
      { text: name.text / z, box: name.box / z },
      sub.getBoundingClientRect().width / z,
      cols[2],
    );
    if (loan > 0) {
      plate.style.gridTemplateColumns = `${cols[0] + loan}px ${cols[1]}px ${cols[2] - loan}px`;
    }
  }

  /** A long name (HANDOFF `longName`): the rule is framekit.js fitName, on the plate's texts. */
  function fitName(frame, look) {
    const plate = frame.querySelector(':scope > .plate');
    const nm = plate && plate.querySelector('.nm');
    if (!nm) return;
    nm.classList.remove('wrap');
    nm.style.fontSize = '';
    lendName(plate, nm, look);
    const size = parseFloat(getComputedStyle(nm).fontSize);
    K.fitName(
      {
        name: measured(nm),
        subs: [...plate.querySelectorAll('.cl, .pl')].map(measured),
        setScale: (k) => (nm.style.fontSize = px(size * k)),
        setWrap: () => nm.classList.add('wrap'),
      },
      look.longName,
    );
  }

  /**
   * A rail as framekit.js fitLabels reads it: from its content's start to its last cell's end
   * (the cell's box or its text, whichever ends later), against its inner width, in fractional
   * px: a cell run into the rail's padding does not widen its scrollWidth.
   */
  function railMeasured(rail) {
    const range = document.createRange();
    return {
      get text() {
        const { left } = innerBox(rail);
        let end = left;
        for (const cell of rail.querySelectorAll('.nb')) {
          range.selectNodeContents(cell);
          end = Math.max(
            end,
            cell.getBoundingClientRect().right,
            range.getBoundingClientRect().right,
          );
        }
        return end - left;
      },
      get box() {
        const { left, right } = innerBox(rail);
        return Math.max(0, right - left);
      },
    };
  }

  /**
   * The tracker labels of one rail at the largest size that shows them whole (HANDOFF «The label
   * rule»): «/max» only when the values do not fit, then short forms below the minimum, never a
   * clipped label; on a rail too narrow even for the icons alone, the values shrink with them
   * (`--vk`), and every cell's contents count: a note «✕N» squeezed inside an earlier cell
   * never moves the last cell's end. Measured once per draw; the frame draws again when the
   * fonts come in.
   */
  function fitRail(rail, cq, z) {
    if (!rail || !rail.classList.contains('num')) return;
    const labels = [...rail.querySelectorAll('.nl')];
    if (!labels.length) return;
    const texts = labels.map((n) => n.querySelector('.nlx'));
    const maxes = [...rail.querySelectorAll('.nv small')];
    // A changed value pops in at 1.35 × (numpop): measured mid-pop it would read too wide, so
    // the fit reads the rail at rest and the pop starts again when it is done.
    rail.classList.add('fitting');
    const result = K.fitLabels(
      {
        setSize: (size) => labels.forEach((n) => (n.style.fontSize = px(size / z))),
        setForm: (form) =>
          texts.forEach((x) => {
            if (x) x.textContent = (K.LABEL_FORMS[x.dataset.kind] || [])[form] ?? '';
          }),
        setMax: (shown) => maxes.forEach((m) => (m.style.display = shown ? '' : 'none')),
        setValues: (k) =>
          k === 1 ? rail.style.removeProperty('--vk') : rail.style.setProperty('--vk', String(k)),
        labels: labels
          .map((n) => n.querySelector('.nlt'))
          .filter(Boolean)
          .map(measured),
        contents: [...rail.querySelectorAll('.nb > .nv, .nb > .nx')].map(measured),
        rail: railMeasured(rail),
      },
      K.LABEL_MAX * cq * z,
      K.LABEL_MIN * cq,
    );
    rail.classList.remove('fitting');
    rail.dataset.label = (result.size / cq).toFixed(3);
    rail.dataset.form = String(result.form);
    rail.dataset.nomax = result.noMax ? '1' : '0';
    rail.dataset.values = result.values.toFixed(3);
  }

  /**
   * The texture over the band (HANDOFF «Textures»): one pattern, clipped to the band and kept
   * out of the text boxes by a mask that fades at their ends. Only static shapes, no filter.
   */
  function dressTexture(svg, defs, look, colors, g) {
    const { id, cq, W, H, band, compact, Li, holes } = g;
    const tile = K.textureTile(look.texture, cq, colors, {
      light: look.theme === 'pergamena',
      compact,
    });
    if (!tile) return;
    const pattern = svgEl(
      'pattern',
      { id: `${id}t`, patternUnits: 'userSpaceOnUse', width: r2(tile.w), height: r2(tile.h) },
      defs,
    );
    if (tile.cloud) {
      const cloud = svgEl('radialGradient', { id: `${id}pb` }, defs);
      svgEl('stop', { offset: 0, 'stop-color': tile.cloud }, cloud);
      svgEl('stop', { offset: 1, 'stop-color': 'rgba(0,0,0,0)' }, cloud);
    }
    for (const [tag, attrs] of tile.shapes) {
      svgEl(tag, attrs.fill === 'cloud' ? { ...attrs, fill: `url(#${id}pb)` } : attrs, pattern);
    }
    const clip = svgEl('clipPath', { id: `${id}k` }, defs);
    svgEl('path', { d: band, 'clip-rule': 'evenodd' }, clip);
    const fade = svgEl('linearGradient', { id: `${id}h` }, defs);
    [
      [0, '#fff'],
      [0.22, '#000'],
      [0.78, '#000'],
      [1, '#fff'],
    ].forEach(([offset, c]) => svgEl('stop', { offset, 'stop-color': c }, fade));
    const mask = svgEl(
      'mask',
      { id: `${id}m`, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: r2(W), height: r2(H) },
      defs,
    );
    svgEl('rect', { width: r2(W), height: r2(H), fill: '#fff' }, mask);
    for (const [x, y, w, h] of holes) {
      svgEl(
        'rect',
        {
          x: r2(x - 0.8 * cq),
          y: r2(y),
          width: r2(Math.max(0, w) + 1.6 * cq),
          height: r2(h),
          fill: `url(#${id}h)`,
        },
        mask,
      );
    }
    const layer = svgEl(
      'g',
      {
        class: 'band texture',
        'clip-path': `url(#${id}k)`,
        mask: `url(#${id}m)`,
        opacity: look.band === 'glass' ? 0.6 : 1,
      },
      svg,
    );
    svgEl('path', { d: band, fill: `url(#${id}t)`, 'fill-rule': 'evenodd' }, layer);
    if (tile.sheen) {
      const sheen = svgEl('linearGradient', { id: `${id}sh`, x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
      [
        [0.2, 0],
        [0.45, 0.09],
        [0.55, 0],
      ].forEach(([offset, o]) =>
        svgEl('stop', { offset, 'stop-color': '#fff', 'stop-opacity': o }, sheen),
      );
      svgEl('path', { d: band, fill: `url(#${id}sh)`, 'fill-rule': 'evenodd' }, layer);
    }
    if (tile.edge) {
      // The aged edge of old vellum on a dark band stops at the frame's innermost line.
      svgEl(
        'path',
        { d: band, fill: 'none', stroke: 'rgba(236,226,204,.10)', 'stroke-width': r2(2 * Li) },
        layer,
      );
    }
    if (tile.tint) svgEl('path', { d: band, fill: tile.tint, 'fill-rule': 'evenodd' }, layer);
  }

  /**
   * The boxes the texture keeps out of, in the frame box's px: each text of the plate and each
   * tracker cell, the band's full height (HANDOFF «No texture under text»).
   */
  function textHoles(frame, pp, cq, band) {
    const at = pp.getBoundingClientRect();
    const holes = [];
    const add = (node, y, h) => {
      if (!node || node.hidden || !node.getClientRects().length) return;
      const r = node.getBoundingClientRect();
      if (!r.width) return;
      holes.push([r.left - at.left - 0.35 * cq, y, r.width + 0.7 * cq, h]);
    };
    for (const n of frame.querySelectorAll(
      ':scope > .plate .nm, :scope > .plate .cl, :scope > .plate .pl, :scope > .plate > .sym, :scope > .plate .dropb',
    )) {
      add(n, 0, band.top);
    }
    for (const n of frame.querySelectorAll(':scope > .rail .nb, :scope > .rail .trk')) {
      add(n, band.H - band.bottom, band.bottom);
    }
    return holes;
  }

  /** The leather's stitching: a dashed seam inside the outer edge and one round the webcam. */
  function stitches(svg, g) {
    const { W, H, cq, outerR, corners, ix, iy, w, h, camR, camKind, light } = g;
    const k = 0.25 * cq;
    const attrs = {
      fill: 'none',
      stroke: light ? 'rgba(60,30,10,.5)' : 'rgba(236,224,200,.42)',
      'stroke-width': r2(0.06 * cq),
      'stroke-dasharray': `${r2(0.32 * cq)} ${r2(0.22 * cq)}`,
    };
    svgEl(
      'path',
      { d: rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, outerR - k), corners), ...attrs },
      svg,
    ).classList.add('band');
    svgEl(
      'path',
      {
        d: rectPath(ix - k * 1.3, iy - k * 1.3, w + k * 2.6, h + k * 2.6, camR + k, camKind),
        ...attrs,
      },
      svg,
    ).classList.add('band');
  }

  /**
   * Dresses one frame (the .frame element, already on the page) with `look`. `who` says whose
   * frame it is: clanHue, sect, own (the character's colour). The spacing rule G places the
   * portrait, the medallion, the shield, the plate and the rail (framekit.js frameLayout); the
   * ornaments sit on the four corners under them (HANDOFF «The ornament layer rule»).
   */
  function dressFrame(frame, look, who) {
    frame
      .querySelectorAll(
        ':scope > .chrome, :scope > .medal, :scope > .face-ring, :scope > .motion, :scope > .layer-fx',
      )
      .forEach((n) => n.remove());
    const pp = frame.querySelector(':scope > .pp');
    const w = frame.offsetWidth;
    const h = frame.offsetHeight;
    if (!pp || !w || !h) return;
    const virt = frame.closest('.virt');
    const cq = virt ? virt.getBoundingClientRect().width / 100 : 19.2;
    const compact = !!frame.closest('.slot.compact');
    const z = compact ? 0.8 : 1;
    frame.classList.add('themed');
    for (const k of [...frame.classList]) {
      if (/^(th|name|band|sym|face|plate|long|font)-/.test(k) || k === 'tex' || k === 'boxed') {
        frame.classList.remove(k);
      }
    }
    const texture = look.band !== 'none' && look.texture && look.texture !== 'none';
    frame.classList.add(
      `th-${look.theme}`,
      `name-${look.name}`,
      `band-${look.band}`,
      `sym-${look.symbol}`,
      `face-${look.portrait}`,
      `plate-${look.plate || 'clan'}`,
      `long-${look.longName || 'cut'}`,
    );
    if (texture && look.theme !== 'pergamena') frame.classList.add('tex');
    const colors = accentColors(look, who);
    frame.style.setProperty('--a1', colors[0]);
    frame.style.setProperty(
      '--symc',
      look.symbolColor === 'accent'
        ? colors[0]
        : look.symbolColor === 'white'
          ? look.theme === 'pergamena'
            ? '#2b1d10'
            : '#ece6dc'
          : look.symbolColor === 'gold'
            ? GOLD
            : 'var(--clan)',
    );
    frame.style.setProperty(
      '--face',
      String([0.66, 0.83, 1, 1.17, 1.34][look.portraitSize - 1] ?? 1),
    );
    frame.style.setProperty('--nf', K.NAME_FONTS[look.nameFont] || K.NAME_FONTS.fell);
    frame.style.setProperty('--ns', String(K.NAME_SIZES[(look.nameSize || 3) - 1] ?? 1));

    // Where the band is, around the webcam (the .pp element keeps its place, hidden).
    const ox = pp.offsetLeft;
    const oy = pp.offsetTop;
    const W = pp.offsetWidth;
    const H = pp.offsetHeight;
    const top = -oy;
    const side = -ox;
    const bottom = H - top - h;
    const line = look.line * 0.06 * cq;
    const outerR = K.outerRadius(look, cq);
    const camKind =
      look.corners === 'chamfer' ? 'chamfer' : look.corners === 'square' ? 'square' : 'round';
    const camR = K.camRadius(look, cq);
    // The webcam and the portrait behind it get the frame's shape; placeCams uses this.
    frame.camPath = (cw, ch) => rectPath(0, 0, cw, ch, (camR * cw) / w, camKind);

    // The spacing rule G: every piece placed from the frame box's corner, in px.
    const plate = frame.querySelector(':scope > .plate');
    const rail = frame.querySelector(':scope > .rail');
    const face = frame.querySelector(':scope > .face');
    const lay = K.frameLayout(look, {
      W,
      H,
      top,
      side,
      bottom,
      cq,
      compact,
      face: face && look.portrait !== 'none' ? face.offsetWidth : 0,
      st: frame.classList.contains('st'),
    });
    if (lay.boxed) frame.classList.add('boxed');
    frame.style.setProperty('--sym', px(lay.sym));
    frame.style.setProperty('--drop', px(lay.drop));
    if (look.name === 'tag') place(plate, { left: px(lay.plate.tagLeft - side) });
    else {
      const p = lay.plate;
      const styles = {
        top: px(p.top - top),
        height: px(p.h),
        left: px(p.left - side),
        right: px(p.right - side),
      };
      if (look.symbol === 'shield' && look.name === 'left') styles.gap = px(p.shieldGap);
      const symW = look.symbol === 'plate' ? lay.sym : look.symbol === 'drop' ? lay.drop : 0;
      if (look.name === 'center' && symW) {
        const col = `minmax(${px(symW + 0.6 * cq)}, 1fr)`;
        styles.gridTemplateColumns = `${col} minmax(0, auto) ${col}`;
      }
      place(plate, styles);
    }
    frame.style.setProperty('--shield-top', px(lay.plate.shieldTop));
    if (face) {
      place(
        face,
        lay.face
          ? {
              left: px(lay.face.b + lay.face.ring - side),
              bottom: px(lay.face.b + lay.face.ring - bottom),
            }
          : {},
      );
    }
    if (rail) {
      const r = lay.rail;
      const styles = { left: px((r.left - side) / z), right: px((r.right - side) / z) };
      if (lay.boxed) styles.bottom = px((r.bottom - bottom) / z);
      else {
        styles.top = px((h + lay.L) / z);
        styles.height = px(Math.max(0, r.h) / z);
        styles.padding = `0 ${px(r.padX / z)}`;
      }
      place(rail, styles);
    }

    // The symbol in its holder first: a shield between the name and the clan takes a column of
    // the plate (#135: a frame is dressed once, so the name is measured with it in place).
    dressSymbol(frame, look, lay, side, top);
    // The texts: the long name, then the labels, measured once now that all is placed.
    fitName(frame, look);
    fitRail(rail, cq, z);

    const id = `fr${(ids += 1)}`;
    const svg = svgEl('svg', {
      class: 'chrome',
      width: r2(W),
      height: r2(H),
      viewBox: `0 0 ${r2(W)} ${r2(H)}`,
      'aria-hidden': 'true',
    });
    svg.style.left = `${ox}px`;
    svg.style.top = `${oy}px`;
    const defs = svgEl('defs', {}, svg);
    const grad = svgEl(
      'linearGradient',
      { id: `${id}a`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: r2(W), y2: r2(H) },
      defs,
    );
    const stops = colors.length > 1 ? colors : [colors[0], colors[0]];
    stops.forEach((c, i) =>
      svgEl('stop', { offset: r2(i / (stops.length - 1)), 'stop-color': c }, grad),
    );
    const A = `url(#${id}a)`;
    const ix = side;
    const iy = top;
    const outer = rectPath(line / 2, line / 2, W - line, H - line, outerR, look.corners);
    const inner = rectPath(ix, iy, w, h, camR, camKind);
    const ring = rectPath(
      ix - line / 2,
      iy - line / 2,
      w + line,
      h + line,
      camR + line / 2,
      camKind,
    );
    const t = look.theme;

    // The band, with the webcam cut out of it, its texture and the leather's seams.
    if (look.band !== 'none') {
      const [b1, b2] = BAND[t] || BAND.passe;
      const fill = svgEl(
        t === 'vitae' ? 'radialGradient' : 'linearGradient',
        t === 'vitae'
          ? { id: `${id}b`, cx: 0.5, cy: 0, r: 1.1 }
          : { id: `${id}b`, x1: 0, y1: 0, x2: 0, y2: 1 },
        defs,
      );
      svgEl('stop', { offset: 0, 'stop-color': b1 }, fill);
      svgEl('stop', { offset: 1, 'stop-color': b2 }, fill);
      const bandPath = `${rectPath(0, 0, W, H, outerR, look.corners)}${inner}`;
      svgEl(
        'path',
        {
          d: bandPath,
          class: 'band',
          fill: `url(#${id}b)`,
          'fill-rule': 'evenodd',
          opacity: look.band === 'glass' ? (t === 'pergamena' ? 0.8 : 0.6) : 0.92,
        },
        svg,
      );
      if (t === 'vetrata' && look.band === 'glass') {
        // Glass tinted by the accent's colours.
        const wash = svgEl('linearGradient', { id: `${id}g`, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        colors.forEach((c, i) =>
          svgEl('stop', { offset: r2(i / Math.max(1, colors.length - 1)), 'stop-color': c }, wash),
        );
        svgEl(
          'path',
          {
            d: bandPath,
            class: 'band',
            fill: `url(#${id}g)`,
            'fill-rule': 'evenodd',
            opacity: 0.16,
          },
          svg,
        );
      }
      if (texture) {
        dressTexture(svg, defs, look, colors, {
          id,
          cq,
          W,
          H,
          band: bandPath,
          compact,
          Li: lay.Li,
          holes: textHoles(frame, pp, cq, { top, bottom, H }),
        });
        if (look.texture === 'leather') {
          stitches(svg, {
            W,
            H,
            cq,
            outerR,
            corners: look.corners,
            ix,
            iy,
            w,
            h,
            camR,
            camKind,
            light: t === 'pergamena',
          });
        }
      }
    }
    const lines = svgEl('g', { class: 'lines' }, svg);
    if (look.glow > 0) {
      lines.style.filter = `drop-shadow(0 0 ${r2(look.glow * 0.15 * cq)}px ${colors[0]})`;
    }
    const stroke = (d, width, extra = {}) =>
      svgEl('path', { d, fill: 'none', stroke: A, 'stroke-width': r2(width), ...extra }, lines);
    const at = (k, rr = outerR - k) =>
      rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, rr), look.corners);

    // The lines of each theme.
    if (look.band !== 'none' && t !== 'filo') {
      if (t === 'passe') {
        svgEl(
          'path',
          { d: outer, fill: 'none', stroke: 'rgba(236,230,220,.4)', 'stroke-width': r2(0.07 * cq) },
          svg,
        );
      } else if (t === 'elysium') {
        stroke(at(0.28 * cq), line * 0.8);
        stroke(at(0.48 * cq), line * 0.4, { opacity: 0.7 });
      } else if (t === 'reliq') {
        stroke(outer, line);
        stroke(at(0.36 * cq, outerR - 0.36 * cq * 0.6), line * 0.35, { opacity: 0.6 });
      } else if (t === 'neon') {
        stroke(outer, line * 0.5);
      } else if (t === 'vitae') {
        stroke(outer, line * 0.5, { opacity: 0.8 });
      } else if (t === 'noir') {
        stroke(at(0.2 * cq), line);
        stroke(at(0.42 * cq), line * 0.6, { opacity: 0.7 });
      } else if (t === 'vetrata') {
        svgEl(
          'path',
          { d: outer, fill: 'none', stroke: '#141016', 'stroke-width': r2(line * 2.2) },
          lines,
        );
        stroke(outer, line * 0.6);
      } else if (t === 'anarch') {
        stroke(outer, line * 0.8);
      } else if (t === 'pergamena') {
        stroke(at(0.22 * cq), line * 0.7);
        stroke(at(0.4 * cq), line * 0.3, { opacity: 0.6 });
      } else {
        // The new themes: a line on the edge and a thin one inside it.
        stroke(outer, line * 0.8);
        stroke(at(0.34 * cq), line * 0.35, { opacity: 0.55 });
      }
    }
    if (t === 'elysium' && look.band !== 'none' && look.name === 'center') {
      // A crest under the name: two rules and a diamond.
      const y = iy - 0.3 * cq;
      const half = Math.min(7.8 * cq, W * 0.3);
      const gap = 0.95 * cq;
      const d = 0.32 * cq;
      stroke(
        `M${r2(W / 2 - half)} ${r2(y)}H${r2(W / 2 - gap)}M${r2(W / 2 + gap)} ${r2(y)}H${r2(W / 2 + half)}`,
        line * 0.5,
        { opacity: 0.6 },
      );
      svgEl(
        'path',
        {
          d: `M${r2(W / 2)} ${r2(y - d)}L${r2(W / 2 + d)} ${r2(y)}L${r2(W / 2)} ${r2(y + d)}L${r2(W / 2 - d)} ${r2(y)}Z`,
          fill: A,
        },
        lines,
      );
    }
    // The ornament on all four corners of the frame box, with or without a band, under the
    // portrait, the medallion and the shield (their layers are above this SVG).
    const { kind } = K.ornamentOf(look);
    if (kind && kind !== 'none') {
      const s = K.ornUnit(look, W, cq, compact);
      const body = K.ornament(kind, s, A, r2(Math.max(1, line * 0.7)), colors);
      const inset = K.ornInset(kind, look, cq);
      for (const c of K.ornamentCorners({ x: 0, y: 0, w: W, h: H }, inset)) {
        const g = svgEl(
          'g',
          {
            class: `orn orn-${c.corner}`,
            transform: `translate(${r2(c.x)} ${r2(c.y)}) scale(${c.sx} ${c.sy})`,
          },
          lines,
        );
        for (const [tag, attrs] of body) svgEl(tag, attrs, g);
      }
    }
    stroke(ring, line);
    if (t === 'neon') {
      svgEl(
        'path',
        { d: ring, fill: 'none', stroke: '#fff', 'stroke-width': r2(line * 0.3), opacity: 0.85 },
        svg,
      );
    }
    if (t === 'vitae') {
      // Drops hanging into the webcam from its top edge.
      [
        [0.09, 0.85],
        [0.27, 1.55],
        [0.52, 1.05],
        [0.71, 1.95],
        [0.9, 0.75],
      ].forEach(([fx, len], k) => {
        const x = ix + w * fx;
        const y = iy;
        const L = len * cq;
        const dw = (0.2 + (k % 2) * 0.1) * cq;
        svgEl(
          'path',
          {
            class: 'drip',
            d:
              `M${r2(x - dw)} ${r2(y)}C${r2(x - dw)} ${r2(y + L * 0.6)} ${r2(x - dw * 0.6)} ${r2(y + L)} ${r2(x)} ${r2(y + L)}` +
              `C${r2(x + dw * 0.6)} ${r2(y + L)} ${r2(x + dw)} ${r2(y + L * 0.6)} ${r2(x + dw)} ${r2(y)}Z`,
            fill: A,
          },
          lines,
        );
      });
    }
    // Two layers: the band underneath, the lines and ornaments on top; the accent's movement
    // and the reactions go between them, so the frame, its symbols and the portrait stay in
    // front of every animation.
    const topLayer = svg.cloneNode(false);
    topLayer.setAttribute('class', 'chrome chrome-top');
    topLayer.style.left = svg.style.left;
    topLayer.style.top = svg.style.top;
    for (const node of [...svg.childNodes]) {
      if (node.nodeName !== 'defs' && !node.classList?.contains('band')) topLayer.append(node);
    }
    const fx = el('div', 'layer-fx');
    frame.prepend(svg);
    svg.after(fx, topLayer);
    dressMotion(frame, look, colors, { w, h, line, camR, camKind, cq }, fx);
    dressFace(frame, look, colors, cq, id, lay);
  }

  /** How long one round of each movement lasts, by speed 1–5, in milliseconds. */
  const PERIODS = {
    rotate: [12000, 9000, 6000, 4000, 2500],
    comet: [9000, 6500, 4500, 3000, 2000],
    breathe: [5000, 4000, 3000, 2200, 1600],
    sparkle: [4000, 3200, 2400, 1800, 1200],
  };

  /**
   * Starts an animation where a shared clock says it is now, so a frame drawn again (every
   * change of the trackers draws the frames again) carries on instead of starting over.
   */
  function inStep(node, period, offset = 0) {
    node.style.animationDuration = `${period}ms`;
    node.style.animationDelay = `-${(Date.now() + offset) % period}ms`;
  }

  /**
   * The accent's continuous movement, around the webcam. Only transform and opacity change
   * while it runs, so the graphics card does the work: the ring's shape is a clip that stays
   * still, a large colour wheel turns under it (rotate, comet), a band fades in and out
   * (breathe) or small sparks light up along it (sparkle).
   */
  function dressMotion(frame, look, colors, g, layer) {
    const motion = look.motion;
    const periods = PERIODS[motion];
    if (!periods) return;
    const period = periods[Math.min(5, Math.max(1, look.speed || 3)) - 1];
    const { w, h, camR, camKind, cq } = g;
    const width = motion === 'breathe' ? g.line * 2.6 : g.line * 1.4;
    const pad = Math.ceil(width + 0.2 * cq);
    // The ring: the band just around the webcam, as thick as the line (wider to breathe).
    const ringPath =
      rectPath(pad - width, pad - width, w + 2 * width, h + 2 * width, camR + width, camKind) +
      rectPath(pad, pad, w, h, camR, camKind);
    const wrap = el('div', `motion m-${motion}`);
    wrap.style.left = `${-pad}px`;
    wrap.style.top = `${-pad}px`;
    wrap.style.width = `${w + 2 * pad}px`;
    wrap.style.height = `${h + 2 * pad}px`;
    const glow = Math.max(1, look.glow) * 0.16 * cq;
    wrap.style.filter = `drop-shadow(0 0 ${r2(glow)}px ${colors[0]})`;
    if (motion === 'sparkle') {
      // Sparks at fixed places along the ring, each lighting up in its turn.
      const spots = [0.06, 0.21, 0.38, 0.55, 0.69, 0.86];
      const per = 2 * (w + h);
      spots.forEach((f, k) => {
        let d = f * per;
        let x;
        let y;
        if (d < w) [x, y] = [d, 0];
        else if ((d -= w) < h) [x, y] = [w, d];
        else if ((d -= h) < w) [x, y] = [w - d, h];
        else [x, y] = [0, h - (d - w)];
        const spark = el('i', 'spark');
        const size = (0.9 + (k % 3) * 0.3) * cq;
        spark.style.left = `${r2(pad + x - size / 2)}px`;
        spark.style.top = `${r2(pad + y - size / 2)}px`;
        spark.style.width = `${r2(size)}px`;
        spark.style.height = `${r2(size)}px`;
        spark.style.setProperty('--sc', colors[k % colors.length]);
        inStep(spark, period, (k * period) / spots.length);
        wrap.append(spark);
      });
      layer.append(wrap);
      return;
    }
    const clip = el('div', 'ring-clip');
    clip.style.clipPath = `path(evenodd, '${ringPath}')`;
    const paint = el('i', 'ring-paint');
    if (motion === 'breathe') {
      const stops = colors.length > 1 ? colors : [colors[0], colors[0]];
      paint.style.background = `linear-gradient(135deg, ${stops.join(', ')})`;
      inStep(paint, period);
    } else {
      // A wheel larger than the frame's diagonal, turning around the webcam's centre.
      const d = Math.ceil(Math.hypot(w, h) + 4 * pad);
      paint.style.width = `${d}px`;
      paint.style.height = `${d}px`;
      paint.style.left = `${r2(pad + w / 2 - d / 2)}px`;
      paint.style.top = `${r2(pad + h / 2 - d / 2)}px`;
      const head = colors[0];
      paint.style.background =
        motion === 'comet'
          ? `conic-gradient(from 0deg, transparent 0deg, transparent 250deg, ${head} 340deg, #fff 359deg, transparent 360deg)`
          : `conic-gradient(${[...colors, ...(colors.length === 1 ? ['#ffffff'] : []), colors[0]].join(', ')})`;
      inStep(paint, period);
    }
    clip.append(paint);
    wrap.append(clip);
    layer.append(wrap);
  }

  /**
   * The clan (or sect) symbol: on the plate, in a medallion, a shield or a drop, or hidden. The
   * medallion sits G from the line on both sides of its corner (`lay`, frameLayout).
   */
  function dressSymbol(frame, look, lay, side, top) {
    const plate = frame.querySelector(':scope > .plate');
    if (!plate) return;
    // Back to the plain plate first: a redraw may change the place.
    for (const holder of plate.querySelectorAll('.badge, .dropb')) {
      const sym = holder.querySelector('.sym');
      if (sym) holder.replaceWith(sym);
      else holder.remove();
    }
    const sym = plate.querySelector('.sym');
    if (!sym) return;
    if (sym.parentElement !== plate) plate.prepend(sym);
    else if (plate.firstElementChild !== sym) plate.prepend(sym);
    if (look.symbol === 'medal') {
      const medal = el('div', 'medal');
      const copy = sym.cloneNode();
      copy.hidden = sym.hidden;
      medal.append(copy);
      medal.style.left = px(lay.medal.at - side);
      medal.style.top = px(lay.medal.at - top);
      medal.hidden = sym.hidden;
      frame.append(medal);
    } else if (look.symbol === 'shield') {
      const badge = el('div', 'badge');
      const nm = plate.querySelector('.nm');
      sym.replaceWith(badge);
      badge.append(sym);
      if (look.name === 'center' && nm) nm.after(badge);
    } else if (look.symbol === 'drop') {
      const drop = el('div', 'dropb');
      sym.replaceWith(drop);
      drop.append(sym);
    }
  }

  /**
   * The portrait's ring, in the frame's accent: round, octagon or rounded square. Elysium's
   * round portrait and Reliquiario's octagon keep their second ring, Elysium the diamond above;
   * the diamond below and Vitae's drop are gone (#126: the whole drawing keeps G from the line).
   */
  function dressFace(frame, look, colors, cq, id) {
    const face = frame.querySelector(':scope > .face');
    if (!face || look.portrait === 'none') return;
    const w = face.offsetWidth;
    const h = face.offsetHeight;
    if (!w) return;
    const pad = 0.6 * cq;
    const svg = svgEl('svg', {
      class: 'face-ring',
      width: r2(w + pad * 2),
      height: r2(h + pad * 2),
      viewBox: `${r2(-pad)} ${r2(-pad)} ${r2(w + pad * 2)} ${r2(h + pad * 2)}`,
      'aria-hidden': 'true',
    });
    svg.style.left = `${face.offsetLeft - pad}px`;
    svg.style.top = `${face.offsetTop - pad}px`;
    const defs = svgEl('defs', {}, svg);
    const g = svgEl('linearGradient', { id: `${id}f`, x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    const stops = colors.length > 1 ? colors : [colors[0], colors[0]];
    stops.forEach((c, i) =>
      svgEl('stop', { offset: r2(i / (stops.length - 1)), 'stop-color': c }, g),
    );
    const F = `url(#${id}f)`;
    const width = r2(Math.max(1.5, look.line * 0.07 * cq));
    const grp = svgEl('g', {}, svg);
    if (look.glow > 0)
      grp.style.filter = `drop-shadow(0 0 ${r2(look.glow * 0.15 * cq)}px ${colors[0]})`;
    if (look.portrait === 'octagon') {
      const oct = (k) => {
        const a = 0.29 * w;
        const s = k * 0.41;
        return (
          `M${r2(a - s)} ${r2(-k)}H${r2(w - a + s)}L${r2(w + k)} ${r2(a - s)}V${r2(h - a + s)}` +
          `L${r2(w - a + s)} ${r2(h + k)}H${r2(a - s)}L${r2(-k)} ${r2(h - a + s)}V${r2(a - s)}Z`
        );
      };
      svgEl('path', { d: oct(width / 2), fill: 'none', stroke: F, 'stroke-width': width }, grp);
      if (look.theme === 'reliq') {
        svgEl(
          'path',
          {
            d: oct(width * 2.2),
            fill: 'none',
            stroke: F,
            'stroke-width': r2(width / 3),
            opacity: 0.6,
          },
          grp,
        );
      }
    } else if (look.portrait === 'rounded') {
      const rect = {
        x: r2(-width / 2),
        y: r2(-width / 2),
        width: r2(w + width),
        height: r2(h + width),
        rx: r2(w * 0.22 + width / 2),
        fill: 'none',
      };
      svgEl('rect', { ...rect, stroke: F, 'stroke-width': width }, grp);
      if (look.theme === 'neon') {
        svgEl(
          'rect',
          { ...rect, stroke: '#fff', 'stroke-width': r2(width / 3), opacity: 0.8 },
          svg,
        );
      }
    } else {
      svgEl(
        'circle',
        {
          cx: r2(w / 2),
          cy: r2(h / 2),
          r: r2(w / 2 + width / 2),
          fill: 'none',
          stroke: F,
          'stroke-width': width,
        },
        grp,
      );
      if (look.theme === 'elysium') {
        svgEl(
          'circle',
          {
            cx: r2(w / 2),
            cy: r2(h / 2),
            r: r2(w / 2 + width * 2.4),
            fill: 'none',
            stroke: F,
            'stroke-width': r2(width / 2.5),
            opacity: 0.8,
          },
          grp,
        );
        const d = 0.25 * cq;
        const y = -width * 2.4;
        svgEl(
          'path',
          {
            d: `M${r2(w / 2)} ${r2(y - d)}L${r2(w / 2 + d)} ${r2(y)}L${r2(w / 2)} ${r2(y + d)}L${r2(w / 2 - d)} ${r2(y)}Z`,
            fill: F,
          },
          grp,
        );
      }
    }
    face.after(svg);
  }

  /**
   * Dresses a box that is not a webcam frame (the roll box, a Document, the music block) in
   * the theme on the table: the same corners, band, lines, glow and ornaments, drawn behind
   * its content. `tone` draws the roll's outcome colour as a bar inside the left edge.
   */
  const { BOX, boxUnit, barEnd, clearOf, cornerShare } = K;

  /**
   * The texture on a box: full in the strip inside the outer edge, faint under the content,
   * clipped to the box's shape; a thin inner line marks the strip, leather adds its seam.
   */
  function boxTexture(svg, defs, look, colors, g) {
    const { id, cq, W, H, R, A, line } = g;
    // Always the dark tile: Pergamena's paper is old dark vellum on a box (decision 10).
    const tile = K.textureTile(look.texture, cq, colors, { light: false });
    if (!tile) return false;
    const pattern = svgEl(
      'pattern',
      { id: `${id}t`, patternUnits: 'userSpaceOnUse', width: r2(tile.w), height: r2(tile.h) },
      defs,
    );
    if (tile.cloud) {
      const cloud = svgEl('radialGradient', { id: `${id}pb` }, defs);
      svgEl('stop', { offset: 0, 'stop-color': tile.cloud }, cloud);
      svgEl('stop', { offset: 1, 'stop-color': 'rgba(0,0,0,0)' }, cloud);
    }
    for (const [tag, attrs] of tile.shapes) {
      svgEl(tag, attrs.fill === 'cloud' ? { ...attrs, fill: `url(#${id}pb)` } : attrs, pattern);
    }
    const E = BOX.edge * cq;
    const shape = rectPath(0, 0, W, H, R, look.corners);
    const inner = rectPath(E, E, W - 2 * E, H - 2 * E, Math.max(0, R - E), look.corners);
    const clip = svgEl('clipPath', { id: `${id}k` }, defs);
    svgEl('path', { d: shape }, clip);
    const layer = svgEl('g', { class: 'texture', 'clip-path': `url(#${id}k)` }, svg);
    svgEl('path', { d: shape, fill: `url(#${id}t)`, opacity: BOX.field }, layer);
    const strip = `${shape}${inner}`;
    svgEl('path', { d: strip, fill: `url(#${id}t)`, 'fill-rule': 'evenodd' }, layer);
    if (tile.tint) svgEl('path', { d: strip, fill: tile.tint, 'fill-rule': 'evenodd' }, layer);
    if (look.texture === 'leather') {
      const k = 0.22 * cq;
      svgEl(
        'path',
        {
          d: rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, R - k), look.corners),
          fill: 'none',
          stroke: 'rgba(236,224,200,.42)',
          'stroke-width': r2(0.05 * cq),
          'stroke-dasharray': `${r2(0.28 * cq)} ${r2(0.2 * cq)}`,
        },
        layer,
      );
    }
    svgEl(
      'path',
      { d: inner, fill: 'none', stroke: A, 'stroke-width': r2(line * 0.4), opacity: 0.5 },
      svg,
    );
    return true;
  }

  /**
   * The words of a box kept clear of its strip and ornaments (HANDOFF «Keeping text clear»):
   * the Document's text, picture and badge, the music box's bar. Without either, as before.
   */
  function boxClearances(box, look, g) {
    const { cq, R, s, dressed } = g;
    const { reach } = K.ornamentOf(look, { countOwn: true });
    const E = BOX.edge * cq;
    const share = cornerShare(look, R);
    const clear = clearOf(s, reach, cq, share);
    const set = (node, prop, value) => {
      if (!node) return;
      if (value === null) node.style.removeProperty(prop);
      else node.style.setProperty(prop, value);
    };
    // The Document: text 1.0 cqw from the top and bottom with an ornament, the picture inside
    // the strip, the badge past the top-right ornament.
    const body = box.querySelector(':scope > .doc-body');
    set(body, 'padding-top', s ? px(BOX.docTop * cq) : null);
    set(body, 'padding-bottom', s ? px(BOX.docTop * cq) : null);
    set(
      box.querySelector(':scope > .doc-img'),
      'inset',
      dressed ? `${px(E)} ${px(E)} ${px(E)} auto` : null,
    );
    set(
      box.querySelector(':scope > .doc-badge'),
      'right',
      clear ? px(Math.max(0.9 * cq, clear)) : null,
    );
    // The roll: what was rolled and the result start and end past the side ornaments.
    if (box.classList.contains('roll') && !box.classList.contains('doc')) {
      set(box, 'padding-left', clear ? px(Math.max(1.3 * cq, clear)) : null);
      set(box, 'padding-right', clear ? px(Math.max(1.3 * cq, clear)) : null);
    }
    // The music box: its words past the side ornaments (the cover lies over the left ones, as
    // the portrait does on a frame); on a dressed strip the bar sits on the strip's inner line,
    // from the text's start to past the bottom-right ornament; on the full box the track stops
    // before it.
    const music = box.classList.contains('np');
    const strip = music && box.classList.contains('strip');
    if (music) {
      const cover = box.querySelector('.np-cover');
      const covered = cover && !cover.hidden;
      set(box, 'padding-left', clear && !covered ? px(Math.max(0.6 * cq, clear)) : null);
      set(box, 'padding-right', clear ? px(Math.max((strip ? 1.2 : 1.3) * cq, clear)) : null);
    }
    const bar = music ? box.querySelector('.np-bar') : null;
    if (bar) {
      const end = barEnd(R, s, cq, reach, share);
      const cover = box.querySelector('.np-cover');
      const textStart = cover && !cover.hidden ? (0.5 + 2.4 + 0.7) * cq : Math.max(0.5 * cq, clear);
      set(bar, 'left', strip && dressed ? px(Math.max(end, textStart)) : null);
      set(bar, 'right', strip && dressed ? px(end) : null);
      set(bar, 'bottom', strip && dressed ? px(E) : null);
      set(bar, 'border-radius', strip && dressed ? '9px' : null);
      set(bar, 'margin-right', !strip && clear ? px(Math.max(0, clear - 1.3 * cq)) : null);
    }
  }

  function dressBox(box, look, who, opts = {}) {
    const { tone = false, plain = false, again = false } = opts;
    box.querySelectorAll(':scope > .box-chrome').forEach((n) => n.remove());
    // Its size with the last drawing's classes (a dressed strip is taller): a box that changes
    // size is drawn again by the scene's ResizeObserver.
    const W = box.offsetWidth;
    const H = box.offsetHeight;
    for (const k of [...box.classList]) {
      if (/^(th|band)-/.test(k) || k === 'tex' || k === 'orn') box.classList.remove(k);
    }
    if (!W || !H) return;
    const virt = box.closest('.virt');
    const cq = virt ? virt.getBoundingClientRect().width / 100 : 19.2;
    box.classList.add('themed-box', `th-${look.theme}`, `band-${look.band}`);
    // Pergamena's ink is made for its light paper: on the dark box its lines, ornaments,
    // kicker and bar take the paper's two tones (decision 10).
    const colors =
      look.theme === 'pergamena' && look.colorFrom === 'custom'
        ? [...BAND.pergamena]
        : accentColors(look, who);
    box.style.setProperty('--a1', colors[0]);
    const line = Math.max(1, look.line * 0.05 * cq);
    const R = look.radius * (look.corners === 'chamfer' ? 0.1 : 0.07) * cq;
    const id = `bx${(ids += 1)}`;
    const svg = svgEl('svg', {
      class: 'box-chrome',
      width: r2(W),
      height: r2(H),
      viewBox: `0 0 ${r2(W)} ${r2(H)}`,
      'aria-hidden': 'true',
    });
    const defs = svgEl('defs', {}, svg);
    const grad = svgEl(
      'linearGradient',
      { id: `${id}a`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: r2(W), y2: r2(H) },
      defs,
    );
    const stops = colors.length > 1 ? colors : [colors[0], colors[0]];
    stops.forEach((c, i) =>
      svgEl('stop', { offset: r2(i / (stops.length - 1)), 'stop-color': c }, grad),
    );
    const A = `url(#${id}a)`;
    const [top, bottom] = look.theme === 'pergamena' ? BOX.vellum : BAND[look.theme] || BAND.passe;
    const fill = svgEl(
      look.theme === 'vitae' ? 'radialGradient' : 'linearGradient',
      look.theme === 'vitae'
        ? { id: `${id}b`, cx: 0.5, cy: 0, r: 1.1 }
        : { id: `${id}b`, x1: 0, y1: 0, x2: 0, y2: 1 },
      defs,
    );
    svgEl('stop', { offset: 0, 'stop-color': top }, fill);
    svgEl('stop', { offset: 1, 'stop-color': bottom }, fill);
    // No band on the frames still keeps a dark glass here: the words must stay readable.
    svgEl(
      'path',
      {
        d: rectPath(0, 0, W, H, R, look.corners),
        fill: `url(#${id}b)`,
        opacity: look.band === 'solid' ? 0.92 : look.band === 'glass' ? 0.6 : 0.5,
      },
      svg,
    );
    // The texture: not drawn with no band (as on the frames, AC8), nor on a roll inside a
    // larger box, which has it once all round (#126 PR 3, question 2).
    const textured =
      !plain &&
      look.band !== 'none' &&
      look.texture &&
      look.texture !== 'none' &&
      boxTexture(svg, defs, look, colors, { id, cq, W, H, R, A, line });
    if (textured) box.classList.add('tex');
    const lines = svgEl('g', { class: 'lines' }, svg);
    if (look.glow > 0) {
      lines.style.filter = `drop-shadow(0 0 ${r2(look.glow * 0.12 * cq)}px ${colors[0]})`;
    }
    const stroke = (d, width, extra = {}) =>
      svgEl('path', { d, fill: 'none', stroke: A, 'stroke-width': r2(width), ...extra }, lines);
    const at = (k) => rectPath(k, k, W - 2 * k, H - 2 * k, Math.max(0, R - k), look.corners);
    const outer = at(line / 2);
    const t = look.theme;
    if (t === 'passe') {
      svgEl(
        'path',
        { d: outer, fill: 'none', stroke: 'rgba(236,230,220,.4)', 'stroke-width': r2(0.07 * cq) },
        svg,
      );
    } else {
      stroke(outer, line);
    }
    // The ornament (#126 decision 8): the look's own on the four corners, smaller, under the
    // content. Elysium's curls and the Reliquary's studs are still drawn their own way below
    // when the look keeps the theme's ornament.
    const own = look.ornament === 'theme' || !look.ornament;
    const { kind } = K.ornamentOf(look);
    const ornKind =
      plain || (own && (t === 'elysium' || t === 'reliq')) || !kind || kind === 'none' ? '' : kind;
    const s = ornKind ? boxUnit(look, H, cq) : 0;
    if (s) {
      box.classList.add('orn');
      const c = BOX.inset * cq + cornerShare(look, R);
      const body = K.ornament(ornKind, s, A, r2(Math.max(0.8, line * 0.6)), colors);
      for (const [x, y, sx, sy, q] of [
        [c, c, 1, 1, 'tl'],
        [W - c, c, -1, 1, 'tr'],
        [c, H - c, 1, -1, 'bl'],
        [W - c, H - c, -1, -1, 'br'],
      ]) {
        const g = svgEl(
          'g',
          { class: `orn orn-${q}`, transform: `translate(${r2(x)} ${r2(y)}) scale(${sx} ${sy})` },
          lines,
        );
        for (const [tag, attrs] of body) svgEl(tag, attrs, g);
      }
    }
    boxClearances(box, look, { cq, R, s, dressed: !!(s || textured) });
    if (t === 'elysium' && own && !plain) {
      stroke(at(0.25 * cq), line * 0.4, { opacity: 0.7 });
      const s = Math.min(0.7 * cq, H * 0.22);
      const c = 0.4 * cq;
      curl(lines, c, c, 1, 1, s, A, line * 0.6);
      curl(lines, W - c, c, -1, 1, s, A, line * 0.6);
      curl(lines, c, H - c, 1, -1, s, A, line * 0.6);
      curl(lines, W - c, H - c, -1, -1, s, A, line * 0.6);
    } else if (t === 'reliq' && own && !plain) {
      stroke(at(0.25 * cq), line * 0.35, { opacity: 0.6 });
      const k = look.corners === 'chamfer' ? R / 2 + 0.12 * cq : 0.35 * cq;
      for (const [x, y] of [
        [k, k],
        [W - k, k],
        [k, H - k],
        [W - k, H - k],
      ]) {
        svgEl('circle', { cx: r2(x), cy: r2(y), r: r2(0.13 * cq), fill: A, stroke: '#000' }, lines);
      }
    } else if (t === 'neon') {
      svgEl(
        'path',
        { d: outer, fill: 'none', stroke: '#fff', 'stroke-width': r2(line * 0.3), opacity: 0.85 },
        svg,
      );
    } else if (t === 'vitae') {
      [
        [0.12, 0.5],
        [0.3, 0.9],
        [0.78, 0.65],
      ].forEach(([fx, len]) => {
        const x = W * fx;
        const L = Math.min(len * cq, H * 0.3);
        const dw = 0.16 * cq;
        svgEl(
          'path',
          {
            d:
              `M${r2(x - dw)} 0C${r2(x - dw)} ${r2(L * 0.6)} ${r2(x - dw * 0.6)} ${r2(L)} ${r2(x)} ${r2(L)}` +
              `C${r2(x + dw * 0.6)} ${r2(L)} ${r2(x + dw)} ${r2(L * 0.6)} ${r2(x + dw)} 0Z`,
            fill: A,
          },
          lines,
        );
      });
    }
    if (tone) {
      // The roll's outcome, as before: a bar inside the left edge, in the outcome's colour.
      // It starts and ends past the left ornaments, so it never runs over them.
      const x = line + 0.22 * cq;
      const y0 = barEnd(
        R,
        s,
        cq,
        s ? K.ornamentOf(look, { countOwn: true }).reach : 0,
        cornerShare(look, R),
      );
      const bar = svgEl(
        'path',
        {
          d: `M${r2(x)} ${r2(y0)}V${r2(H - y0)}`,
          fill: 'none',
          'stroke-width': r2(0.3 * cq),
          'stroke-linecap': 'round',
        },
        svg,
      );
      bar.style.stroke = 'var(--tone)';
      // The result's colour on the whole box (product owner, PR #133): a tint that grows
      // towards the result and a glow inside the edge, both clipped to the box's own shape so
      // cut and notched corners stay cut. Under the lines and ornaments; the colour is the
      // CSS --tone, so a new result needs no new drawing.
      const narrow = !!box.closest('.roll-slot.narrow');
      const tint = svgEl(
        'linearGradient',
        { id: `${id}t`, x1: 0, y1: 0, x2: narrow ? 0 : 1, y2: narrow ? 1 : 0 },
        defs,
      );
      for (const [offset, opacity] of [
        [narrow ? 0.4 : 0.3, 0],
        [1, 0.3],
      ]) {
        const st = svgEl('stop', { offset, 'stop-opacity': opacity }, tint);
        st.style.stopColor = 'var(--tone)';
      }
      const clip = svgEl('clipPath', { id: `${id}c` }, defs);
      svgEl('path', { d: rectPath(0, 0, W, H, R, look.corners) }, clip);
      const glow = svgEl('g', { class: 'tone-glow', 'clip-path': `url(#${id}c)` });
      svgEl('path', { d: rectPath(0, 0, W, H, R, look.corners), fill: `url(#${id}t)` }, glow);
      const edge = svgEl(
        'path',
        { d: outer, fill: 'none', 'stroke-width': r2(1.4 * cq), opacity: 0.55 },
        glow,
      );
      edge.style.stroke = 'var(--tone)';
      edge.style.filter = `blur(${r2(0.5 * cq)}px)`;
      svg.insertBefore(glow, lines);
    }
    box.prepend(svg);
    // The texture and ornaments can change the box's size (a strip's height, the words' room):
    // drawn once more at the new size, so the chrome and the clearances match it.
    if (!again && (box.offsetWidth !== W || box.offsetHeight !== H)) {
      dressBox(box, look, who, { ...opts, again: true });
    }
  }

  /*
   * The panel's pictures of a look (#126): the real frame, drawn by dressFrame with the scene's
   * own overlay.css in a shadow root (so neither page's styles reach the other), as a 640 px
   * Grid slot of the 1080p scene, then scaled down to its box. It is drawn at its real size and
   * only then scaled, since dressFrame measures the page: so no value is ever clipped that the
   * scene would show. A sample character, no webcam, no movement.
   */
  const SCENE_CSS = '/overlay/static/overlay.css?v=68';
  /** The Grid slot (the webcam) and the room around it for the bands, lines and ornaments. */
  const SLOT = { w: 640, h: 360, top: 60, side: 36, bottom: 84 };
  const PICTURE = { x: 0, y: 0, w: SLOT.w + 2 * SLOT.side, h: SLOT.h + SLOT.top + SLOT.bottom };
  /** The top-left corner of the frame: the tiles of the ornaments and the textures. */
  const CORNER = { x: 8, y: 12, w: 200, h: 110 };

  /** The sample's frame, as frame.js builds a character's (renderCharacter and numbers). */
  function sampleFrame(sample) {
    const frame = el('div', 'frame has-face');
    frame.style.setProperty('--clan', sample.clanHue);
    const sym = el('i', 'sym');
    sym.hidden = true;
    const plate = el('div', 'plate');
    plate.append(sym, el('span', 'nm', sample.name), el('span', 'cl', sample.clan));
    if (sample.player) plate.append(el('span', 'pl', sample.player));
    const icon = window.ELDER.trackerIcon || (() => '');
    const cell = (kind, label, current, max, note) => {
      const value = el('span', 'nv', String(current));
      if (max !== null) value.append(el('small', '', `/${max}`));
      const words = el('span', 'nlx', label);
      words.dataset.kind = kind;
      const lt = el('span', 'nlt');
      lt.append(icon(kind), words);
      const label2 = el('span', 'nl');
      label2.append(lt);
      const box = el('div', `nb ${kind}`);
      box.append(label2, value, note || el('span', 'nx', ''));
      return box;
    };
    const hunger = el('span', 'nx hunger');
    hunger.append(el('b', 'hn', String(sample.hunger)));
    const rail = el('div', 'rail num');
    rail.append(
      cell('health', 'Health', sample.health[0], sample.health[1]),
      cell('willpower', 'Willpower', sample.willpower[0], sample.willpower[1]),
      cell('vitae', 'Vitae · Hunger', sample.vitae[0], sample.vitae[1], hunger),
      cell('humanity', 'Humanity', sample.humanity, null),
    );
    frame.append(el('i', 'pp'), plate, rail, el('div', 'face'));
    return frame;
  }

  /**
   * A picture of a look: `area` is the part of the slot's picture to show (PICTURE, or CORNER
   * for a tile). `draw(look)` draws it again; it waits for the scene's CSS, the fonts and a box
   * in view (a closed group draws when it opens).
   */
  function picture(sample, area) {
    const host = el('div', 'frame-pic');
    const shadow = host.attachShadow({ mode: 'open' });
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = SCENE_CSS;
    const view = el('div');
    Object.assign(view.style, {
      position: 'relative',
      overflow: 'hidden',
      width: `${area.w}px`,
      height: `${area.h}px`,
      transformOrigin: '0 0',
      pointerEvents: 'none',
    });
    const virt = el('div', 'virt');
    virt.style.setProperty('--canvas', '1920px');
    Object.assign(virt.style, { position: 'absolute', left: `${-area.x}px`, top: `${-area.y}px` });
    const slot = el('div', 'slot');
    Object.assign(slot.style, {
      left: `${SLOT.side}px`,
      top: `${SLOT.top}px`,
      width: `${SLOT.w}px`,
      height: `${SLOT.h}px`,
    });
    let frame = null;
    virt.append(slot);
    view.append(virt);
    shadow.append(link, view);
    let loaded = false;
    let look = null;
    let drawn = null;
    const fit = () => {
      const k = host.clientWidth / area.w;
      if (!(k > 0)) return false;
      view.style.transform = `scale(${r2(k * 10000) / 10000})`;
      host.style.height = `${r2(area.h * k)}px`;
      return true;
    };
    const paint = () => {
      if (!loaded || !look || !host.isConnected || !host.clientWidth) return;
      if (drawn !== look) {
        // At its real size while dressFrame measures it, then scaled.
        view.style.transform = 'none';
        frame = sampleFrame(sample);
        slot.replaceChildren(frame);
        dressFrame(frame, look, { clanHue: sample.clanHue, sect: 'camarilla', own: null });
        drawn = look;
      }
      fit();
    };
    link.addEventListener('load', () => {
      const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
      fonts.then(() => {
        loaded = true;
        paint();
      });
    });
    new ResizeObserver(paint).observe(host);
    host.draw = (next) => {
      look = next;
      paint();
    };
    return host;
  }

  /** The sample in the panel's pictures (#126 PR 2, question 2): the same on every card. */
  function sampleOf(look, words = {}) {
    const brujah = (window.ELDER.CLANS && window.ELDER.CLANS.brujah) || {};
    return {
      name: words.name || 'Corvo',
      clan: brujah.name || 'Brujah',
      clanHue: brujah.hue || '#b8352c',
      player: look && look.plate === 'player' ? words.player || '' : '',
      health: [6, 7],
      willpower: [4, 5],
      vitae: [3, 4],
      hunger: 2,
      humanity: 7,
    };
  }

  /** A look's frame drawn small for the panel's theme cards: the real Grid slot, scaled down. */
  function thumbnail(look, words) {
    const pic = picture(sampleOf(look, words), PICTURE);
    pic.classList.add('frame-thumb');
    pic.draw(look);
    return pic;
  }

  /** The frame's top-left corner, for the tiles of the ornaments and the textures. */
  function cornerTile(look, words) {
    const pic = picture(sampleOf(look, words), CORNER);
    pic.classList.add('frame-corner');
    pic.draw(look);
    return pic;
  }

  window.ELDER.frames = {
    dressFrame,
    dressBox,
    rectPath,
    thumbnail,
    cornerTile,
    accentColors,
  };
})();
