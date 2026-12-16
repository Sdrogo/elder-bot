# Handoff spec (draft, v2): issue #126, frame themes and more options

**Draft, waiting for the product owner.** They choose 6 to 9 of the 12 new themes
(by the ids below), choose between the two layouts of `equilibrio.html` and answer the open
questions; then this file becomes the `## Design handoff` on the issue. Until then, nothing
here is decided.

**v2, after the product owner's review of v1.** Their words:

> «le proposte di UI delle cornici mi piacciono abbastanza, ma non ritengo giusto il
> posizionamento dell'avatar e del simbolo dei clan. Non abbiamo un margin costante intorno,
> ma spesso il margin bottom è attaccato alla card, mentre diamo del margin start (questo
> nell'avatar per esempio). vorrei che fosse più equilibrato nella disposizione»

v2 keeps the 18 themes, options and Cornici tab of v1 and changes one thing everywhere: **where
the portrait, the clan symbol and what follows them sit** (the spacing rule below). This revision
of v2 also fixes what a review of the first v2 found: Elysium's outer ring was not counted, the
tracker cells ran over the bottom line, the shield hung lower than today, the plate symbol was not
the same size on every theme, and the rail ran under the bottom-right curl and stud. v1 is in
`v1/` (pages, PNGs and its `HANDOFF-v1.md`), with one line in `v1/README.md` on why.

Mockups are static HTML in this folder, made by `tools/build.mjs` (run with
`node design/126-cornici/tools/build.mjs`, then `tools/shoot.cjs` for the PNGs and
`tools/quantize.py` to keep each under 300 KB). Every page comes from the generator; nothing
is edited by hand, so a rebuild keeps every fix. `tools/lib.mjs` is a design-only renderer;
`tools/lib-v1.mjs` is v1's, kept only to draw the v1 column of `equilibrio.html`.
`tools/measure.mjs` measures the rule in the browser (below).

**What the Developer ports from `lib.mjs`:** the ornament path functions (`ORN`) and the
texture tiles (`texture()`, `stitches()`), with `ORN_REACH`, `ornInset` and `ornUnit` for
their sizes and places; and, new in v2, **the spacing rule** (`GAP`, `innerLine()`,
`cornerInset()`), which changes today's `overlay.css` and `frames.js` layout for **all**
themes, the 6 of today included (see «What changes in overlay.css and frames.js»). The plate,
rail and band are still drawn by `overlay.css` / `frames.js`; the mockup imitates them.

## Files

| Area | Files | What they show |
| --- | --- | --- |
| **Balance (v2)** | `equilibrio.html`, `equilibrio-{reliq,corte,sabbat,barocco,elysium}.png` | v1 against the two v2 layouts («Dentro», recommended, and «A cavallo»), for one theme of each group (Reliquiario, Corte, Sabbat, Barocco) at 1080p Grid size, with the two left corners at 2×. Captions give the portrait's inset with its ring, from the card's edge, for v1 and v2 alike. The Elysium row is question 10: «Dentro» with the curls on the right only, against a symmetric frame with no curls on the right |
| **Today, real code** | `oggi-reale-reliquiario-1080.png`, `oggi-reale-reliquiario-1440.png`, `oggi-reale-vitae-1080.png`, `oggi-reale-passe-compatta.png` | The real `/overlay/scena` of `npm run dev:panel` (key `elr_`, a test portrait), today's code: the same imbalance (see «Today's real frames») |
| All themes | `temi.html`, `temi-attuali.png`, `temi-clan.png`, `temi-sette.png`, `temi-atmosfere.png` | The 18 ready themes at the real size of a Grid frame at 1080p with 6 frames (3 columns of 640 px), grouped, each with its id |
| Name | `opzioni-nome.html`, `opzioni-nome-{font,grandezza,targhetta,lungo,scala}.png` | 7 fonts, 5 sizes, the 3 plate texts, player unknown (AC6), long names, 1080p and 1440p |
| Ornaments | `opzioni-ornamenti.html`, `opzioni-ornamenti-{tutti,grandezza,angoli,accento,misure}.png` | 16 choices, 5 sizes, corners and radius, accent colour, single frame and small Grid frames |
| Textures | `opzioni-trame.html`, `opzioni-trame-{tutte,affiancate,accento,angoli,senza}.png` | 7 choices on solid and glass bands; the 6 side by side at Grid-4 size; accent tint; corners; no band (ornaments on the line) |
| Cornici tab | `cornici-temi.html`, `cornici-nome.html`, `cornici-ornamenti.html`, `cornici-stati.html` (each `-375.png`, `-1280.png`), `cornici-desktop.html` (`-375`, `-700`, `-1280`) | Grouped theme picker, the new groups, band none, save states, the whole tab. The small previews are the same `frame()`, so they follow the v2 rule |
| OBS scene | `scena-1080-gotico`, `scena-1080-anarch`, `scena-1080-pergamena`, `scena-1440-corte`, `scena-1440-vetrata` (`.html` and `.png`) | 6 frames in Grid; webcam on and off; a long name; the player not known |
| Tools | `tools/build.mjs`, `tools/balance.mjs`, `tools/measure.mjs`, `tools/yard.mjs`, `tools/shoot.cjs`, `tools/quantize.py` | Generator, the balance page, the measurements (`yard.mjs`: v1 and v2 on the same yardstick, for the captions), screenshots |

Webcam off is drawn as it is on stream: VDO.Ninja is transparent, so the 16:9 portrait under the
webcam fills the frame, and the round portrait stays in its corner. The mockups mark it with a
dashed «Webcam spenta: ritratto 16:9» note in the webcam's bottom-right corner; that note is the
mockup's, not the stream's.

