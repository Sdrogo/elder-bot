import { MessageFlags, SlashCommandBuilder, type APIEmbedField } from 'discord.js';
import { ATTRIBUTE_NAMES } from '../game/alpha2/core.js';
import {
  BOILING_PASSION,
  FRENZY_NAMES,
  FRENZY_TYPES,
  frenzyDifficulty,
  selfControlPool,
  type FrenzyType,
} from '../game/frenzy.js';
import { performRoll } from '../game/roll.js';
import { recipe } from '../game/sheetPool.js';
import { described, localeFor, t, type Locale, type MessageKey } from '../i18n/index.js';
import type { DieRoller } from '../dice/roller.js';
import { rollMessage } from '../ui/format.js';
import { showRoll, shownTest } from '../game/shownRoll.js';
import type { Character } from '../state/campaign.js';
import { rollerHunger } from './campaignShared.js';
import { hungerOption, where } from './shared.js';
import type { Command, Context } from './types.js';

export { FRENZY_TYPES, type FrenzyType };

const data = described(new SlashCommandBuilder().setName('frenzy'), 'cmd.frenzy.description')
  .addStringOption((o) =>
    described(o.setName('type'), 'opt.frenzy.type')
      .setRequired(true)
      .addChoices(...FRENZY_TYPES.map((v) => ({ name: FRENZY_NAMES[v], value: v }))),
  )
  .addIntegerOption((o) =>
    described(o.setName('dice'), 'opt.frenzy.dice').setMinValue(0).setMaxValue(20),
  )
  .addIntegerOption((o) =>
    described(o.setName('humanity'), 'opt.frenzy.humanity').setMinValue(0).setMaxValue(10),
  )
  .addIntegerOption((o) => hungerOption(o, 'opt.frenzy.hunger'))
  .addIntegerOption((o) =>
    described(o.setName('difficulty'), 'opt.frenzy.difficulty').setMinValue(1).setMaxValue(15),
  )
  .addIntegerOption((o) =>
    described(o.setName('bonus'), 'opt.test.bonus').setMinValue(-10).setMaxValue(10),
  );

/**
 * Resisting frenzy (Player Packet pp. 144-147): a Self-Control test, COMPOSURE + RESOLVE,
 * rolling no more dice than the Humanity (or Path) rank. A hunger frenzy's Difficulty is the
 * number of Hunger dice and a clan frenzy's 3 + generation modifier; rage and fear come from the
 * Storyteller (rage 2 ± modifiers, fear from its table). A Brujah adds the generation modifier.
 */
export const frenzy: Command = {
  data,
  async execute(interaction, ctx) {
    const locale = localeFor(interaction, ctx.store);
    const type = interaction.options.getString('type', true) as FrenzyType;
    // Values not typed come from the roller's character at this channel's Chronicle.
    const character = ctx.store.campaign.playedCharacter(
      interaction.guildId,
      interaction.channelId,
      interaction.user.id,
    );
    const { hunger } = rollerHunger(interaction, ctx, locale);
    const set = frenzySetup(ctx, locale, {
      type,
      character,
      dice: interaction.options.getInteger('dice'),
      humanity: interaction.options.getInteger('humanity'),
      hunger,
      difficulty: interaction.options.getInteger('difficulty'),
    });
    if ('refuse' in set) {
      await interaction.reply({ content: t(locale, set.refuse), flags: MessageFlags.Ephemeral });
      return;
    }

    const { message, response, label } = frenzyTest({
      locale,
      channelId: interaction.channelId,
      userId: interaction.user.id,
      who: interaction.user.displayName,
      type,
      ...set,
      hunger,
      bonus: interaction.options.getInteger('bonus') ?? 0,
      ...(ctx.roller ? { roller: ctx.roller } : {}),
    });
    await interaction.reply(message);
    showRoll(ctx.store, where(interaction), (who) => shownTest(who, label, response));
  },
};

/** What frenzyTest() needs beyond who rolls: worked out by frenzySetup(). */
export interface FrenzySetup {
  dice: number;
  humanity: number;
  difficulty: number;
  /** Notes on how the pool and the Difficulty came about, shown after the outcome. */
  notes: APIEmbedField[];
  /** The character has no Willpower left: the reroll is not offered (p. 104). */
  noWillpower: boolean;
}

