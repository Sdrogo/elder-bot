# i18n glossary

Fixed words for the app's own terms, one column per language, so every string in a
language uses the same one. Taken from `src/i18n/*.ts` on 2026-12-15; the catalogs are
the source of truth, so when they disagree fix this table.

**Adding a string** that uses one of these terms: use the word as written here. A term
that is missing and will recur gets a row in the same change.

## Never translated

The playtest's game terms stay in English in every language (D-04): Hunger, Willpower,
Health, Vitae, Humanity, Painful Failure, Bestial Failure, Critical Win,
Beast's Bargain, Taking Half, Try again, Masquerade Tracker, Blood Surge,
Impairment, Discipline and power names, clan and sect names, Attribute and Skill
names. Also: the brand names (Discord, OBS, VDO.Ninja, Spotify, Ex Libris, Stream
Deck) and user content.

## Bot terms (all five languages)

| Term                            | Italiano         | English         | Español   | Français   | Deutsch        |
| ------------------------------- | ---------------- | --------------- | --------- | ---------- | -------------- |
| Storyteller                     | Narratore        | Storyteller     | Narrador  | Conteur    | Erzähler       |
| Chronicle                       | Cronaca          | Chronicle       | Crónica   | Chronique  | Chronik        |
| Character                       | personaggio (PG) | character       | personaje | personnage | Charakter      |
| Character sheet                 | scheda           | character sheet | ficha     | fiche      | Charakterbogen |
| NPC                             | PNG              | NPC             | PNJ       | PNJ        | NSC            |
| Table (a Discord channel, D-03) | tavolo           | table           | mesa      | table      | Tisch          |
| Panel (the web panel)           | pannello         | panel           | panel     | panneau    | Panel          |
| Scene                           | scena            | scene           | escena    | scène      | Szene          |

## Panel and OBS terms (Italian and English only)

The panel speaks only Italian and English (FR-L2).

| Term                                                        | Italiano            | English             |
| ----------------------------------------------------------- | ------------------- | ------------------- |
| On air (a Chronicle)                                        | in onda             | on air              |
| Frame (around a webcam)                                     | cornice             | frame               |
| Roll box                                                    | riquadro dei tiri   | roll box            |
| End session                                                 | Chiudi sessione     | End session         |
| OBS scene                                                   | Scena OBS           | OBS scene           |
| Put on air (a layout, a frame theme, a screen, a Document)  | Metti in onda       | Put on air          |
| Take off air                                                | Togli dall’onda     | Take off air        |
| Choose (select, not yet on air)                             | scegli              | choose              |
| Room (Ex Libris)                                            | Stanza              | Room                |
| Document (Ex Libris)                                        | Documento           | Document            |
| Tag (Ex Libris)                                             | etichetta           | Tag                 |
| Link / Unlink (the Ex Libris account)                       | Collega / Scollega  | Link / Unlink       |
| Key (Ex Libris, `exl_`)                                     | chiave              | key                 |
| Settings (Scena OBS tab, was «Scena»)                       | Impostazioni        | Settings            |
| Addresses (Scena OBS tab)                                   | Indirizzi           | Addresses           |
| Concept (the character's, #140)                             | Concetto            | Concept             |
| Ambition (the character's, #140)                            | Ambizione           | Ambition            |
| Apparent Age (Player Packet p. 56)                          | Età apparente       | Apparent age        |
| Actual Age (Player Packet p. 56)                            | Età reale           | Actual age          |
| Nostalgic Decade (Player Packet p. 56)                      | Decennio nostalgico | Nostalgic decade    |
| Details (the character's free note, p. 56)                  | Dettagli            | Details             |
| To approve (Narratore's card and the badge, #138)           | Da approvare        | To approve          |
| Approve / Refuse (an item waiting for the Storyteller)      | Approva / Rifiuta   | Approve / Refuse    |
| Sheet choice (Brood Child, Path, custom Lifepath)           | Scelta della scheda | Sheet choice        |
| XP spend (Humanity, out of clan)                            | Spesa di XP         | XP spend            |
| Contest (a roll against a player or NPC, #153)              | Contrapposto        | Contest             |
| Prolonged Task (a roll over several tests, #153)            | Prolonged Task      | Prolonged Task      |
| Resources, and each Resource's name (Haven, Wealth…, #152)  | Resources           | Resources           |
| Downtime (between stories, Player Packet p. 113)            | Downtime            | Downtime            |
| Downtime action                                             | azione di Downtime  | downtime action     |
| Spend / spent (a Resource dot)                              | spendi / speso      | spend / spent       |
| Recover Resources (the downtime action)                     | Recupera Resources  | Recover Resources   |
| Lose (a Resource dot for good)                              | Perdi               | Lose                |
| Acquire Resources (the downtime action: a dot back or more) | Acquire Resources   | Acquire Resources   |
| Resources asked for (not on the sheet yet, #176)            | Resources richieste | Resources asked for |
| Lost Resources (every dot lost, the sheet's list, #164)     | Resources perse     | Lost Resources      |
| Ask the Storyteller (a request that waits, #158)            | Chiedi al Narratore | Ask the Storyteller |
| Withdraw (a request still waiting)                          | Ritira              | Withdraw            |
| Expired (a request when its Downtime ends, #158)            | scaduta             | expired             |
| Dot (of a trait or Resource)                                | pallino             | dot                 |
| Sire's dot (the free Discipline dot, #163)                  | pallino del Sire    | Sire's dot          |

«Dettagli» names two things: the character's free note (#140) and, on a fold, the long Italian
explanation of a trait. They never stand side by side: the note is under the name, the folds in
the sheet's cards.

«Metti in onda» is the one verb for putting anything on the OBS scene (issue #119): never «Metti
in scena» or «Mostra in onda».

A term that moves into the bot's messages gets its Spanish, French and German words in
the first table, taken from the catalogs once they exist.