Phone states in `cornici-{temi,nome,ornamenti,stati}` are drawn as 375 px frames
(the #119 way), so both screenshots look alike. `cornici-desktop.html` is responsive:
its 375, 700 and 1280 shots are the real layouts.

## Today's real frames (checked in the dev panel)

`npm run dev:panel` from this worktree, `/overlay/scena` with the `elr_` key, a test portrait
uploaded on the two dev characters, each of the 6 themes posted to the page as the panel's
preview does (`elder-frame-look`), at 1920 × 1080 and 2560 × 1440, the normal slots and the
same slots with `.compact`. Insets read with `getBoundingClientRect`, from the band's outer
edge, in cqw:

| | Portrait start | Portrait bottom | Portrait over the webcam | Portrait to rail | Symbol |
| --- | --- | --- | --- | --- | --- |
| Passe-partout, Elysium, Reliquiario, Neon, Vitae (1080p and 1440p) | 1.07 | **0.15** | 2.25 | 0.30 | — |
| the same, compact slot | 1.07 | **0.15** | 1.25 | 0.30 | — |
| Filo (no band) | 1.07 | 1.60 | 2.71 | 0.30 | — |
| Reliquiario shield | | | | | top **−0.21** (crosses the outer edge) |
| Vitae drop | | | | | top **−0.27** (crosses the outer edge), start 0.66 |
| Elysium medallion (from `overlay.css`; the dev panel has no `symbols/*.png`, so the symbol is hidden there) | | | | | `ox − 0.9 cqw`: 0.9 cqw outside the corner on both sides, plus a 0.46 cqw ring |

Checked again for this revision (same setup, 1920 × 1080 and 2560 × 1440, the normal and the
compact slot), this time with **the whole portrait drawing** (`.face-ring`: every circle, rect
and path, stroke included) and the tracker cells (`.rail .nb`), from the band's outer edge, in cqw.
The numbers are the same at both sizes:

| | Drawing start | Drawing bottom | Cells: from the webcam's edge · to the band's outer edge · tall |
| --- | --- | --- | --- |
| Passe-partout | 0.95 | 0.02 | 0.45 · 0.39 · 2.86 (compact 0.36 · 1.06 · 2.29) |
| Neon | 0.88 | −0.05 | the same |
| Reliquiario (octagon) | 0.60 | −0.34 | the same |
| Elysium (two rings and two small diamonds on the outer one) | 0.73 | −0.43 | the same |
| Vitae (a drop hangs under the ring) | 0.88 | −0.62 | the same |
| Filo | 0.88 | 1.41 | −0.85 · 1.69 (the boxed rail starts over the webcam) |

So in today's code the drawing runs past the card's bottom edge on four of the six themes, and
the cells (2.86 cqw tall in the 3.7 band) end 0.39 cqw from the outer edge: on Elysium that is
past its inner line (0.50 from the edge), on Reliquiario right on it (0.39). On compact slots the
zoomed rail is not centred (0.36 above, 1.06 below). Two things the real `dressFace` draws and
the mockup did not: **Elysium's two diamonds** on the outer ring (top and bottom, 0.25 cqw past
it) and **Vitae's drop** under the ring (0.67 cqw long). Question 12.

So **the real code has exactly the imbalance the product owner saw in v1** (v1 copied it): the
portrait has 1.07 cqw on the start side and 0.15 cqw at the bottom, where its ring touches or
crosses the line (`oggi-reale-reliquiario-1080.png`: the octagon's ring runs over the bottom
edge); shield, drop and medallion cross the outer edge at the top. Same numbers at 1440p
(cqw), so it is not a scale problem. The rule below changes it for the 6 themes of today too.

## v2: one spacing rule

**G = 0.5 cqw** (9.6 px at 1080p, 12.8 px at 1440p): `GAP` in `tools/lib.mjs`.

1. **The reference line** is the inner edge of the frame's innermost border stroke
   (`innerLine()`), not the outer edge of the card: so the gap you see is the same whether a
   theme has one line (Neon, Anarch) or two (Elysium, Gotico, Noir, Pergamena).
   Per theme (L = line × 0.06 cqw, stroke centre inset k, stroke width sw): Passe k = L/2,
   sw 0.07 cqw · Elysium 0.48 cqw, 0.4 L · Reliquiario 0.36 cqw, 0.35 L · Neon and Vitae L/2,
   0.5 L · Noir 0.42 cqw, 0.6 L · Vetrata L/2, 2.2 L (the lead) · Anarch L/2, 0.8 L ·
   Pergamena 0.4 cqw, 0.3 L · every other new theme 0.34 cqw, 0.35 L. **With the leather
   texture** its seam (a dashed line at 0.25 cqw, 0.06 wide) is the reference wherever it is
   the innermost line you see (Passe, Neon, Vitae, Anarch, Vetrata). The other textures draw no
   line: the aged edge of «Pergamena» on a dark band now stops at the reference line (a lighter
   field outside it, not a line of its own).
2. **Corner pieces**: the portrait (bottom-left), the medallion (top-left) and the shield
   when the name is on the left (top-left). The outer edge of the piece (**the whole drawing**:
   its ring included, and on Elysium the second, thin ring, 2.6 × the ring width from the
   picture) is **G from the reference line on both sides of its corner**, the same value on both
   sides, for every shape (round, octagon, rounded) and size.
3. **Corners**: where a round, cut or notched corner comes nearer than G along the diagonal,
   the piece moves inward by the same amount on both sides (`cornerInset()`):
   cut (chamfer) r: diagonal ≥ k + r/2 + d/√2; round r: ≥ k + r − (r − d)/√2; notch r:
   ≥ (r + d)/√2 + k; where d = G + sw/2 and the shape's nearest point is 0.146 × size
   (round, octagon) or 0.064 × size (rounded square) from its box corner. So the inset only
   grows for big corners (e.g. chamfer 10 with a rounded portrait on Gotico's lines: 1.15 cqw
   from the outer edge instead of 0.86, on both sides; Barocco's notch 7 shield: 0.80 from the
   line on both sides) and is never less than G from the line,
   corner included (measured below).
4. **A corner piece takes its corner**: that corner's ornament is not drawn (bottom-left with a
   portrait, top-left with a medallion or a left shield), so no ornament is ever covered. The
   other three corners keep it. The Storyteller's frame (no portrait) keeps all four.
5. **What follows starts G after**: the tracker rail's first cell line starts G after the
   portrait's ring; the plate (or a left name) starts G after a medallion or shield; with a
   centred name both ends of the plate move the same, so the name stays on the frame's centre.
   With nothing in the corner, the plate and rail start G from the line, or past an ornament
   (today's `clear`, unchanged).
6. **In the band**: the plate fills the band between the reference line and the webcam line's
   outer edge; the plate symbol and the drop are **centred** there, **one size on every theme:
   1.25 cqw tall** (`SYM_H`; for the drop its visible shape), which is the smallest band less G
   of the ready themes (Sabbat 1.25, Pergamena 1.26), so at least G/2 above and below everywhere
   (0.25 on Sabbat, 0.42 on Passe). A thicker line (or another theme's band) shrinks it to
   band − G, never more. Today's plate symbol is 1.7 and the drop 2: both get smaller
   (question 11). The **shield** (`SHIELD_W` × `SHIELD_H` = **3.2 × 2.6 cqw**, today 3.2 × 3.6)
   hangs from G under the line over the webcam: it is 1 cqw shorter so that it reaches no lower
   into the camera than today's (today 1.28 cqw over the webcam; now 1.09-1.19 centred, 1.46 on
   Barocco, whose notch 7 pushes the left shield down). Its symbol is 1.5 cqw (today 2).
7. **The rail** fills the bottom band between the webcam line's outer edge and the reference
   line, and its cells are **centred there, at least G/2 from each** (the same rule as the plate
   symbol): measured 0.29-0.49 cqw above and below, equal within 0.01, at 1080p and 1440p
   (0.53-0.74 on compact slots). For that the cells are 2.4 cqw tall instead of 2.86: the label's
   line box is 1 em and the value's (and Hunger's) 0.8 em; the letters keep their size. Its end
   is G from the line or past the bottom-right ornament, **the theme's own curls and studs
   included** (Elysium, Reliquiario), so the last cell never runs under one. Its four cells are now content-sized and spread
   (`repeat(4, minmax(0, auto))`, `justify-content: space-between`) instead of four equal
   columns, so «Vitae · Hunger» takes the room Health leaves.

