import {
  ActionRowBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  type ButtonBuilder,
  type ButtonInteraction,
  type StringSelectMenuInteraction,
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
import {
  WILLPOWER_REROLL,
  failedDice,
  performRoll,
  rerollWithWillpower,
  type RollResponse,
} from '../game/roll.js';
import { willpowerMax } from '../game/character.js';
import { showRoll, shownTest } from '../game/shownRoll.js';
import { choice, described, localeFor, t, type Locale, type MessageKey } from '../i18n/index.js';
import type { Character } from '../state/campaign.js';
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
  store.deleteProlongedLast(channelId, userId);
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
      response: RolledResponse;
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

  const { task, status } = applyTest(store, channelId, userId, current, response);
  // Kept for a Willpower reroll of this test, even when it ended the task.
  const { userId: by, dice, difficulty, modifier, hunger, takeHalf, retry } = response.request;
  store.saveProlongedLast(channelId, userId, {
    before: current,
    request: { userId: by, dice, difficulty, modifier, hunger, takeHalf, retry },
    normal: response.result.dice,
    hunger: response.result.hunger,
    used: false,
  });
  return {
    message: {
      embeds: [testEmbed(locale, task, status, player, response)],
      components: [
        ...(response.willpowerAvailable ? [willpowerRow(locale, userId, response)] : []),
        ...(status === 'ongoing' ? [cancelRow(locale, userId)] : []),
      ],
    },
    task,
    status,
    response,
    shown: (who) => shownTest(who, `${task.name} · ${task.successes}/${task.target}`, response),
  };
}

type RolledResponse = Extract<RollResponse, { kind: 'rolled' }>;

/** Adds a test to the task before it, and keeps or ends the task. */
function applyTest(
  store: Context['store'],
  channelId: string,
  userId: string,
  before: ProlongedTask,
  response: RolledResponse,
) {
  const { result } = response;
  // Each roll only adds successes; a roll with none is a painful failure (bestial too with a
  // Hunger 1), and either ends the task (p. 112).
  const disaster = result.outcome === 'painful-failure';
  const { task, status } = addProlongedTest(before, result.successes, { disaster });
  if (status === 'ongoing') store.saveProlonged(channelId, userId, task);
  else store.deleteProlonged(channelId, userId);
  return { task, status };
}

/** The message of a prolonged test: the task's progress, the dice and the outcome. */
function testEmbed(
  locale: Locale,
  task: ProlongedTask,
  status: ProlongedStatus,
  player: string,
  response: RolledResponse,
  note?: { name: string; value: string },
): EmbedBuilder {
  const { result } = response;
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
  if (note) embed.addFields(note);
  if (result.outcome === 'painful-failure') {
    embed.setColor(result.bestial ? COLORS.bestial : COLORS.painful).setFooter({
      text: t(locale, 'prolonged.disaster'),
    });
  } else if (status === 'completed') {
    embed.setColor(COLORS.success).setFooter({ text: t(locale, 'prolonged.completed') });
  } else if (status === 'failed') {
    embed.setColor(COLORS.painful).setFooter({ text: t(locale, 'prolonged.failed') });
  }
  return embed;
}

/**
 * Push Yourself (p. 104) on the player's last prolonged test: the picked normal dice (or up to
 * 3 failures) are rolled again, and the test counts with its new successes. Once per test, and
 * only on the last one, as the task after it is worked out from the task before it.
 */
