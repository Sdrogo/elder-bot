import { describe, expect, it } from 'vitest';
// A classic browser script (no import or export): in Node it puts its helpers on globalThis.
import '../overlay/static/framekit.js';
import { FRAME_ORNAMENTS, FRAME_PRESETS, type FrameLook } from '../src/state/frames.js';

/**
 * The frames' measures and drawings (overlay/static/framekit.js, issue #126): the spacing rule G,
 * the corner ornaments' places and drawings, the textures' tiles and the tracker labels' fit.
 * Expected numbers are the hand-worked ones of design/126-cornici/HANDOFF.md.
 */

type Line = { k: number; r: number; sw: number; kind: string; seam?: boolean };
type Spec = [string, Record<string, string | number>];
/** A rail as the kit reads it: its labels' and its own `text` and `box`, in fractional px. */
interface FitUi {
  setSize(px: number): void;
  setForm(form: number): void;
  setMax(shown: boolean): void;
  setValues(k: number): void;
  labels: { text: number; box: number }[];
  /** Each cell's contents (the value with «/max», the note «✕N», the Hunger number). */
  contents: { text: number; box: number }[];
  rail: { text: number; box: number };
  /** The rail as the DOM's whole-px scrollWidth and clientWidth read it (+0.5 px slack). */
  ok(): boolean;
}
/** A plate text as the kit reads it: `text` and `box` in fractional px; the DOM's whole px too. */
interface Box {
  text: number;
  box: number;
  scrollWidth: number;
  clientWidth: number;
  hidden: boolean;
}
interface NameUi {
  name: Box;
  subs: Box[];
  setScale(k: number): void;
  setWrap(): void;
}
interface Kit {
  GAP: number;
  LABEL_MIN: number;
  LABEL_FORMS: Record<string, string[]>;
  THEME_ORNAMENT: Record<string, string>;
  ornamentOf(look: FrameLook, opts?: { countOwn?: boolean }): { kind: string; reach: number };
  ornUnit(look: FrameLook, W: number, cq: number, compact: boolean): number;
  ornInset(kind: string, look: FrameLook, cq: number): number;
  ornClear(look: FrameLook, W: number, cq: number, compact: boolean): number;
  innerLine(look: FrameLook, cq: number, side?: number): Line;
  cornerInset(il: Line, D: number, shape: string, cq: number): number;
  ornamentCorners(
    box: { x: number; y: number; w: number; h: number },
    inset: number,
  ): { corner: string; x: number; y: number; sx: number; sy: number }[];
  frameLayout(
    look: FrameLook,
    g: {
      W: number;
      H: number;
      top: number;
      side: number;
      bottom: number;
      cq: number;
      compact: boolean;
      face: number;
      st?: boolean;
    },
  ): {
    Li: number;
    G: number;
    boxed: boolean;
    plate: { top: number; h: number; left: number; right: number; tagLeft: number };
    sym: number;
    medal: { at: number; d: number };
    face: { b: number; ring: number; d: number } | null;
    rail: { left: number; right: number; top: number; h: number; bottom: number };
  };
  ornament(kind: string, s: number, paint: string, width: number, colors: string[]): Spec[];
  textureTile(
    kind: string,
    cq: number,
    colors: string[],
    opts?: { light?: boolean; compact?: boolean },
  ): { w: number; h: number; shapes: Spec[]; tint: string | null } | null;
  fitLabels(
    ui: FitUi,
    max: number,
    min: number,
  ): { size: number; form: number | 'fail'; noMax: boolean; values: number };
  VALUE_FIT_MIN: number;
  fitName(ui: NameUi, mode: string): { scale: number; wrap: boolean };
  nameLoan(name: { text: number; box: number }, sub: number, subColumn: number): number;
  boxUnit(look: FrameLook, H: number, cq: number): number;
  barEnd(R: number, s: number, cq: number, reach?: number, share?: number): number;
  clearOf(s: number, reach: number, cq: number, share?: number): number;
  cornerShare(look: FrameLook, R: number): number;
}
const K = (globalThis as unknown as { ELDER: { framekit: Kit } }).ELDER.framekit;

/** 1 cqw at 1080p. */
const CQ = 1;
const near = (v: number, want: number) => expect(v).toBeCloseTo(want, 2);

