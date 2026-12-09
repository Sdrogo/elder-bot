import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { performRoll } from '../game/roll.js';
import { described, localeFor, t, type Locale } from '../i18n/index.js';
import type { DieRoller } from '../dice/roller.js';
import { rollMessage } from '../ui/format.js';
import { showRoll, shownTest } from '../game/shownRoll.js';
import { rollerHunger } from './campaignShared.js';
import { hungerOption, where } from './shared.js';
import type { Command } from './types.js';

export const FRENZY_TYPES = ['hunger', 'rage', 'fear', 'clan'] as const;
export type FrenzyType = (typeof FRENZY_TYPES)[number];

// Frenzy types are game terms: the same in every language.
const FRENZY_NAMES: Record<FrenzyType, string> = {
  hunger: 'Hunger Frenzy',
  rage: 'Rage Frenzy',
  fear: 'Fear Frenzy',
  clan: 'Clan Frenzy',
};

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
 * number of Hunger dice; the others come from the Storyteller (rage 2 ± modifiers,
 * fear from its table, clan 3 + generation modifier).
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
    const dice =
      interaction.options.getInteger('dice') ??
      (character ? character.values.composure + character.values.resolve : null);
    const humanity = interaction.options.getInteger('humanity') ?? character?.values.humanity;
    if (dice === null || humanity === undefined) {
      await interaction.reply({
        content: t(locale, 'frenzy.error.noCharacter'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const difficulty =
      interaction.options.getInteger('difficulty') ?? (type === 'hunger' ? hunger : null);
    if (!difficulty) {
      await interaction.reply({
        content: t(locale, type === 'hunger' ? 'frenzy.error.noHunger' : 'frenzy.error.difficulty'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const { message, response, label } = frenzyTest({
      locale,
      channelId: interaction.channelId,
      userId: interaction.user.id,
      who: interaction.user.displayName,
      type,
      dice,
      humanity,
      hunger,
      difficulty,
      bonus: interaction.options.getInteger('bonus') ?? 0,
      ...(ctx.roller ? { roller: ctx.roller } : {}),
    });
    await interaction.reply(message);
    showRoll(ctx.store, where(interaction), (who) => shownTest(who, label, response));
  },
};

/**
 * The Self-Control test itself, for /elder frenzy and the web panel: the pool capped at the
 * Humanity rank (bonuses included), the outcome and the message without buttons.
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
    },
    input.roller ? { roller: input.roller } : {},
  );
  const won =
    response.kind === 'rolled'
      ? response.result.outcome === 'success'
      : response.kind === 'half' && response.won === true;
  const painful = response.kind === 'rolled' && response.result.outcome === 'painful-failure';
  const name = FRENZY_NAMES[input.type];
  const notes = [];
  if (capped < pool) {
    notes.push({ name: 'Humanity', value: t(locale, 'frenzy.capped', { pool, humanity }) });
  }
  notes.push({
    name,
    value: won
      ? t(locale, 'frenzy.resisted')
      : t(locale, painful ? 'frenzy.painful' : 'frenzy.suffered', { frenzy: name }),
  });
  const label = t(locale, 'frenzy.title', { frenzy: name });
  const message = rollMessage(locale, response, `${input.who}: ${label}`, notes);
  // Resisting frenzy is its own call: no bargain, no second attempt, no reroll buttons.
  message.components = [];
  return { message, response, label, won };
}