export function prolongedWillpower(
  store: Context['store'],
  locale: Locale,
  channelId: string,
  userId: string,
  player: string,
  input: {
    faces: { normal: number[]; hunger: number[] };
    picked: number[] | 'auto';
    /** The character who pays 1 Willpower; none when the player plays without a tracker. */
    spender?: Character;
    actorId: string;
    roller?: DieRoller;
  },
):
  | { refuse: MessageKey; params?: Record<string, string | number> }
  | {
      message: { embeds: EmbedBuilder[]; components: ActionRowBuilder<ButtonBuilder>[] };
      task: ProlongedTask;
      status: ProlongedStatus;
      response: RolledResponse;
      rerolled: [number, number][];
      shown: (who: string) => Omit<ShownRoll, 'at'>;
    } {
  const last = store.getProlongedLast(channelId, userId);
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);
  if (!last || !same(last.normal, input.faces.normal) || !same(last.hunger, input.faces.hunger)) {
    return { refuse: 'prolonged.willpowerStale' };
  }
  if (last.used) return { refuse: 'button.alreadyUsed' };
  const { spender } = input;
  if (spender && spender.values.willpower <= 0) {
    return { refuse: 'willpower.none', params: { name: spender.name } };
  }
  const dice = input.picked === 'auto' ? failedDice(last.normal) : input.picked;
  if (!dice.length) return { refuse: 'willpower.noFailures' };

  const response = rerollWithWillpower(
    { ...last.request, channelId },
    last.normal,
    last.hunger,
    dice,
    input.roller,
  );
  const { task, status } = applyTest(store, channelId, userId, last.before, response);
  store.saveProlongedLast(channelId, userId, {
    ...last,
    normal: response.result.dice,
    used: true,
  });

  const changes = response.rerolled.map(([from, to]) => `${from} → ${to}`).join(', ');
  let spent = t(locale, 'willpower.spent', { changes });
  if (spender) {
    const after = store.campaign.setTrack(
      spender.id,
      'willpower',
      spender.values.willpower - 1,
      input.actorId,
    );
    if (after) {
      spent += `\n${t(locale, 'willpower.left', {
        name: after.name,
        left: after.values.willpower,
        max: willpowerMax(after.values),
      })}`;
    }
  }
  return {
    message: {
      embeds: [
        testEmbed(locale, task, status, player, response, { name: TERMS.willpower, value: spent }),
      ],
      components: status === 'ongoing' ? [cancelRow(locale, userId)] : [],
    },
    task,
    status,
    response,
    rerolled: response.rerolled,
    shown: (who) =>
      shownTest(
        who,
        `${task.name} · ${task.successes}/${task.target} · ${TERMS.willpower}`,
        response,
      ),
  };
}

const CANCEL_PREFIX = 'pl:cancel:';
// Willpower on a prolonged test: pl:wp:<step>:<userId>:<normal faces>:<hunger faces>, with
// step a (best failures), p (pick), s (the picked dice, a menu) or c (back), faces one digit
// each (0 for a 10).
const WP_PREFIX = 'pl:wp:';
type WpStep = 'a' | 'p' | 's' | 'c';

export function isProlongedId(customId: string): boolean {
  return customId.startsWith('pl:');
}

function wpId(step: WpStep, userId: string, faces: { normal: number[]; hunger: number[] }) {
  const enc = (dice: number[]) => dice.map((d) => String(d % 10)).join('') || '-';
  return `${WP_PREFIX}${step}:${userId}:${enc(faces.normal)}:${enc(faces.hunger)}`;
}

function decodeWpId(customId: string) {
  const [step, userId, normal, hunger] = customId.slice(WP_PREFIX.length).split(':');
  if (!step || !'apsc'.includes(step) || !userId || normal === undefined || hunger === undefined)
    return undefined;
  const dec = (text: string) =>
    text === '-' ? [] : [...text].map((c) => (c === '0' ? 10 : Number(c)));
  return { step: step as WpStep, userId, faces: { normal: dec(normal), hunger: dec(hunger) } };
}

/** Willpower on a prolonged test, as on any other roll: pick the dice, or the failures. */
function willpowerRow(
  locale: Locale,
  userId: string,
  response: RolledResponse,
): ActionRowBuilder<ButtonBuilder> {
  const faces = { normal: response.result.dice, hunger: response.result.hunger };
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    button(wpId('p', userId, faces), TERMS.willpower, ButtonStyle.Primary),
  );
  if (failedDice(faces.normal).length) {
    row.addComponents(
      button(wpId('a', userId, faces), t(locale, 'button.willpowerBest'), ButtonStyle.Primary),
    );
  }
  return row;
}