/**
 * The pool, the Humanity cap and the Difficulty of a Self-Control test, for /elder frenzy and
 * the panel. Numbers typed by hand win and are taken as they are. Without them the character
 * gives COMPOSURE + RESOLVE as it stands now (Impairment and Blood Surge, selfControlPool) and
 * its Humanity; its clan and tier give the Brujah curse and a clan frenzy's Difficulty
 * (frenzyDifficulty), also on top of a typed Difficulty.
 */
export function frenzySetup(
  { store }: Pick<Context, 'store'>,
  locale: Locale,
  input: {
    type: FrenzyType;
    character: Character | undefined;
    dice: number | null;
    humanity: number | null;
    hunger: number;
    difficulty: number | null;
  },
): FrenzySetup | { refuse: MessageKey } {
  const { character, type } = input;
  const notes: APIEmbedField[] = [];
  let dice = input.dice;
  if (dice === null && character) {
    const pool = selfControlPool({
      composure: character.values.composure,
      resolve: character.values.resolve,
      willpower: character.values.willpower,
      surges: store.campaign.getSurges(character.id),
      impairments: store.campaign.getImpairments(character.id),
    });
    dice = pool.dice;
    // Said only when the pool is not the plain sum: an Impairment or a Blood Surge is in it.
    if (pool.impairment || pool.parts.some((p) => p.surge)) {
      notes.push({ name: t(locale, 'sheetRoll.pool'), value: recipe(pool) });
    }
    if (pool.impairment) {
      notes.push({
        name: 'Impairment',
        value: t(locale, 'sheetRoll.impaired', {
          attributes: pool.impaired.map((a) => ATTRIBUTE_NAMES[a]).join(', '),
          dice: pool.impairment,
        }),
      });
    }
  }
  const humanity = input.humanity ?? character?.values.humanity;
  if (dice === null || humanity === undefined) return { refuse: 'frenzy.error.noCharacter' };

  const set = frenzyDifficulty({
    type,
    given: input.difficulty,
    hunger: input.hunger,
    ...(character ? { clan: character.clan, tier: character.values.tier } : {}),
  });
  if (set === 'no-hunger') return { refuse: 'frenzy.error.noHunger' };
  if (set === 'needed') return { refuse: 'frenzy.error.difficulty' };
  if (set.curse) {
    notes.push({
      name: BOILING_PASSION,
      value: t(locale, 'frenzy.curse', {
        base: set.difficulty - set.curse,
        curse: set.curse,
        difficulty: set.difficulty,
      }),
    });
  }
  return {
    dice,
    humanity,
    difficulty: set.difficulty,
    notes,
    noWillpower: character !== undefined && character.values.willpower <= 0,
  };
}

/**
 * The Self-Control test itself, for /elder frenzy and the web panel: the pool capped at the
 * Humanity rank (bonuses included), the outcome and the message. Willpower can reroll it like
 * any test (p. 104); it offers no Beast's Bargain and no second attempt.
 */
export function frenzyTest(input: {
  locale: Locale;
  channelId: string;
  userId: string;
  who: string;
  type: FrenzyType;
  dice: number;
  humanity: number;
  hunger: number;
  difficulty: number;
  bonus: number;
  notes?: APIEmbedField[];
  noWillpower?: boolean;
  roller?: DieRoller;
}) {
  const { locale, humanity, hunger, difficulty } = input;
  // The cap applies to the final pool, bonuses included.
  const pool = Math.max(0, input.dice + input.bonus);
  const capped = Math.min(pool, humanity);
  const response = performRoll(
    {
      channelId: input.channelId,
      userId: input.userId,
      dice: capped,
      difficulty,
      modifier: 0,
      hunger,
      takeHalf: false,
      retry: false,
      frenzy: input.type,
      // No Willpower to spend: the test reads as one whose reroll is already gone.
      ...(input.noWillpower ? { willpower: true } : {}),
    },
    input.roller ? { roller: input.roller } : {},
  );
  const won = response.kind === 'rolled' && response.result.outcome === 'success';
  const notes = [...(input.notes ?? [])];
  if (capped < pool) {
    notes.push({ name: 'Humanity', value: t(locale, 'frenzy.capped', { pool, humanity }) });
  }
  const label = t(locale, 'frenzy.title', { frenzy: FRENZY_NAMES[input.type] });
  // rollMessage() adds what the outcome means for the character, and the Willpower buttons.
  const message = rollMessage(locale, response, `${input.who}: ${label}`, notes);
  return { message, response, label, won };
}