**Inside or across the line.** Recommended: **«Dentro»**, every corner piece inside the line
by G. Alternative shown in `equilibrio.html`: **«A cavallo»**, the corner pieces cross the
outer edge by X = 1 cqw on both sides of their corner (the same amount on both). It reads as a
seal laid on the card, but in the Grid the space between two frames is only 0.7 cqw (0.3 cqw
margin each side plus 0.4 between columns), so the portrait and medallion reach into the next
frame's space, and at the canvas edge they would be cut off. Hence «Dentro».

**How it scales** (all checked by `tools/measure.mjs --stress`, 2592 frames, 0 failures):

| Change | What happens |
| --- | --- |
| `portraitSize` 1-5 | The size changes, the inset does not (G on both sides); the rail start follows the ring. |
| Compact Grid slot (portrait 4.8 cqw, rail at 0.8) | Same G, not zoomed: the gap is a distance on stream, not a part of the rail. The rail start is set before the rail's own 0.8 zoom (`÷ 0.8` in CSS, as today's `* 1.25`). |
| 1080p and 1440p | Everything is in cqw: the same picture, 9.6 px or 12.8 px gaps. |
| `line` 1-5 | The reference line moves with the stroke; the gap to it stays G. |
| Band solid / glass | Identical. |
| Band none | No border, so the reference is the box the band would fill: the portrait's outer edge is on the webcam line's centre (inset side − L/2, 0.46 cqw at line 3; the line's outer edge is at side − L, 0.37), the same at the bottom, and the boxed rail rests at that same height (level with the portrait), G after it. Filo measures 0.46 / 0.46. |
| Corners round / chamfer / notch / square, radius 0-10 | Rule 3: equal on both sides, more only for big corners; least clearance to the line at the corner, measured: 0.50 cqw. |
| Pergamena (light band, boxed rail) | The rail box's bottom is level with the portrait's bottom (0.50 from the line). |

## What changes in overlay.css and frames.js (all themes)

`frames.js` computes, once per `dressFrame`, the reference line (`innerLine`, by theme) and the
insets (`cornerInset`, px), and sets them on the frame as custom properties; `overlay.css` uses
them. In px, then the CSS, all relative to `.frame` (the webcam):

- **`.face`**: today `left: 0.5cqw; bottom: calc(-1 * var(--bottom) + 0.15cqw)` (and
  `+ 1.6cqw` with band none). New: the ring's outer box at `b = cornerInset(il, size + 2 ×
  ring, shape)` from the band's outer edge on both sides: `left: calc(b + ring −
  var(--side))`, `bottom: calc(b + ring − var(--bottom))`, where ring is how far the
  drawing reaches past the picture: the ring width `dressFace` draws (`max(1.5px, line × 0.07
  cqw)`), and on Elysium's round portrait 2.6 × that width (the second ring at r + 2.4 × width,
  stroke width / 2.5). Same for every shape and size, compact too.
- **`.rail`** (`.frame.themed.has-face > .rail` and its compact rule): `left` = b + ring box
  + G − side − 0.2 cqw padding (÷ 0.8 on compact slots, for the zoom); `right` = max(Li + G,
  clear) − side − 0.2 cqw, where clear counts the theme's own curls and studs here (only here);
  `top: calc(100% + L)` (the webcam line's outer edge); height down to the reference line;
  `align-content: center`, no top or bottom padding. `.rail.num`:
  `grid-template-columns: repeat(4, minmax(0, auto)); justify-content: space-between`.
  `.nl { line-height: 1 }`, `.nv, .nx { line-height: 0.8 }`: the cells 2.4 cqw tall, centred,
  at least G/2 from both lines. On compact slots the same centring (today the zoomed rail sits
  0.36 from the top and 1.06 from the bottom).
  Band none: the boxed rail is placed by `bottom` (level with the portrait) instead of
  `top: calc(100% - 1.2cqw)`.
- **`.plate`**: `top` at the reference line, `height` down to the webcam line's outer edge;
  `left`/`right` as rule 5. `.sym` at `min(1.25cqw, plate height − G)`; `.dropb` at
  `min(1.25cqw, plate height − G) / 1.207` with `translate: 0 (0.1035 × its size)` so its
  visible shape is centred (the sharp corner is up); `.badge` 3.2 × 2.6 cqw (its `.sym` 1.5),
  `align-self: start` with `margin-top: G` (centred) or `b − Li` (left), replacing
  `margin-top: 0.9cqw`.
- **`.medal`** (`dressSymbol`): `left`/`top` = `ox + b + 0.46cqw` (its ring is 0.46 cqw of
  box-shadow), replacing `ox − 0.9cqw`.
- **Ornaments**: `dressFrame` skips the bottom-left one when the frame has a portrait, the
  top-left one with a medallion or a shield beside a left name (question 10: and, if chosen,
  the matching right-hand one).
- **Textures**: with `leather`, `innerLine` is the seam where it is the innermost line; the
  «Pergamena» aged edge on a dark band is a stroke 2 × the reference inset wide (it stops at
  the line), not 0.9 cqw.
- Nothing else moves: band widths (`--top`, `--side`, `--bottom`), the tag name, textures,
  lines and motion are as v1.

## Measurements

`node design/126-cornici/tools/measure.mjs --md` draws every theme with `lib.mjs` and reads the
boxes in Chromium: portrait (the outer edge of its outermost ring), symbol (the drop's visible shape, the
medallion's ring), the reference line (inner edge of the stroke marked `data-m="line"`), the
webcam line, the rail's cells (first cell's start; «Cells up · down»: from the webcam line's
outer edge and from the reference line) and the bottom-right ornament against the last cell. «Corner» is the least distance between the portrait's
ring and the line in that corner (sampled along both paths), less both half strokes. All in
cqw. Scenes: 1080p single (Grid with 6 frames, 640 px columns), 1440p single (853 px) and a
compact Grid slot (1080p, 480 px, rail at 0.8). Check: values that should be equal within
0.1 cqw, none under G (G/2 in the band, the cells included), no ornament inside the last cell.
`--size=N` draws every theme with portrait size N. `--stress` runs the 864 combinations of rule 3's
table at the three scenes. `--v1` is kept for v1's renderer, which has no measuring marks.

| Theme | Scene | Portrait start | Portrait bottom | Corner | Rail gap | Cells up · down | Symbol | Labels cut | Check |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| passe | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.49 · 0.49 | plate 1.25 tall · above 0.42 · below 0.42 | – | ok |
| elysium | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.29 · 0.29 | medal start 0.50 · top 0.50 · corner 0.50 | Willpower, Vitae · Hunger (short 1.09) | ok |
| reliq | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.31 · 0.31 | shield top 0.50 · over the webcam 1.19 | Vitae · Hunger (short 0.36) | ok |
| filo | 1080p | 0.46 | 0.46 | – | 0.50 (box 0.46 up) | boxed | plate in the tag | – | ok |
| neon | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | plate 1.25 tall · above 0.37 · below 0.37 | – | ok |
| vitae | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | drop 1.25 tall · above 0.37 · below 0.37 | – | ok |
| gotico | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate 1.25 tall · above 0.28 · below 0.29 | Willpower, Vitae · Hunger (short 1.77) | ok |
| corte | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | medal start 0.50 · top 0.50 · corner 0.50 | Willpower, Vitae · Hunger (short 1.35) | ok |
| bestiale | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.32 · 0.33 | plate in the tag | Willpower, Vitae · Hunger (short 1.77) | ok |
| occulto | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate 1.25 tall · above 0.28 · below 0.29 | Willpower, Vitae · Hunger (short 1.35) | ok |
| camarilla | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | shield top 0.50 · over the webcam 1.16 | Willpower, Vitae · Hunger (short 1.56) | ok |
| anarch | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.43 · 0.43 | plate 1.25 tall · above 0.35 · below 0.35 | Willpower, Vitae · Hunger (short 1.56) | ok |
| sabbat | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.32 · 0.33 | drop 1.25 tall · above 0.25 · below 0.25 | Willpower, Vitae · Hunger, Humanity (short 2.24) | ok |
| barocco | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | shield top 0.80 · start 0.80 · over the webcam 1.46 | Willpower, Vitae · Hunger, Humanity (short 2.29) | ok |
| industriale | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate in the tag | Vitae · Hunger (short 1.09) | ok |
| pergamena | 1080p | 0.50 | 0.50 | 0.50 | 0.50 (box 0.50 up) | boxed | plate 1.25 tall · above 0.26 · below 0.26 | Willpower, Vitae · Hunger, Humanity (short 2.19) | ok |
| vetrata | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.37 | shield top 0.50 · over the webcam 1.09 | Willpower, Vitae · Hunger, Humanity (short 2.55) | ok |
| noir | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.35 · 0.35 | none | Willpower, Vitae · Hunger (short 1.56) | ok |
| passe | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.49 · 0.49 | plate 1.25 tall · above 0.42 · below 0.42 | – | ok |
| elysium | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.29 · 0.29 | medal start 0.50 · top 0.50 · corner 0.50 | Willpower, Vitae · Hunger (short 1.17) | ok |
| reliq | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.31 · 0.31 | shield top 0.50 · over the webcam 1.19 | Vitae · Hunger (short 0.39) | ok |
| filo | 1440p | 0.46 | 0.46 | – | 0.50 (box 0.46 up) | boxed | plate in the tag | – | ok |
| neon | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | plate 1.25 tall · above 0.37 · below 0.37 | – | ok |
| vitae | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | drop 1.25 tall · above 0.37 · below 0.37 | – | ok |
| gotico | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate 1.25 tall · above 0.28 · below 0.28 | Willpower, Vitae · Hunger (short 1.80) | ok |
| corte | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | medal start 0.50 · top 0.50 · corner 0.50 | Willpower, Vitae · Hunger (short 1.41) | ok |
| bestiale | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.32 · 0.32 | plate in the tag | Willpower, Vitae · Hunger (short 1.80) | ok |
| occulto | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate 1.25 tall · above 0.28 · below 0.28 | Willpower, Vitae · Hunger (short 1.41) | ok |
| camarilla | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | shield top 0.50 · over the webcam 1.16 | Willpower, Vitae · Hunger (short 1.64) | ok |
| anarch | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.43 · 0.43 | plate 1.25 tall · above 0.35 · below 0.36 | Willpower, Vitae · Hunger (short 1.56) | ok |
| sabbat | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.32 · 0.32 | drop 1.25 tall · above 0.25 · below 0.25 | Willpower, Vitae · Hunger, Humanity (short 2.23) | ok |
| barocco | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | shield top 0.80 · start 0.80 · over the webcam 1.46 | Willpower, Vitae · Hunger, Humanity (short 2.30) | ok |
| industriale | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate in the tag | Vitae · Hunger (short 1.13) | ok |
| pergamena | 1440p | 0.50 | 0.50 | 0.50 | 0.50 (box 0.50 up) | boxed | plate 1.25 tall · above 0.26 · below 0.26 | Willpower, Vitae · Hunger, Humanity (short 2.23) | ok |
| vetrata | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.37 | shield top 0.50 · over the webcam 1.09 | Willpower, Vitae · Hunger, Humanity (short 2.58) | ok |
| noir | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.35 · 0.35 | none | Willpower, Vitae · Hunger (short 1.56) | ok |
| passe | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.73 · 0.74 | plate 1.25 tall · above 0.42 · below 0.42 | Willpower, Vitae · Hunger (short 1.56) | ok |
| elysium | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.53 · 0.53 | medal start 0.50 · top 0.50 · corner 0.50 | Health, Willpower, Vitae · Hunger, Humanity (short 2.45) | ok |
| reliq | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.56 · 0.56 | shield top 0.50 · over the webcam 1.19 | Willpower, Vitae · Hunger, Humanity (short 2.66) | ok |
| filo | Grid compatta | 0.46 | 0.46 | – | 0.50 (box 0.46 up) | boxed | plate in the tag | Willpower, Vitae · Hunger, Humanity (short 1.25) | ok |
| neon | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.68 · 0.68 | plate 1.25 tall · above 0.37 · below 0.37 | Willpower, Vitae · Hunger, Humanity (short 1.82) | ok |
| vitae | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.68 · 0.68 | drop 1.25 tall · above 0.37 · below 0.37 | Willpower, Vitae · Hunger, Humanity (short 1.82) | ok |
| gotico | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | plate 1.25 tall · above 0.28 · below 0.29 | Health, Willpower, Vitae · Hunger, Humanity (short 3.39) | ok |
| corte | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | medal start 0.50 · top 0.50 · corner 0.50 | Health, Willpower, Vitae · Hunger, Humanity (short 2.60) | ok |
| bestiale | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.57 · 0.57 | plate in the tag | Health, Willpower, Vitae · Hunger, Humanity (short 3.39) | ok |
| occulto | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | plate 1.25 tall · above 0.28 · below 0.29 | Health, Willpower, Vitae · Hunger, Humanity (short 2.60) | ok |
| camarilla | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | shield top 0.50 · over the webcam 1.16 | Health, Willpower, Vitae · Hunger, Humanity (short 3.23) | ok |
| anarch | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.67 · 0.67 | plate 1.25 tall · above 0.35 · below 0.35 | Health, Willpower, Vitae · Hunger, Humanity (short 3.23) | ok |
| sabbat | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.57 · 0.57 | drop 1.25 tall · above 0.25 · below 0.25 | Health, Willpower, Vitae · Hunger, Humanity (short 3.70) | ok |
| barocco | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | shield top 0.80 · start 0.80 · over the webcam 1.46 | Health, Willpower, Vitae · Hunger, Humanity (short 3.39) | ok |
| industriale | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | plate in the tag | Willpower, Vitae · Hunger, Humanity (short 2.97) | ok |
| pergamena | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 (box 0.50 up) | boxed | plate 1.25 tall · above 0.26 · below 0.26 | Health, Willpower, Vitae · Hunger, Humanity (short 3.54) | ok |
| vetrata | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.61 · 0.61 | shield top 0.50 · over the webcam 1.09 | Health, Willpower, Vitae · Hunger, Humanity (short 3.85) | ok |
| noir | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.59 · 0.59 | none | Health, Willpower, Vitae · Hunger, Humanity (short 3.23) | ok |


54 frames, 0 with a failed check. G = 0.5 cqw, tolerance 0.1 cqw.

**Summary.** 54 frames, 0 failed checks: the portrait (the whole drawing) is 0.50 / 0.50 cqw
from the line in every theme and scene, Elysium included (Filo, no band, 0.46 / 0.46), its
corner clearance 0.50, the rail 0.50 after it; the cells centred, 0.29-0.49 above and below
(0.53-0.74 compact); in-band symbols 1.25 cqw tall and centred (0.25-0.42 above and below);
medallions 0.50 / 0.50; shields 0.50 under the line (Barocco's left shield 0.80 / 0.80, its
notch 7) and 1.09-1.19 cqw over the webcam (Barocco 1.46); no ornament in the last cell. Stress
run: 2592 frames, 0 failed, |start − bottom| ≤ 0.00.

**Tracker labels.** At the **default portrait size**, single frames at 1080p and 1440p: whole on
Passe-partout, Filo, Neon and Vitae (the corner the portrait leaves and the content-sized
columns). On Elysium and Reliquiario they are cut again (Elysium «Willpower», «Vitae · Hunger»,
1.09-1.17 cqw short; Reliquiario «Vitae · Hunger», 0.36-0.39): the rail now stops before their
bottom-right curl and stud instead of running under them. With the symmetric Elysium of question
10 there is no bottom-right curl and the rail runs to G from the line. At **portrait size 4** the
6 themes are short by 0-0.23 (Passe, Neon, Vitae), 0.99-1.05 (Filo), 1.35-1.68 (Reliquiario,
Elysium); at **size 5** by 0.99-1.02 (Passe), 1.25 (Neon, Vitae), 1.46-1.52 (Filo), 2.29-2.40
(Elysium, Reliquiario; «Humanity» too). The new themes are short by 1.1 to 2.6 cqw at the default
size (their bottom-right ornament takes 2.3-3 cqw of the rail's end), and every compact slot by
1.3 to 3.9 («Labels cut» above). What it would take: about 3.3 cqw (2.6 on compact) by writing
«Vitae» alone (the Hunger number stays next to the value in red, as today), which makes every
single frame at the default size whole and most compact ones, and size 4-5 on today's themes
but Elysium and Reliquiario at size 5; or letting the rail run under the bottom-right ornament
when its last cell (Humanity, one digit) does not reach it (about 2.3 cqw; it must then be
checked with Humanity 10). Question 9.

## The themes

Today's six keep their look (T1-T6); the v2 placement of portrait, symbol, plate and rail changes them, and on Elysium (T2) a player's frame keeps its curls on the right only (the medallion and the portrait take the two left corners): question 10. Twelve new, in three groups. A clan theme is a
**style family**, not a clan (Decision 2): any Chronicle and any character can use it
(AC3). The clans in each line are only a hint, with the Alpha 2.0 names of
`src/game/alpha2/clans.ts` (Giovanni, not Hecata; Brujah under Bestiale and Anarch; Caitiff
and Thin-blood under Anarch). Separately, and outside this ticket: `overlay/static/common.js`
`CLANS` has `hecata` and no `giovanni`, which predates #126.

**Each theme differs from any theme it could be mistaken for in at least two shape choices
besides colour** (corners, name position, symbol, portrait, band). The pairs the critic found
too close are now apart: Elysium, Corte, Barocco and Camarilla; Reliquiario, Gotico and Sabbat;
Reliquiario and Industriale; Sabbat and Vitae. Fonts repeat (7 for 18 themes), so they are not
counted.

| Id | Code id | Name (it / en) | Corners | Name | Symbol | Portrait | Band | Colour, texture, font | Its ornament |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | `passe` | Passe-partout | round 4 | left | plate | round | solid | today | none |
| T2 | `elysium` | Elysium | notch 5 | centre | medallion | round | solid | today | curls (`curl`) |
| T3 | `reliq` | Reliquiario / Reliquary | chamfer 6 | centre | shield | octagon | solid | today | studs (`studs`) |
| T4 | `filo` | Filo / Thread | round 6 | tag | plate | round | none | today | none |
| T5 | `neon` | Neon | round 7 | left | plate | rounded | glass | today | none |
| T6 | `vitae` | Vitae | round 6 | left | drop | round | solid | today | none (drops stay the theme's) |
| C1 | `gotico` | Gotico / Gothic: Lasombra, Tzimisce, Tremere, Giovanni | notch 5 | centre | plate | octagon | solid | moonlight blue-silver, stone, Pirata One | pointed arches (`arch`) |
| C2 | `corte` | Corte / Court: Ventrue, Toreador, Ministry | round 6 | centre | medallion | rounded | solid | midnight blue and gold, no texture, Playfair Display SC | laurel (`laurel`) |
| C3 | `bestiale` | Bestiale / Feral: Gangrel, Nosferatu, Ravnos, Brujah | chamfer 3 | tag | plate | rounded | solid | the clan's colour, leather, Oswald | claw marks (`claw`) |
| C4 | `occulto` | Occulto / Occult: Tremere, Giovanni, Banu Haqim, Malkavian, Salubri | round 6 | centre | plate | round | glass | violet to teal, glow 2, breathe, Cormorant SC, long names wrap | sigils (`sigil`) |
| S1 | `camarilla` | Camarilla | square | centre | shield | round | solid | silver and lavender, metal, Cinzel | ankhs (`ankh`) |
| S2 | `anarch` | Anarch: Brujah, Caitiff, Thin-blood | square | left | plate | rounded | solid | red on black, stone, Oswald, name + player | barbed wire (`barbed`) |
| S3 | `sabbat` | Sabbat | chamfer 6 | left | drop | octagon | solid | bone to crimson on black, leather, Pirata One | thorns (`thorns`) |
| A1 | `barocco` | Barocco / Baroque | notch 7 | left | shield | round | solid | heavy gold, damask, IM Fell English SC, ornaments size 4 | acanthus (`acanthus`) |
| A2 | `industriale` | Industriale / Industrial | square | tag | plate | octagon | solid | steel and safety yellow, metal, Barlow Condensed, name + player | bolts (`bolts`) |
| A3 | `pergamena` | Pergamena / Parchment | notch 4 | left | plate | rounded | solid, **light** | ink on paper, parchment, IM Fell English SC | pen flourishes (`flourish`) |
| A4 | `vetrata` | Vetrata / Stained glass | chamfer 5 | centre | shield | round | glass | 3 glass colours, Cinzel, ornaments size 4 | lead and glass (`lead`) |
| A5 | `noir` | Noir | square | centre | none | rounded | solid | black and white, film grain, Cormorant SC 5, name + player | deco fans (`deco`) |

Still close, and said so to the product owner: Pergamena and Anarch share left name, plate and
rounded portrait (one shape apart), but Pergamena is the only light band; Gotico and Sabbat
share Pirata One (three shapes apart).

Sect names stay English in both languages (glossary): the S2 theme is «Anarch», not
«Anarchici». Every value of every theme is in `THEMES` in `tools/lib.mjs`
(`look` for the `FrameLook` fields, `band2` for the band's two stops, the new
`BAND` entries of `frames.js`).

Theme-specific code the Developer needs beyond `FrameLook`:

- `BAND` entries for the new themes (`band2` above).
- The new themes' lines: an outer line at 0.8 × line and a thin inner one at 0.34 cqw
  (opacity 0.55); Noir and Pergamena two inner lines; Vetrata a dark lead line
  (2.2 × line, `#141016`) under a thin accent one. See the `else` chain in `frame()`.
