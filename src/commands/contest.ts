import {
  ActionRowBuilder,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
  type ButtonBuilder,
} from 'discord.js';
import { resolveContest, type ContestResult } from '../dice/contest.js';
import { rollDice, type DieRoller } from '../dice/roller.js';
import { buildPool, evaluate, type TestResult } from '../dice/test.js';
import { described, localeFor, t, tn, type Locale, type MessageKey } from '../i18n/index.js';
import { decodeTrait, recipe } from '../game/sheetPool.js';
import {
  respondSheetChoices,
  rollFromSheet,
  surgeEndButton,
  type SheetOptionNames,
  type SheetSide,
} from './sheetRoll.js';
import { COLORS, TERMS, formatDice } from '../ui/format.js';
import { hungerDice } from '../game/character.js';
import { showRoll } from '../game/shownRoll.js';
import { hungerOption, where } from './shared.js';
import type { Command, Context } from './types.js';
import type { ShownRoll } from '../state/stage.js';

const NAMES: SheetOptionNames = {
  attribute: 'attribute',
  with: 'with',
  specialty: 'specialization',
  surge: 'surge',
  surgeBonus: 'surge_bonus',
};
const OPPONENT: SheetOptionNames = {
  attribute: 'opponent_attribute',
  with: 'opponent_with',
  specialty: 'opponent_specialization',
};

const data = described(new SlashCommandBuilder().setName('contest'), 'cmd.contest.description')
  .addIntegerOption((o) =>
    described(o.setName('dice'), 'opt.contest.dice').setMinValue(0).setMaxValue(30),
  )
  .addStringOption((o) =>
    described(o.setName('attribute'), 'opt.contest.attribute')
      .setAutocomplete(true)
      .setMaxLength(40),
  )
  .addStringOption((o) => described(o.setName('with'), 'opt.contest.with').setAutocomplete(true))
  .addStringOption((o) =>
    described(o.setName('specialization'), 'opt.contest.specialization').setAutocomplete(true),
  )
  .addStringOption((o) => described(o.setName('surge'), 'opt.contest.surge').setAutocomplete(true))
  .addStringOption((o) =>
    described(o.setName('surge_bonus'), 'opt.contest.surge_bonus').setAutocomplete(true),
  )
  .addUserOption((o) => described(o.setName('opponent'), 'opt.contest.opponent'))
  .addIntegerOption((o) =>
    described(o.setName('opponent_dice'), 'opt.contest.opponent_dice')
      .setMinValue(0)
      .setMaxValue(30),
  )
  .addStringOption((o) =>
    described(o.setName('opponent_attribute'), 'opt.contest.opponent_attribute')
      .setAutocomplete(true)
      .setMaxLength(40),
  )
  .addStringOption((o) =>
    described(o.setName('opponent_with'), 'opt.contest.opponent_with').setAutocomplete(true),
  )
  .addStringOption((o) =>
    described(
      o.setName('opponent_specialization'),
      'opt.contest.opponent_specialization',
    ).setAutocomplete(true),
  )
  .addIntegerOption((o) =>
    hungerOption(o, 'opt.contest.opponent_hunger').setName('opponent_hunger'),
  )
  .addStringOption((o) => described(o.setName('reason'), 'opt.contest.reason').setMaxLength(100));

/** A tie-break Attribute typed as a number (a roll with `dice`, or an NPC: half its pool). */
export function tieNumber(text: string | null): number | undefined {
  if (text === null || !/^\s*\d{1,2}\s*$/.test(text)) return undefined;
  return Math.min(15, Number(text));
}

/** True when the options ask for a pool from a sheet rather than a number. */
export function wantsSheet(attribute: string | null, second: string | null, surge?: string | null) {
  return second !== null || (surge ?? null) !== null || decodeTrait(attribute) !== undefined;
}

/** The Attribute of a sheet pool, Blood Surge included: it breaks ties (p. 95). */
const tieOf = (side: SheetSide) => side.pool.parts[0]!.dots + (side.pool.parts[0]!.surge ?? 0);

interface Side {
  name: string;
  pool: number;
  result: TestResult;
  /** A player character, or a vampire given Hunger dice: a Bestial Failure applies. */
  player: boolean;
  /** The pool as a sum, when it came from a character sheet. */
  recipe?: string;
}

function rollSide(dice: number, hunger: number, roller?: DieRoller): TestResult {
  const pool = buildPool({ dice, hunger });
  return evaluate(rollDice(pool.normal, roller), rollDice(pool.hunger, roller));
}