describe('the spacing rule G (HANDOFF rules 1-3)', () => {
  it('measures from the innermost line, the leather seam where it is innermost', () => {
    // Gotico's lines: a thin inner line 0.34 cqw in, 0.35 × line wide (line 2 = 0.12 cqw).
    const gotico = K.innerLine(FRAME_PRESETS.gotico, CQ);
    near(gotico.k + gotico.sw / 2, 0.361);
    // Passe-partout: its one hairline on the edge.
    const passe = K.innerLine(FRAME_PRESETS.passe, CQ);
    near(passe.k, 0.06);
    // With leather on Passe-partout the seam (0.25 cqw in) is the innermost line you see.
    expect(K.innerLine({ ...FRAME_PRESETS.passe, texture: 'leather' }, CQ).seam).toBe(true);
    // Sabbat's own inner line is further in than the seam: it stays the reference.
    expect(K.innerLine(FRAME_PRESETS.sabbat, CQ).seam).toBeUndefined();
    // No band: G from the reference lands on the webcam line's centre (side − L/2).
    const filo = K.innerLine(FRAME_PRESETS.filo, CQ, 0.55);
    near(filo.k + K.GAP, 0.55 - 0.09);
  });

  it('keeps a corner piece G from the line on both sides, more only for big corners', () => {
    const square = K.innerLine({ ...FRAME_PRESETS.gotico, corners: 'square', radius: 0 }, CQ);
    near(K.cornerInset(square, 6, 'rounded', CQ), 0.861);
    // Chamfer 10, a rounded portrait on Gotico's lines: 1.15 cqw from the edge (HANDOFF rule 3).
    const cut = K.innerLine({ ...FRAME_PRESETS.gotico, corners: 'chamfer', radius: 10 }, CQ);
    near(K.cornerInset(cut, 5.8 + 2 * 0.14, 'rounded', CQ), 1.146);
    // Barocco's notch 7 and its left shield: 0.80 cqw from the line on both sides.
    const barocco = K.innerLine(FRAME_PRESETS.barocco, CQ);
    const b = K.cornerInset(barocco, 3.2, 'square', CQ);
    near(b - (barocco.k + barocco.sw / 2), 0.8);
    // Never under G from the line, whatever the shape.
    for (const shape of ['round', 'octagon', 'rounded']) {
      const inset = K.cornerInset(K.innerLine(FRAME_PRESETS.passe, CQ), 7, shape, CQ);
      expect(inset).toBeGreaterThanOrEqual(0.095 + 0.5 - 1e-9);
    }
  });

  const single = {
    W: 33.33 - 0.6,
    H: 23.4,
    top: 2.3,
    side: 0.55,
    bottom: 3.7,
    cq: CQ,
    compact: false,
  };

  it('places the portrait, the rail and the plate from the same reference', () => {
    const look = FRAME_PRESETS.passe;
    const lay = K.frameLayout(look, { ...single, face: 5.8 });
    // The portrait's whole drawing (ring included) G from the line, the same on both sides.
    near(lay.face!.b - lay.Li, 0.5);
    // The rail's first cell starts G after the ring (less the rail's own 0.2 cqw padding).
    near(lay.rail.left + 0.2, lay.face!.b + lay.face!.d + 0.5);
    // The plate fills the band from the line to the webcam line's outer edge.
    near(lay.plate.top, lay.Li);
    near(lay.plate.top + lay.plate.h, 2.3 - 0.12);
    // The plate symbol is 1.25 cqw on every theme, less only in a thinner band.
    near(lay.sym, 1.25);
    // The Storyteller has no portrait: the rail starts G from the line.
    const st = K.frameLayout(look, { ...single, face: 5.8, st: true });
    expect(st.face).toBeNull();
    near(st.rail.left + 0.2, st.Li + 0.5);
  });

  it('starts a centred plate after the medallion on both ends, and boxes Pergamena’s rail', () => {
    const lay = K.frameLayout(FRAME_PRESETS.corte, { ...single, face: 5.8 });
    near(lay.plate.left, lay.medal.at - 0.46 + lay.medal.d + 0.5);
    near(lay.plate.right, lay.plate.left);
    expect(K.frameLayout(FRAME_PRESETS.pergamena, { ...single, face: 5.8 }).boxed).toBe(true);
    expect(K.frameLayout(FRAME_PRESETS.gotico, { ...single, face: 5.8 }).boxed).toBe(false);
    // The rail's end keeps clear of the bottom-right ornament, the theme's own curls included.
    const ely = K.frameLayout(FRAME_PRESETS.elysium, { ...single, face: 5.8 });
    const clear = K.ornClear({ ...FRAME_PRESETS.elysium, ornament: 'curl' }, single.W, CQ, false);
    near(ely.rail.right + 0.2, clear);
  });

  it('starts a tag past the medallion, G after its outer ring', () => {
    for (const theme of ['filo', 'passe', 'bestiale'] as const) {
      const look = { ...FRAME_PRESETS[theme], name: 'tag', symbol: 'medal' } as FrameLook;
      const lay = K.frameLayout(look, { ...single, face: 5.8 });
      // The medallion's outer ring ends at at − ring + d; the tag starts G after it.
      near(lay.plate.tagLeft, lay.medal.at - 0.46 + lay.medal.d + 0.5);
    }
    // Without the medallion the tag keeps its place, 1.1 cqw from the webcam's edge.
    const plain = { ...FRAME_PRESETS.filo, name: 'tag', symbol: 'plate' } as FrameLook;
    near(K.frameLayout(plain, { ...single, face: 5.8 }).plate.tagLeft, single.side + 1.1);
  });
});

