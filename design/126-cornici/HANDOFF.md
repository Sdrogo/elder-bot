# Design handoff (final, v4): issue #126, frame themes and more options

> **Where the mockups are (#170).** The HTML pages, the PNG screenshots and the earlier versions
> (`v1/`, `v2/`, `v3/`, with their own specs) this spec names are no longer in the repository:
> only this file and `tools/` are. They are all in the Git history, as the folder was at commit
> `a0a13c0`: [design/126-cornici at a0a13c0](https://github.com/Sdrogo/elder-bot/tree/a0a13c00eff67e28699bb3277ee5726c83a30b6f/design/126-cornici). GitHub shows a PNG as a picture and an HTML
> page as its source; download the page to open it in a browser. `tools/` still builds every page
> again in this folder; `.gitignore` keeps the pages and pictures it makes out of Git.

**Chosen version: v4**, in this folder (`design/126-cornici/`, the pages and PNGs at the top).
Earlier versions are kept, each with one line on why it was replaced: `v1/`, `v2/`, `v3/`
(`v3/README.md`; v3's spec is `v3/HANDOFF-v3.md`). The four `oggi-reale-*.png` are screenshots
of today's real code (from v2), unchanged.

Every page is made by the generator in `tools/` (nothing edited by hand):

```bash
node design/126-cornici/tools/measure.mjs --balance   # captions of equilibrio.html
node design/126-cornici/tools/build.mjs               # every page (or: temi, options, scenes, balance, box, panel)
node design/126-cornici/tools/shoot.mjs               # every PNG (Playwright, found through NODE_PATH)
python3 design/126-cornici/tools/quantize.py design/126-cornici/*.png   # each under 300 KB
node design/126-cornici/tools/measure.mjs --md        # the measurement table below
```

`tools/lib.mjs` is a design-only renderer of the frames, `tools/box.mjs` of the roll, Document
and music boxes; `lib-v1.mjs` and `lib-v2.mjs` are kept only for `measure.mjs --v1` and the v2
columns of `equilibrio.html`.

## Decisions

All quoted words are the product owner's. In order.

**v1 → v2** (the spacing):

> «le proposte di UI delle cornici mi piacciono abbastanza, ma non ritengo giusto il
> posizionamento dell'avatar e del simbolo dei clan. Non abbiamo un margin costante intorno,
> ma spesso il margin bottom è attaccato alla card, mentre diamo del margin start (questo
> nell'avatar per esempio). vorrei che fosse più equilibrato nella disposizione»

**v2 → v3** (the ornaments under the corner pieces):

> «non mostriamo gli ornamenti sotto l'avatar o il simbolo del clan, la card ne risulta
> sbilanciata graficamente»

> «mi hai frainteso, in questo momento noi non stiamo già disegnando sotto l'avatar o simbolo.
> Io voglio che venga disegnato l'ornamento»

> «Ogni angolo con il suo ornamento: ogni angolo della cornice ha il suo ornamento, anche quello
> con l'avatar o il simbolo. l'ornamento passa in un layer inferiore all'avatar e simbolo, che
> dove si intersecano lo sovrappongono. I margini restano equilibrati»

**v3 → v4** (the answers to v3's open questions):

1. **Themes** (v3 question 1): «Io a questo punto le terrei tutte». All 12 new themes stay
   (C1-C4, S1-S3, A1-A5), with the 6 of today: **18 ready themes**. This replaces the ticket's
   «6-9 new» (AC1 and Decision 1 of the issue need the same change; see the questions).
2. **No band** (v3 question 13): «ok» to the recommendation. With band `none` all four
   ornaments sit on the frame's outer corners, with the note «Senza fascia gli ornamenti stanno
   agli angoli esterni della cornice.»
3. **Ankh and sigil under a left shield or a small portrait** (v3 question 14): «lasciamo
   così». No change: the same size on every corner.
4. **Tracker labels** (v3 question 9): «scalerei le label per renderle visibili nel block». The
   label scales down to fit its cell and is never clipped; the value keeps its size («The label
   rule»).
5. **«/max» on compact slots with a large portrait**: «ok». The cells drop «/max» when the four
   values do not fit.

Also decided with the product owner (relayed by the studio's main session, no verbatim quote):

6. **Long names**: as proposed, «Rimpicciolisci» (`longName: 'fit'`) by default on **all 12
   new themes** (v3 had Occulto and Pergamena on «Va a capo»; it stays a choice); the clan (or
   player) gives way first, then the name. Today's 6 and saved themes stay on «Taglia» (AC11).
7. **The Storyteller's frame with «Nome e giocatore»** shows the Storyteller's Discord name.
8. **Roll box, Ex Libris Document card and music box** take the theme's texture and a smaller
   ornament too, not the name font (`box.html`, «The box rule»).
9. **Occulto** keeps starting with the breathe movement on.
10. **Pergamena** keeps its light band; the «Pergamena» texture can also be chosen on dark
    bands (drawn as old dark vellum).

Unchanged from v3 and drawn so in every mockup: the corner pieces «Dentro» (inside the line
by G), the shield 3.2 × 2.6 cqw, the band symbol 1.25 cqw on every theme, no diamonds on
Elysium's portrait ring and no drop under Vitae's (v3 questions 8, 11 and 12: see «Questions
left»).

## Files

| Area | Files | What they show |
| --- | --- | --- |
| All themes | `temi.html`, `temi-attuali.png`, `temi-clan.png`, `temi-sette.png`, `temi-atmosfere.png` | The 18 ready themes at the real size of a Grid frame at 1080p with 6 frames (3 columns of 640 px), grouped, each with its id and its choices |
| **Boxes (new in v4)** | `box.html`, `box-{gotico,bestiale,barocco,pergamena}.png`, `box-scala-{barocco,gotico}.png` | Roll box, Document card and music box (full and strip) in 4 themes with different textures and ornaments at 1080p; how the ornament scales with ornament size 1, 2, 3, 5 on boxes of every height |
| Balance | `equilibrio.html`, `equilibrio-{elysium,industriale,sabbat,noir}.png`, `equilibrio-nascosti.png` | v2 against v4 for four ornaments (curls, bolts, thorns, deco fans), 1080p and a compact slot, the two left corners at 2×. `equilibrio-nascosti.png`: band none in v3 (on the line, replaced) and v4 (outer corners), and the ankh under a left shield («lasciamo così») |
| Cornici tab | `cornici-temi.html` (`-375`, `-1280`), `cornici-nome.html`, `cornici-ornamenti.html`, `cornici-stati.html` (each `-375`, `-1280`), `cornici-desktop.html` (`-375`, `-700`, `-1280`) | The 18 themes in collapsible groups on a phone; Nome; Ornamenti e trama (band none with the new note); save states; the whole tab, responsive |
| Name | `opzioni-nome.html`, `opzioni-nome-{font,grandezza,targhetta,lungo,scala}.png` | 7 fonts, 5 sizes, the 3 plate texts (the Storyteller's Discord name), player unknown (AC6), long names, 1080p and 1440p |
| Ornaments | `opzioni-ornamenti.html`, `opzioni-ornamenti-{tutti,grandezza,angoli,accento,misure}.png` | 16 choices, 5 sizes, corners and radius, accent colour, single and small Grid frames |
| Textures | `opzioni-trame.html`, `opzioni-trame-{tutte,affiancate,accento,angoli,senza}.png` | 7 choices on solid and glass bands (Pergamena on a dark band too); compact slots; tint; corners; no band (ornaments on the outer corners) |
| OBS scene | `scena-1080-gotico`, `scena-1080-anarch`, `scena-1080-pergamena`, `scena-1440-corte`, `scena-1440-vetrata` (`.html`, `.png`) | 6 frames in Grid; webcam on and off; long names; player not known; the Storyteller |
| Today, real code | `oggi-reale-*.png` | Today's `/overlay/scena` (v2's screenshots) |
| Tools | `tools/build.mjs`, `lib.mjs`, `box.mjs`, `panel.mjs`, `options.mjs`, `scenes.mjs`, `balance.mjs`, `people.mjs`, `measure.mjs`, `yard.mjs`, `shoot.mjs`, `quantize.py`, `parts/`, `visible-balance.json` | Generator, renderers, measurements (`visible-balance.json` is `measure.mjs --balance`'s output for the captions), screenshots |

Webcam off is drawn as on stream: VDO.Ninja is transparent, so the 16:9 portrait fills the
frame; the dashed «Webcam spenta: ritratto 16:9» note is the mockup's, not the stream's. Phone
states are drawn as 375 px frames (the #119 way); `cornici-desktop.html` is responsive.

## The 18 ready themes

Every `FrameLook` field of every theme, as `parseFrameLook` will hold it. **Bold** = differs
from the default (`base`). «Palette» is `colors` (or where the accent comes from) and the band's
two stops (`BAND` in `frames.js`, `band2` in `THEMES`). The source of truth is `THEMES` in
`tools/lib.mjs`.

| Id | Code id | Group | Name (it / en) | Palette (colors · band) | Ornament | Texture | Name font | corners | radius | band | name | symbol | symbolColor | portrait | portraitSize | colorFrom | accent | line | glow | motion | speed | reactions | nameSize | plate | longName | ornament | ornamentSize |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | `passe` | Attuali | Passe-partout | the clan's colour · band `#100c12`→`#100c12` | none | none | fell | round | 4 | solid | left | plate | clan | round | 3 | clan | solid | 2 | 0 | none | 3 | true | 3 | clan | cut | theme | 3 |
| T2 | `elysium` | Attuali | Elysium | `#f3dc9c` `#9a7432` `#f3dc9c` · band `#1e1522`→`#0e0a10` | `curl` | none | fell | **notch** | **5** | solid | **center** | **medal** | **gold** | round | 3 | **custom** | **gradient** | 2 | 0 | none | 3 | true | 3 | clan | cut | theme | 3 |
| T3 | `reliq` | Attuali | Reliquiario / Reliquary | `#b8c0c8` `#5a626c` · band `#24202a`→`#0b0a0d` | `studs` | none | fell | **chamfer** | **6** | solid | **center** | **shield** | clan | **octagon** | 3 | **custom** | **gradient** | **3** | 0 | none | 3 | true | 3 | clan | cut | theme | 3 |
| T4 | `filo` | Attuali | Filo / Thread | the clan's colour · band `#100c12`→`#100c12` | none | none | fell | round | **6** | **none** | **tag** | plate | clan | round | **2** | clan | **gradient** | **3** | **1** | none | 3 | true | 3 | clan | cut | theme | 3 |
| T5 | `neon` | Attuali | Neon | `#22e4ff` `#c44cff` · band `#0c0a16`→`#06050c` | none | none | fell | round | **7** | **glass** | left | plate | **accent** | **rounded** | 3 | **custom** | **gradient** | **3** | **3** | none | 3 | true | 3 | clan | cut | theme | 3 |
| T6 | `vitae` | Attuali | Vitae | `#b3121c` `#5e0810` · band `#3a0a10`→`#14040a` | none | none | fell | round | **6** | solid | left | **drop** | clan | round | 3 | **custom** | solid | **3** | **1** | none | 3 | true | 3 | clan | cut | theme | 3 |
| C1 | `gotico` | Clan | Gotico / Gothic | `#cdd6f2` `#4a3f7a` · band `#15141e`→`#07070b` | `arch` | stone | pirata | **notch** | **5** | solid | **center** | plate | **white** | **octagon** | 3 | **custom** | **gradient** | 2 | 0 | none | 3 | true | **4** | clan | **fit** | theme | 3 |
| C2 | `corte` | Clan | Corte / Court | `#f0d896` `#a8803a` · band `#121a30`→`#070a15` | `laurel` | none | playfair | round | **6** | solid | **center** | **medal** | **gold** | **rounded** | 3 | **custom** | **gradient** | 2 | 0 | none | 3 | true | 3 | clan | **fit** | theme | 3 |
| C3 | `bestiale` | Clan | Bestiale / Feral | the clan's colour · band `#241a12`→`#0e0a07` | `claw` | leather | oswald | **chamfer** | **3** | solid | **tag** | plate | **accent** | **rounded** | 3 | clan | **gradient** | **3** | 0 | none | 3 | true | 3 | clan | **fit** | theme | 3 |
| C4 | `occulto` | Clan | Occulto / Occult | `#a98bff` `#3fc1b0` · band `#140d22`→`#06040c` | `sigil` | none | cormorant | round | **6** | **glass** | **center** | plate | **accent** | round | 3 | **custom** | **gradient** | 2 | **2** | **breathe** | **2** | true | **4** | clan | **fit** | theme | 3 |
| S1 | `camarilla` | Sette | Camarilla | `#e4e0f2` `#8f7bd6` · band `#191624`→`#08070d` | `ankh` | metal | cinzel | **square** | **0** | solid | **center** | **shield** | **white** | round | 3 | **custom** | **gradient** | 2 | 0 | none | 3 | true | 3 | clan | **fit** | theme | 3 |
| S2 | `anarch` | Sette | Anarch | `#e0452c` · band `#1c1b1b`→`#0b0b0b` | `barbed` | stone | oswald | **square** | **0** | solid | left | plate | **accent** | **rounded** | 3 | **custom** | solid | **3** | 0 | none | 3 | true | **4** | **player** | **fit** | theme | 3 |
| S3 | `sabbat` | Sette | Sabbat | `#eadfc8` `#9a1426` `#3a0610` · band `#140507`→`#050102` | `thorns` | leather | pirata | **chamfer** | **6** | solid | left | **drop** | clan | **octagon** | 3 | **custom** | **gradient** | **3** | **1** | none | 3 | true | **4** | clan | **fit** | theme | 3 |
| A1 | `barocco` | Atmosfere | Barocco / Baroque | `#fbe6a8` `#b8862e` `#fbe6a8` · band `#1d1510`→`#0a0705` | `acanthus` | damask | fell | **notch** | **7** | solid | left | **shield** | **gold** | round | 3 | **custom** | **gradient** | 2 | **1** | none | 3 | true | **4** | clan | **fit** | theme | **4** |
| A2 | `industriale` | Atmosfere | Industriale / Industrial | `#f2b233` `#7a8088` · band `#22262a`→`#0c0e10` | `bolts` | metal | barlow | **square** | **0** | solid | **tag** | plate | **accent** | **octagon** | 3 | **custom** | **gradient** | 2 | 0 | none | 3 | true | **4** | **player** | **fit** | theme | 3 |
| A3 | `pergamena` | Atmosfere | Pergamena / Parchment | `#5a2a1a` `#8c2a1e` · band `#e6d5ad`→`#c8b082` | `flourish` | parchment | fell | **notch** | 4 | solid | left | plate | **accent** | **rounded** | 3 | **custom** | **gradient** | 2 | 0 | none | 3 | true | **4** | clan | **fit** | theme | 3 |
| A4 | `vetrata` | Atmosfere | Vetrata / Stained glass | `#d9443a` `#e8b93a` `#3a7bd5` · band `#121018`→`#08070c` | `lead` | none | cinzel | **chamfer** | **5** | **glass** | **center** | **shield** | **white** | round | 3 | **custom** | **gradient** | **3** | **1** | none | 3 | true | 3 | clan | **fit** | theme | **4** |
| A5 | `noir` | Atmosfere | Noir | `#ece8e0` `#8a8680` · band `#141414`→`#050505` | `deco` | grain | cormorant | **square** | **0** | solid | **center** | **none** | clan | **rounded** | 3 | **custom** | **gradient** | **1** | 0 | none | 3 | true | **5** | **player** | **fit** | theme | 3 |

Today's six keep their look (T1-T6); the v2 placement of portrait, symbol, plate and rail changes them, and every frame keeps its ornament on all four corners, under the portrait and the medallion or shield (v3, rule 4). Twelve new, in three groups. A clan theme is a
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
| C4 | `occulto` | Occulto / Occult: Tremere, Giovanni, Banu Haqim, Malkavian, Salubri | round 6 | centre | plate | round | glass | violet to teal, glow 2, breathe, Cormorant SC, long names shrink (fit) | sigils (`sigil`) |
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

- Pergamena on boxes: the box stays dark (old vellum), its lines, ornaments, kicker and bar take
  the paper's two tones (`band2`), since the ink colour would not show on a dark box.
- Occulto: `motion: 'breathe'`, `speed: 2` (decision 9).

## New `FrameLook` fields (AC11, AC12)

All additive, in `parseFrameLook`'s `CHOICES` / `NUMBERS`, with defaults in `base`: a look saved
before this ticket parses with them and draws exactly as today (AC11; a test in `tests/`).
Values outside the lists are refused, as today (AC12; a test for each field).

| Field | Allowed values | Default (additive) | What it does |
| --- | --- | --- | --- |
| `nameFont` | `fell`, `cinzel`, `cormorant`, `playfair`, `pirata`, `barlow`, `oswald` | `fell` (today's `--display`) | The name's family: IM Fell English SC, Cinzel, Cormorant SC, Playfair Display SC, Pirata One, Barlow Condensed, Oswald. Clan, player and trackers stay Barlow Condensed. The boxes never take it. |
| `nameSize` | 1-5 | 3 (today's 1.45 cqw) | × 0.8, 0.9, 1, 1.12, 1.25 of 1.45 cqw (1.25 cqw for `name: 'tag'`); × 0.92 on compact slots. |
| `plate` | `name`, `clan`, `player` | `clan` (today) | What follows the name: nothing; the clan (the sect for the Storyteller); the player's Discord display name on that server (the Storyteller's own Discord name on their frame, decision 7). Not known: nothing (AC6). |
| `longName` | `fit`, `wrap`, `cut` | `cut` (today) | In order: (1) the clan or player gives way (ellipsis, may vanish: `.cl { flex-shrink: 20 }`); (2) `fit` shrinks the name to 70%, `wrap` two lines of 0.98 cqw (`-webkit-line-clamp: 2`), `cut` nothing; (3) the ellipsis. All 12 new themes: `fit` (decision 6). |
| `ornament` | `theme`, `none`, `curl`, `studs`, `arch`, `laurel`, `claw`, `sigil`, `ankh`, `barbed`, `thorns`, `acanthus`, `bolts`, `flourish`, `lead`, `deco` | `theme` | Corner ornaments apart from the theme; `theme` = the theme's own (table above), so Elysium keeps its curls and Reliquiario its studs. Elysium's crest and Vitae's drops stay the theme's. |
| `ornamentSize` | 1-5 | 3 | Unit s = 1 cqw × 0.6, 0.8, 1, 1.25, 1.5; × 0.75 on compact slots; at most 2.3/1.75 cqw and W/16. On boxes: «The box rule». |
| `texture` | `none`, `stone`, `leather`, `metal`, `parchment`, `damask`, `grain` | `none` | Band texture; not drawn with `band: 'none'` (the value stays saved, AC8); at 60% on `glass`. `parchment` on a dark band is old dark vellum (decision 10). |

The panel's words (Italian / English, game terms in English as the glossary says):

| Value | Italiano | English |
| --- | --- | --- |
| groups | Nome; Ornamenti e trama | Name; Ornaments and texture |
| `nameFont` | Font del nome | Name font |
| `nameSize` | Grandezza del nome | Name size |
| `plate` | Cosa dice la targhetta: Solo il nome / Nome e clan / Nome e giocatore | Plate shows: Name only / Name and clan / Name and player |
| `longName` | Nome lungo: Rimpicciolisci / Va a capo / Taglia | Long names: Shrink / Wrap / Cut off |
| `ornament` | Ornamenti agli angoli: Nessuno, Del tema, Riccioli, Borchie, Archi, Alloro, Artigli, Sigilli, Ankh, Filo spinato, Spine, Acanto, Bulloni, Svolazzi, Piombo e vetro, Ventagli déco | Corner ornaments: None, The theme's, Curls, Studs, Arches, Laurel, Claws, Sigils, Ankhs, Barbed wire, Thorns, Acanthus, Bolts, Flourishes, Lead and glass, Deco fans |
| `ornamentSize` | Grandezza ornamenti | Ornament size |
| `texture` | Trama della fascia: Nessuna, Pietra, Cuoio, Metallo, Pergamena, Damasco, Grana | Band texture: None, Stone, Leather, Metal, Parchment, Damask, Film grain |
| theme groups | Attuali, Clan, Sette, Atmosfere, Tuoi temi | Today's, Clan, Sects, Moods, Your themes |
| notes | «Stili pensati per più clan: vanno bene per qualsiasi personaggio.» · «Il nome del giocatore si vede in diretta, sullo stream.» · «Senza fascia non c'è trama. Scegli Fascia «Piena» o «Vetro» in Forma per vederla.» · «Senza fascia gli ornamenti stanno agli angoli esterni della cornice.» | «Styles made for several clans: they suit any character.» · «The player's name is shown live, on stream.» · «No band, no texture. Choose a Solid or Glass band in Shape to see it.» · «Without a band the ornaments sit on the frame's outer corners.» |
| tracker short forms (stream) | Health, Willpower → Will, Vitae · Hunger → Vitae, Humanity → Hum. | the same (game terms stay English) |

## The spacing rule G (v2, unchanged)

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
4. **Every corner has its ornament (v3; see «The ornament layer rule»).** All four corners draw the same ornament, the same
   shape, size and place, mirrored as usual, the corner with the portrait (bottom-left) and the
   one with the medallion or a left shield (top-left) too. The ornaments are on a layer **below**
   the portrait, the medallion and the shield, which cover them where they overlap: the piece
   is never covered and keeps its G on both sides. (v2's «that corner's ornament is not drawn»
   is gone.) The plate, the name and the rail still never run over an ornament: with a left
   shield the name starts G after the shield or past the top-left ornament, whichever is
   further; the rail's first cell starts G after the portrait's ring or past the bottom-left
   ornament, whichever is further (the portrait is the further one at every size measured, so
   nothing moves against v2).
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
   symbol): measured (v4) 0.32-0.49 cqw above and below, equal within 0.01, at 1080p and 1440p
   (0.53-0.77 on compact slots). For that the cells are 2.4 cqw tall instead of 2.86: the label's
   line box is 1 em and the value's (and Hunger's) 0.8 em (v4: the label letters then scale to fit, «The label rule»). Its end
   is G from the line or past the bottom-right ornament, **the theme's own curls and studs
   included** (Elysium, Reliquiario), so the last cell never runs under one. Its four cells are now content-sized and spread
   (`repeat(4, minmax(0, auto))`, `justify-content: space-between`) instead of four equal
   columns, so «Vitae · Hunger» takes the room Health leaves.

**Inside or across the line.** Drawn everywhere: **«Dentro»**, every corner piece inside the line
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
| Band none | No border, so the reference is the box the band would fill (v4: the ornaments sit on that box's outer corners, «The ornament layer rule»): the portrait's outer edge is on the webcam line's centre (inset side − L/2, 0.46 cqw at line 3; the line's outer edge is at side − L, 0.37), the same at the bottom, and the boxed rail rests at that same height (level with the portrait), G after it. Filo measures 0.46 / 0.46. |
| Corners round / chamfer / notch / square, radius 0-10 | Rule 3: equal on both sides, more only for big corners; least clearance to the line at the corner, measured: 0.50 cqw. |
| Pergamena (light band, boxed rail) | The rail box's bottom is level with the portrait's bottom (0.50 from the line). |


## The ornament layer rule (v3 and v4)

1. **Every corner draws its ornament**: all four corners, the same drawing, size and place,
   mirrored (`scale(±1 ±1)`), the corner with the portrait and the one with the medallion or a
   left shield included.
2. **Layers**: the ornaments are in `svg.chrome` / `chrome-top` (`z-index: 1`), under `.plate`
   and `.rail` (2), `.face` (3), `.medal` and `svg.face-ring` (4). Where a corner piece overlaps
   an ornament it covers it; the piece keeps its G on both sides. Nothing is skipped.
3. **No text over an ornament**: the plate, a left name after a shield and the rail start
   past the ornament (`clear` = inset + reach × s + 0.3 cqw) or G after the corner piece,
   whichever is further.
4. **Without a band (v4, decision 2)**: the ornaments sit on the **outer corners of the frame's
   box** (where the band would be), not on the line round the webcam. Measured on Filo with
   laurel and a medallion: 94% / 98% of the top-left / bottom-left ornament shows at 1080p
   (v3: 0% / 20%), 100% / 100% on a compact slot. Over the stress run with band none: 21-94%
   under the medallion and 0-100% under the portrait; the low ends are only the largest
   chamfer (radius 10), which cuts the outer corner away.
5. **Same size everywhere (decision 3)**: the ankh and the sigil stay as they are; under a left
   shield or a small rounded portrait 13-33% of them shows («lasciamo così»).

## The label rule (v4, decision 4)

`FIT_JS` and `LABEL_MIN` in `tools/lib.mjs` (the mockup runs it in every page, after the fonts
load; `frames.js` does the same once per draw, after `document.fonts.ready`):

1. The four tracker labels of a rail share **one size**: the largest, up to today's 0.72 cqw
   (× 0.8 on compact slots, the rail's zoom), at which every label shows **whole** in its cell
   and the rail does not overflow (`scrollWidth ≤ clientWidth` on each `.nlt` and on the rail).
   Found by halving, about 14 tries per rail, once per draw.
2. **The values never change size** (2 cqw, «/max» 1.05, Hunger 1.6, × the zoom), and a cell is
   never narrower than its value (v3). «/max» goes only when the four values do not fit
   (decision 5), and that is **decided by layout, never by an estimate**: before the labels are
   sized, with the labels at their smallest (the icon alone at `LABEL_MIN`), the four cells with
   their values, «/max» and the Hunger number, plus the rail's 3 × `RAIL_GAP`, must fit the rail
   (`rail.scrollWidth <= rail.clientWidth`), after `document.fonts.ready`. If they do not, every
   cell drops its «/max» (`data-nomax` in the mockup). The first v4 draft's character-count
   estimate in `lib.mjs` is gone.
3. **Minimum: `LABEL_MIN` = 0.5 cqw on screen**, 9.6 px at 1080p and 12.8 px at 1440p, on
   single frames and compact slots alike. Barlow Condensed in capitals with 0.08 em tracking
   stays readable on a 1080p stream at that size (cap height about 6.7 px); smaller, the letters
   of HEALTH and HUMANITY begin to merge on a 720p viewer's screen.
4. **Only below the minimum, short forms**, one step at a time, each step starting again from
   the full size: (1) «Vitae · Hunger» → «Vitae» (the red Hunger number stays beside the value);
   (2) «Willpower» → «Will», «Humanity» → «Hum.» (Health stays); (3) the icon alone (the icons
   and colours already tell the four apart). **Never a clipped label.**
5. The least gap between two cells is now **0.6 cqw** × zoom (today 1): `space-between` spreads
   whatever is left, so nothing moves when there is room; when there is not, labels keep 0.4
   cqw more.
6. **A rail that does not fit even with the icons alone at `LABEL_MIN`** is a bug in how the
   frame is drawn (too narrow for its scene), never hidden: `FIT_JS` marks it
   `data-form="fail"`, and `measure.mjs` and `shoot.mjs` fail on it (and on a last cell past the
   rail). **`ELDER.frames.thumbnail` must not clip values**: draw the thumbnail as the real Grid
   slot (640 px column at 1080p, 1 cqw = 19.2 px) and scale it down, as the mockup now does; the
   first v4 draft drew a 360 px frame with the scene's cq and cut off Humanity on most cards. A
   rail inside a closed group is fitted when the group opens (`toggle`).

What it gives (`measure.mjs`). Two sets of tracker values: **sample** = the cast of
`tools/people.mjs`, rotated over the frames (one-digit Health, Willpower and Humanity, Vitae
6-10/10, Hunger 0-3); **worst** = `--worst`, every frame with Health 10/10, Willpower 10/10,
Vitae 10/10, Hunger 5, Humanity 10.

| Run | Single frames, 1080p and 1440p | Compact slots |
| --- | --- | --- |
| own portrait size, sample | 0.64-0.72 cqw, 18 of 18 whole, «/max» kept | 0.51-0.58; whole 4, «Vitae» 5, «Will»/«Hum.» 9, icons 0; «/max» kept |
| own portrait size, worst | 0.59-0.72, 18 whole, «/max» kept | 0.50-0.58; whole 4, «Vitae» 5, «Will»/«Hum.» 9, icons 0; «/max» dropped on 8 (Gotico, Corte, Bestiale, Occulto, Sabbat, Barocco, Pergamena, Vetrata) |
| portrait size 4, sample | 0.60-0.72, 18 whole | icons on 2 (Barocco, Pergamena), «/max» kept |
| portrait size 4, worst | 0.55-0.72, 16 whole, 2 «Will»/«Hum.», «/max» kept | «/max» dropped on 13, icons 0 |
| portrait size 5, sample | 0.54-0.72, 18 whole | icons on 4 (Corte, Occulto, Barocco, Pergamena), «/max» kept |
| portrait size 5, worst | 0.51-0.72, 15 whole, 3 «Will»/«Hum.»; **«/max» dropped on Barocco and Pergamena** | «/max» dropped on 15, icons on 1 |

Never clipped and never «did not fit»: 0 in every run (54 frames × 5 sizes × 2 value sets, the
2592-frame stress and the 2268-frame ornament sweep, each with both value sets). With two-digit
traits «/max» also goes on single frames, but only at portrait size 5 and only on Barocco and
Pergamena (and in the stress and ornament sweeps on 9 and 18 widest-corner, size-5 cases); at
their own size every single frame keeps it. Since «/max» goes only when the values do not fit
(decision 5), a compact slot with a large portrait keeps «/max» and shows the icons alone when
that is enough (question 5).

## The box rule (v4, decision 8)

`tools/box.mjs` (`BOX`, `boxUnit`, `boxChrome`), drawn in `box.html`. For `dressBox` (roll
box, Document, music), in cqw of the scene:

- **As today**: corners (R = radius × 0.1, or × 0.07 on round and notched corners), band fill
  and opacity, the outer line (`max(1px, line × 0.05 cqw)`), the glow, the roll's tone bar. The
  boxes keep today's fonts: never the name font.
- **Texture** (new): the same tile at the same scale as on the frames, **full in a 0.45 cqw
  strip inside the outer edge** and **25% under the content**, clipped to the box's shape; a
  thin inner line (0.4 × line, opacity 0.5) marks the strip. No text in the strip (checked).
  Leather adds its seam at 0.22 cqw. Text on a textured box gets the frames' soft shadow
  (`.tex`). Pergamena: the box stays dark (old vellum), its accent the paper's two tones.
- **Ornament** (new): the look's ornament on the four corners, under the content (the music
  cover and the Document picture lie over it, as the portrait does on a frame). Unit
  `s = min(0.5 × the frame's unit for that ornamentSize, 0.2 × box height, 0.5 cqw)`; not drawn
  under 0.28 cqw. So ornament sizes 1 and 2 give 0.3 and 0.4 cqw, sizes 3-5 give 0.5 (a bigger
  one would reach the Document's title). Inset 0.2 cqw plus 0.3 × a round corner or 0.35 × a
  cut one.
- **Keeping text clear**: the roll's tone bar starts and ends past the left ornaments
  (`max(R, 0.35 cqw, 0.2 cqw + 1.6 s)` from each end); with an ornament the Document's text
  starts and ends 1.0 cqw from the top and bottom edges (today 0.8 and 0.7) and its description
  is clamped to the lines that fit; its picture stops at the strip (inset 0.45 cqw), so the
  right-hand ornaments and the texture show all round; the «Pubblico» badge moves left past the
  top-right ornament (`right = max(0.9 cqw, 0.2 cqw + reach × s + 0.3 cqw)`). The full music box
  is as tall as its text (about 6.4 cqw), so the kicker stays out of the strip.
- **Music progress bars**: on a strip with a texture or an ornament the bar leaves the outer
  edge: its bottom sits on the strip's inner line (0.45 cqw up), it starts at the text's start
  (so the cover never hides it) and ends `barEnd` = `max(R, 0.35 cqw, 0.2 cqw + 1.6 s)` from the
  right edge, the same ends as the roll's tone bar, clear of the bottom ornaments. On the full
  box the track stops before the bottom-right ornament (`margin-right = max(0, 0.2 cqw + reach ×
  s + 0.3 cqw − 1.3 cqw)`). A box with neither keeps today's bar on the edge.
- **Ornament sizes 3, 4 and 5 look the same on a box** (the unit is capped at 0.5 cqw, about
  9.6 px at 1080p); only sizes 1 and 2 are smaller. At that size Gotico's arches read as small
  brackets and the sigils and ankhs are hard to make out: the «smaller ornament» of decision 8,
  shown in `box-scala-*.png`.
- Measured (`measure.mjs --box`): 330 boxes (18 themes and 14 ornaments × sizes 1, 3, 5; roll,
  Document 30 and 22 cqw wide, music, strip), 0 failed: 4 corners, no text over an ornament, no
  text in the strip, no ornament outside the box.

## What changes in overlay.css and frames.js (all themes, today's 6 included)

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
  `grid-template-columns: repeat(4, auto); justify-content: space-between`, `column-gap: 0.6cqw`
  (v4, today 1cqw: only the least gap, space-between spreads the rest).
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
- **Ornaments (v3)**: nothing to skip. `dressFrame` already draws every ornament on the four
  corners, and the layers already put them under the pieces: `svg.chrome` and `chrome-top`
  (lines and ornaments) are `z-index: 1`, `.plate` (with the shield) and `.rail` 2, `.face` 3,
  `.medal` and `svg.face-ring` 4. Keep that order for the new ornaments (they go in the same
  `chrome-top` layer). Only new: the name after a left shield and the rail's first cell keep
  clear of the left ornaments (rule 4), the same `clear` as on the right.
- **Textures**: with `leather`, `innerLine` is the seam where it is the innermost line; the
  «Pergamena» aged edge on a dark band is a stroke 2 × the reference inset wide (it stops at
  the line), not 0.9 cqw.
- Nothing else moves: band widths (`--top`, `--side`, `--bottom`), the tag name, textures,
  lines and motion are as v1.

- **v4, band none**: the ornaments on the frame box's corners (`dressFrame` draws them on the
  box, not on the webcam's line); the tag's `left` counts `clear` from the box's corner. **No new
  `FrameLook` field and no constant** (the studio's notes call it `ORN_BOX=1`): it is one branch
  in `tools/lib.mjs` `frame()`, `const box = look.band === 'none' && opts.ornLine ? <the webcam's
  box> : <the frame's box>`. `ornLine` is only the mockup's switch that draws v3's placement for
  the comparison in `equilibrio.html`; `frames.js` always takes the frame's box with band none.
- **v4, labels**: `.nl` gets `font-size` from the label rule; the label's text in its own span
  (`.nlx`, with the short forms as data), so the icon stays; `.rail.num { column-gap: 0.6cqw }`.
- **v4, boxes**: `dressBox` adds the texture (strip and field), the inner line, the ornaments
  (`boxUnit`), the tone bar's ends, and the Document's padding, picture inset and badge offset
  («The box rule»); `.themed-box.tex` text shadow.
- **For today's 6 themes** this means: the spacing rule G (portrait, medallion, shield, plate
  symbol, rail, as above), their own ornaments drawn on all four corners (Elysium's curls and
  Reliquiario's studs, as today), Filo's ornaments (only if chosen) on the outer corners, the
  label rule, and the boxes' texture and ornament where the look has one (none by default: so
  only the box changes that come with a chosen texture or ornament). Their colours, bands,
  lines, fonts, motion and plate stay as today (AC2, AC11).

## How it is drawn, and performance (AC9, AC14)

- **Ornaments** are SVG paths in the frame's existing `svg.chrome` (lines group), stroked
  and filled with the accent gradient `url(#…a)`, so they follow the accent and the glow.
  Drawn once for the top-left corner and mirrored (`scale(±1 ±1)`) on the four corners.
  Inset from the corner = 0.36 cqw plus 0.35 × outer radius (chamfer), 0.3 × (round,
  notch), 0 (square): they sit past a cut corner. Studs keep today's 0.5 cqw. No drawing is
  wider than 2.9 units (tails stop at 2.2).
- **With `band: 'none'` the ornaments stay** (AC7). v4 (decision 2): they sit on the **outer
  corners of the frame's box** (the box the band would fill), not on the webcam's line; inset
  from those corners 0.2 cqw plus 0.35 × (chamfer) or 0.3 × (round) the webcam's corner radius,
  as before. Only the texture goes (AC8).
- **Text keeps clear of an ornament**, all of it, tails included: `ORN_REACH` in
  `tools/lib.mjs` is each drawing's full width in units. clear = inset + reach × s + 0.3 cqw.
  v2: the plate's `left`/`right` = max(G from the reference line, clear), or G after a corner
  piece; the tag's `left` = max(1.1 cqw, clear) (v4: from the box's corner with or without a band); the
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

- **v4**: the label rule measures once per draw (about 14 layout reads per rail, 6 rails) and
  only after `document.fonts.ready`; a tracker change redraws one frame, not six. The boxes'
  patterns are one per box, the same tiles (at most 110 nodes). Nothing new animates.

## Fonts (AC15)

| Page | Loads | Why |
| --- | --- | --- |
| `/overlay/scena`, `/overlay/frame` (`frame.html`) | the 7 families, as today | name fonts and the Starting/Pause screens; the boxes keep today's fonts (decision 8: not the name font) |
| Panel, Scena OBS (Cornici tab) | the 7 families | font tiles, theme thumbnails; the preview is the real `/overlay/scena` iframe with its own fonts |
| Every other panel page | none of the 7 | #125's rule: fonts only in Scena OBS |
| `dock.html` | unchanged | it does not draw frames' names |

Weights stay as loaded (Cinzel, Cormorant SC, Oswald 500; Barlow Condensed 400-600).


## The Cornici tab (AC2, AC10)

- **Theme picker with 18 themes (v4)**: groups Attuali (6), Clan (4), Sette (3), Atmosfere (5),
  Tuoi temi, each a `details` with its title, the count, and, when closed, a row of the themes'
  colour swatches and their names on one line (`cornici-temi-375.png`). **On a phone** only the
  group with the theme on air and the group with the chosen theme start open; the others stay
  closed, so all 18 fit in one screen when closed (second shot). The chips at the top carry the
  count; a chip opens its group and scrolls to it (the mockup does it too: `GROUP_JS` in
  `tools/panel.mjs`; each phone shot has its own ids, `a-tg-…` and `b-tg-…`). Open groups are remembered, as `framesOpen`.
  **Above 760 px** every group starts open (3 columns of cards); `cornici-desktop.html` opens
  them by width (`matchMedia('(min-width: 761px)')`), so at 375 and 700 only Attuali and Clan
  start open. Each summary is at least
  `--tap` tall. Cards: 2 columns up to 760 px, 3 above; the thumbnail is the real frame, small
  (`ELDER.frames.thumbnail`), motion off and a blank webcam, drawn as the real 640 px Grid slot
  and scaled down, so **no value is ever clipped** (label rule 6). A tap only chooses (2 px `--blood`
  outline, `aria-pressed`) and posts the look to the preview; the actions row («Metti in onda»,
  «Personalizza», the note) spans the grid under the chosen card's row; the one on air has
  `.tag.live`. As #119.
- **Personalizza**, groups as `details`, in this order: Forma, **Nome** (font, size, position,
  which moves here from Forma, plate, long names), **Ornamenti e trama** (ornament, its size,
  texture), Simbolo e ritratto, Colore, Movimento e reazioni. Each remembers whether it is open.
- Font, ornament and texture are **tiles** in a `role=radiogroup` (one Tab stop, arrows choose,
  `aria-checked`); font tiles show «Corvo» in their font; ornament tiles draw the real top-left
  corner with the look's own medallion or shield (so they show how much is covered, as on
  stream); texture tiles leave the symbol out. Tiles at least `--tap` tall, `minmax(104px, 1fr)`.
  Sizes are a `.seg` of 5 with «Grandezza N di 5» as `aria-label`. On a phone the plate choice is
  three radio rows with a hint; above 760 px a `.seg` and one note.
- With **Fascia «Nessuna»** only the texture choice is replaced by a note (its value stays and
  comes back with a band; AC8). The ornament tiles stay (AC7), with «Senza fascia gli ornamenti
  stanno agli angoli esterni della cornice.»
- **Save** as today: every change is a draft in the preview; «Modificato: non ancora in onda»
  (`--warn`); `.save-status` «Salvo…», «Salvato» with a tick, «Non salvato. Riprova.» with the
  error toast and «Riprova». Only «Metti in onda» / «Salva e metti in onda» changes OBS.
- No sideways scroll at 375, 700 and 1280 (checked by `tools/shoot.mjs`).
- Stream Deck: the 12 new themes join `FRAME_THEME_NAMES` with the Italian names above
  (`?tema=gotico` …); «Tema successivo» goes through the 18 in picker order; Indirizzi lists
  them (AC13).

## Measurements

`node design/126-cornici/tools/measure.mjs --md` draws every theme with `lib.mjs`, runs the
label rule and reads the boxes in Chromium, in cqw. Scenes: 1080p single (Grid with 6 frames,
640 px columns), 1440p single (853 px), a compact Grid slot (1080p, 480 px, rail at 0.8). The
check fails on: portrait start ≠ bottom, anything under G from the line (G/2 in the band, cells
included), a rail gap ≠ G, an ornament box in the last cell, **an ornament on fewer than 4
corners**, **text over an ornament** (pixel test at 2×), **a value past its cell or the next
cell's line**, **a clipped label**, **a label under `LABEL_MIN`**, **a rail that does not fit even with the
icons alone** (`data-form="fail"`), a symbol off centre, a medal
or shield off its G. «Labels»: the rail's label size and form (whole, «Vitae», «Will»/«Hum.»,
icons).

| Theme | Scene | Portrait start | Portrait bottom | Corner | Rail gap | Cells up · down | Symbol | Ornament · corners · visible | Labels: size · form | Check |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| passe | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.49 · 0.49 | plate 1.25 tall · above 0.42 · below 0.42 | none | 0.72 · whole | ok |
| elysium | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.29 · 0.29 | medal start 0.50 · top 0.50 · corner 0.50 | curl · 4/4 · visible top-left 100% (medal), bottom-left 100% (round) | 0.71 · whole | ok |
| reliq | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.31 · 0.31 | shield top 0.50 · over the webcam 1.19 | studs · 4/4 · visible bottom-left 100% (octagon) | 0.72 · whole | ok |
| filo | 1080p | 0.46 | 0.46 | – | 0.50 (box 0.46 up) | boxed | plate in the tag | none | 0.72 · whole | ok |
| neon | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | plate 1.25 tall · above 0.37 · below 0.37 | none | 0.72 · whole | ok |
| vitae | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | drop 1.25 tall · above 0.37 · below 0.37 | none | 0.72 · whole | ok |
| gotico | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.37 | plate 1.25 tall · above 0.28 · below 0.29 | arch · 4/4 · visible bottom-left 87% (octagon) | 0.70 · whole | ok |
| corte | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.38 · 0.38 | medal start 0.50 · top 0.50 · corner 0.50 | laurel · 4/4 · visible top-left 99% (medal), bottom-left 69% (rounded) | 0.69 · whole | ok |
| bestiale | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.34 · 0.34 | plate in the tag | claw · 4/4 · visible bottom-left 56% (rounded) | 0.70 · whole | ok |
| occulto | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.38 | plate 1.25 tall · above 0.28 · below 0.29 | sigil · 4/4 · visible bottom-left 88% (round) | 0.69 · whole | ok |
| camarilla | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.37 | shield top 0.50 · over the webcam 1.16 | ankh · 4/4 · visible bottom-left 100% (round) | 0.70 · whole | ok |
| anarch | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | plate 1.25 tall · above 0.35 · below 0.35 | barbed · 4/4 · visible bottom-left 93% (rounded) | 0.70 · whole | ok |
| sabbat | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.35 · 0.35 | drop 1.25 tall · above 0.25 · below 0.25 | thorns · 4/4 · visible bottom-left 88% (octagon) | 0.68 · whole | ok |
| barocco | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.41 · 0.41 | shield top 0.80 · start 0.80 · over the webcam 1.46 | acanthus · 4/4 · visible top-left 70% (shield), bottom-left 70% (round) | 0.64 · whole | ok |
| industriale | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate in the tag | bolts · 4/4 · visible bottom-left 100% (octagon) | 0.72 · whole | ok |
| pergamena | 1080p | 0.50 | 0.50 | 0.50 | 0.50 (box 0.50 up) | boxed | plate 1.25 tall · above 0.26 · below 0.26 | flourish · 4/4 · visible bottom-left 78% (rounded) | 0.64 · whole | ok |
| vetrata | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.40 · 0.40 | shield top 0.50 · over the webcam 1.09 | lead · 4/4 · visible bottom-left 73% (round) | 0.66 · whole | ok |
| noir | 1080p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | none | deco · 4/4 · visible bottom-left 94% (rounded) | 0.71 · whole | ok |
| passe | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.49 · 0.49 | plate 1.25 tall · above 0.42 · below 0.42 | none | 0.72 · whole | ok |
| elysium | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.29 · 0.29 | medal start 0.50 · top 0.50 · corner 0.50 | curl · 4/4 · visible top-left 100% (medal), bottom-left 100% (round) | 0.71 · whole | ok |
| reliq | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.31 · 0.31 | shield top 0.50 · over the webcam 1.19 | studs · 4/4 · visible bottom-left 100% (octagon) | 0.72 · whole | ok |
| filo | 1440p | 0.46 | 0.46 | – | 0.50 (box 0.46 up) | boxed | plate in the tag | none | 0.72 · whole | ok |
| neon | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | plate 1.25 tall · above 0.37 · below 0.37 | none | 0.72 · whole | ok |
| vitae | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | drop 1.25 tall · above 0.37 · below 0.37 | none | 0.72 · whole | ok |
| gotico | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.37 | plate 1.25 tall · above 0.28 · below 0.28 | arch · 4/4 · visible bottom-left 87% (octagon) | 0.70 · whole | ok |
| corte | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.38 · 0.38 | medal start 0.50 · top 0.50 · corner 0.50 | laurel · 4/4 · visible top-left 98% (medal), bottom-left 69% (rounded) | 0.69 · whole | ok |
| bestiale | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.34 · 0.34 | plate in the tag | claw · 4/4 · visible bottom-left 57% (rounded) | 0.70 · whole | ok |
| occulto | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.38 · 0.38 | plate 1.25 tall · above 0.28 · below 0.28 | sigil · 4/4 · visible bottom-left 90% (round) | 0.69 · whole | ok |
| camarilla | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.37 · 0.37 | shield top 0.50 · over the webcam 1.16 | ankh · 4/4 · visible bottom-left 100% (round) | 0.70 · whole | ok |
| anarch | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.44 · 0.44 | plate 1.25 tall · above 0.35 · below 0.36 | barbed · 4/4 · visible bottom-left 93% (rounded) | 0.70 · whole | ok |
| sabbat | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.35 · 0.35 | drop 1.25 tall · above 0.25 · below 0.25 | thorns · 4/4 · visible bottom-left 88% (octagon) | 0.68 · whole | ok |
| barocco | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.41 · 0.41 | shield top 0.80 · start 0.80 · over the webcam 1.46 | acanthus · 4/4 · visible top-left 67% (shield), bottom-left 70% (round) | 0.64 · whole | ok |
| industriale | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | plate in the tag | bolts · 4/4 · visible bottom-left 100% (octagon) | 0.72 · whole | ok |
| pergamena | 1440p | 0.50 | 0.50 | 0.50 | 0.50 (box 0.50 up) | boxed | plate 1.25 tall · above 0.26 · below 0.26 | flourish · 4/4 · visible bottom-left 77% (rounded) | 0.64 · whole | ok |
| vetrata | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.40 · 0.40 | shield top 0.50 · over the webcam 1.09 | lead · 4/4 · visible bottom-left 73% (round) | 0.66 · whole | ok |
| noir | 1440p | 0.50 | 0.50 | 0.50 | 0.50 | 0.36 · 0.36 | none | deco · 4/4 · visible bottom-left 94% (rounded) | 0.71 · whole | ok |
| passe | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.75 · 0.75 | plate 1.25 tall · above 0.42 · below 0.42 | none | 0.55 · whole | ok |
| elysium | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.53 · 0.53 | medal start 0.50 · top 0.50 · corner 0.50 | curl · 4/4 · visible top-left 100% (medal), bottom-left 100% (round) | 0.58 · «Will», «Hum.» | ok |
| reliq | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.57 · 0.57 | shield top 0.50 · over the webcam 1.19 | studs · 4/4 · visible bottom-left 100% (octagon) | 0.56 · «Vitae» | ok |
| filo | Grid compatta | 0.46 | 0.46 | – | 0.50 (box 0.46 up) | boxed | plate in the tag | none | 0.54 · whole | ok |
| neon | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.70 · 0.70 | plate 1.25 tall · above 0.37 · below 0.37 | none | 0.54 · whole | ok |
| vitae | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.70 · 0.70 | drop 1.25 tall · above 0.37 · below 0.37 | none | 0.54 · whole | ok |
| gotico | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | plate 1.25 tall · above 0.28 · below 0.29 | arch · 4/4 · visible bottom-left 96% (octagon) | 0.58 · «Will», «Hum.» | ok |
| corte | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | medal start 0.50 · top 0.50 · corner 0.50 | laurel · 4/4 · visible top-left 100% (medal), bottom-left 96% (rounded) | 0.58 · «Will», «Hum.» | ok |
| bestiale | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.57 · 0.57 | plate in the tag | claw · 4/4 · visible bottom-left 69% (rounded) | 0.58 · «Will», «Hum.» | ok |
| occulto | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.60 · 0.60 | plate 1.25 tall · above 0.28 · below 0.29 | sigil · 4/4 · visible bottom-left 99% (round) | 0.58 · «Will», «Hum.» | ok |
| camarilla | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.63 · 0.64 | shield top 0.50 · over the webcam 1.16 | ankh · 4/4 · visible bottom-left 100% (round) | 0.51 · «Vitae» | ok |
| anarch | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.70 · 0.70 | plate 1.25 tall · above 0.35 · below 0.35 | barbed · 4/4 · visible bottom-left 99% (rounded) | 0.52 · «Vitae» | ok |
| sabbat | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.57 · 0.57 | drop 1.25 tall · above 0.25 · below 0.25 | thorns · 4/4 · visible bottom-left 96% (octagon) | 0.58 · «Will», «Hum.» | ok |
| barocco | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.62 · 0.62 | shield top 0.80 · start 0.80 · over the webcam 1.46 | acanthus · 4/4 · visible top-left 84% (shield), bottom-left 76% (round) | 0.55 · «Will», «Hum.» | ok |
| industriale | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.63 · 0.63 | plate in the tag | bolts · 4/4 · visible bottom-left 100% (octagon) | 0.54 · «Vitae» | ok |
| pergamena | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 (box 0.50 up) | boxed | plate 1.25 tall · above 0.26 · below 0.26 | flourish · 4/4 · visible bottom-left 88% (rounded) | 0.53 · «Will», «Hum.» | ok |
| vetrata | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.61 · 0.61 | shield top 0.50 · over the webcam 1.09 | lead · 4/4 · visible bottom-left 82% (round) | 0.58 · «Will», «Hum.» | ok |
| noir | Grid compatta | 0.50 | 0.50 | 0.50 | 0.50 | 0.63 · 0.63 | none | deco · 4/4 · visible bottom-left 100% (rounded) | 0.52 · «Vitae» | ok |

54 frames, 0 with a failed check. G = 0.5 cqw, tolerance 0.1 cqw.
- labels 1080p: 18 rails, size 0.64-0.72 cqw; whole 18, «Vitae» 0, «Will», «Hum.» 0, icons 0; did not fit 0; clipped 0; «/max» dropped 0
- labels 1440p: 18 rails, size 0.64-0.72 cqw; whole 18, «Vitae» 0, «Will», «Hum.» 0, icons 0; did not fit 0; clipped 0; «/max» dropped 0
- labels Grid compatta: 18 rails, size 0.51-0.58 cqw; whole 4, «Vitae» 5, «Will», «Hum.» 9, icons 0; did not fit 0; clipped 0; «/max» dropped 0

Tracker values: the sample cast (above). The same table with `--worst` has 0 failed checks.

The other runs, all with the same checks:

| Run | Frames | Failed | Notes |
| --- | --- | --- | --- |
| `--worst --md` | 54 | 0 | Two-digit traits («The label rule»): «/max» kept on every single frame, dropped on 8 of 18 compact slots |
| `--size=1` … `--size=5`, each also `--worst` | 2 × 5 × 54 | 0 | The table in «The label rule» |
| `--stress` (every corner × radius 0/5/10 × shape × portrait 1/5 × band × line 1/5, medallion on) | 2592 | 0 | Portrait \|start − bottom\| ≤ 0.00, least corner clearance 0.50; ornaments on 4 corners in all 1296 with one; visible with a band 27-100%, band none 21-94% (medallion) and 0-100% (portrait, radius 10 chamfer only at the low end); labels 0.56-0.72 single, 0.50-0.58 compact, 0 clipped; with `--worst` also 0 failed (0.50-0.72 single, «/max» dropped on 9 single frames per scene) |
| `--orn` (14 ornaments × 3 shapes × portrait 1/3/5 × ornament 1/3/5 × medallion and left shield) | 2268 | 0 | Least visible: ankh 13% (size 5 under a left shield or small rounded portrait), sigil 22%; every other drawing at least a third (table in `v3/HANDOFF-v3.md`, unchanged); `--worst` also 0 failed |
| `--balance` | 22 | 0 | `equilibrio.html`'s captions |
| `--box` | 330 | 0 | «The box rule» |

## Lint and format with the folder in the repo

`npm run lint` and `npm run format:check` pass in the worktree with `design/126-cornici/` in the
tree, no config change:

- `.prettierignore` already lists `design`, so Prettier skips the folder.
- `eslint.config.js` lints `design/**/*.mjs` (it ignores only `dist`, `node_modules`, `data`).
  The tools were made to pass: unused imports and arguments removed, a `/* global … */` line
  in the scripts that use Node's or the browser's globals inside Playwright (`process`, `window`,
  `console`, `URL`, `document`, `Image`, `getComputedStyle`, `NodeFilter`), and `shoot.cjs`
  became `shoot.mjs` (`createRequire` for Playwright, which is a tool of the machine, not a
  dependency). `v1/`, `v2/`, `v3/` hold no scripts.
- No absolute paths in any file of the folder.

If the team would rather not lint design tools at all, a one-line change would do it; it is not
needed and not applied:

```diff
-  { ignores: ['dist', 'node_modules', 'data'] },
+  { ignores: ['dist', 'node_modules', 'data', 'design'] },
```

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


## Open points for the Developer

1. **Port from `tools/`**: the ornament paths (`ORN`, `ORN_REACH`, `ornInset`, `ornUnit`), the
   textures (`texture()`, `stitches()`), the spacing rule (`GAP`, `innerLine()`,
   `cornerInset()`), the label rule (`FIT_JS`, `LABEL_MIN`, `RAIL_GAP`) and the box rule
   (`box.mjs`: `BOX`, `boxUnit`, `boxChrome`). `lib.mjs` estimates text widths for `fit` and the
   texture holes; the real code measures once per draw.
2. **Layer order** (rule 2 of the ornament layer rule): check on the real page that the four
   corners carry the ornament and that `.face`, `.medal`, `svg.face-ring` and the shield stay
   above `svg.chrome-top`; no skip logic.
3. **Band none**: the ornaments move from the webcam's line to the box's outer corners for every
   look with band none (only Filo among the ready themes, which has no ornament of its own).
4. **Labels**: run the label rule after `document.fonts.ready` and on each redraw; keep the
   short forms in data attributes, not in the translation files (they are stream text, English).
   Check with Vitae 10/10 and Hunger 5 on a compact slot at portrait size 5: every value inside
   its cell, «/max» dropped only when the values do not fit, labels in a short form or icons,
   none clipped.
5. **`plate: 'player'`** needs the player's display name in the overlay's data (public: P-09,
   Invariant 3), and the Storyteller's own Discord name for their frame (decision 7); when not
   known, no second line (AC6).
6. **Boxes**: `dressBox` gets the texture, ornament and the Document and roll adjustments of the
   box rule; check a Document with a long description and the «Pubblico» badge with acanthus at
   size 5, and the music strip.
7. **Long names**: the 12 new themes ship with `longName: 'fit'` (Occulto and Pergamena too).
8. **`context/ui-context.md`** needs, next to «Sizes in cqw»: «G = 0.5 cqw from the innermost
   frame line; corner pieces (the whole drawing) equal on both sides; what sits in a band is
   centred, at least G/2 from both lines; band symbol 1.25 cqw, shield 3.2 × 2.6; ornaments on
   all four corners under the corner pieces, on the outer corners without a band; tracker labels
   scale to fit, never under 0.5 cqw, then short forms; boxes: texture strip 0.45 cqw, ornament
   unit at most 0.5 cqw», and «Frame themes: 18 ready ones» instead of «six ready ones».
9. **Performance (AC14)**: measure before and after in Chromium at 2560 × 1440, 6 frames, Sabbat
   or Gotico with `motion: 'comet'` and `texture: 'leather'`, plus a roll box and the music box
   on screen, a `requestAnimationFrame` counter over 30 s; report both numbers in the PR.
10. **Elysium's diamonds and Vitae's portrait drop** (the real `dressFace` draws them, the mockup
    does not): v3 question 12 is still open; until it is answered, leave them out of the corner
    piece's box only if they are removed.
11. `overlay/static/common.js` `CLANS` has `hecata` and no `giovanni`: predates #126, outside it.
12. Measure on the real page with `measure.mjs`'s method in the PR (the dev panel has no
    `symbols/*.png`: upload a test symbol or read the medallion from its box).

## Requirement FR-O3: proposed exact text

Today: «Frame themes (6 ready, 10 own), each character's own theme and colour, portraits shown
when a webcam is off, reactions to tracker changes.»

Proposed (needs the product owner's approval of the exact text, `context/requirements.md` is
protected):

> Frame themes (18 ready, grouped as today's, clan, sect and atmosphere; 10 own), each with its
> name font and size, plate text, corner ornaments and band texture; the roll box, Documents and
> the music box in the table's theme; each character's own theme and colour, portraits shown
> when a webcam is off, reactions to tracker changes.

## Questions left

1. **The ticket's text**: AC1 says «6-9 new themes» and the issue's Decision 1 «the product owner
   keeps 6-9»; with decision 1 they become «12 new, 18 ready». And «Out of scope» lists «il box
   dei tiri e la musica», which decision 8 now brings in (texture and ornament only). Should the
   issue's AC1, Decision 1 and Out of scope be updated (and an AC added for the boxes)?
2. **Still open from v3** (the mockups draw the recommendation): question 8, the corner pieces
   «Dentro» (recommended) or «A cavallo», and the shield 3.2 × 2.6 cqw; question 11, the band
   symbol at 1.25 cqw on every theme; question 12, leave out Elysium's bottom diamond and
   Vitae's portrait drop. Confirm, or answer differently?
3. **Short forms of the labels** on stream, only below 0.5 cqw: «Vitae», «Will», «Hum.», then the
   icon alone. Fine, or other words (for example «WP»)?
4. **Pergamena on the boxes**: dark (old vellum, the paper's tones for the lines and ornaments,
   drawn so) or light paper with ink text like its frames?
5. **«/max» or the icons alone, on compact slots with a large portrait.** Decision 5 drops «/max»
   only when the values do not fit, so with one-digit traits a compact slot at portrait size 4-5
   keeps «/max» and its labels fall back to the icons alone (2 of 18 themes at size 4, 4 at
   size 5). Keep that, or drop «/max» first and keep the short words longer?
6. **Two-digit traits on single frames**: with Health, Willpower and Humanity at 10 (and Vitae
   10/10, Hunger 5), «/max» also goes on single 1080p and 1440p frames, but only at portrait
   size 5 and only on Barocco and Pergamena; at every theme's own size it stays. Fine?

## Approval

The product owner approved v4 and every proposal still open in it, the ticket changes and the
new text of FR-O3 with «Ok a tutto» (2026-12-16). This covers the short label forms
(«Vitae», «Will», «Hum.», then the icon), Pergamena's dark boxes, keeping «/max» on compact
slots until the values do not fit, «/max» dropping on Barocco and Pergamena at portrait size 5,
and the corner-piece details (inside the frame, shield 3.2 × 2.6 cqw, band symbol 1.25 cqw,
no Elysium bottom diamond, no Vitae portrait drop).

**FR-O3** (`context/requirements.md`, protected) describes what is built, so the Developer
changes it in the PR that builds this, with exactly the approved text:

> Frame themes (18 ready, grouped as today's, clan, sect and atmosphere; 10 own), each with its
> name font and size, plate text, corner ornaments and band texture; the roll box, Documents and
> the music box in the table's theme; each character's own theme and colour, portraits shown when
> a webcam is off, reactions to tracker changes.