- **Pergamena is the only light band**: name and clan in ink (`#2b1d10` / `#6a4a2a`),
  the trackers on their own dark box (the same box as `band-none` today), glass at
  0.8 so the paper stays paper. A `th-pergamena` rule in `overlay.css`.
- Vetrata on glass: the band gets a 16% wash of its colours.
- `ornamentSize: 4` on Barocco and Vetrata (every other theme 3).

## New `FrameLook` fields (proposal)

All additive, in `parseFrameLook`'s `CHOICES` / `NUMBERS`. The defaults are in `base`, so
a theme saved before this ticket parses with them and draws as today (AC11).

| Field | Values | Default | What it does |
| --- | --- | --- | --- |
| `nameFont` | `fell`, `cinzel`, `cormorant`, `playfair`, `pirata`, `barlow`, `oswald` | `fell` | The name's family: IM Fell English SC (today's `--display`), Cinzel, Cormorant SC, Playfair Display SC, Pirata One, Barlow Condensed, Oswald. The clan, player and trackers stay Barlow Condensed. |
| `nameSize` | 1-5 | 3 | × 0.8, 0.9, 1, 1.12, 1.25 of today's 1.45 cqw (1.25 cqw for `name: 'tag'`); 0.92 more on compact slots. |
| `plate` | `name`, `clan`, `player` | `clan` | What follows the name: nothing; clan (the sect for the Storyteller), as today; the player's Discord display name on that server. |
| `longName` | `fit`, `wrap`, `cut` | `cut` | Always in this order: (1) the clan (or player) gives way first: it shortens with an ellipsis and can vanish, as today's `.cl { flex-shrink: 20 }`; (2) then the name: `fit` shrinks it down to 70%, `wrap` puts it on two lines of 0.98 cqw (`-webkit-line-clamp: 2`; a name that fits one line at 0.98 cqw stays on one), `cut` does nothing; (3) then the ellipsis. Measure (`scrollWidth`) once per draw. New themes use `fit` (Occulto and Pergamena `wrap`). |
| `ornament` | `theme`, `none`, `curl`, `studs`, `arch`, `laurel`, `claw`, `sigil`, `ankh`, `barbed`, `thorns`, `acanthus`, `bolts`, `flourish`, `lead`, `deco` | `theme` | Corner ornaments, apart from the theme. `theme` = the theme's own (table above), so Elysium keeps its curls and Reliquiario its studs. Elysium's crest under a centred name and Vitae's drops stay the theme's, whatever is chosen. |
| `ornamentSize` | 1-5 | 3 | Unit s = 1 cqw × 0.6, 0.8, 1, 1.25, 1.5; × 0.75 on compact slots; never more than 2.3/1.75 cqw (never taller than the top band) or a 16th of the frame's width. |
| `texture` | `none`, `stone`, `leather`, `metal`, `parchment`, `damask`, `grain` | `none` | Band texture. Not drawn with `band: 'none'`; at 60% on `glass`. `parchment` is made for light bands (Pergamena); on a dark band it is drawn as old vellum (fibres and a worn edge), which the product owner may prefer to forbid (question 7). |