describe('the corner ornaments (HANDOFF «The ornament layer rule»)', () => {
  it('take the theme’s own, or the one chosen', () => {
    expect(K.ornamentOf(FRAME_PRESETS.gotico).kind).toBe('arch');
    expect(K.ornamentOf(FRAME_PRESETS.passe).kind).toBe('none');
    expect(K.ornamentOf({ ...FRAME_PRESETS.passe, ornament: 'acanthus' })).toEqual({
      kind: 'acanthus',
      reach: 2.9,
    });
    expect(K.ornamentOf({ ...FRAME_PRESETS.gotico, ornament: 'none' }).reach).toBe(0);
    // Elysium's own curls never moved its name; at the rail's end they count.
    expect(K.ornamentOf(FRAME_PRESETS.elysium).reach).toBe(0);
    expect(K.ornamentOf(FRAME_PRESETS.elysium, { countOwn: true }).reach).toBe(1.25);
    expect(K.ornamentOf({ ...FRAME_PRESETS.passe, ornament: 'curl' }).reach).toBe(1.25);
  });

  it('draw every choice of the list, and nothing for none or an unknown name', () => {
    for (const kind of FRAME_ORNAMENTS.filter((k) => k !== 'theme' && k !== 'none')) {
      const body = K.ornament(kind, 1, 'url(#a)', 1, ['#ff0000', '#00ff00']);
      expect(body.length, kind).toBeGreaterThan(0);
      for (const [tag] of body) expect(['path', 'circle', 'ellipse']).toContain(tag);
    }
    expect(K.ornament('none', 1, 'x', 1, [])).toEqual([]);
    expect(K.ornament('skulls', 1, 'x', 1, [])).toEqual([]);
    // The stained glass takes the accent's colours.
    const lead = K.ornament('lead', 1, 'x', 1, ['#d9443a', '#e8b93a', '#3a7bd5']);
    expect(lead.map(([, a]) => a.fill)).toContain('#3a7bd5');
  });

  it('sit on all four corners, mirrored, with or without a band', () => {
    const corners = K.ornamentCorners({ x: 0, y: 0, w: 30, h: 20 }, 0.5);
    expect(corners).toEqual([
      { corner: 'tl', x: 0.5, y: 0.5, sx: 1, sy: 1 },
      { corner: 'tr', x: 29.5, y: 0.5, sx: -1, sy: 1 },
      { corner: 'bl', x: 0.5, y: 19.5, sx: 1, sy: -1 },
      { corner: 'br', x: 29.5, y: 19.5, sx: -1, sy: -1 },
    ]);
    // Without a band: 0.2 cqw in from the box's outer corner (a round webcam corner adds 0.3 ×).
    const filo = { ...FRAME_PRESETS.filo, ornament: 'laurel' as const };
    near(K.ornInset('laurel', filo, CQ), 0.2 + 6 * 0.05 * 0.3);
    // With a band: 0.36 cqw past a cut corner's 0.35 ×, studs 0.5.
    near(K.ornInset('arch', FRAME_PRESETS.camarilla, CQ), 0.36);
    near(K.ornInset('studs', FRAME_PRESETS.reliq, CQ), 6 * 0.2 * 0.35 + 0.5);
  });

  it('scale with their size, smaller on compact slots, never past the cap', () => {
    const at = (ornamentSize: number, compact = false, W = 32) =>
      K.ornUnit({ ...FRAME_PRESETS.gotico, ornamentSize }, W, CQ, compact);
    expect([1, 2, 3, 4, 5].map((n) => at(n))).toEqual([0.6, 0.8, 1, 1.25, 1.3142857142857143]);
    near(at(3, true), 0.75);
    near(at(5, false, 16), 1);
  });
});

