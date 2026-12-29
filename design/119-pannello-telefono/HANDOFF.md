# Handoff spec: issue #119, the web panel on a phone, consistent on every page

> **Where the mockups are (#170).** The HTML pages and PNG screenshots this spec names are no
> longer in the repository: only this file is. They are all in the Git history, as the folder
> was at commit `a0a13c0`: [design/119-pannello-telefono at a0a13c0](https://github.com/Sdrogo/elder-bot/tree/a0a13c00eff67e28699bb3277ee5726c83a30b6f/design/119-pannello-telefono). GitHub shows a PNG
> as a picture and an HTML page as its source; download the page to open it in a browser. Where
> this spec says «in this folder», read «in that folder».

Design approved for review on 2026-12-15. The mockups are static HTML in this
folder, each with a `-375.png` and a `-1280.png` screenshot. They show the look and
the behaviour; the panel's real code (`panel/`) is what changes. Requirements are the
acceptance criteria AC1–AC22 of issue #119.

## Overview

Players and Storytellers use the panel mostly on a phone during a session. The
mockups keep today's dark look (`context/ui-context.md`) and change four things:

1. **Thumb first**: every touch target is at least 40 px below 760 px, − / + are
   44 px, nothing hides under the bottom nav, and the result of an action is always
   in view.
2. **One component set** for every page: `components.html` is the reference.
3. **The trackers use the stream's colours** (Health bone, Willpower blue, Vitae
   blood, Humanity green, from `overlay/static/overlay.css`), drawn as real pips, so
   the panel and the OBS scene read as one product. This is the one distinctive
   element; everything else stays quiet.
4. **Clear feedback**: pending controls, toasts above the nav, confirmations that
   say what will happen.

## Files

| Area | Files | What they show |
| --- | --- | --- |
| Components | `components.html` | Tokens, buttons, fields, tracker (rows and tiles), Hunger, tags, chips, segmented, toast, bottom sheet, confirm |
| Personaggi | `personaggi.html`, `personaggi-menu.html`, `personaggi-vuoto.html`, `personaggi-avvisi.html`, `personaggi-narratore.html` | Player view, ⋯ sheet and delete confirm, empty state, pending and toasts, Storyteller desktop and the 700 px header |
| Narratore | `narratore-telefono.html`, `narratore-desktop.html`, `narratore-tracciati.html`, `narratore-xp.html`, `narratore-menu.html`, `narratore-conferme.html`, `narratore-vuota.html` | Chronicle header, approvals, table as tiles, all trackers sheet, XP award, menus, confirmations, empty Chronicle |
| Sheet and roll | `scheda-peek.html`, `scheda-opzioni.html`, `scheda-risultato.html`, `scheda-try-again.html`, `scheda-desktop.html`, `tira.html` | Roll bar peek, options, result on top, Try again mode, desktop with docked bar and history, Tira |
| Creation | `crea-telefono.html`, `crea-passi.html`, `crea-salvataggio.html`, `crea-ultimo.html`, `crea-desktop.html` | Sticky step header, step list sheet, save states, last step, desktop with summary |
| Scena OBS | `scena-telefono.html`, `scena-stati.html`, `scena-cornici.html`, `scena-impostazioni.html`, `scena-indirizzi.html`, `scena-indirizzi-obs.html`, `scena-chiave.html`, `scena-desktop.html` | Tabs, In onda (with the Ex Libris block), screens on air, frames, settings, Stream Deck and OBS addresses, the key |
| Ex Libris | `exlibris-collega.html`, `exlibris-telefono.html`, `exlibris-avvisi.html`, `exlibris-desktop.html` | Link form, linked page, toasts, desktop |

Phone states are drawn as 375 px frames, so they look the same in both screenshots.
The full-page 375 shots of the responsive pages show the fixed bottom nav at the
900 px line: that is the screenshot tool, not the layout.

## Decisions taken with the product owner

Quoted from the conversation of 2026-12-15:

- Scope: «Obiettivo: uso dal telefono al tavolo, coerenza visiva. Perimetro: tutto il
  pannello. Aspetto: stesso stile, più curato. Un solo ticket.»
- The Narratore section only for Storytellers, «si»; one ticket in several PRs, «ok»;
  the four main trackers always on the card, «va bene».
- **Ex Libris moves inside Scena OBS** («Dentro Scena OBS»): the Storyteller's nav is
  Personaggi, Tira, Narratore, Scena OBS. In onda gets a «Documento Ex Libris» block
  with «Apri Ex Libris»; the Ex Libris page stays and shows a «Scena OBS» back link,
  with Scena OBS as the current nav item.
- **A layout is selected, then put on air** («Sceglie, poi «Metti in onda»»): a tap
  selects (2 px blood outline), the button under it changes OBS. Same for frame
  themes and Ex Libris Documents. The Stream Deck does not change.
- **The creation wizard hides the bottom nav and Esci on a phone** («Sì,
  nascondile»): an accepted exception to AC2. The × at top left saves and goes back
  to Personaggi.
- **Tira opens its history with a «Cronologia» button** with the count of new rolls,
  instead of the Tira / Cronologia tabs («Pulsante «Cronologia»»).

## Design tokens

Add to `:root` in `panel/panel.css` and document in `context/ui-context.md` (AC13).
Today's tokens stay as they are.

| Token | Value | Use |
| --- | --- | --- |
| `--blood-text` | `#ff8a9a` | Error text, danger labels, Hunger 1–2 (replaces the hard-coded pink) |
| `--field` | `#0d0b0f` | Inside of inputs, steppers, tracker buttons |
| `--raise` | `#2a2430` | Toasts, sheets, selected segment |
| `--ok` / `--ok-text` | `#3fae4a` / `#7fd18b` | Success edge and text |
| `--warn` / `--warn-soft` | `#f0b86e` / `#f0b86e1f` | Started-not-finished, "Solo Master", unsaved |
| `--live` | `#3fae4a` | The on-air dot and tag, everywhere (AC14) |
| `--health`, `--will`, `--vitae`, `--human` | `#e9dfcc`, `#9fb4e6`, `#c0262d`, `#3fae4a` | Tracker pips, same as the OBS scene |
| `--r-sm`, `--r-md`, `--r-lg`, `--r-pill` | 6, 8, 10, 999 px | The only radii (plus 50% for round) |
| `--s1` … `--s6` | 4, 8, 12, 16, 24, 32 px | Spacing |
| `--tap`, `--tap-step` | 40, 44 px | Minimum touch target, − / + |
| `--nav-h` | 64 px | Bottom nav height, for offsets |

Type: system-ui, 15/1.5 body; sizes 12 (tags), 13 (notes), 15, 17 (h2), 20 (h1);
numbers in `font-variant-numeric: tabular-nums`. Breakpoint for the phone layout:
**760 px** (the bottom nav now applies up to 760, which also fixes the 641–760 header).

## Components

| Component | Variants | Notes |
| --- | --- | --- |
| `.btn` | default, `.primary`, `.danger`, `.ghost`, `.small`, `.icon` | One primary per view. Pending: `aria-busy="true"`, the verb in progress, no second tap. `.btn.small` is 40 px tall on a phone. Replaces `button.small`, `.button.small` and the per-file copies (AC12). |
| `.field` | default, `.invalid` with `.error` | Label wraps the control; error tied with `aria-describedby`. 16 px text on a phone (no iOS zoom). One base for all inputs and selects. |
| `.tracker` in `.trackers.rows` | Personaggi card | Label with colour mark, value, − pips +. Pips are elements, `aria-hidden`; the group's label reads "Health 7 su 8, 1 baneful". Baneful and Violations are striped pips. |
| `.tracker` in `.trackers.tiles` | Narratore table | The same control, 2×2 on a phone, 4 across on desktop (AC4). |
| `.hunger` | `data-level` 0, `low` (1–2), `high` (3–5) | Read-only everywhere: it follows Vitae (D-05). |
| `.tag` | default, `.live`, `.todo` | On air is always `.live` (green dot). Selected is an outline, never green. |
| `.chip` | `aria-pressed` | Toggles and filters (Impairment, XP reasons, Tags). |
| `.seg` | `role=radiogroup`/`radio` or `tablist`/`tab` | Wraps; Scena OBS tabs are a 3×2 grid on a phone. |
| `.toast` | success, `.error` | Fixed above the bottom nav. Success hides after 4 s and is replaced, not queued; error stays with «Riprova». `role=status` / `role=alert`. |
| `.sheet` + `.scrim` | `.menu`, `.confirm` | Bottom sheet on a phone above the nav; popover by the button on desktop. Closes with «Chiudi», a tap outside or Esc. |
| `.stepper` | | Masquerade, countdown minutes, durations, XP amounts, wizard points. |

## States and interactions

| Element | State | Behaviour |
| --- | --- | --- |
| Tracker − / + | Pending | Pip and value change at once, the label says "salvo…", the button keeps focus with `aria-busy`; on error they go back and an error toast says the real value (AC8). Only that card updates: no full `loadPanel()` redraw. |
| Any change | Open form | XP, Chronicle settings, hand-over stay open and filled when something else updates (AC8). |
| Irreversible action | Confirm | Sheet with one sentence of consequence; the button names the object («Elimina Bruno», «Cedi a Dev Giocatore»); hand-over starts with nobody chosen (AC10). |
| Settings that save at once | Status | Inline «Salvo…» → «Salvato» (hides after 3 s) or «Non salvato. Riprova.» next to the card title. |
| Copy field | Copied | «Copia» → «Copiato» with a check, back after 2 s. |
| Roll bar (phone) | Peek | After the first pick: chips, recipe, a neutral hint in the browser's language, Opzioni, ⋯, Lancia. About 190 px, above the nav; the sheet stays scrollable and tappable (AC5, AC19). |
| Roll bar | Options | Opens upward; Difficulty first; Blood Surge shows the cost and the pool includes it; Lancia's second line says «spende 1 Vitae». |
| Roll bar | Result | At the top of the bar, in view, focus moves to it; Willpower primary only on a failure; Try again and Beast's Bargain secondary. |
| Wizard | Save | «Salvato» / «Salvo…» / «Non salvato» in the header; save on `pagehide` (fetch `keepalive` with CSRF and Origin, Invariant 4); the × waits for an in-flight save (AC11). |
| Keyboard | Focus | One `:focus-visible` ring (2 px `--text`, offset 2); tabs follow the WAI-ARIA pattern with arrow keys (AC16). |

## Responsive behaviour

| Width | Changes |
| --- | --- |
| > 760 px | Top nav in the header; Personaggi cards in 2 columns; Narratore table rows with 4 tiles; sheet with the roll bar docked in a right column and live history; wizard pills and sticky summary; Ex Libris list and sticky preview. |
| ≤ 760 px | Bottom nav (64 px + safe area); all targets ≥ 40 px, − / + 44 px; menus and confirmations as bottom sheets; roll bar as peek above the nav; wizard with a sticky step header and action bar, no panel nav; Scena OBS tabs 3×2. |

## Edge cases

- **Empty**: Personaggi without characters (guided creation is the one primary; «Crea
  un PG con i soli tracciati» says what it means); a Chronicle without players
  (`/elder invite` in a copy field); a non-Storyteller sees «Vuoi narrare tu? Crea una
  Cronaca» at the bottom of Personaggi.
- **Long text**: user names in the header shrink with an ellipsis; character and
  Document names wrap; addresses wrap as monospace blocks.
- **English**: check every screen in English too (AC2): the 3×2 tabs, the bottom
  nav labels, the two-line Lancia and the XP button are the likely places to wrap.
- **Slow or failed requests**: pending states and error toasts above; the wizard's
  unsaved strip with «Riprova ora».

## Accessibility

- Tracker groups and dice have real labels ("Health 7 su 8", "Hunger 1, teschio");
  pips and glyphs are `aria-hidden`.
- Hunger dice differ by shape too (round, blood border; a 1 is a skull), not only by
  colour.
- Dialogs are `role=dialog` / `alertdialog` with a label; focus starts on the safe
  button and returns to the opener.
- Each page sets `document.documentElement.lang` from the browser language
  (Ex Libris and Tira today don't).

## Open points for the Developer

1. Check what «Chiudi sessione» really clears (`POST …/end`, `Store.endSession`): the
   copy says prolonged tasks, Blood Surge and Impairment.
2. One verb for putting things on air, everywhere: **«Metti in onda»** (the mockups
   use only that; today's panel also says «Metti in scena» and «Mostra in onda»).
3. Approva / Rifiuta act at once with a toast; `.btn.small.ok` is a new page-level
   modifier on `--ok`: add it to the component set or use a plain button.
4. A Blood Surge spends Vitae before the roll: if Hunger rises with it, the pool line
   must say so («spende 1 Vitae, Hunger 2»).
5. After a Willpower reroll, show only the steps the roll still allows; a step used on
   Discord reads «Già fatto su Discord».
6. The live preview in In onda and Cornici is the real `/overlay/scena` iframe with the
   no-webcam key, updated with `postMessage`, never reloaded on a theme tap.
7. The webcam and portrait sheets opened from a Personaggi card hold today's
   `camBox` / `portraitBox` content; they are not drawn.
8. The Editor and Musica tabs are not drawn: they follow the same inline save status.
9. The mockups' generator scripts are not in the repository: edit the HTML directly
   if a mockup needs to change.
10. Timeouts (toast 4 s, Salvato 3 s, Copiato 2 s) are one shared constant each.