Values from outside the lists are refused, as today (AC12). The panel's labels:

| Value | Italiano | English |
| --- | --- | --- |
| group | Nome; Ornamenti e trama | Name; Ornaments and texture |
| `nameFont` | Font del nome | Name font |
| `nameSize` | Grandezza del nome | Name size |
| `plate` | Cosa dice la targhetta: Solo il nome / Nome e clan / Nome e giocatore | Plate shows: Name only / Name and clan / Name and player |
| `longName` | Nome lungo: Rimpicciolisci / Va a capo / Taglia | Long names: Shrink / Wrap / Cut off |
| `ornament` | Ornamenti agli angoli: Nessuno, Del tema, Riccioli, Borchie, Archi, Alloro, Artigli, Sigilli, Ankh, Filo spinato, Spine, Acanto, Bulloni, Svolazzi, Piombo e vetro, Ventagli déco | Corner ornaments: None, The theme's, Curls, Studs, Arches, Laurel, Claws, Sigils, Ankhs, Barbed wire, Thorns, Acanthus, Bolts, Flourishes, Lead and glass, Deco fans |
| `ornamentSize` | Grandezza ornamenti | Ornament size |
| `texture` | Trama della fascia: Nessuna, Pietra, Cuoio, Metallo, Pergamena, Damasco, Grana | Band texture: None, Stone, Leather, Metal, Parchment, Damask, Film grain |
| theme groups | Attuali, Clan, Sette, Atmosfere, Tuoi temi | Today's, Clan, Sects, Moods, Your themes |
| notes | «Stili pensati per più clan: vanno bene per qualsiasi personaggio.» · «Il nome del giocatore si vede in diretta, sullo stream.» · «Senza fascia non c'è trama. Scegli Fascia «Piena» o «Vetro» in Forma per vederla.» · «Senza fascia gli ornamenti stanno sulla linea, agli angoli della webcam.» | «Styles made for several clans: they suit any character.» · «The player's name is shown live, on stream.» · «No band, no texture. Choose a Solid or Glass band in Shape to see it.» · «Without a band the ornaments sit on the line, at the webcam's corners.» |