describe('the textures', () => {
  it('are one fixed tile per kind, the same at every draw', () => {
    const a = K.textureTile('stone', CQ, ['#cdd6f2'])!;
    expect(K.textureTile('stone', CQ, ['#cdd6f2'])).toEqual(a);
    near(a.w, 3.2);
    expect(a.shapes.length).toBe(29);
    expect(K.textureTile('grain', CQ, ['#fff'])!.shapes).toHaveLength(110);
    expect(K.textureTile('leather', CQ, ['#fff'])!.shapes).toHaveLength(40);
    for (const kind of ['metal', 'parchment', 'damask']) {
      expect(K.textureTile(kind, CQ, ['#fff'])!.shapes.length, kind).toBeGreaterThan(0);
    }
    expect(K.textureTile('none', CQ, ['#fff'])).toBeNull();
    expect(K.textureTile('velvet', CQ, ['#fff'])).toBeNull();
  });

  it('follow the accent, and are tiles in cqw (1440p is the same picture larger)', () => {
    expect(K.textureTile('stone', CQ, ['#ff0000'])!.tint).toBe('rgba(255,0,0,0.07)');
    const damask = K.textureTile('damask', CQ, ['#ff0000'])!;
    expect(damask.tint).toBeNull();
    expect(damask.shapes[0]![1].fill).toBe('rgba(255,0,0,0.22)');
    near(K.textureTile('metal', 25.6 / 19.2, ['#fff'])!.w, (8 * 25.6) / 19.2);
  });
});

