import {
  ActionRowBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
  type ButtonBuilder,
  type ButtonInteraction,
} from 'discord.js';
import {
  PROLONGED_TARGETS,
  PROLONGED_TESTS,
  addProlongedTest,
  startProlonged,
  type ProlongedStatus,
  type ProlongedTask,
} from '../dice/prolonged.js';
import type { DieRoller } from '../dice/roller.js';
import type { ShownRoll } from '../state/stage.js';
import { performRoll } from '../game/roll.js';
import { resultOf, showRoll } from '../game/shownRoll.js';
import { choice, described, localeFor, t, type Locale } from '../i18n/index.js';
import {
  COLORS,
  TERMS,
  button,
  consequenceFields,
  formatDice,
  formatPool,
  outcomeLine,
} from '../ui/format.js';
import { rollerHunger } from './campaignShared.js';
import { where } from './shared.js';
import type { Command, Context } from './types.js';

const data = described(new SlashCommandBuilder().setName('prolonged'), 'cmd.prolonged.description')
  .addSubcommand((s) =>
    described(s.setName('start'), 'cmd.prolonged.start.description')
      .addStringOption((o) =>
        described(o.setName('name'), 'opt.prolonged.name').setRequired(true).setMaxLength(80),
      )
      .addIntegerOption((o) =>
        described(o.setName('target'), 'opt.prolonged.target')
          .setRequired(true)
          .addChoices(
            ...PROLONGED_TARGETS.map((n) => choice('choice.prolonged.target', n, { count: n })),
          ),
      )
      .addIntegerOption((o) =>
        described(o.setName('tests'), 'opt.prolonged.tests')
          .setRequired(true)
          .addChoices(
            ...PROLONGED_TESTS.map((n) => choice('choice.prolonged.tests', n, { count: n })),
          ),
      ),
  )
  .addSubcommand((s) =>
    described(s.setName('roll'), 'cmd.prolonged.roll.description')
      .addIntegerOption((o) =>
        described(o.setName('dice'), 'opt.prolonged.dice')
          .setRequired(true)
          .setMinValue(0)
          .setMaxValue(30),
      )
      .addIntegerOption((o) =>
        described(o.setName('bonus'), 'opt.prolonged.bonus').setMinValue(-10).setMaxValue(10),
      ),
  );