export const contest: Command = {
  data,
  async autocomplete(interaction, ctx) {
    const focused = interaction.options.getFocused(true).name;
    if (focused.startsWith('opponent_')) {
      const opponent = interaction.options.get('opponent')?.value;
      if (typeof opponent !== 'string') {
        if (focused === OPPONENT.attribute) return interaction.respond([]);
        const locale = localeFor(interaction, ctx.store);
        return interaction.respond([
          { name: t(locale, 'sheetRoll.hint.pickOpponent'), value: 'none' },
        ]);
      }
      await respondSheetChoices(interaction, ctx, opponent, OPPONENT, { numbersAllowed: true });
      return;
    }
    await respondSheetChoices(interaction, ctx, interaction.user.id, NAMES, {
      numbersAllowed: true,
    });
  },

  async execute(interaction, ctx) {
    const locale = localeFor(interaction, ctx.store);
    const opt = (name: string) => interaction.options.getString(name);
    const opponentUser = interaction.options.getUser('opponent');
    const done = contestRoll(
      ctx,
      locale,
      { guildId: interaction.guildId, channelId: interaction.channelId },
      { id: interaction.user.id, name: interaction.user.displayName },
      {
        mine: {
          dice: interaction.options.getInteger('dice'),
          attribute: opt('attribute'),
          with: opt('with'),
          specialty: opt('specialization'),
          surge: opt('surge'),
          surgeBonus: opt('surge_bonus'),
        },
        opponent: opponentUser ? { id: opponentUser.id, name: opponentUser.displayName } : null,
        theirs: {
          dice: interaction.options.getInteger('opponent_dice'),
          attribute: opt('opponent_attribute'),
          with: opt('opponent_with'),
          specialty: opt('opponent_specialization'),
          hunger: interaction.options.getInteger('opponent_hunger'),
        },
        reason: opt('reason'),
      },
    );
    if ('refuse' in done) {
      await interaction.reply({
        content: t(locale, done.refuse, done.params ?? {}),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.reply(done.message);
    showRoll(ctx.store, where(interaction), done.shown);
  },
};

export interface ContestInput {
  mine: {
    dice: number | null;
    attribute: string | null;
    with: string | null;
    specialty: string | null;
    surge: string | null;
    surgeBonus: string | null;
  };
  /** A player at the table; none for an NPC, whose pool is a number. */
  opponent: { id: string; name: string } | null;
  theirs: {
    dice: number | null;
    attribute: string | null;
    with: string | null;
    specialty: string | null;
    hunger: number | null;
  };
  reason: string | null;
  /** The NPC's name, when the opponent is not a player. */
  npcName?: string | null;
}

/**
 * A contested test (p. 95), for /elder contest and the web panel: each side's pool from a sheet
 * or a number, both rolled, the winner, ties and consequences, and the message to post.
 */
export function contestRoll(
  ctx: Context,
  locale: Locale,
  place: { guildId: string | null; channelId: string },
  me: { id: string; name: string },
  input: ContestInput,
):
  | { refuse: MessageKey; params?: Record<string, string | number> }
  | {
      message: { embeds: EmbedBuilder[]; components: ActionRowBuilder<ButtonBuilder>[] };
      shown: (who: string) => Omit<ShownRoll, 'at'>;
    } {
  const { store, roller } = ctx;
  const { mine: my, theirs: their, opponent: opponentUser } = input;

  // My pool: a number, or Attribute + trait from my sheet (with a Blood Surge if I buy one).
  let mySheet: SheetSide | undefined;
  if (wantsSheet(my.attribute, my.with, my.surge ?? my.surgeBonus ?? my.specialty)) {
    if (my.dice !== null) return { refuse: 'sheetRoll.mixed' };
    const side = rollFromSheet(
      ctx,
      locale,
      place,
      me.id,
      me.id,
      {
        attribute: my.attribute,
        with: my.with,
        specialty: my.specialty,
        surge: my.surge,
        surgeBonus: my.surgeBonus,
      },
      NAMES,
    );
    if ('refuse' in side) return side;
    mySheet = side;
  } else if (my.dice === null) {
    return { refuse: 'sheetRoll.contest.needPool' };
  }

  // The opponent's pool: a number, or Attribute + trait from the opposing player's sheet.
  let theirSheet: SheetSide | undefined;
  if (wantsSheet(their.attribute, their.with, their.specialty)) {
    if (their.dice !== null) return { refuse: 'sheetRoll.mixed' };
    if (!opponentUser) return { refuse: 'sheetRoll.contest.needOpponent' };
    const side = rollFromSheet(
      ctx,
      locale,
      place,
      opponentUser.id,
      me.id,
      { attribute: their.attribute, with: their.with, specialty: their.specialty },
      OPPONENT,
    );
    if ('refuse' in side) return side;
    theirSheet = side;
  } else if (their.dice === null) {
    return { refuse: 'sheetRoll.contest.needOpponentPool' };
  }

  const myDice = mySheet?.pool.dice ?? my.dice!;
  const theirDice = theirSheet?.pool.dice ?? their.dice!;

  // Hunger dice come from each player's character at this channel's Chronicle.
  const myCharacter =
    mySheet?.character ?? store.campaign.playedCharacter(place.guildId, place.channelId, me.id);
  const myHunger = myCharacter ? hungerDice(myCharacter.values) : 0;
  const theirCharacter =
    theirSheet?.character ??
    (opponentUser ? store.campaign.activeCharacter(place.channelId, opponentUser.id) : undefined);
  const theirHunger = their.hunger ?? (theirCharacter ? hungerDice(theirCharacter.values) : 0);

  const mine: Side = {
    name: me.name,
    pool: myDice,
    result: rollSide(myDice, myHunger, roller),
    player: true,
    ...(mySheet ? { recipe: recipe(mySheet.pool) } : {}),
  };
  const theirs: Side = {
    name: opponentUser?.name ?? input.npcName ?? t(locale, 'contest.opponent'),
    pool: theirDice,
    result: rollSide(theirDice, theirHunger, roller),
    player: opponentUser !== null || their.hunger !== null,
    ...(theirSheet ? { recipe: recipe(theirSheet.pool) } : {}),
  };

  const outcome = resolveContest(
    {
      successes: mine.result.successes,
      attribute: mySheet ? tieOf(mySheet) : tieNumber(my.attribute),
    },
    {
      successes: theirs.result.successes,
      attribute: theirSheet ? tieOf(theirSheet) : tieNumber(their.attribute),
    },
  );

  const title = t(locale, 'contest.title', { a: mine.name, b: theirs.name });
  const reason = input.reason;
  const embed = new EmbedBuilder()
    .setTitle(reason ? `${title}: ${reason}` : title)
    .setColor(outcome.winner === 'tie' ? COLORS.neutral : COLORS.success)
    .addFields(field(locale, mine), field(locale, theirs), {
      name: t(locale, 'contest.result'),
      value: describe(
        locale,
        outcome,
        mine.name,
        theirs.name,
        Math.abs(mine.result.successes - theirs.result.successes),
      ),
    });

  const notes: string[] = [];
  for (const [side, key] of [
    [mine, 'a'],
    [theirs, 'b'],
  ] as const) {
    // No successes is a Painful Failure for an NPC too (Storyteller Packet p. 41).
    if (side.result.successes === 0) notes.push(`${side.name}: **${TERMS.painful}**`);
    if (!side.player) continue;
    const lost = outcome.winner !== 'tie' && outcome.winner !== key;
    if (side.result.hungerOnes > 0 && lost) notes.push(`${side.name}: **${TERMS.bestial}**`);
    if (side.result.hungerOnes > 0 && outcome.winner === 'tie') {
      notes.push(`${side.name}: ${t(locale, 'contest.bestialIfLost')}`);
    }
  }
  if (notes.length)
    embed.addFields({ name: t(locale, 'contest.consequences'), value: notes.join('\n') });
  // Blood Surge, Impairment and the like, after the recipe each side already shows.
  for (const [side, sheet] of [
    [mine, mySheet],
    [theirs, theirSheet],
  ] as const) {
    const extra = sheet?.notes.slice(1) ?? [];
    if (extra.length) {
      embed.addFields({
        name: side.name,
        value: extra
          .map((n) => n.value)
          .join('\n')
          .slice(0, 1024),
      });
    }
  }
  const buttons = mySheet ? surgeEndButton(locale, mySheet) : [];
  return {
    message: {
      embeds: [embed],
      components: buttons.length
        ? [new ActionRowBuilder<ButtonBuilder>().addComponents(buttons)]
        : [],
    },
    shown: (who) => {
      const side = (s: Side, name: string) => ({
        who: name,
        normal: s.result.dice,
        hunger: s.result.hunger,
        successes: s.result.successes,
      });
      const them = theirCharacter?.name ?? theirs.name;
      const winner = outcome.winner === 'a' ? who : outcome.winner === 'b' ? them : '';
      return {
        label: reason ?? 'Contested Test',
        sides: [side(mine, who), side(theirs, them)],
        outcome: winner ? `Vince ${winner}` : 'Pareggio',
        tone: winner ? 'win' : 'neutral',
      };
    },
  };
}

function field(locale: Locale, side: Side) {
  const { result } = side;
  const lines = side.recipe ? [side.recipe, formatDice(result.dice)] : [formatDice(result.dice)];
  if (result.hunger.length) lines.push(`${TERMS.hunger}: ${formatDice(result.hunger)}`);
  lines.push(tn(locale, 'roll.successes', result.successes));
  return {
    name: `${side.name} (${tn(locale, 'dice.count', side.pool)})`,
    value: lines.join('\n'),
    inline: true,
  };
}

/** The winner and its margin of success: the loser's margin of failure (p. 97). */
function describe(
  locale: Locale,
  result: ContestResult,
  a: string,
  b: string,
  margin: number,
): string {
  const winner = result.winner === 'a' ? a : b;
  switch (result.tieBreak) {
    case undefined:
      return `${t(locale, 'contest.win', { winner })} (${t(locale, 'roll.margin', { margin: `+${margin}` })})`;
    case 'attribute':
      return t(locale, 'contest.tie.attribute', { winner });
    case 'initiator':
      return t(locale, 'contest.tie.initiator');
  }
}