describe('the tracker labels (HANDOFF «The label rule»)', () => {
  /**
   * A fake rail, in px: a label's text is size × the width of its form, its box `room`; the
   * rail's text is the values × their scale + 1 for «/max» + `rest` (gaps, borders), its box
   * `room` too.
   */
  function rail(room: number, { values = 0, width = [10, 9, 7, 2], rest = 0 } = {}) {
    let size = 0;
    let form = 0;
    let max = true;
    let k = 1;
    const log: string[] = [];
    const label = {
      get text() {
        return size * width[form]!;
      },
      box: room,
    };
    const line = {
      get text() {
        return values * k + (max ? 1 : 0) + rest;
      },
      box: room,
    };
    const ui: FitUi = {
      setSize: (px) => (size = px),
      setForm: (f) => (form = f),
      setMax: (shown) => {
        max = shown;
        log.push(shown ? 'max' : 'nomax');
      },
      setValues: (v) => (k = v),
      labels: [label, label],
      contents: [],
      rail: line,
      ok: () =>
        Math.round(label.text) <= Math.round(label.box) + 0.5 &&
        Math.round(line.text) <= Math.round(line.box) + 0.5,
    };
    return { ui, log, size: () => size, k: () => k, end: () => line.text - line.box };
  }

  it('keeps today’s size when everything fits', () => {
    const r = rail(100);
    expect(K.fitLabels(r.ui, 0.72, 0.5)).toEqual({ size: 0.72, form: 0, noMax: false, values: 1 });
  });

  it('shrinks the whole labels to the largest size that fits, never under the minimum', () => {
    const r = rail(6);
    const out = K.fitLabels(r.ui, 0.72, 0.5);
    expect(out.form).toBe(0);
    // 10 × size ≤ 6 and the layout's 1/64 px: size ≤ 0.6016.
    expect(out.size).toBeGreaterThan(0.6);
    expect(out.size).toBeLessThanOrEqual(0.6016);
    expect(r.size()).toBe(out.size);
    expect(out.values).toBe(1);
  });

  it('takes a short form only below the minimum, then the icons alone', () => {
    // Whole labels need 5 at the minimum; «Vitae» alone needs 4.5; the room is 4.6.
    expect(K.fitLabels(rail(4.6).ui, 0.72, 0.5).form).toBe(1);
    expect(K.fitLabels(rail(3.6).ui, 0.72, 0.5).form).toBe(2);
    expect(K.fitLabels(rail(1.1).ui, 0.72, 0.5).form).toBe(3);
  });

  it('drops «/max» only when the values do not fit', () => {
    expect(K.fitLabels(rail(10, { values: 9 }).ui, 0.72, 0.5).noMax).toBe(false);
    const tight = rail(10, { values: 9.6, width: [1, 1, 1, 1] });
    expect(K.fitLabels(tight.ui, 0.72, 0.5)).toEqual({
      size: 0.72,
      form: 0,
      noMax: true,
      values: 1,
    });
    expect(tight.log).toEqual(['max', 'nomax']);
  });

  it('reads a label a fraction of a pixel too wide as not fitting', () => {
    // «Health» at 14 px is 140.3 px in a 140 px box: whole px read it as fitting.
    const r = rail(140.0, { width: [10.02, 10.02, 7, 2] });
    const out = K.fitLabels(r.ui, 14, 9.6);
    expect(out.form).toBe(0);
    expect(out.size).toBeLessThan(14);
    expect(out.size * 10.02).toBeLessThanOrEqual(140 + 1 / 64);
  });

  it('shrinks the values with the icons when the icons alone and no «/max» do not fit', () => {
    // Palco, 5 players: 380 px of values and 20 px of gaps in a 361.5 px rail.
    const r = rail(361.5, { values: 380, rest: 20 });
    const out = K.fitLabels(r.ui, 13.8, 9.6);
    expect(out.form).toBe(3);
    expect(out.noMax).toBe(true);
    // 380 k + 20 ≤ 361.5 + 1/64: k ≤ 0.89873, the largest the halving finds.
    expect(out.values).toBeLessThanOrEqual(0.89873);
    expect(out.values).toBeGreaterThan(0.898);
    expect(r.k()).toBe(out.values);
    expect(out.size).toBeCloseTo(9.6 * out.values, 6);
    expect(r.size()).toBe(out.size);
    expect(r.end()).toBeLessThanOrEqual(1 / 64);
  });

  it('shrinks the values for a last cell a fraction of a pixel past the rail', () => {
    // 0.4 px past the end: whole px (scrollWidth 361, clientWidth 361) read it as fitting.
    const r = rail(361, { values: 340.4, rest: 21 });
    const out = K.fitLabels(r.ui, 13.8, 9.6);
    expect(out.form).toBe(3);
    expect(out.values).toBeLessThan(1);
    expect(out.values).toBeGreaterThan(0.998);
    expect(r.end()).toBeLessThanOrEqual(1 / 64);
  });

  it('takes a last cell flush with the end, a layout unit past it, as fitting', () => {
    // space-between puts the last cell on the rail's end; the layout's 1/64 px reads 0.011 past.
    const r = rail(293, { values: 0, rest: 293.011 });
    expect(K.fitLabels(r.ui, 13.8, 9.6)).toEqual({ size: 13.8, form: 0, noMax: true, values: 1 });
    // 0.02 px past is more than the layout's rounding: the values shrink.
    expect(K.fitLabels(rail(293, { values: 100, rest: 193.02 }).ui, 13.8, 9.6).values).toBeLessThan(
      1,
    );
  });

  it('keeps the values at their size wherever dropping «/max» is enough', () => {
    const r = rail(361, { values: 340, rest: 21 });
    expect(K.fitLabels(r.ui, 13.8, 9.6)).toMatchObject({
      form: 0,
      size: 13.8,
      noMax: true,
      values: 1,
    });
    expect(r.k()).toBe(1);
  });

  it('says when even the smallest values do not fit, at that floor, never hidden', () => {
    expect(K.VALUE_FIT_MIN).toBe(0.65);
    const r = rail(200, { values: 380, rest: 20 });
    const out = K.fitLabels(r.ui, 13.8, 9.6);
    expect(out).toMatchObject({ form: 'fail', noMax: true, values: 0.65 });
    expect(out.size).toBeCloseTo(9.6 * 0.65, 6);
    expect(K.fitLabels(rail(0.5).ui, 0.72, 0.5).form).toBe('fail');
  });

  /**
   * A fake Health cell squeezed inside the rail (Palco 5, Barocco): its contents are the value
   * (`value` × scale, «/max» `max` × scale) and the note «✕N» (`note` × scale), with `gap`
   * between them; the note gets what the cell's `room` leaves, as `.nx` (min-width 0, overflow
   * hidden) does. The rail's last cell ends inside the rail all the while.
   */
  function squeezed(room: number, { value = 30, max = 20, note = 18, gap = 6 } = {}) {
    let shown = true;
    let k = 1;
    const valueBox = {
      get text() {
        return (value + (shown ? max : 0)) * k;
      },
      get box() {
        return this.text;
      },
    };
    const noteBox = {
      get text() {
        return note * k;
      },
      get box() {
        return Math.max(0, room - valueBox.text - gap);
      },
    };
    const ui: FitUi = {
      setSize: () => {},
      setForm: () => {},
      setMax: (s) => (shown = s),
      setValues: (v) => (k = v),
      labels: [],
      contents: [valueBox, noteBox],
      rail: { text: 100, box: 200 },
      ok: () => true,
    };
    return { ui, cut: () => noteBox.text - noteBox.box };
  }

  it('drops «/max» before it cuts the aggravated damage «✕N»', () => {
    // 30 + 20 + 6 + 18 = 74 px in a 70.6 px cell: «✕1» cut by 3.4 px with «/max» shown.
    const r = squeezed(70.6);
    expect(K.fitLabels(r.ui, 13.8, 9.6)).toMatchObject({ noMax: true, values: 1 });
    expect(r.cut()).toBeLessThanOrEqual(0);
  });

  it('shrinks the values before it cuts «✕N», read to the fraction of a pixel', () => {
    // Without «/max»: 30 + 6 + 18 = 54 px in a 53.7 px cell, 0.3 px cut (whole px read 54 ≤ 54).
    const r = squeezed(53.7);
    const out = K.fitLabels(r.ui, 13.8, 9.6);
    expect(out.noMax).toBe(true);
    expect(out.form).toBe(3);
    // 48 k + 6 ≤ 53.7 + 1/64: k ≤ 0.994076.
    expect(out.values).toBeLessThanOrEqual(0.994076);
    expect(out.values).toBeGreaterThan(0.99);
    expect(r.cut()).toBeLessThanOrEqual(1 / 64);
  });

  it('says when «✕N» does not show whole even at the floor', () => {
    expect(K.fitLabels(squeezed(20).ui, 13.8, 9.6)).toMatchObject({ form: 'fail', values: 0.65 });
  });

  it('leaves a rail whose notes show whole as it was', () => {
    const r = squeezed(200);
    expect(K.fitLabels(r.ui, 13.8, 9.6)).toEqual({ size: 13.8, form: 0, noMax: false, values: 1 });
  });

  it('has the short forms of the design, English on stream', () => {
    expect(K.LABEL_FORMS.vitae).toEqual(['Vitae · Hunger', 'Vitae', 'Vitae', '']);
    expect(K.LABEL_FORMS.willpower![2]).toBe('Will');
    expect(K.LABEL_FORMS.humanity![2]).toBe('Hum.');
    expect(K.LABEL_FORMS.health).toEqual(['Health', 'Health', 'Health', '']);
  });
});