export const prolonged: Command = {
  data,
  async execute(interaction, { store, roller }) {
    const locale = localeFor(interaction, store);
    const channelId = interaction.channelId;
    const userId = interaction.user.id;
    const sub = interaction.options.getSubcommand();
    const current = store.getProlonged(channelId, userId);

    if (sub === 'start') {
      await interaction.reply(
        prolongedStart(store, locale, channelId, userId, interaction.user.displayName, {
          name: interaction.options.getString('name', true),
          target: interaction.options.getInteger('target', true),
          tests: interaction.options.getInteger('tests', true),
        }),
      );
      return;
    }

    if (!current) {
      await interaction.reply({
        content: t(locale, 'prolonged.none'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const done = prolongedRoll(store, locale, channelId, userId, interaction.user.displayName, {
      dice: interaction.options.getInteger('dice', true),
      bonus: interaction.options.getInteger('bonus') ?? 0,
      hunger: rollerHunger(interaction, { store }, locale).hunger,
      ...(roller ? { roller } : {}),
    });
    if ('refuse' in done) {
      await interaction.reply({ content: t(locale, done.refuse), flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.reply(done.message);
    showRoll(store, where(interaction), done.shown);
  },
};

/** Starts a player's prolonged task at a table, for /elder prolonged and the web panel. */
export function prolongedStart(
  store: Context['store'],
  locale: Locale,
  channelId: string,
  userId: string,
  player: string,
  input: { name: string; target: number; tests: number },
) {
  const task = startProlonged(input.name, input.target, input.tests);
  store.saveProlonged(channelId, userId, task);
  return {
    embeds: [taskEmbed(locale, task, player)],
    components: [cancelRow(locale, userId)],
    task,
  };
}

/** One test of the player's prolonged task (p. 112): successes add up, a disaster ends it. */
export function prolongedRoll(
  store: Context['store'],
  locale: Locale,
  channelId: string,
  userId: string,
  player: string,
  input: { dice: number; bonus: number; hunger: number; roller?: DieRoller },
):
  | { refuse: 'prolonged.none' | 'prolonged.noDice' }
  | {
      message: { embeds: EmbedBuilder[]; components: ActionRowBuilder<ButtonBuilder>[] };
      task: ProlongedTask;
      status: ProlongedStatus;
      shown: (who: string) => Omit<ShownRoll, 'at'>;
    } {
  const current = store.getProlonged(channelId, userId);
  if (!current) return { refuse: 'prolonged.none' };
  const response = performRoll(
    {
      channelId,
      userId,
      dice: input.dice,
      difficulty: 0,
      modifier: input.bonus,
      hunger: input.hunger,
      takeHalf: false,
      retry: false,
    },
    input.roller ? { roller: input.roller } : {},
  );
  if (response.kind !== 'rolled') return { refuse: 'prolonged.noDice' };

  const { result } = response;
  // Each roll only adds successes; a roll with none is a painful failure (bestial too with a
  // Hunger 1), and either ends the task (p. 112).
  const disaster = result.outcome === 'painful-failure';
  const { task, status } = addProlongedTest(current, result.successes, { disaster });
  if (status === 'ongoing') store.saveProlonged(channelId, userId, task);
  else store.deleteProlonged(channelId, userId);

  const embed = taskEmbed(locale, task, player).addFields({
    name: 'Pool',
    value: formatPool(locale, response.request, response.pool),
  });
  if (result.dice.length) {
    embed.addFields({
      name: t(locale, 'roll.field.dice'),
      value: formatDice(result.dice),
      inline: true,
    });
  }
  if (result.hunger.length) {
    embed.addFields({ name: TERMS.hunger, value: formatDice(result.hunger), inline: true });
  }
  embed.addFields(
    { name: t(locale, 'roll.field.outcome'), value: outcomeLine(locale, result) },
    ...consequenceFields(locale, result),
  );
  if (disaster) {
    embed.setColor(result.bestial ? COLORS.bestial : COLORS.painful).setFooter({
      text: t(locale, 'prolonged.disaster'),
    });
  } else if (status === 'completed') {
    embed.setColor(COLORS.success).setFooter({ text: t(locale, 'prolonged.completed') });
  } else if (status === 'failed') {
    embed.setColor(COLORS.painful).setFooter({ text: t(locale, 'prolonged.failed') });
  }
  return {
    message: {
      embeds: [embed],
      components: status === 'ongoing' ? [cancelRow(locale, userId)] : [],
    },
    task,
    status,
    shown: (who) => {
      const shown = resultOf(result);
      return {
        label: `${task.name} · ${task.successes}/${task.target}`,
        sides: [{ who, normal: result.dice, hunger: result.hunger, successes: result.successes }],
        ...(shown.tone === 'neutral' ? { outcome: '', tone: 'neutral' as const } : shown),
      };
    },
  };
}

const CANCEL_PREFIX = 'pl:cancel:';

export function isProlongedId(customId: string): boolean {
  return customId.startsWith(CANCEL_PREFIX);
}

/** The button that drops the player's task; only that player can press it. */
function cancelRow(locale: Locale, userId: string): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    button(`${CANCEL_PREFIX}${userId}`, t(locale, 'button.prolongedCancel'), ButtonStyle.Secondary),
  );
}

export async function handleProlongedButton(
  interaction: ButtonInteraction,
  { store }: Context,
): Promise<void> {
  const locale = localeFor(interaction, store);
  const userId = interaction.customId.slice(CANCEL_PREFIX.length);
  if (interaction.user.id !== userId) {
    await interaction.reply({
      content: t(locale, 'button.notYours'),
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const current = store.getProlonged(interaction.channelId, userId);
  if (!current) {
    await interaction.update({ components: [] });
    return;
  }
  store.deleteProlonged(interaction.channelId, userId);
  await interaction.update({ components: [] });
  await interaction.followUp({ content: t(locale, 'prolonged.cancelled', { name: current.name }) });
}

function taskEmbed(locale: Locale, task: ProlongedTask, player: string): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(`${player}: ${task.name}`)
    .setColor(COLORS.neutral)
    .setDescription(
      t(locale, 'prolonged.progress', {
        successes: task.successes,
        target: task.target,
        done: task.testsDone,
        max: task.maxTests,
      }),
    );
}
