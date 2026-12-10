import { SlashCommandBuilder } from 'discord.js';
import { runsChronicle } from '../auth/campaign.js';
import { described, localeFor, t } from '../i18n/index.js';
import { guildOf, pickChronicle, replyEphemeral, suggestChronicles } from './campaignShared.js';
import type { Command } from './types.js';

// The fallback to the panel's "table channel" picker: run it in the channel where the
// Chronicle is played. Only the Chronicle's Storyteller or a server admin may.

const data = described(
  new SlashCommandBuilder().setName('table'),
  'cmd.table.description',
).addStringOption((o) =>
  described(o.setName('chronicle'), 'opt.table.chronicle').setAutocomplete(true).setMaxLength(100),
);

export const table: Command = {
  data,

  async autocomplete(interaction, ctx) {
    await suggestChronicles(interaction, ctx);
  },

  async execute(interaction, ctx) {
    const locale = localeFor(interaction, ctx.store);
    const guildId = await guildOf(interaction, locale);
    if (!guildId) return;
    const target = await pickChronicle(interaction, ctx, locale, guildId);
    if (!target) return;
    if (!runsChronicle(interaction, target)) {
      return replyEphemeral(interaction, locale, 'chronicle.storytellerOnly');
    }
    if (target.channelId !== interaction.channelId) {
      ctx.store.bindChronicle(interaction.channelId, target.id);
    }
    await interaction.reply({
      content: t(locale, 'table.bound', { chronicle: target.name }),
    });
  },
};
