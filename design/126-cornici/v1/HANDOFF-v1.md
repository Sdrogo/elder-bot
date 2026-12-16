# Handoff spec (draft): issue #126, frame themes and more options

**Draft, waiting for the product owner.** They choose 6 to 9 of the 12 new themes
(by the ids below) and answer the open questions; then this file becomes the
`## Design handoff` on the issue. Until then, nothing here is decided.

Mockups are static HTML in this folder, made by `tools/build.mjs` (run with
`node design/126-cornici/tools/build.mjs`, then `tools/shoot.cjs` for the PNGs and
`tools/quantize.py` to keep each under 300 KB). Every page comes from the generator; nothing
is edited by hand, so a rebuild keeps every fix. `tools/lib.mjs` is a design-only renderer.
Its plate and tracker rail copy `overlay/static/overlay.css` as it is today (the plate fills
the top band, 0.5 cqw from the webcam; a centred name is a 3-column grid one band tall, so
name and clan sit in the middle of the band and only the shield overflows; the rail is
`.rail.num` with icons, full labels at 0.72 cqw, values at 2 cqw and Hunger in `#ff6b70` at
1.6 cqw; the Storyteller's Masquerade row; `zoom: 0.8` on compact slots). It was checked
against Reliquiario drawn by the real code in `npm run dev:panel` at 1920 × 1080.

**What the Developer ports from `lib.mjs`: only the ornament path functions (`ORN`) and the
texture tiles (`texture()`, `stitches()`), with `ORN_REACH`, `ornInset` and `ornUnit` for
their sizes and places. Never the plate, rail, portrait or band layout:** those stay
`overlay.css` and `frames.js`, which already draw them; the mockup only imitates them. The
6 themes of today are redrawn by it for the overview; their real look is the one
`frames.js` draws today, and it does not change.

## Files

| Area | Files | What they show |
| --- | --- | --- |
| All themes | `temi.html`, `temi-attuali.png`, `temi-clan.png`, `temi-sette.png`, `temi-atmosfere.png` | The 18 ready themes at the real size of a Grid frame at 1080p with 6 frames (3 columns of 640 px), grouped, each with its id |
| Name | `opzioni-nome.html`, `opzioni-nome-{font,grandezza,targhetta,lungo,scala}.png` | 7 fonts, 5 sizes, the 3 plate texts, player unknown (AC6), long names, 1080p and 1440p |
| Ornaments | `opzioni-ornamenti.html`, `opzioni-ornamenti-{tutti,grandezza,angoli,accento,misure}.png` | 16 choices, 5 sizes, corners and radius, accent colour, single frame and small Grid frames |
| Textures | `opzioni-trame.html`, `opzioni-trame-{tutte,affiancate,accento,angoli,senza}.png` | 7 choices on solid and glass bands; the 6 side by side at Grid-4 size; accent tint; corners; no band (ornaments on the line) |
| Cornici tab | `cornici-temi.html`, `cornici-nome.html`, `cornici-ornamenti.html`, `cornici-stati.html` (each `-375.png`, `-1280.png`), `cornici-desktop.html` (`-375`, `-700`, `-1280`) | Grouped theme picker, the new groups, band none, save states, the whole tab |
| OBS scene | `scena-1080-gotico`, `scena-1080-anarch`, `scena-1080-pergamena`, `scena-1440-corte`, `scena-1440-vetrata` (`.html` and `.png`) | 6 frames in Grid; webcam on and off; a long name; the player not known |

Webcam off is drawn as it is on stream: VDO.Ninja is transparent, so the 16:9 portrait under the
webcam fills the frame, and the round portrait stays in its corner. The mockups mark it with a
dashed «Webcam spenta: ritratto 16:9» note in the webcam's bottom-right corner; that note is the
mockup's, not the stream's.

Phone states in `cornici-{temi,nome,ornamenti,stati}` are drawn as 375 px frames
(the #119 way), so both screenshots look alike. `cornici-desktop.html` is responsive:
its 375, 700 and 1280 shots are the real layouts.

## The themes

Today's six stay as they are (T1-T6). Twelve new, in three groups. A clan theme is a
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
  The plate's `left`/`right` = max(0.5 cqw from the webcam, clear); the tag's `left` =
  max(1.1 cqw, clear) (from the line's corner without a band); the rail's right edge, and its
  left edge when there is no portrait (the Storyteller's Masquerade row), the same. A theme's
  own curls and studs count 0, so Elysium and Reliquiario do not move; chosen on another
  theme they count (curl 1.25, studs 0.3).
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

1. The medallion (`symbol: 'medal'`) covers the top-left ornament on Corte (now the only
   new theme with it). Accepted in the mockups; if the product owner wants both, move the
   ornament to the right of the medallion.
2. `plate: 'player'` needs the player's display name in the overlay's data (it is public:
   P-09 and Invariant 3). Only with this option; when the name is not known, omit the
   second line entirely (AC6).
3. `dressBox` (roll box, Document, music) follows the theme's band and lines today.
   Proposed: it also takes the texture and a smaller ornament, not the name font. To
   confirm with the product owner.
4. `tools/lib.mjs` estimates text width to draw `fit` and the texture holes; the real code
   should measure once per draw, not every frame.
5. With a portrait, today's rail already clips long labels on a 640 px Grid frame
   («VITAE · HUN», «WILLPOW»): the mockups show it as it is. Not changed by this ticket.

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
