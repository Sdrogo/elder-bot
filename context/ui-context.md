# UI Context

Three surfaces, each with its own look. Mockups and code use these values, not a style
of their own.

## 1. Discord

- Embeds with the result in the title (Critical Win, Bestial Failure, ...), the pool and
  margin in fields, the dice as application emojis above (`src/ui/diceEmojis.ts`,
  art in `assets/dice/art`, rebuilt with `scripts/build-dice.sh`).
- Dice: grey dot 1-5 (dark red for Hunger), green ankh 6-9 (red for Hunger), lit ankh
  10, red skull for a 1 on a Hunger die.
- Buttons for the follow-ups (Willpower, Beast's Bargain, Try again); replies only the
  user should see are ephemeral.

## 2. Web panel (`panel/`)

Dark only (`color-scheme: dark`). Every colour, radius and touch size is a variable in `:root` of
`panel/panel.css`; `wizard.css` and `roll.css` use the same variables. `tests/panelCss.test.ts`
checks this table against `:root` and fails on a colour written by hand outside `:root` (except
the list below), a radius off the scale or a breakpoint off the scale (issue #119, AC13).

| Token          | Value       | Use                                                           |
| -------------- | ----------- | ------------------------------------------------------------- |
| `--bg`         | `#121014`   | Page background                                               |
| `--card`       | `#1d191f`   | Cards, panes                                                  |
| `--line`       | `#3a3140`   | Borders, separators                                           |
| `--text`       | `#ece6ee`   | Body text, the focus ring                                     |
| `--quiet`      | `#a99fae`   | Notes, secondary text, Hunger 0                               |
| `--blood`      | `#b3122e`   | Accent, primary buttons, a selected outline, Hunger 3–5       |
| `--blood-soft` | `#b3122e33` | Accent backgrounds, a pressed chip                            |
| `--blood-text` | `#ff8a9a`   | Error text, danger labels, Hunger 1–2                         |
| `--discord`    | `#5865f2`   | The Discord login button only                                 |
| `--field`      | `#0d0b0f`   | Inside of inputs and steppers, the layout canvas              |
| `--raise`      | `#2a2430`   | Toasts, sheets, the selected segment, a plain die             |
| `--ok`         | `#3fae4a`   | Success edge, the roll frame in the layout editor             |
| `--ok-text`    | `#7fd18b`   | Success text, the on-air label                                |
| `--warn`       | `#f0b86e`   | Started not finished, unsaved, Impairment, pending approval   |
| `--warn-soft`  | `#f0b86e1f` | Warning backgrounds                                           |
| `--live`       | `#3fae4a`   | On air: the dot, the tag and the edge, on every page (AC14)   |
| `--health`     | `#e9dfcc`   | Health, as on the OBS scene                                   |
| `--will`       | `#9fb4e6`   | Willpower, as on the OBS scene                                |
| `--vitae`      | `#c0262d`   | Vitae, as on the OBS scene                                    |
| `--human`      | `#3fae4a`   | Humanity, as on the OBS scene                                 |
| `--gold`       | `#c9a45c`   | The Storyteller's frames, the camera guide (the scene's gold) |
| `--red`        | `#e0454b`   | A character's frames, the face guide, the Health icon         |
| `--music`      | `#6c93e0`   | The music frame                                               |
| `--die-hit`    | `#2f7d3a`   | A die of 6–9                                                  |
| `--die-crit`   | `#43c45a`   | A 10                                                          |
| `--blood-deep` | `#4a1019`   | A Hunger die, the Blood Surge chip                            |
| `--blood-pale` | `#f3b7c0`   | Text on `--blood-deep`                                        |
| `--ink`        | `#000`      | Behind pictures and video, as in OBS                          |
| `--on-accent`  | `#fff`      | Text on `--blood`, `--live` and the dice                      |
| `--shadow`     | `#000a`     | Drop shadows, dialog backdrops, the scrim                     |
| `--dim`        | `#0003`     | A shade over a coloured surface                               |
| `--r-sm`       | `6px`       | Fields, tags, small boxes                                     |
| `--r-md`       | `8px`       | Buttons, segments, toasts                                     |
| `--r-lg`       | `10px`      | Cards, panes, dialogs, sheets, the roll bar                   |
| `--r-pill`     | `999px`     | Chips, tags, the Hunger pill                                  |
| `--s1`         | `4px`       | Spacing                                                       |
| `--s2`         | `8px`       | Spacing                                                       |
| `--s3`         | `12px`      | Spacing                                                       |
| `--s4`         | `16px`      | Spacing, the page's padding                                   |
| `--s5`         | `24px`      | Spacing                                                       |
| `--s6`         | `32px`      | Spacing                                                       |
| `--tap`        | `40px`      | Smallest touch target up to 760 px (AC1)                      |
| `--tap-step`   | `44px`      | − and + up to 760 px                                          |
| `--nav-h`      | `64px`      | The bottom nav's height, for offsets above it                 |

A shade of a token is written `color-mix(in srgb, var(--token) N%, transparent)`, not a new
hex value.

### Colours written by hand on purpose

| Selector              | Why                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| `.look-preview`       | The checkerboard that shows a see-through Starting/Pause screen; it is not a panel colour.                   |
| `.look-preview.solid` | The preview of a Starting/Pause screen copies `overlay/static/overlay.css`, so it looks the same as on OBS.  |
| `.look-shade`         | Same copy of the scene's shade; its alpha comes from the Storyteller's `--scr-dim` setting.                  |
| `.look-box`           | Same copy of the scene's text shadow and outline; their alpha comes from `--scr-shadow` and `--scr-outline`. |

### Components

One set for every page (index, scheda, tira, crea, exlibris, login), in `panel.css`; the
reference look is `components.html`, among the mockups linked at the top of
`design/119-pannello-telefono/HANDOFF.md`.

- **Buttons**: a plain `<button>`, `.button` (a link or a summary that acts as one) and `.btn`
  are the same control. Variants: `.primary` (one per view), `.danger`, `.ghost`, `.small`,
  `.icon`, and `.ok` (a small Approve on `--ok`, handoff point 3). A pending button has
  `aria-busy="true"` and takes no second tap: `ui.js` swallows the click (`UI.holdBusy`), so the
  tap still lands on the button and the focus stays there; no `pointer-events: none`.
- **Fields**: every `input`, `select` and `textarea` shares one base (`--field` inside, `--r-sm`);
  `.field` wraps a label around one, `.field.invalid` marks an error.
- **Chips** (`.chip`, pressed with `aria-pressed`, or `.selected`/`.on` in older code), **segmented
  controls** (`.seg` with `role=radiogroup`/`tablist`), **tags** (`.tag`, `.tag.live` for on air,
  `.tag.todo`; `.badge` is the accent tag), the **toast** (`.toast`, `.toast.error`) and the
  **bottom sheet** (`.sheet` over a `.scrim`).
- One focus ring for every control: `:focus-visible`, 2 px `--text`, offset 2 px. No other rule
  sets `outline` on a control (a state uses the border: a die to pick is dashed, a picked one
  solid and lifted). A redraw puts the focus back where it was. Checkboxes and radios take
  `accent-color: var(--blood)`. Links are `--text`, underlined.
- **Hunger** is a pill with `data-level`: `0` neutral, `low` (1–2) in `--blood-text`, `high`
  (3–5) filled with `--blood` (AC15). It follows Vitae and is never edited by hand (D-05).
- **On air** is always green (`--live`, `.tag.live`); selected is a blood outline, never green
  (AC14).
- **Tracker** (`.tracker` with `.health`, `.will`, `.vitae`, `.human`): label with its colour mark,
  value, − pips +; the pips are `<i>` elements (`aria-hidden`), struck (`.bane`) for baneful damage
  and Violations, and the group reads "Health 7 su 8, 1 baneful". The same element is a row on the
  Personaggi card (`.trackers.rows`), a tile in the Storyteller's table (`.trackers.tiles`, 2×2
  on a phone, 4 across above 760 px) and a row of the sheet's «Tracciati» card (#141:
  `.sheet-trackers`, two across above 520 px, one a row below, − and + 44 px at every width,
  labelled «Bruno: Health −1», Hunger as the read-only pill beside the heading). On all three a
  character who follows a Path reads its name in place of «Humanity» («Path of Honor 6»): the
  label, the group's spoken words, the − and + buttons and the message after a step (#167; the
  name is the character's `rank` from the server, on the sheet the sheet's own Path). `.stepper` is the small − value + (Masquerade, Baneful, Violations). The
  tile itself (`trackerRow`, `stepButton`), its pips and labels come from `panel/ui.js`
  (`tests/panelUi.test.ts`); each page keeps its own steps on their way and draws only its card
  again (the sheet: `redrawTrackers` in `scheda.js`).
