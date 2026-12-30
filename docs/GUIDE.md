# ElderBot user guide

ElderBot rolls dice for **Vampire: The Masquerade 6th Edition** using the playtest rules (Alpha 2.0). It does the math, shows every die and offers the follow-ups the rules allow: Willpower, Beast's Bargain, Try again. You type how many dice you roll. If your character is saved in the bot, the bot also knows your Vitae, so it works out your Hunger dice, takes Willpower when you reroll and caps frenzy dice at your Humanity.

Discord keeps only the commands you need at the table: managing characters, Chronicles and sessions happens on the **web panel** (`/elder panel` gives you the link).

Every command lives under `/elder`. Discord shows each option as a field: type `/elder roll`, fill in `dice`, press Tab to move to the next option.

## Contents

- [Tables and the Storyteller](#tables-and-the-storyteller)
- [Characters and Chronicles](#characters-and-chronicles)
- [How a roll works](#how-a-roll-works)
- [Reading a roll](#reading-a-roll)
- [After the roll: buttons](#after-the-roll-buttons)
- [Commands](#commands)
- [Languages](#languages)
- [Typical session](#typical-session)

## Tables and the Storyteller

Each Discord channel is a separate **table**: prolonged tasks and the Masquerade Tracker in one channel never affect another.

A table's **Storyteller** is the Storyteller of the Chronicle played in that channel. On the web panel the Storyteller picks, for each Chronicle, the **table channel** and the bot's **language** there, and can **end the session** or **hand the Chronicle over** to someone else. Server admins (Manage Server permission) always count as Storyteller, so a table never gets stuck; in a channel with no Chronicle they are the only ones.

Only the Storyteller can:

- mark or clear the Masquerade Tracker and roll the threat test, with the buttons under `/elder masquerade` (anyone can look);
- grant or refuse a Beast's Bargain;
- approve or refuse the sheet choices (a Brood Child, a Path, a custom Lifepath) and the XP spends that need their word (Humanity, or the character's Path when it follows one, a Discipline or a clan trait out of clan).

On the panel, in **Narratore**, everything that waits for the Storyteller's answer in the Chronicle shown is in the **To approve** card under its header: for each item the character, what is asked (for XP: the trait, from and to, and the cost), whether it is a sheet choice or an XP spend, and the player who asked. **Approve** and **Refuse** answer it at once, as on the sheet (an approved XP spend is bought then); **Open the sheet** goes to the character's sheet. If the item was already answered on the sheet, or the player withdrew the request, the panel says so and shows the list again. Players see only how many of their items are waiting, on their character's card.

## Characters and Chronicles

Each player can save characters in the bot, several per player. A character keeps its trackers: Health (and baneful damage), Vitae, Willpower, Humanity (and violations). The bot works out the maxima from the sheet: Health = Stamina + 5, Willpower = Composure + Resolve, Vitae 5/10/15/20 by tier (Ghoul, Neonate or Duskborn, Ancilla, Elder).

**Hunger dice are never typed on the sheet**: they come from the Vitae you have left, as in the Hunger Dice per Vitae table (Player Packet p. 103). A neonate at 10 Vitae has 0 Hunger dice, at 7 has 2, at 1 has 5. Ghouls have no Hunger dice.

A **Chronicle** is a Storyteller's game: its players' characters, its Masquerade Tracker and its sect. A Storyteller can run several Chronicles; one at a time is **on air**, the one the OBS overlay shows.

On the web panel a character's sheet opens with its **Trackers** card: Health, Willpower, Vitae and Humanity (or its Path: a character who follows one reads «Path of Honor» in place of «Humanity» on the sheet, on its card in Characters and on the Storyteller's table; the OBS scene keeps saying Humanity), each with − and + for you and for the Storyteller of its Chronicle; Hunger is shown beside them and follows Vitae. A change is saved at once and shows on the panel and on stream; if it fails, the value goes back and a message offers **Retry**.

**Resources** (Haven, Wealth, Contacts…) are on the sheet too, each with its dots. Tapping **−** **spends** a dot (Player Packet p. 53): it is struck off until you recover it, and the message offers **Undo** for a few seconds in case of a wrong tap. Spent dots come back only in a **Downtime**, which the Storyteller starts from the Chronicle in Narratore (**Downtime**, 2 actions per character unless they choose another number) and ends with **End Downtime**; actions not used are lost. While it is open the sheet shows the actions left, and **+** or **Recover Resources…** spends one action to get back up to 2 spent dots in one Resource, or 1 in each of two (p. 113). The owner and the Storyteller can spend and recover; only the Storyteller can make a character **lose** a dot for good (**Lose…**, with a confirmation), which lowers the Resource by one. A lost dot comes back only through the downtime action **Acquire Resources** (p. 113), never with XP: during an open Downtime, under that Resource, **Ask the Storyteller** sends a request for one dot (one at a time per Resource, and no more requests than actions left). It waits in the Storyteller's **To approve** in Narratore and on the sheet; you can **Withdraw** it meanwhile. **Approve** gives the dot back and uses one of your downtime actions; **Refuse** changes nothing. A request still waiting when the Downtime ends **expires**. The Storyteller can also give a lost dot back straight from the sheet (**Give back (1 action)**). The same action makes a Resource **grow**: while a Downtime is open, **Acquire Resources…** beside the actions left asks for **one more dot** in a Resource you have, or for a **new Resource** at 1 dot (pick its type and write its name, such as «Mechanic» for a Contact; Wealth needs none). It follows the same path: the Storyteller approves or refuses, an approval uses one of your downtime actions, and the Storyteller can add the dot straight away from the same window (**Add (1 action)**) or with **+1 dot (1 action)** under the Resource. A Resource with a lost dot gets that one back first, and no Resource goes above the most dots your tier allows (5 for a neonate or a Duskborn, 7 for an ancilla, 8 for an elder). A new dot is available at once and shows in the XP history as «Acquire Resources» at 0 XP, where the Storyteller can take it away again (**Undo purchase**); a Resource asked for and not on the sheet yet waits under **Resources asked for**. A Resource that has lost every dot has no row: it waits under **Lost Resources**, below the others, with the same line and buttons, and comes back as a row when a dot returns. An approval can't be undone: the Storyteller uses **Lose…** again, and the action doesn't come back. None of this shows on the OBS scene.

Characters and Chronicles are managed on the **web panel**: creating a character (with the guided Alpha 2.0 wizard, which saves the draft as you go, even when you close the page right after a change; on a phone the step and the points left stay at the top and _Steps_ lists what is left to fix; at the last step you can also write the character's Concept, Ambition, Apparent age, Actual age, Nostalgic decade and a free Details note, all optional and with no effect on rolls, shown on the sheet under the name and changed from _Edit sheet_ by you or the Storyteller of its Chronicle), editing it, giving it to another player or deleting it; creating, editing, archiving or handing over a Chronicle, choosing the one on air, ordering and removing its characters. Two commands stay on Discord:

| Command                             | Who         | What it does                                                                      |
| ----------------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `/elder sheet [character] [public]` | Anyone      | The sheet with − and + buttons for each tracker. Only you see it, unless `public` |
| `/elder invite user [chronicle]`    | Storyteller | Invites a player, who picks the character to bring with a button                  |

The owner, the Storyteller of the character's Chronicle and server admins can change a character; only the owner can give it away or delete it. A character plays in one Chronicle at a time.

The bot uses your character in any channel of the server: the one you play in this channel's Chronicle, otherwise the one you picked with `/elder sheet`, otherwise your only character (for rolls from the sheet, your only character with a full sheet). With it:

- every roll takes your Hunger dice from your character's Vitae, and says so under the roll (`/elder frenzy` still lets you type them);
- the **Willpower** buttons take 1 Willpower from your character, and are refused at 0;
- `/elder frenzy` takes Composure + Resolve and Humanity from your character if you leave them out;
- `/elder masquerade` works on the tracker of the Chronicle played in this channel (its table channel, chosen on the panel or with `/elder table`); a channel without a Chronicle keeps a tracker of its own.

When you pick a `character` or `chronicle`, Discord suggests names as you type. Leave it empty to use your character at this table, or your only one.

## How a roll works

1. **Pool** = Attribute + Skill (or Discipline, or Composure + Resolve), plus or minus any bonus or penalty dice: assist, focus, story assets, Impairment.
2. **Hunger dice**: the bot takes them (0–5) from your saved character's Vitae (see above). They replace normal dice one for one; they are not extra dice.
3. Roll d10s:
   - every die showing **6 or more** is a success, and a **10** counts as **two**;
   - successes equal to or above the **Difficulty** win. Winning with at least one 10 is a **Critical Win**;
   - fewer successes than the Difficulty is a **Failure**; the bot shows the margin;
   - **no successes at all** is a **Painful Failure**: work out a complication with the Storyteller;
   - a failure with a **1 on a Hunger die** is a **Bestial Failure**: the Beast lashes out. It can come on top of a Painful Failure.
4. Without a Difficulty (for example when the Storyteller compares your successes with an opponent's), the bot counts successes and warns you about any 1 on a Hunger die; a roll with no successes is still a Painful Failure (and a Bestial Failure with a 1 on a Hunger die).

If your pool is at least twice the Difficulty, the bot reminds the Storyteller that they can grant an **Automatic Win** without a roll.

## Reading a roll

Above the roll summary the bot shows each die as an icon with its number, highest first. Hunger dice sit on a second line, in red.

| Icon                        | Die | Meaning                                  |
| --------------------------- | --- | ---------------------------------------- |
| Grey dot (dark red: Hunger) | 1–5 | No success (a Hunger 1 is the skull)     |
| Green ankh (red: Hunger)    | 6–9 | Success                                  |
| Bright ankh (red: Hunger)   | 10  | Two successes                            |
| Red skull                   | 1   | On a Hunger die: risk of Bestial Failure |

The summary below shows the pool, the Difficulty, the successes and the margin. With more than 27 dice the icons are replaced by plain numbers; prolonged and contested tests always show numbers.

## After the roll: buttons

Depending on the result, the roll message offers buttons. Only the player who rolled can press them, except where noted.

- **Willpower** (once per test, when the roll has at most 25 normal dice): spend 1 Willpower and pick up to 3 normal dice to reroll. Hunger dice can never be rerolled. The bot rerolls them in the same message and works the outcome out again. **Cancel** brings back the other buttons.
- **Willpower: reroll failures** (shown when a normal die failed): the same, in one click. The bot rerolls up to 3 normal dice that show 1 to 5, never a Hunger die.
- **Beast's Bargain** (after a plain Failure; never on a Painful or Bestial Failure or a second attempt): you reach for the Beast. The **Storyteller** describes the price (collateral damage, feed the Beast, a Masquerade breach, risking a frenzy), sized by your margin of failure, and presses **Grant bargain** for a basic win or **No bargain**.
- **Try again** (after a failure against a Difficulty, once): roll a second time at Difficulty +1: the form that opens asks for the new pool (0–30), already filled with the old one, so you can change it if you switch Attribute or Skill. Any failure on the second attempt is a Painful Failure.

## Commands

Options in `[brackets]` are optional.

### `/elder roll`

A standard, Power or Self-Control test.

`/elder roll dice [difficulty] [bonus] [reason] [npc] [take_half]`

`/elder roll attribute with [specialization] [surge] [surge_bonus] [difficulty] [bonus] [reason] [take_half]`

| Option           | What it does                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dice`           | The pool as a number (0–30). Leave it out to roll from the character sheet                                                                                        |
| `attribute`      | An Attribute from your sheet, picked from the list with its dots                                                                                                  |
| `with`           | What goes with it: a Skill (its specializations in brackets), a Discipline, a power, another Attribute, a lifepath (2)                                            |
| `specialization` | A specialization of the Skill in `with`: +1 die. The list shows only that Skill's specializations                                                                 |
| `surge`          | **Blood Surge**: the Attribute (1 Vitae a dot) or Discipline (2 Vitae a dot) to raise for the scene                                                               |
| `surge_bonus`    | How much to raise it, each choice with its Vitae cost; +1 when left out                                                                                           |
| `difficulty`     | Successes needed to win (1–15)                                                                                                                                    |
| `bonus`          | Bonus (positive) or penalty (negative) dice, −10 to +10                                                                                                           |
| `reason`         | What you are attempting, shown in the title                                                                                                                       |
| `npc`            | A test for an NPC (see below)                                                                                                                                     |
| `take_half`      | **Taking Half**, outside stress (Player Packet p. 94): no dice, half the pool rounded up counts as successes. No Willpower, Beast's Bargain or Try again after it |

Example: `/elder roll dice:7 difficulty:2 reason:Climb the wall`

#### Rolling from the sheet

A character with a full sheet (made with the panel's wizard) can roll without counting dots. Pick `attribute` and `with` from the lists: the bot adds the dots and writes the sum on the roll, for example _Dexterity 3 + Fighting 2 + Hand-to-Hand 1 = 6_.

- **Power test**: pick the power in `with`. Its Attribute comes with it, so `attribute` can stay empty. Another Attribute is allowed (the Storyteller decides), and the roll says so.
- **Two Attributes** (a task everyone knows, like driving) or a **lifepath** (2 dots, when no Skill fits) are in the same list.
- **Impairment**: at 0 Health the Physical Attributes lose 2 dice, at 0 Willpower the Social and Mental ones do. The bot takes them off and says why.
- **Blood Surge**: pick the trait in `surge` and the bonus in `surge_bonus` (+1 if left out); both lists show only what your Vitae and your tier allow (an Attribute up to +2 for neonates and ghouls, +4 ancillae, +6 elders; a Discipline up to the tier maximum, so total dots never above 5 for neonates; Duskborn have no limit). The Vitae are spent before the roll, so Hunger dice already count them. The surge stays on the character for the rest of the scene and is added to the next rolls from the sheet. It ends with the **End Blood Surge** button, when the session ends on the panel, when the Storyteller ends the scene (Stream Deck end-of-scene key), or after 3 hours.
- Hunger dice come from the character's Vitae, as always.

### `/elder contest`

A contested test: both sides roll, the most successes wins.

`/elder contest dice | attribute with [specialization] [surge] [surge_bonus] [opponent] opponent_dice | opponent_attribute opponent_with [opponent_specialization] [opponent_hunger] [reason]`

Each side's pool is a number (`dice`, `opponent_dice`) or comes from a character sheet, like `/elder roll`: `attribute` + `with` for you (with an optional `surge`), `opponent_attribute` + `opponent_with` for the opposing player picked in `opponent`. Their lists are read from that player's sheet. The opposing player's Blood Surges already running count too.

- **Ties** go to the higher Attribute. A pool from a sheet uses its Attribute (Blood Surge included); with `dice`, type the Attribute as a number in `attribute` and `opponent_attribute`. For a minor or standard NPC, its Attribute is half its pool. With equal or unknown Attributes, whoever started the contest wins.
- The winner's margin is shown: the loser's margin of failure.
- Hunger dice come from each player's character; `opponent_hunger` gives them for an opponent without a saved character. Losing with a 1 on a Hunger die is a Bestial Failure.
- `opponent`: the opposing player, shown by name.

#### NPCs

`/elder roll dice npc:true [difficulty] [bonus] [reason]`: a test for an NPC. Roll the pool from its stat block: its Physical, Social or Mental pool, or a Skill pool.

NPCs don't use the players' mechanics: no Hunger dice, Willpower, Beast's Bargain or Try again. An NPC with no successes suffers a **Painful Failure**, as a character does: for a vampire NPC it is what triggers a rage or clan frenzy (Storyteller Packet p. 41). The same note appears in a Contest.

### `/elder frenzy`

Resist a frenzy with a Self-Control test.

`/elder frenzy type [dice] [humanity] [hunger] [difficulty] [bonus]`

- `type`: Hunger, Rage, Fear or Clan Frenzy.
- `dice`: Composure + Resolve. `humanity`: your Humanity (or Path) rank; you never roll more dice than that. With a saved character at this table both are optional: the bot then counts Composure + Resolve as they are now, with an active Blood Surge on either and −2 dice for each of the two that is Impaired (both at 0 Willpower, or by the Storyteller's `/elder impair`). A number typed in `dice` is taken as it is.
- **Hunger Frenzy**: the Difficulty is your Hunger dice, so `hunger` is enough. **Clan Frenzy**: 3 + your generation modifier, worked out from your character when `difficulty` is empty. For Rage (2 ± modifiers) and Fear (from its table) the Storyteller gives the `difficulty`; a typed `difficulty` always wins.
- **Brujah** (Boiling Passion): the bot adds your generation modifier to the Difficulty of every frenzy, also to a typed one, and says so under the roll. Type the Difficulty without it.
- **Willpower**: like any test, you can spend 1 Willpower to reroll up to 3 normal dice, once; the outcome follows the new dice. There is no Beast's Bargain and no Try again on this roll.
- Win: you resist for the rest of the scene. Failure: you suffer the frenzy. Painful Failure: you suffer it and do something you will regret.

To **ride the wave** instead, don't roll: you suffer the frenzy and regain 1 Willpower when it ends.

### `/elder prolonged`

A task that needs several rolls to complete.

- `/elder prolonged start name target tests`: start it. `target` is the successes needed (3, 5, 7 or 10), `tests` the rolls available (3, 5 or 7).
- `/elder prolonged roll dice [bonus]`: roll for it. The bot adds up the successes and shows your progress, and tells you when the task is done or failed. A roll with no successes (a Painful or Bestial Failure) fails the task at once.
- Each roll offers the **Willpower** buttons for that roll, once; Hunger dice come from your character.
- **Cancel task**: the button under the task drops it.

Each player can have one prolonged task open per channel: starting a new one replaces it.

### `/elder impair`

`/elder impair character target [remove]`, for the Storyteller (or a server admin), on a character that plays in a Chronicle. Impairs its Attributes for the scene: a whole group (Physical, Social, Mental) or a single Attribute, for effects like Remorse. Each Impaired Attribute in a pool costs 2 dice in rolls made from the sheet. Pick **remove** to end one, or the "End all Impairment" choice for all. It also ends with "End session" on the panel, with the Stream Deck end-of-scene key, or after 3 hours, and the Storyteller can set it on the panel, under "All trackers" on the character's card in the Storyteller section. Health or Willpower at 0 still Impair by themselves.

### `/elder masquerade`

The table's Masquerade Tracker: 10 boxes, from Superstition (0) to Open War (9–10). Anyone can show it; its buttons are for the Storyteller:

- **−1** and **+1** clear or mark a box;
- **Threat test**: the optional threat test. The bot rolls one die per marked box and names the reaction, from Calm Before the Storm to Overwhelming Threat.

The tracker belongs to the Chronicle: ending a session doesn't reset it. The panel moves it too.

### `/elder table [chronicle]`

For the Storyteller (or a server admin): makes this channel the Chronicle's table, the same as choosing the table channel on the panel.

### `/elder sheet` and `/elder invite`

See [Characters and Chronicles](#characters-and-chronicles).

### `/elder panel`

The link to the web panel, only for you.

#### Frame themes on the OBS scene

In the panel's _OBS scene → Frames_ the Storyteller picks the look of the frames around the webcams: 18 ready themes in four groups (Today's, Clan, Sects, Moods; a clan theme is a style for several clans and suits any character) plus up to 10 of their own. _Customise_ changes the shape, the name (font, size, position, what the plate shows: the name only, the name and clan, or the name and the player's Discord name, which then shows live on stream; and what a long name does), the corner ornaments and the band's texture, the symbol and portrait, the colour and the movement. The preview shows every change at once; OBS changes only with **Put on air**. The roll box, the Ex Libris card and the music box take the table theme's texture and a smaller ornament.

#### Ex Libris cards on air

A Storyteller who uses [Ex Libris](https://exlibris.world) can link their account on the panel's Ex Libris page, which lives inside the OBS scene section (_On air → Ex Libris Document → Open Ex Libris_; the key is made on Ex Libris's Account page; the bot keeps it encrypted and never shows it again). From there you pick a Room, search by name, filter by Tag (buttons for the main Tags show how many Documents each has) and tap a Document to choose it and see its preview; with the keyboard, type, use the arrow keys and press Enter. **Put on air** puts the chosen Document on air: its card (favourite image, name, subtitle, Tags, a short description, "Played by") takes the place of the last roll in the OBS roll box. It leaves when the next roll comes, or when you press **Take off air** (on the Ex Libris page or on _On air_ in the OBS scene; a Stream Deck key calls `/api/overlay/document/hide`). A Document that Players can't all see is marked _Master only_, _Private_ or _Selective_, and asks for a confirmation before it goes on air.

On a computer you don't need to leave the OBS scene: once the account is linked, _On air → Ex Libris Document_ holds the same browser (Room, search, Tags, the list scrolling inside the card, the chosen Document opening in its row with **Put on air**; the first result is chosen at once, so type, use the arrows and press Enter). Linking and unlinking stay on the Ex Libris page: the card links to it when the account isn't linked or Ex Libris no longer accepts the key. On a phone the card keeps only what is on air, **Take off air** and the way to the Ex Libris page.

## Languages

The bot speaks English, Italian, Spanish, French and German. By default it answers each player in their own Discord language, and English for any other language. Command descriptions in the Discord menu follow your Discord language too; command and option names stay in English, while descriptions and option choices are translated.

The Storyteller can fix one language for a Chronicle's table on the web panel, or leave it on each player's Discord language. Game terms (Hunger, Willpower, Painful Failure, Bestial Failure, Beast's Bargain, Taking Half…) stay in English in every language, as in the playtest.

## Typical session

1. Once, on the web panel: the Storyteller creates the Chronicle "Nights of Rome" and picks its table channel; each player creates a character. On Discord the Storyteller runs `/elder invite user:@player`, and each player picks a character from the invitation.
2. Players roll: `/elder roll dice:6 difficulty:2 reason:Pick the lock`. Hunger dice come from their Vitae; spending Vitae is a click on the sheet (`/elder sheet`).
3. A failed roll? Press **Willpower** to pick up to 3 dice, or **Willpower: reroll failures** to let the bot pick them; ask for a **Beast's Bargain**, or **Try again** another way.
4. Someone bares their fangs in public: the Storyteller shows `/elder masquerade` and presses **+1**.
5. At the end of the night the Storyteller presses **End session** on the panel: prolonged tasks still open are dropped.

---

ElderBot is a fan-made project and is not affiliated with Paradox Interactive or World of Darkness. See the [Terms of Service](../TERMS.md) and [Privacy Policy](../PRIVACY.md).