/** The Willpower buttons and menu of a prolonged test on Discord. */
async function handleProlongedWillpower(
  interaction: ButtonInteraction | StringSelectMenuInteraction,
  { store, roller }: Context,
): Promise<void> {
  const locale = localeFor(interaction, store);
  const ref = decodeWpId(interaction.customId);
  if (!ref) return;
  const ephemeral = (content: string) =>
    interaction.reply({ content, flags: MessageFlags.Ephemeral });
  if (interaction.user.id !== ref.userId)
    return void (await ephemeral(t(locale, 'button.notYours')));
  const channelId = interaction.channelId;
  const payer = store.campaign.willpowerPayer(interaction.guildId, channelId, ref.userId);
  if (payer === 'ambiguous') return void (await ephemeral(t(locale, 'willpower.pickCharacter')));
  const spender = typeof payer === 'object' ? payer.character : undefined;
  const task = store.getProlonged(channelId, ref.userId);

  if (ref.step === 'p' && interaction.isButton()) {
    if (spender && spender.values.willpower <= 0) {
      return void (await ephemeral(t(locale, 'willpower.none', { name: spender.name })));
    }
    const menu = new StringSelectMenuBuilder()
      .setCustomId(wpId('s', ref.userId, ref.faces))
      .setPlaceholder(t(locale, 'willpower.pick', { max: WILLPOWER_REROLL }))
      .setMinValues(1)
      .setMaxValues(Math.min(WILLPOWER_REROLL, ref.faces.normal.length))
      .addOptions(
        ref.faces.normal.map((face, i) => ({
          label: t(locale, 'willpower.option', { n: i + 1, face }),
          value: String(i),
        })),
      );
    await interaction.update({
      components: [
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          button(
            wpId('c', ref.userId, ref.faces),
            t(locale, 'button.cancel'),
            ButtonStyle.Secondary,
          ),
        ),
      ],
    });
    return;
  }
  if (ref.step === 'c') {
    const back = { result: { dice: ref.faces.normal, hunger: ref.faces.hunger } } as RolledResponse;
    await interaction.update({
      components: [
        willpowerRow(locale, ref.userId, back),
        ...(task ? [cancelRow(locale, ref.userId)] : []),
      ],
    });
    return;
  }
  const picked =
    ref.step === 's' && interaction.isStringSelectMenu()
      ? interaction.values.map(Number)
      : ('auto' as const);
  const done = prolongedWillpower(
    store,
    locale,
    channelId,
    ref.userId,
    interaction.user.displayName,
    {
      faces: ref.faces,
      picked,
      ...(spender ? { spender } : {}),
      actorId: interaction.user.id,
      ...(roller ? { roller } : {}),
    },
  );
  if ('refuse' in done) return void (await ephemeral(t(locale, done.refuse, done.params)));
  await interaction.update(done.message);
  showRoll(store, where(interaction), done.shown);
}

export async function handleProlongedSelect(
  interaction: StringSelectMenuInteraction,
  ctx: Context,
): Promise<void> {
  await handleProlongedWillpower(interaction, ctx);
}

/** The button that drops the player's task; only that player can press it. */
function cancelRow(locale: Locale, userId: string): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    button(`${CANCEL_PREFIX}${userId}`, t(locale, 'button.prolongedCancel'), ButtonStyle.Secondary),
  );
}

export async function handleProlongedButton(
  interaction: ButtonInteraction,
  { store, ...rest }: Context,
): Promise<void> {
  if (interaction.customId.startsWith(WP_PREFIX)) {
    await handleProlongedWillpower(interaction, { store, ...rest });
    return;
  }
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
  store.deleteProlongedLast(interaction.channelId, userId);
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