describe('the long name (HANDOFF `longName`)', () => {
  /**
   * A fake plate laid out as the browser's flex row does: the name (flex-shrink 1) and the clan
   * or player's name (flex-shrink 20, min-width 0) share `room` px, `gap` between shown items;
   * the overflow is taken in proportion to shrink × width, nothing goes under 0 px. Widths are
   * fractional, as the browser lays them out; scrollWidth and clientWidth are rounded to whole
   * px, as the DOM's are. `draw` turns the name's width at its scale into the width drawn (the
   * browser's rounding).
   */
  function plate(room: number, nameW: number, subW: number[], draw = (w: number) => w, gap = 8) {
    let scale = 1;
    let wrap = false;
    const name = { content: () => draw(nameW * scale), shrink: 1, hidden: false, w: 0 };
    const subs = subW.map((c) => ({ content: () => c, shrink: 20, hidden: false, w: 0 }));
    const layout = () => {
      const items = [name, ...subs].filter((i) => !i.hidden);
      for (const i of items) i.w = i.content();
      let over = items.reduce((t, i) => t + i.w, 0) + gap * (items.length - 1) - room;
      for (let pass = 0; pass < 5 && over > 1e-9; pass++) {
        const live = items.filter((i) => i.w > 0);
        const weight = live.reduce((t, i) => t + i.shrink * i.content(), 0);
        let taken = 0;
        for (const i of live) {
          const cut = Math.min(i.w, (over * i.shrink * i.content()) / weight);
          i.w -= cut;
          taken += cut;
        }
        over -= taken;
      }
    };
    const text = (i: typeof name) => (layout(), i.hidden ? 0 : i.content());
    const width = (i: typeof name) => (layout(), i.hidden ? 0 : i.w);
    const box = (i: typeof name): Box => ({
      get text() {
        return text(i);
      },
      get box() {
        return width(i);
      },
      get scrollWidth() {
        return Math.round(Math.max(width(i), text(i)));
      },
      get clientWidth() {
        return Math.round(width(i));
      },
      get hidden() {
        return i.hidden;
      },
      set hidden(v) {
        i.hidden = v;
      },
    });
    const ui: NameUi = {
      name: box(name),
      subs: subs.map(box),
      setScale: (k) => (scale = k),
      setWrap: () => (wrap = true),
    };
    return { ui, scale: () => scale, wrap: () => wrap, subs, name };
  }

  // #134: «Lucrezia» on Vetrata, Palco with 5 players at 1080p, needs 85.5 px in a 78.9 px
  // column; «TOREADOR» leaves room in its own (the Tester's measures, PR #130).
  it("lends a centred name the room its clan's column does not use, only what it needs", () => {
    near(K.nameLoan({ text: 85.5, box: 78.9 }, 60, 78.9), 85.5 + 0.5 - 78.9);
    // Not more than is free, less 1 px for the clan: the rest is the name's own fit.
    near(K.nameLoan({ text: 85.5, box: 78.9 }, 76, 78.9), 1.9);
    // A name that fits, or a clan that fills its column, borrows nothing.
    expect(K.nameLoan({ text: 70, box: 78.9 }, 60, 78.9)).toBe(0);
    expect(K.nameLoan({ text: 85.5, box: 78.9 }, 78.9, 78.9)).toBe(0);
    expect(K.nameLoan({ text: 85.5, box: 78.9 }, 77.9, 78.9)).toBe(0);
    expect(K.nameLoan({ text: 85.5, box: 78.9 }, 90, 78.9)).toBe(0);
    // A name that already shows whole borrows nothing, even within NAME_FIT_SPARE of its box:
    // the plate keeps its equal columns (QA on PR #166, «Bruno» with 2 players in Palco).
    expect(K.nameLoan({ text: 89, box: 89 }, 60, 118.4)).toBe(0);
    expect(K.nameLoan({ text: 88.8, box: 89 }, 60, 118.4)).toBe(0);
    // One that is cut by a hair still borrows what it needs, with the spare.
    near(K.nameLoan({ text: 89.2, box: 89 }, 60, 118.4), 0.7);
  });

  it('leaves a name that fits, and its clan, as they are', () => {
    const p = plate(400, 200, [60]);
    expect(K.fitName(p.ui, 'fit')).toEqual({ scale: 1, wrap: false });
    expect(p.subs[0]!.hidden).toBe(false);
  });

  it('hides a clan flex squeezed to 0 px, so it cannot take back the room the name gives up', () => {
    // Room 250, name 300, clan 60: flex takes the clan to 0 px and the name to 250 px. With the
    // clan kept, shrinking the name to 250/300 let the clan back to «V…» and cut the name again.
    const p = plate(250, 300, [60]);
    expect(p.ui.subs[0]!.box).toBe(0);
    const out = K.fitName(p.ui, 'fit');
    expect(p.subs[0]!.hidden).toBe(true);
    expect(out.scale).toBeGreaterThan(0.82);
    expect(out.scale).toBeLessThan(250 / 300);
    expect(p.ui.name.text).toBeLessThanOrEqual(p.ui.name.box);
  });

  it('shrinks a name a fraction of a pixel too wide, which whole pixels read as fitting', () => {
    // The Tester's Barocco frame: text 427.20 px in a 426.78 px box, both 427 in whole px.
    const p = plate(426.78, 427.2, []);
    expect(p.ui.name.scrollWidth).toBe(p.ui.name.clientWidth);
    const out = K.fitName(p.ui, 'fit');
    expect(out.scale).toBeLessThan(1);
    expect(out.scale).toBeGreaterThan(0.99);
    expect(p.ui.name.text).toBeLessThanOrEqual(p.ui.name.box);
  });

  it('leaves a margin, so the name drawn at its rounded width stays inside its box', () => {
    // 300.3 px of room: shrunk to exactly 300.3 px, the browser's 1/64 px makes it 300.3125.
    const p = plate(300.3, 400, [], (w) => Math.ceil(w * 64) / 64);
    K.fitName(p.ui, 'fit');
    expect(p.ui.name.text).toBeLessThanOrEqual(p.ui.name.box);
    // Some room to spare, less than a pixel.
    expect(p.ui.name.text).toBeLessThan(300.3 - 0.25);
    expect(p.ui.name.text).toBeGreaterThan(300.3 - 1);
  });

  it('measures again when the shrunk name draws wider than its size says', () => {
    // A font whose smaller sizes draw 2 px wider than in proportion: one shrink is not enough.
    const p = plate(300, 400, [], (w) => (w < 400 ? w + 2 : w));
    const out = K.fitName(p.ui, 'fit');
    expect(p.ui.name.text).toBeLessThanOrEqual(p.ui.name.box);
    expect(out.scale).toBeGreaterThan(0.7);
  });

  it('hides a clan squeezed a fraction of a pixel, which whole pixels read as whole', () => {
    // Room 268 for a 200 px name, a 60.4 px clan and the gap: flex takes 0.34 px off the clan.
    const p = plate(268, 200, [60.4]);
    expect(p.ui.subs[0]!.scrollWidth).toBe(p.ui.subs[0]!.clientWidth);
    expect(K.fitName(p.ui, 'fit')).toEqual({ scale: 1, wrap: false });
    expect(p.subs[0]!.hidden).toBe(true);
  });

  it('keeps a name and a clan that fit to the last fraction of a pixel', () => {
    const p = plate(268.4, 200, [60.4]);
    expect(K.fitName(p.ui, 'fit')).toEqual({ scale: 1, wrap: false });
    expect(p.subs[0]!.hidden).toBe(false);
  });

  it('hides a clan that no longer shows whole, and shrinks the name to 70% at most', () => {
    const p = plate(200, 330, [60]);
    expect(K.fitName(p.ui, 'fit').scale).toBe(0.7);
    expect(p.subs[0]!.hidden).toBe(true);
  });

  it('wraps or cuts the name when asked, the clan gone either way', () => {
    const wrap = plate(250, 300, [60]);
    expect(K.fitName(wrap.ui, 'wrap')).toEqual({ scale: 1, wrap: true });
    expect(wrap.subs[0]!.hidden).toBe(true);
    const cut = plate(250, 300, [60]);
    expect(K.fitName(cut.ui, 'cut')).toEqual({ scale: 1, wrap: false });
    expect(cut.scale()).toBe(1);
    expect(cut.subs[0]!.hidden).toBe(true);
  });

  it('shows the clan again on a later draw when the name has room', () => {
    const roomy = plate(500, 300, [60]);
    roomy.subs[0]!.hidden = true;
    K.fitName(roomy.ui, 'fit');
    expect(roomy.subs[0]!.hidden).toBe(false);
  });
});

