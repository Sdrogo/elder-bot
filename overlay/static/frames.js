/* global window, document */
// The frames around the webcams, drawn from the theme chosen on the panel: one SVG per frame
// with the band, the lines and the theme's ornaments, the webcam and portrait cut to the same
// shape, the clan symbol and the portrait dressed to match. Without a theme (the overlay
// program on the PC) the frames keep the plain look of overlay.css.
'use strict';

(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const { el } = window.ELDER;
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
  };

  /** One Elysium corner ornament, drawn for the top-left corner and mirrored for the others. */
  function curl(g, x, y, sx, sy, s, paint, width) {
    const t = svgEl('g', { transform: `translate(${r2(x)} ${r2(y)}) scale(${sx} ${sy})` }, g);
    const d =
      `M0 ${s}V${s * 0.25}Q0 0 ${s * 0.25} 0H${s}` +
      `M${s * 0.22} ${s * 1.15}C${s * 0.22} ${s * 0.5} ${s * 0.5} ${s * 0.22} ${s * 1.15} ${s * 0.22}` +
      `M${s * 0.45} ${s * 0.75}C${s * 0.45} ${s * 0.55} ${s * 0.55} ${s * 0.45} ${s * 0.75} ${s * 0.45}`;
    svgEl(
      'path',
      { d, fill: 'none', stroke: paint, 'stroke-width': width, 'stroke-linecap': 'round' },
      t,
    );
    for (const [cx, cy] of [
      [s * 1.15, s * 0.22],
      [s * 0.22, s * 1.15],
    ]) {
      svgEl('circle', { cx: r2(cx), cy: r2(cy), r: r2(s * 0.08), fill: paint }, t);
    }
  }

  /**
   * Dresses one frame (the .frame element, already on the page) with `look`. `who` says whose
   * frame it is: clanHue, sect, own (the character's colour), storyteller.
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
    frame.classList.add('themed');
    for (const k of [...frame.classList]) {
      if (/^(th|name|band|sym|face)-/.test(k)) frame.classList.remove(k);
    }
    frame.classList.add(
      `th-${look.theme}`,
      `name-${look.name}`,
      `band-${look.band}`,
      `sym-${look.symbol}`,
      `face-${look.portrait}`,
    );
    const colors = accentColors(look, who);
    frame.style.setProperty('--a1', colors[0]);
    frame.style.setProperty(
      '--symc',
      look.symbolColor === 'accent'
        ? colors[0]
        : look.symbolColor === 'white'
          ? '#ece6dc'
          : look.symbolColor === 'gold'
            ? GOLD
            : 'var(--clan)',
    );
    frame.style.setProperty(
      '--face',
      String([0.66, 0.83, 1, 1.17, 1.34][look.portraitSize - 1] ?? 1),
    );

    // Where the band is, around the webcam (the .pp element keeps its place, hidden).
    const ox = pp.offsetLeft;
    const oy = pp.offsetTop;
    const W = pp.offsetWidth;
    const H = pp.offsetHeight;
    const line = look.line * 0.06 * cq;
    const outerR = look.radius * (look.corners === 'chamfer' ? 0.2 : 0.14) * cq;
    const camKind =
      look.corners === 'chamfer' ? 'chamfer' : look.corners === 'square' ? 'square' : 'round';
    const camR =
      look.corners === 'notch' ? 0 : look.radius * (look.corners === 'chamfer' ? 0.15 : 0.05) * cq;
    // The webcam and the portrait behind it get the frame's shape; placeCams uses this.
    frame.camPath = (cw, ch) => rectPath(0, 0, cw, ch, (camR * cw) / w, camKind);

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
    const ix = -ox;
    const iy = -oy;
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

    // The band, with the webcam cut out of it.
    if (look.band !== 'none') {
      const [top, bottom] = BAND[look.theme] || BAND.passe;
      const fill = svgEl(
        look.theme === 'vitae' ? 'radialGradient' : 'linearGradient',
        look.theme === 'vitae'
          ? { id: `${id}b`, cx: 0.5, cy: 0, r: 1.1 }
          : { id: `${id}b`, x1: 0, y1: 0, x2: 0, y2: 1 },
        defs,
      );
      svgEl('stop', { offset: 0, 'stop-color': top }, fill);
      svgEl('stop', { offset: 1, 'stop-color': bottom }, fill);
      svgEl(
        'path',
        {
          d: `${rectPath(0, 0, W, H, outerR, look.corners)}${inner}`,
          class: 'band',
          fill: `url(#${id}b)`,
          'fill-rule': 'evenodd',
          opacity: look.band === 'glass' ? 0.6 : 0.92,
        },
        svg,
      );
    }
    const lines = svgEl('g', { class: 'lines' }, svg);
    if (look.glow > 0) {
      lines.style.filter = `drop-shadow(0 0 ${r2(look.glow * 0.15 * cq)}px ${colors[0]})`;
    }
    const stroke = (d, width, extra = {}) =>
      svgEl('path', { d, fill: 'none', stroke: A, 'stroke-width': r2(width), ...extra }, lines);

    // The lines and ornaments of each theme.
    const t = look.theme;
    if (look.band !== 'none' && t !== 'filo') {
      if (t === 'passe') {
        svgEl(
          'path',
          { d: outer, fill: 'none', stroke: 'rgba(236,230,220,.4)', 'stroke-width': r2(0.07 * cq) },
          svg,
        );
      } else if (t === 'elysium') {
        const inset = 0.28 * cq;
        stroke(
          rectPath(
            inset,
            inset,
            W - 2 * inset,
            H - 2 * inset,
            Math.max(0, outerR - inset),
            look.corners,
          ),
          line * 0.8,
        );
        const in2 = 0.48 * cq;
        stroke(
          rectPath(in2, in2, W - 2 * in2, H - 2 * in2, Math.max(0, outerR - in2), look.corners),
          line * 0.4,
          { opacity: 0.7 },
        );
        const s = 0.95 * cq;
        const c = 0.68 * cq;
        curl(lines, c, c, 1, 1, s, A, line * 0.7);
        curl(lines, W - c, c, -1, 1, s, A, line * 0.7);
        curl(lines, c, H - c, 1, -1, s, A, line * 0.7);
        curl(lines, W - c, H - c, -1, -1, s, A, line * 0.7);
        if (look.name === 'center') {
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
      } else if (t === 'reliq') {
        stroke(outer, line);
        const inset = 0.36 * cq;
        stroke(
          rectPath(
            inset,
            inset,
            W - 2 * inset,
            H - 2 * inset,
            Math.max(0, outerR - inset * 0.6),
            look.corners,
          ),
          line * 0.35,
          { opacity: 0.6 },
        );
        const k = look.corners === 'chamfer' ? outerR / 2 + 0.16 * cq : 0.5 * cq;
        for (const [x, y] of [
          [k, k],
          [W - k, k],
          [k, H - k],
          [W - k, H - k],
        ]) {
          svgEl(
            'circle',
            {
              cx: r2(x),
              cy: r2(y),
              r: r2(0.17 * cq),
              fill: A,
              stroke: '#000',
              'stroke-width': r2(0.05 * cq),
            },
            lines,
          );
        }
      } else if (t === 'neon') {
        stroke(outer, line * 0.5);
      } else if (t === 'vitae') {
        stroke(outer, line * 0.5, { opacity: 0.8 });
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
    const top = svg.cloneNode(false);
    top.setAttribute('class', 'chrome chrome-top');
    top.style.left = svg.style.left;
    top.style.top = svg.style.top;
    for (const node of [...svg.childNodes]) {
      if (node.nodeName !== 'defs' && !node.classList?.contains('band')) top.append(node);
    }
    const fx = el('div', 'layer-fx');
    frame.prepend(svg);
    svg.after(fx, top);
    dressMotion(frame, look, colors, { w, h, line, camR, camKind, cq }, fx);
    dressSymbol(frame, look, ox, oy);
    dressFace(frame, look, colors, cq, id);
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

  /** The clan (or sect) symbol: on the plate, in a medallion, a shield or a drop, or hidden. */
  function dressSymbol(frame, look, ox, oy) {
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
      medal.style.left = `calc(${ox}px - 0.9cqw)`;
      medal.style.top = `calc(${oy}px - 0.9cqw)`;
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

  /** The portrait's ring, in the frame's accent: round, octagon or rounded square. */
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
      svgEl(
        'rect',
        {
          x: r2(-width / 2),
          y: r2(-width / 2),
          width: r2(w + width),
          height: r2(h + width),
          rx: r2(w * 0.22 + width / 2),
          fill: 'none',
          stroke: F,
          'stroke-width': width,
        },
        grp,
      );
      if (look.theme === 'neon') {
        svgEl(
          'rect',
          {
            x: r2(-width / 2),
            y: r2(-width / 2),
            width: r2(w + width),
            height: r2(h + width),
            rx: r2(w * 0.22 + width / 2),
            fill: 'none',
            stroke: '#fff',
            'stroke-width': r2(width / 3),
            opacity: 0.8,
          },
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
        for (const y of [-width * 2.4, h + width * 2.4]) {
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
      if (look.theme === 'vitae') {
        const x = w / 2;
        const y = h + width / 2;
        const s = 0.28 * cq;
        svgEl(
          'path',
          {
            d: `M${r2(x - s)} ${r2(y)}C${r2(x - s)} ${r2(y + s * 1.6)} ${r2(x - s * 0.4)} ${r2(y + s * 2.4)} ${r2(x)} ${r2(y + s * 2.4)}C${r2(x + s * 0.4)} ${r2(y + s * 2.4)} ${r2(x + s)} ${r2(y + s * 1.6)} ${r2(x + s)} ${r2(y)}Z`,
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
  function dressBox(box, look, who, { tone = false } = {}) {
    box.querySelectorAll(':scope > .box-chrome').forEach((n) => n.remove());
    for (const k of [...box.classList]) {
      if (/^(th|band)-/.test(k)) box.classList.remove(k);
    }
    const W = box.offsetWidth;
    const H = box.offsetHeight;
    if (!W || !H) return;
    const virt = box.closest('.virt');
    const cq = virt ? virt.getBoundingClientRect().width / 100 : 19.2;
    box.classList.add('themed-box', `th-${look.theme}`, `band-${look.band}`);
    const colors = accentColors(look, who);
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
    const [top, bottom] = BAND[look.theme] || BAND.passe;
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
    if (t === 'elysium') {
      stroke(at(0.25 * cq), line * 0.4, { opacity: 0.7 });
      const s = Math.min(0.7 * cq, H * 0.22);
      const c = 0.4 * cq;
      curl(lines, c, c, 1, 1, s, A, line * 0.6);
      curl(lines, W - c, c, -1, 1, s, A, line * 0.6);
      curl(lines, c, H - c, 1, -1, s, A, line * 0.6);
      curl(lines, W - c, H - c, -1, -1, s, A, line * 0.6);
    } else if (t === 'reliq') {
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
      const x = line + 0.22 * cq;
      const bar = svgEl(
        'path',
        {
          d: `M${r2(x)} ${r2(Math.max(R, 0.35 * cq))}V${r2(H - Math.max(R, 0.35 * cq))}`,
          fill: 'none',
          'stroke-width': r2(0.3 * cq),
          'stroke-linecap': 'round',
        },
        svg,
      );
      bar.style.stroke = 'var(--tone)';
    }
    box.prepend(svg);
  }

  /** A look's frame drawn small for the panel's theme cards: the band, lines and a grey webcam. */
  function thumbnail(look, clanHue) {
    const box = el('div', 'frame-thumb');
    const virt = el('div', 'virt thumb-virt');
    const frame = el('div', 'frame');
    frame.style.setProperty('--clan', clanHue);
    const plate = el('div', 'plate');
    plate.append(el('i', 'sym'), el('span', 'nm', 'Nome'));
    frame.append(el('i', 'pp'), plate, el('div', 'face'));
    frame.classList.add('has-face');
    virt.append(frame);
    box.append(virt);
    box.redraw = () => dressFrame(frame, look, { clanHue, sect: 'camarilla', own: null });
    return box;
  }

  window.ELDER.frames = { dressFrame, dressBox, rectPath, thumbnail, accentColors };
})();