## How it is drawn (AC9, AC14)

- **Ornaments** are SVG paths in the frame's existing `svg.chrome` (lines group), stroked
  and filled with the accent gradient `url(#…a)`, so they follow the accent and the glow.
  Drawn once for the top-left corner and mirrored (`scale(±1 ±1)`) on the four corners.
  Inset from the corner = 0.36 cqw plus 0.35 × outer radius (chamfer), 0.3 × (round,
  notch), 0 (square): they sit past a cut corner. Studs keep today's 0.5 cqw. No drawing is
  wider than 2.9 units (tails stop at 2.2).
- **With `band: 'none'` the ornaments stay** (AC7): drawn on the corners of the line round the
  webcam, by the same rule on the webcam's own corner radius (inset 0.2 cqw plus 0.35 × or
  0.3 × that radius), growing into the webcam's corner. Only the texture goes (AC8).
- **Text keeps clear of an ornament**, all of it, tails included: `ORN_REACH` in
  `tools/lib.mjs` is each drawing's full width in units. clear = inset + reach × s + 0.3 cqw.
  v2: the plate's `left`/`right` = max(G from the reference line, clear), or G after a corner
  piece; the tag's `left` = max(1.1 cqw, clear) (from the line's corner without a band); the
  rail's right edge, and its left edge when there is no portrait (the Storyteller's
  Masquerade row), max(G from the line, clear). A theme's
  own curls and studs count 0 for the plate, so Elysium's and Reliquiario's names do not move;
  at the rail's end they count (curl 1.25, studs 0.3), as they do when chosen on another theme.
