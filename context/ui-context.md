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

Dark only (`color-scheme: dark`). Variables in `panel/panel.css`:

| Token          | Value       | Use                               |
| -------------- | ----------- | --------------------------------- |
| `--bg`         | `#121014`   | Page background                   |
| `--card`       | `#1d191f`   | Cards, panes                      |
| `--line`       | `#3a3140`   | Borders, separators               |
| `--text`       | `#ece6ee`   | Body text                         |
| `--quiet`      | `#a99fae`   | Notes, secondary text             |
| `--blood`      | `#b3122e`   | Accent, primary buttons, warnings |
| `--blood-soft` | `#b3122e33` | Accent backgrounds                |
| `--discord`    | `#5865f2`   | The Discord login button only     |

- Type: `15px/1.5 system-ui, sans-serif`; headings 20 px (`h1`) and 17 px (`h2`);
  monospace for addresses and keys.
- Radius: 6, 8 or 10 px for controls and cards, 999 px for pills, 50% for round
  avatars. A new value needs a reason.
- Layout: `main` up to 1100 px; breakpoints at 640 px and 760 px (phone). Check every
  new screen at 375 px.
- `.note` for quiet explanations, `.note.warn` (red left rule) for an address or action
  to handle with care. Copy fields with a copy button for every address and key.
- `wizard.css` and `roll.css` style the creation wizard and the roll bar on top of
  `panel.css`.
- Languages: Italian and English (`TEXT` in `panel/app.js`), chosen by the browser.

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
- Frame themes (`src/state/frames.ts`, `overlay/static/frames.js`): six ready ones plus
  the Storyteller's own; each changes band, lines, ornaments, webcam shape and
  animated accent. A new theme option is a new field with a default, so saved themes
  keep working.
- Clan colours come from `CLANS` in `overlay/static/common.js`; clan and sect symbols
  from `symbols/` (not in git).
- Motion: only `transform` and `opacity` animate; webcams never resize every frame
  (moving an iframe reloads the video).

## Mockups

Self-contained HTML (inline CSS, no CDN but Google Fonts for the OBS fonts) in
`design/<issue>-<slug>/`, one file per screen or state, with these tokens. For a panel
screen, also check it on the real panel with `npm run dev:panel`.