// #126 PR 3: the roll box, the Ex Libris card and the music box in the table's theme
// (HANDOFF «The box rule»: the numbers below are its own, in cqw at 1080p).
describe('the box rule', () => {
  const cq = 19.2;
  const look = (ornamentSize: number) => ({ ...FRAME_PRESETS.gotico, ornamentSize });

  it('draws the ornament at half the frame’s unit, at most 0.5 cqw: sizes 1, 2, then 3-5 alike', () => {
    const tall = 12 * cq; // a Document card
    expect(K.boxUnit(look(1), tall, cq) / cq).toBeCloseTo(0.3, 5);
    expect(K.boxUnit(look(2), tall, cq) / cq).toBeCloseTo(0.4, 5);
    for (const n of [3, 4, 5]) expect(K.boxUnit(look(n), tall, cq) / cq).toBeCloseTo(0.5, 5);
  });

  it('keeps the ornament within 20% of a low box’s height, and leaves it out under 0.28 cqw', () => {
    // A 2 cqw strip: 20% is 0.4 cqw, under the 0.5 cap.
    expect(K.boxUnit(look(5), 2 * cq, cq) / cq).toBeCloseTo(0.4, 5);
    // A 1.2 cqw box: 0.24 cqw, too small to read, so none.
    expect(K.boxUnit(look(5), 1.2 * cq, cq)).toBe(0);
  });

  it('ends a bar past the corner and past its ornament', () => {
    // No ornament: today's ends, the corner or 0.35 cqw.
    expect(K.barEnd(0, 0, cq) / cq).toBeCloseTo(0.35, 5);
    expect(K.barEnd(10, 0, cq)).toBe(10);
    // With one: 0.2 cqw in, a gap of 0.15, then 1.6 units, or the drawing's reach if longer.
    const s = 0.5 * cq;
    expect(K.barEnd(0, s, cq) / cq).toBeCloseTo(0.35 + 0.8, 5);
    expect(K.barEnd(0, s, cq, 2.4) / cq).toBeCloseTo(0.35 + 1.2, 5);
    // A round corner moves the ornament in: the bar moves with it.
    expect(K.barEnd(0, s, cq, 0, 3) - K.barEnd(0, s, cq)).toBeCloseTo(3, 5);
  });

  it('starts the words past the side ornaments, and nowhere new without one', () => {
    expect(K.clearOf(0, 2, cq)).toBe(0);
    expect(K.clearOf(0.5 * cq, 1, cq) / cq).toBeCloseTo(0.2 + 0.8 + 0.3, 5);
    expect(K.cornerShare({ ...FRAME_PRESETS.gotico, corners: 'square' }, 10)).toBe(0);
    expect(K.cornerShare({ ...FRAME_PRESETS.gotico, corners: 'chamfer' }, 10)).toBeCloseTo(3.5, 5);
    expect(K.cornerShare({ ...FRAME_PRESETS.gotico, corners: 'round' }, 10)).toBeCloseTo(3, 5);
  });
});