- **Centred name** (proposal for `overlay.css`): the side columns keep at least the symbol's
  room, `minmax(symbol + gap, 1fr) minmax(0, auto) minmax(symbol + gap, 1fr)`, so a long
  name never runs over the symbol and `wrap` really wraps. With the shield, as today.
- **Textures** are one `<pattern patternUnits="userSpaceOnUse">` per frame in the same
  SVG's `<defs>`, a tile of 5 to 110 small shapes (no images, no filters), painted with
  the band's own path (`evenodd`, webcam cut out), so it follows corners and radius. A 7%
  wash of the accent on top (Damask is drawn in the accent itself). Leather adds two
  dashed seams (outer edge and around the webcam). Tiles are sized in cqw, so 1440p is
  the same picture larger. On compact slots stone and grain get about 30% more contrast.
- **No texture under text**: the pattern has a `<mask>` with a hole behind each text box
  (the plate's symbol, name and clan; each tracker cell; the Masquerade row), the band's full
  height, fading out over 0.8 cqw at its ends. Take the boxes from the DOM
  (`getBoundingClientRect` of `.nm`, `.cl`, `.nb`) once per draw. The pattern is also clipped
  to the band (`clipPath`, `evenodd`).
- On a texture the name and clan get a soft dark `text-shadow` (`.ob.tex`), to stay
  readable on stone and metal.
- **Performance**: ornaments and textures are static. They live in the band layer and the
  top layer that `dressFrame` already draws; only `.layer-fx` animates, with transform and
  opacity, as today. Avoid SVG filters (`feTurbulence`, blur) for textures: the mockup's
  blur on Occulto only shows a still of the breathe glow. A redraw (each tracker change)
  rebuilds 6 patterns of at most 110 nodes: measure it. For AC14, measure before and after
  in Chromium at 2560 × 1440, 6 frames, Sabbat or Gotico with `motion: 'comet'` and
  `texture: 'leather'` (the heaviest pattern), e.g. a `requestAnimationFrame` counter over
  30 s, and report both numbers in the PR.
- **CSP**: nothing new. Patterns are DOM, not `img-src`; fonts are the 7 already loaded.

## Fonts (AC15)

| Page | Loads | Why |
| --- | --- | --- |
| `/overlay/scena`, `/overlay/frame` (`frame.html`) | the 7 families, as today | name fonts and the Starting/Pause screens |
| Panel, Scena OBS (Cornici tab) | the 7 families | font tiles, theme thumbnails; the preview is the real `/overlay/scena` iframe with its own fonts |
| Every other panel page | none of the 7 | #125's rule: fonts only in Scena OBS |
| `dock.html` | unchanged | it does not draw frames' names |

Weights stay as loaded (Cinzel, Cormorant SC, Oswald 500; Barlow Condensed 400-600).

## The Cornici tab (AC2, AC10)

- **Theme picker**: groups Attuali, Clan, Sette, Atmosfere, Tuoi temi, each a heading with
  the count; chips at the top jump to a group. Cards in 2 columns up to 760 px, 3 above.
  The thumbnail is the real frame, small (`ELDER.frames.thumbnail`, which already uses
  `dressFrame`), with motion off and a blank webcam. A tap only chooses (2 px `--blood`
  outline, `aria-pressed`) and posts the look to the preview; the actions row («Metti in
  onda», «Personalizza», the note) spans the grid under the chosen card's row. The one on
  air has `.tag.live`. As #119.
- **Personalizza**, groups as `details`, in this order: Forma (corners, band, size of
  corners, line, glow), **Nome** (font, size, position, which moves here from Forma,
  plate, long names), **Ornamenti e trama** (ornament, its size, texture), Simbolo e
  ritratto, Colore, Movimento e reazioni. Each group remembers whether it is open, as
  today (`framesOpen`).
- Font, ornament and texture are **tiles** in a `role=radiogroup` (one Tab stop, arrows
  choose, `aria-checked`): font tiles show «Corvo» in their font with the font name;
  ornament and texture tiles show the frame's real top-left corner in the chosen theme's
  colours. Tiles at least `--tap` tall, `minmax(104px, 1fr)`: 2 a row at 375 px, 3 above.
  Sizes are a `.seg` of 5 («A» growing in the chosen font; 1-5 for ornaments) with
  «Grandezza N di 5» as `aria-label`. On a phone the plate choice is three radio rows
  with a hint; above 760 px a `.seg` and one note.
- With **Fascia «Nessuna»** only the texture choice is replaced by a note (its value stays
  saved and comes back with a band; AC8). The ornament tiles stay (AC7), with the note
  «Senza fascia gli ornamenti stanno sulla linea, agli angoli della webcam.»
- The group chips (Attuali, Clan, Sette …) show the group in view with `--raise` and
  `aria-current`, as `.seg`; the `--blood` outline is only for the chosen theme card.
- The mockups' `<style id="base">` uses today's `:root` from `panel/panel.css` (`--shadow`,
  `--on-accent` … , no hand-written colours).
- **Save**: as today, every change is a draft in the preview (the preview never reloads);
  «Modificato: non ancora in onda» (`--warn`) beside the card title. Saving shows
  `.save-status` there: «Salvo…», «Salvato» with a tick, «Non salvato. Riprova.» with the
  error toast and «Riprova». Only «Metti in onda» / «Salva e metti in onda» changes OBS.
- No sideways scroll at 375, 700 and 1280 (checked by `tools/shoot.cjs`).
- Stream Deck: the new themes join `FRAME_THEME_NAMES` with the Italian names above
  (`?tema=gotico` …), «Tema successivo» goes through them in picker order; Indirizzi
  lists them (AC13).

## Open points for the Developer

1. ~~The medallion covers the top-left ornament on Corte.~~ Solved in v2: a corner piece takes
   its corner and that ornament is not drawn (rule 4).
2. `plate: 'player'` needs the player's display name in the overlay's data (it is public:
   P-09 and Invariant 3). Only with this option; when the name is not known, omit the
   second line entirely (AC6).
3. `dressBox` (roll box, Document, music) follows the theme's band and lines today.
   Proposed: it also takes the texture and a smaller ornament, not the name font. To
   confirm with the product owner.
4. `tools/lib.mjs` estimates text width to draw `fit` and the texture holes; the real code
   should measure once per draw, not every frame.
5. Tracker labels: at the default portrait size whole on Passe-partout, Filo, Neon and Vitae
   (single frames); cut on Elysium and Reliquiario (the rail stops before their curl and stud),
   on the new themes, on compact slots and at portrait size 4-5. See «Tracker labels» and
   question 9.
6. New in v2: the spacing rule is a layout change for every theme, today's included
   («What changes in overlay.css and frames.js»). `innerLine()` is per theme: a theme
   saved by a user carries its base theme's lines, so it uses that theme's entry.
7. `context/ui-context.md` needs the rule as a token once approved: «G = 0.5 cqw, from the
   innermost frame line; corner pieces (the whole drawing) equal on both sides; what sits in a
   band is centred, at least G/2 from both lines; band symbol 1.25 cqw, shield 3.2 × 2.6», next
   to «Sizes in cqw».
8. The real `dressFace` draws Elysium's two diamonds on the outer ring and Vitae's drop under
   the ring, which the mockup does not; with the v2 inset they would cross the bottom line
   (diamond about 0.2 cqw past the ring's box, the drop 0.67). Question 12 decides; until then,
   count them in the corner piece's box only if kept.
9. Check with `tools/measure.mjs`'s method on the real page in the PR (the dev panel has no
   `symbols/*.png`, so upload a test symbol or read the medallion from its box).

## Questions for the product owner

1. Which 6-9 of the 12 new themes do we keep? (C1-C4, S1-S3, A1-A5) The closest pairs left:
   Pergamena and Anarch (one shape apart, but Pergamena is light), Gotico and Sabbat (same font).
2. Long names in the new themes: «Rimpicciolisci» (proposed), «Va a capo» or «Taglia»?
3. Long names give way in this order: the clan first (as today), then the name. Keep it, or
   should the clan stay and the name shrink first?
4. «Nome e giocatore» on the Storyteller's frame: their Discord name (proposed) or only
   «Storyteller»?
5. Should the roll box and the Documents take the theme's texture and ornaments too?
6. Occulto starts with the breathe movement on (it costs the PC a little): keep it, or
   start with no movement like today's themes?
7. Pergamena is the only light band: keep it, with the trackers on a dark box? And may the
   «Pergamena» texture be chosen on dark bands (drawn as old vellum), or only on light ones?
8. **New.** Portrait and medallion: «Dentro» (inside the line by 0.5 cqw on both sides,
   proposed) or «A cavallo» (across the edge by 1 cqw on both sides)? `equilibrio.html`. And the
   shield: proposed 1 cqw shorter (3.2 × 2.6), so it hangs G under the line and covers no more of
   the webcam than today (1.1-1.2 cqw; Barocco 1.46). Keeping today's 3.6 would cover about
   2.3 cqw (21 px more at 1080p, 28 at 1440p), at the top centre of the camera, where the
   player's head usually is.
9. **New.** Tracker labels that still do not fit (Elysium and Reliquiario, the new themes,
   compact slots, and portrait size 4-5 on every theme): write «Vitae» alone (Hunger stays as
   the red number; fixes the default size everywhere and size 4-5 on today's themes but Elysium
   and Reliquiario at 5), let the rail run under the bottom-right ornament, or leave them cut as
   today?
10. **New.** A corner piece takes its corner, so Elysium and Corte lose the top-left ornament
    and every frame with a portrait the bottom-left one. On Elysium a player's frame then has
    curls only on the right. Keep that (proposed for the other themes), make Elysium symmetric
    by leaving out the right-hand curls too (`equilibrio-elysium.png`, third column: the rail
    then runs to the end and its labels are whole), or move the ornament beside the piece?
11. **New.** The clan symbol in the band is now one size on every theme, 1.25 cqw (today 1.7 on
    Passe-partout and Neon, 26% smaller; the drop 2 → 1.25), so it sits centred with the same
    room above and below on every frame. Fine, or keep it bigger on the themes with a taller
    band (up to 1.59 on Passe) and accept a different size per theme, or let the drop hang
    under the line like the shield?
12. **New.** Today's Elysium portrait has a small diamond at the top and bottom of its outer
    ring, and Vitae's a drop hanging under it. With the same margin on both sides they would
    cross the bottom line. Proposed: leave out the bottom diamond and the drop (Vitae keeps the
    drops on the webcam line); or keep them and count them, so the portrait sits higher than
    it is far from the side (0.2 cqw on Elysium, 0.67 on Vitae)?