- **Resources on the sheet** (#152, `panel/sheetres.js`): under «Resources» each of the character's
  own Resources is a tracker row in gold (`.tracker.resource`, `--gold`): label, available/rating
  («1/2»), − pips +. Pips are the rating's dots (lost dots are gone), available ones filled, spent
  ones struck (`.bane`, as Baneful). − spends one (off with none available) and the toast says what
  is left with «Annulla» for its 4 seconds; + opens «Recupera Resources» on that Resource, and is
  off outside a Downtime, without an action left or with nothing spent. The Storyteller gets a small
  «Perdi…» under each row: a dialog with the warning, «Perdi un pallino disponibile» / «… speso»
  (or «Perdi il pallino» when only one kind is there) one under the other and «Annulla» last. While
  a Downtime is open, a gold-outlined `.downtime-left` box sits above the rows with «Downtime: 2
  azioni rimaste su 2» and «Recupera Resources…». The recover dialog lists the spent Resources with
  a 0–2 stepper each; «Recupera (1 azione)» is on only for a pick the rule allows
  (`recoverProblem`). The coterie haven stays a read-only row (shared, not spent here).
- **Resources perse** (#164, `lostResources` in `panel/sheetres.js`): a Resource with every dot
  lost has no «0/0» row. Under the rows, a `.res-lost` list (a thin top border) titled «Resources
  perse» / «Lost Resources» (13 px, quiet) has one `.res-lost-line` each: the Resource's name (gold,
  wraps anywhere) and the same `.res-acquire` line as below. When a dot comes back the Resource
  returns to the rows as «1/1».
- **A lost dot back** (#158, `panel/sheetres.js`): under a Resource with a dot lost for good, a
  `.res-acquire` line (13 px, wraps on a phone): «1 pallino perso: torna con Acquire Resources.»
  plus the state, and its buttons on the right (`.res-acquire-actions`). The owner gets «Chiedi al
  Narratore» (off outside a Downtime or with no action left for one more request, «Serve un
  Downtime aperto, con un’azione rimasta.»), then «Chiesto al Narratore: in attesa» with «Ritira»;
  a request that lapsed with the Downtime reads «Richiesta scaduta: il Downtime è finito.», a
  refused one «Il Narratore ha rifiutato la richiesta.». The Storyteller gets «Restituisci (1
  azione)», or «Il giocatore chiede un pallino (1 azione)» with «Approva» / «Rifiuta». The toast
  says what happened («Wealth torna a 2»).
- **One more dot, or a new Resource** (#176, `panel/sheetres.js`): in the gold `.downtime-left` box,
  beside «Recupera Resources…» (`.downtime-actions`, wraps on a phone), «Acquire Resources…» opens
  the sheet's small dialog (as «Recupera Resources»): the rule in a `.note`, a «Resource» select
  («Haven: Squat: da 2 a 3», then «Nuova Resource…»), and for a new one «Tipo» (the 13 types, with
  the type's one-line summary under it) and «Nome»; the footer says «Una Resource arriva al massimo
  a 5 pallini.» and has «Chiedi al Narratore» (the Storyteller: «Aggiungi (1 azione)»). A request
  shows under its row with the same `.res-acquire` line as a lost dot (the Storyteller's direct
  button reads «+1 pallino (1 azione)»); one for a Resource not on the sheet yet waits in a
  `.res-lost` list titled «Resources richieste». The toast says «Haven: Squat sale a 3»; the XP
  history lists the dot as «Acquire Resources: Haven: Squat» at 0 XP.
- **Downtime in Narratore** (#152): «Downtime» among the Chronicle's actions opens a form in the
  header (`.downtime-form`: a 1–10 stepper starting at 2, «Inizia (2 azioni)», «Annulla»); while it
  is open the tags show a gold `.tag.downtime` «Downtime · 2 azioni» and the button is «Chiudi
  Downtime», confirmed by a sheet that says unused actions are lost.
- **«Da approvare»** (#138, `narratore-telefono.html`; since #158 also «Acquire Resources: Wealth da
  1 a 2, 1 azione di Downtime», from «Acquire Resources, da Dev Giocatore»): under the Chronicle's header in Narratore,
  beside it above 760 px (`.chron-top`, 5fr / 6fr), and only when something waits: a `.card.todo-card`
  with the title and its count as `.tag.todo`, then a `.todo-list` with one row per item: «**Bruno**:
  what is asked» (the sheet's words; XP «Humanity da 6 a 7, per 20 XP», or the Path's name when the sheet
  follows one, «Path of Honor da 6 a 7», #162), a quiet line («Scelta della
  scheda» or «Spesa di XP», «da» the player), and Approva, Rifiuta (`.small`) and «Apri la scheda»
  (`.button.small.ghost`, on the right). The pressed button says «salvo…» and is `aria-busy`, the
  other is off; success redraws the panel (count and badge go down) with a toast; an item answered
  elsewhere says «Già risposto altrove» and the list refreshes; any other error keeps the row with
  an error toast and «Riprova».
- **A change on a card** draws only that card from the server's answer (`redrawCharacter` in
  `personaggi.js`), never the whole panel: the pressed control is `aria-busy` with "salvo…", keeps the
  focus, and an error rolls it back with an error toast and «Riprova». Open forms in a Chronicle's
  header (XP, settings) are kept and put back when it is drawn again.
- **Menus and confirmations** are sheets (`openSheet`, `menuSheet`, `confirmSheet`): a bottom
  sheet above the nav up to 760 px, a popover by its button (`.sheet.pop`) above. A confirmation
  says the consequence in one `.note.warn` sentence, starts on «Annulla», and its button names the
  object («Elimina Bruno», «Cedi a Dev Giocatore»); a hand-over starts with nobody chosen.
- The **toast** (`panel/toast.js`, `toast()` in `shared.js` and `exlibris.js`) is the feedback of
  Personaggi, Narratore, Scena OBS and Ex Libris: a success hides
  after 4 s and is replaced by the next, an error stays with «Riprova». Up to 760 px it sits above
  the nav, and at the top of the screen while a bottom sheet is open; opening a new sheet closes an
  error left from an earlier action. The home and Ex Libris have no `#notice` any more; the
  sheet, Tira and the wizard keep theirs.
- The **home's loader** (issue #125): from the first paint until `/api/me` answers, the open view
  (Personaggi, Narratore or Scena OBS) is replaced by `.page-loader`, a 32 px ring (`--line` with a
  `--blood` arc, `.spinner`) above «Carico…», centred, with `role=status` and `aria-busy` on
  `main`; no empty state shows before the data. With `prefers-reduced-motion` the ring is hidden
  and only the word stays. A failure shows `.page-failed`: «Il pannello non si è caricato.» and
  what happened (the bot does not answer, or its error status) in `.error`, and «Riprova» (the
  view's one primary), which asks again without reloading; after it the focus goes to the view's
  title.
- **A first load that failed** (#161, `ELDER_UI.firstFetch` / `loadFailure` in `panel/ui.js`), the
  same on the home, the Scheda, Tira and Crea: the request failed, nothing came in 15 s or a 5xx →
  «Il bot non risponde. Riprova tra poco.»; another 4xx → «Il bot ha risposto con un errore
  (429).» (401 goes to the login; the Scheda's 404 keeps «Scheda non trovata, o non puoi
  vederla.»); anything else, the page's own errors included → «Errore nella pagina. Riprova; se
  succede ancora, avvisa chi gestisce il bot.», and the error goes to the console. The Scheda,
  Tira and Crea show it in their `#notice` box (`.notice.load-failed`, a flex row that wraps) with
  a `.small` «Riprova» that reloads the page.
- `details.more` is the ⋯ menu of the other pages (scheda, wizard, Ex Libris); the wizard's folded
  explanations are `details.explain`.
- The **roll bar** (`panel/roll.js`, `roll.css`) on the sheet and on Tira: up to 760 px a peek
  (`.roll-bar.peek`) fixed above the bottom nav, about 190 px after the first pick, with the result
  on top (it takes the focus), the Try again band (`.roll-retry`, `--warn`), the picked traits as
  chips, the pool line with the Hunger pill, a neutral help line (`.roll-hint`, never red: AC19),
  then Opzioni (opens upward, Difficulty first; only that part scrolls; a tap outside the bar or
  Esc closes it) and Lancia (a second
  line says «spende N Vitae» with a Blood Surge), then one row of three equal buttons, each an icon
  over its name, for the other tests: Contrapposto, Frenzy, Prolonged Task (`.roll-others`,
  `.roll-other-button`, 48 px, `aria-expanded` on the one whose form is open, a second tap closes
  it; #153, no «⋯» any more). The row is the same at every width: the right column is as narrow
  as a phone. «Salva questo tiro», «Svuota il tiro» and, on the sheet, «Cronologia» are small
  buttons at the end of Opzioni (`.roll-tools`). The page keeps `--roll-peek` of room at the
  bottom. Above 760 px the bar is a card in a right column (`main.with-rail` + `.sheet-rail`) with
  the live history. One primary per view: the Willpower reroll on a failure, Lancia otherwise. The
  hint and the steps come from `rollHint()` / `rollSteps()` in `panel/ui.js`.
- **Roll summaries on the sheet and on Tira** (#154): the result under the bar, the other tests'
  results and every history entry are the plain OBS roll box, never a panel look of their own.
  `obsBox()` in `panel/rolldom.js` builds frame.js's `renderRoll` markup (`.roll`, `.rhead`,
  `.sides`, `.side`, `.dice`, `.succ`, `.outcome`, the result class `win`/`crit`/`fail`/`beast`
  and icons.js's dice) in a shadow root with `overlay/static/overlay.css` at the version
  `frame.html` loads; frames.js is not loaded, so no frame theme, ornaments or textures. `roll.css`
  draws it at 1cqw = 16 px (`::part(scale)`, a 1600 px container) in the overlay's narrow slot
  (head, dice, result one under the other), as wide as its place (`--obs-w`), clipped: it never
  scrolls sideways. Fonts: the overlay's fallbacks (Georgia, Arial Narrow), since the panel loads
  Google Fonts only in Scena OBS. Around it, in the panel's look: the × beside the box, the margin
  under it, the Willpower dice to pick (the panel's dice, only while picking), notes, where the
  roll went and the steps; in the history, the time, the Chronicle and «Su Discord ↗» above it.
- The **creation wizard** (`crea.html`, `wizard.js`, `wizard.css`; `crea-*.html`): up to 760 px the
  panel's top bar, nav and Esci are hidden (the product owner's decision, an exception to AC2) and a
  sticky header holds ×, «Passo N di 12» with the step, the save state, «Passi» with the count of
  things to fix (a bottom sheet with each step's state and a «Vai» button per thing to fix), 12
  segments and the step's points (`wizardTally()` in `ui.js`); the action bar (Indietro, Avanti on
  the right) is sticky at the bottom. Above 760 px: a title with the save state, the 12 steps as
  pills (arrow keys, one Tab stop) and a sticky summary column (points, trackers, things to fix).
  A step is done, started (warm half mark) or to do (`wizardStepState()`). The save state is a dot
  and a word: «Salvato», «Salvo…» (a turning ring), «Non salvato» with the `--warn` strip and
  «Riprova ora»; every save goes with `keepalive`, again on `pagehide`, and the × waits for it. On
  the last step Avanti becomes the one primary, «Crea il personaggio», off with the reason and
  «Vedi cosa manca» while something is left, the consequence in one line when ready. − / + are the
  `.stepper`; a Resource of a lifepath is a column on a phone (name, detail, − +). The control
  «Vai» reaches gets a `--warn` edge (`.flash`) for a moment; it is the control that adds what is
  missing (a card, a chip, a +, «Aggiungi», an empty box: `UI.issueAim` and the step's
  `data-part`), never a − or the «Nascondi» switch; points over the limit land on the −. The last step (crea-ultimo) asks Nome, then
  Concetto and Ambizione as wide as the name, then the packet's Età apparente, Età reale and
  Decennio nostalgico side by side above 760 px (one column below) with a hint line each, and the
  «Dettagli» note across (#140); all optional, after one quiet line saying so. On the sheet the
  filled-in ones stand under the name and the Chronicle as a `dl.about` (label in `--quiet`, the
  note keeps its line breaks); empty ones are not drawn. Short descriptions follow the browser
  language (`en` beside `it` in `src/game/alpha2`); the long «Dettagli» are Italian only and say so
  in English.
- **Scena OBS** (`scena-*.html`): six tabs in the order In onda, Editor, Cornici, Musica,
  Impostazioni (it was «Scena»), Indirizzi; a `.seg.scene-tabs` tablist with arrow keys, Home and
  End (`UI.tabMove`), one row above 760 px and a 3 × 2 grid up to 760 px (AC6). Each tab is a main
  column and, above 760 px, a side column of `.scene-card`s (title, a `.tag.live` or the save
  status beside it). In onda and Cornici start with the **live preview**: the real
  `/overlay/scena` in an iframe with the no-webcam key (`elr_`, never `elv_`), made once while the
  view is open and never moved, so it never reloads; Cornici posts the theme being changed to it
  (`elder-frame-look`), In onda posts none (the look on air). A tap on a layout card (`.lay`) or a
  theme (`.frames-card`) only **chooses** it: a 2 px `--blood` outline and `aria-pressed`; «Metti
  in onda» (the view's one primary) under it changes OBS, and the one on air has `.tag.live`. The
  Stream Deck changes the scene at once, as before. **Cornici** (#126): the themes sit in
  groups that open and close (`details.tgroup`: Attuali, Clan, Sette, Atmosfere, Tuoi temi), with
  chips on top that open a group and scroll to it; a closed group shows its count, colour swatches
  and names on one line. Above 760 px every group starts open; on a phone the group on air and the
  chosen one. Cards are 2 columns up to 760 px and 3 above, each with the real frame small
  (`ELDER.frames.thumbnail`: a 640 px Grid slot drawn in a shadow root with `overlay.css`, then
  scaled, so no value is clipped); the chosen card's actions span the row under it. The editor's
  groups (Forma, Nome, Ornamenti e trama, Simbolo e ritratto, Colore, Movimento e reazioni) are
  `details` with a hint line; fonts, ornaments and textures are tiles in a `role=radiogroup`
  (ornament and texture tiles draw the real top-left corner, `ELDER.frames.cornerTile`); sizes are
  a `.seg` of five; numbers are `.stepper`s with 40 px buttons. Choices inside a card are a `.seg` with
  `role=radiogroup` (one Tab stop, arrows choose). A setting that saves at once shows `.save-status`
  beside its card's title: «Salvo…», «Salvato» with a tick for `UI.SAVED_MS`, «Non salvato.
  Riprova.» in `--blood-text`, and the control goes back to the value before. Numbers are a
  `.stepper` (`UI.stepValue`: countdown minutes by 5, durations by 0.1 s). Indirizzi holds the
  Stream Deck key (none / just made, shown once and copied / active, with «Nuova chiave» and
  «Revoca…»), the Stream Deck's addresses in groups that open one at a time, then the OBS
  addresses with their warning and «Cambia tutti gli indirizzi…» (AC18). A **copy field**
  (`copyField`) is the value as a wrapping monospace block beside «Copia», which says «Copiato»
  with a tick for `UI.COPIED_MS`. Up to 760 px colour pickers and sliders are `--tap` tall too.
- **Ex Libris** (`exlibris-*.html`) is part of Scena OBS: the nav shows Scena OBS as current, a
  «‹ Scena OBS» link goes back, and In onda has a «Documento Ex Libris» card. On a phone the card
  has «Togli dall'onda» and «Apri Ex Libris». From 761 px (#168, variant B) it is the whole browser,
  first in the side column: what is on air as a green-edged strip (`--live`) with «Togli
  dall'onda»; Stanza and search on one row (Cronaca and Stanza side by side, search under them,
  with more than one Chronicle; the labels are read, not shown); the Tag chips; «24 di 37
  Documenti»; the list, which scrolls inside the card (`max(340px, 100dvh − 430px)`, «Carica altri»
  last in it), with the chosen row open in place (picture 104 px, the warning of a non-public
  Document, two lines of description, «Metti in onda», «↑ ↓ scegli · Invio mette in onda · Esc
  svuota»); a foot «Collegato come …» and «Account e chiave: pagina Ex Libris ›». Not linked: a
  line and «Collega l'account ›»; a refused key: a warning and «Incolla una nuova chiave ›» (both
  links to the Ex Libris page, the only place that links and unlinks). Loading: five grey rows;
  an empty Room, an empty search (with «Svuota la ricerca»), no Rooms, and Ex Libris not answering
  after 15 s (a red box with «Riprova») each say so in the list's place, on both pages. Schermate
  and Transizione stay under the card. Only Storytellers see it (the page says so to anyone else, as the server
  does). The link form is a `.field` with its help and an error under it, «Verifico…» while Ex
  Libris answers. Linked: the account line, «In onda» with «Togli dall'onda», then the Documents
  (Cronaca and Stanza, search, Tag `.chip`s that scroll sideways and fade, the list). A tap on a
  Document chooses it (blood outline) and shows its preview with «Metti in onda»: inside its row up
  to 760 px, in a sticky column on the right above. One not visible to all players asks first in a
  `<dialog>` that looks like a sheet. The page sets `document.documentElement.lang` (AC21).
- **Dice**: square for a normal die, round with a 2 px `--blood` edge for Hunger, a filled skull
  for a Hunger 1; a success is `--ok` on both, so shape tells them apart, not only colour; each die
  has a label («Hunger 1, teschio»).
- **Trait tiles** (`.trait-tile` in `.tiles`): name, dots and number; a button with `aria-pressed`
  (blood outline and a tick) for the owner, a plain box for readers. Attributes and Skills on the
  sheet and every trait in the Tira picker; Disciplines, powers and lifepaths keep their rows with
  the explanation and a small die. The Tira picker's tabs are a `.seg` tablist with arrow keys.

### Layout

- Type: `15px/1.5 system-ui, sans-serif`; headings 20 px (`h1`) and 17 px (`h2`);
  monospace for addresses and keys.
- Radius: only the `--r-*` tokens, `50%` for round things, `0` for none.
- Layout: `main` up to 1100 px. Breakpoints: `max-width` 520 px (narrow phone), **760 px**
  (the phone layout: bottom nav, touch targets), 900 px (one column for the wizard),
  1279 px / `min-width` 1280 px. The sheet's and Tira's right column starts above 760 px. Check every new screen at 375, 700 and
  1280 px.
- Up to 760 px the navigation is a bar at the bottom, `--nav-h` tall plus the safe area; the
  page keeps that much padding at the bottom, and anything stuck to the bottom (roll bar, save
  bar) sits above it. Above 760 px it is in the top bar.
- Up to 760 px every button, chip, segment, summary and field is at least `--tap` tall and − / +
  are `--tap-step` square (AC1); inputs use 16 px text so iOS does not zoom.
- `.note` for quiet explanations, `.note.warn` (red left rule) for an address or action
  to handle with care. Copy fields with a copy button for every address and key.
- `wizard.css` and `roll.css` style the creation wizard and the roll bar on top of
  `panel.css`.
- Languages: Italian and English (`TEXT` in `panel/text.js`), chosen by the browser.

## 3. OBS scene (`overlay/static/overlay.css`)

The stream look, gothic and legible on video. Variables:

| Token                      | Value                            | Use                         |
| -------------------------- | -------------------------------- | --------------------------- |
| `--fg`                     | `#ece6dc`                        | Text on the plates          |
| `--muted`                  | `#b3abbb`                        | Secondary text              |
| `--plate`                  | `#120f15`                        | Name plates                 |
| `--blood` / `--blood-dark` | `#c0262d` / `#5e1216`            | Vitae, Hunger, accents      |
| `--health`                 | `#e9dfcc`                        | Health                      |
| `--will`                   | `#9fb4e6`                        | Willpower                   |
| `--human`                  | `#3fae4a`                        | Humanity                    |
| `--gold`                   | `#c9a45c`                        | The Storyteller, highlights |
| `--band`                   | `rgba(16, 12, 18, 0.88)`         | The band around a webcam    |
| `--display`                | IM Fell English SC, Cormorant SC | Names, screens              |
| `--cond`                   | Barlow Condensed                 | Numbers, labels             |

- Sizes in `cqw` of the scene, so 1080p and 1440p look the same.
- Frame themes (`src/state/frames.ts`, `overlay/static/frames.js`): 18 ready ones (#126) in
  four groups, today's six (Attuali), four clan style families (Clan: any clan may use them),
  three sects (Sette) and five moods (Atmosfere), plus the Storyteller's own; each changes band,
  lines, ornaments, texture, webcam shape, name font and size, plate text and animated accent. A
  new theme option is a new field with a default that draws what was there before, so saved
  themes keep working.
- **Frame rules** (#126, `design/126-cornici/HANDOFF.md`; the measures in
  `overlay/static/framekit.js`):
  - **G = 0.5 cqw** from the frame's innermost line (the leather seam where it is innermost; the
    webcam line's centre without a band). The corner pieces (portrait, medallion, a shield beside
    a left name), the whole drawing with its rings, are G from the line on both sides of their
    corner; a big round, cut or notched corner pushes them in by the same amount on both sides.
    What follows a corner piece (the plate, the rail's first cell) starts G after it.
  - What sits in a band is centred there, at least G/2 from both lines: the plate symbol and the
    drop 1.25 cqw tall on every theme, the shield 3.2 × 2.6 cqw hanging G under the line.
  - **Ornaments on all four corners**, the same drawing mirrored, on a layer under the corner
    pieces (which cover them where they meet); without a band on the frame box's outer corners.
    No text runs over an ornament: the plate and the rail start past it.
  - **Textures** fill the band (not drawn without one, at 60% on glass), follow the accent and
    stay out of the text boxes; a textured band gives its texts a soft dark shadow.
  - **Tracker labels** share one size per rail, the largest up to 0.72 cqw at which all show
    whole; never under 0.5 cqw (9.6 px at 1080p): below it the short forms «Vitae», «Will» and
    «Hum.», then the icon alone. Never a clipped label. «/max» goes only when the four values do
    not fit. The values keep their size wherever the icons alone fit; on a rail too narrow even
    for those, the values («/max» gone), the Hunger number and the icons shrink together to the
    largest size that fits, down to 65% (values 1.3 cqw × the compact rail's 0.8: 20 px at
    1080p), the product owner's decision on PR #130. Every cell's contents count, not only where
    the last cell ends: the aggravated damage «✕N» always shows whole, «/max» goes first, then
    the values (and «✕N» with them) shrink; Palco with 5 players and two-digit values needs it
    on some themes (to 74% at least), and with 6 players. The fit is measured in fractional px
    against the rail's inner box, so the last value never runs into its padding, and at rest
    (not mid-pop when a value changes).
    A rail that does not fit even at 65% is marked `data-form="fail"` (Barocco with 6 players).
  - **Names**: one of the seven OBS fonts, five sizes; long names first lose the clan (or the
    player's name), then shrink to 70% («Rimpicciolisci», the new themes' default), go on two
    lines («Va a capo») or end with an ellipsis («Taglia», today's six). «Nome e giocatore» shows
    the player's Discord name, the Storyteller's own on their frame, nothing when not known.
    On Vetrata (name and clan either side of the shield) a name too wide for its half first
    borrows the room the clan leaves in the other half (#134), so the shield moves off centre;
    Camarilla and the Reliquary keep two equal halves.
  - Pergamena is the only light band: ink text, the trackers on their own dark box.
  - **Boxes** (the roll box, the Ex Libris card, the music box; `dressBox`): the table's theme,
    never the name font. The texture is full in a 0.45 cqw strip inside the edge (no text there)
    and at 25% under the content; not drawn with no band. The look's ornament on the four
    corners at a unit of half the frame's, at most 20% of the box's height and 0.5 cqw, not drawn
    under 0.28 cqw; Elysium's curls and the Reliquary's studs stay their own. Words and bars
    start past the ornaments: the roll's tone bar and the music strip's bar end past them, the
    Document's text is 1.0 cqw from the top and bottom, its picture stops at the strip, the
    «Pubblico» badge moves left; a dressed music strip keeps 3.1 cqw of height. Before a
    Document drops its subtitle, its name shrinks to 70% at most (#134). The music strip with a
    cover draws no ornament on its left corners (the cover is that corner; #134).
  - **Music box at a bottom corner** (not in a saved layout): while the roll box in its default
    place shows a roll or a Document, it stays in its corner and narrows so it ends 0.6 cqw before
    the roll box (`musicRoom`, 480 px at 1080p; long titles end in «…» sooner), and widens again
    when they go (#134, product owner's answer (b)). Pergamena's box
    stays dark (old vellum) with the paper's tones. A tall box of the last rolls has one strip
    and one set of ornaments around them all.
  - **A roll's result** colours its whole box (product owner, PR #133): a glow inside the edge
    and a tint that grows towards the result, under the words, on every theme and on the plain
    box; the result word has a dark shadow. Success green, Critical gold, Bestial bright blood,
    Failure a dull red (`--fail`).
- Clan colours come from `CLANS` in `overlay/static/common.js`; clan and sect symbols
  from `symbols/` (not in git).
- Motion: only `transform` and `opacity` animate; webcams never resize every frame
  (moving an iframe reloads the video). A change draws again only the frames it concerns
  (#135): the others keep running their accent, Hunger beat and lights without a restart.

## Mockups

Self-contained HTML (inline CSS, no CDN but Google Fonts for the OBS fonts), one file per screen
or state, with these tokens. The pages and their screenshots are published as a private artifact
and never committed (#170, `.gitignore` refuses them); the repository keeps only
`design/<issue>-<slug>/HANDOFF.md`, with the artifact's link at the top. The mockups of #119 and
#126 are in the Git history, linked at the top of their `HANDOFF.md`. For a panel
screen, also check it on the real panel with `npm run dev:panel`.
