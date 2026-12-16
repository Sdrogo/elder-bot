import {
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  PermissionFlagsBits,
  type GuildBasedChannel,
  type Interaction,
} from 'discord.js';
import { commands } from './commands/index.js';
import { autocompleteElder, runElder } from './commands/elder.js';
import { handleMasqueradeButton, isMasqueradeId } from './commands/masquerade.js';
import {
  handleProlongedButton,
  handleProlongedSelect,
  isProlongedId,
} from './commands/prolonged.js';
import { handleSurgeButton, isSurgeId } from './interactions/surgeButtons.js';
import type { Context } from './commands/types.js';
import { loadConfig } from './config.js';
import { localeFor, resolveLocale, t } from './i18n/index.js';
import {
  handleCampaignButton,
  handleCampaignSelect,
  isCampaignId,
} from './interactions/campaignButtons.js';
import { handleRollButton, handleRollModal, handleRollSelect } from './interactions/rollButtons.js';
import { Store } from './state/store.js';
import { syncDiceEmojis } from './ui/diceEmojis.js';
import { startPanel } from './web/server.js';
import { DISCORD_CONCURRENCY, mapLimit } from './web/lookups.js';

const config = loadConfig();
const ctx: Context = {
  store: new Store(config.databasePath, config.secret ? { secret: config.secret } : {}),
  ...(config.panel ? { panelUrl: config.panel.url } : {}),
};
const byName = new Map(commands.map((c) => [c.data.name, c]));

// Slash commands and buttons need no privileged intents.
// No mentions: text typed by players (task names, reasons) must never ping @everyone or a role.
const client = new Client({ intents: [GatewayIntentBits.Guilds], allowedMentions: { parse: [] } });

// Log gateway and stray async errors instead of letting them crash the process.
client.on(Events.Error, (error) => console.error('Errore del client Discord:', error));
process.on('unhandledRejection', (error) => console.error('Promise non gestita:', error));

client.once(Events.ClientReady, (c) => {
  console.log(`Connesso come ${c.user.tag}`);
  // Without the emojis the dice are shown as numbers, so a failure here is not fatal.
  syncDiceEmojis(c).catch((error) => console.error('Emoji dei dadi non caricate:', error));
});

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      await runElder(byName, interaction, ctx);
    } else if (interaction.isAutocomplete()) {
      await autocompleteElder(byName, interaction, ctx);
    } else if (interaction.isButton()) {
      const id = interaction.customId;
      if (isCampaignId(id)) await handleCampaignButton(interaction, ctx);
      else if (isMasqueradeId(id)) await handleMasqueradeButton(interaction, ctx);
      else if (isProlongedId(id)) await handleProlongedButton(interaction, ctx);
      else if (isSurgeId(id)) await handleSurgeButton(interaction, ctx);
      else await handleRollButton(interaction, ctx);
    } else if (interaction.isStringSelectMenu()) {
      if (isCampaignId(interaction.customId)) await handleCampaignSelect(interaction, ctx);
      else if (isProlongedId(interaction.customId)) await handleProlongedSelect(interaction, ctx);
      else await handleRollSelect(interaction, ctx);
    } else if (interaction.isModalSubmit()) {
      await handleRollModal(interaction, ctx);
    }
  } catch (error) {
    console.error(error);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      let locale = resolveLocale(interaction.locale);
      try {
        locale = localeFor(interaction, ctx.store);
      } catch {
        // The store may be what failed: answer in the user's own language.
      }
      const content = t(locale, 'error.generic');
      await interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => undefined);
    }
  }
});

// The web panel starts only when PANEL_URL and DISCORD_CLIENT_SECRET are set.
const panel = config.panel
  ? startPanel(
      {
        store: ctx.store,
        publicUrl: config.panel.url,
        clientId: config.clientId,
        clientSecret: config.panel.clientSecret,
        exlibrisApiUrl: config.exlibrisApiUrl,
        // One REST call per server the bot is on; no privileged intent needed. Each server is
        // its own Discord route, so up to DISCORD_CONCURRENCY of them go at once (#125).
        guildsOf: async (userId) => {
          const all = [...client.guilds.cache.values()];
          const found = await mapLimit(all, DISCORD_CONCURRENCY, (guild) =>
            guild.members.fetch({ user: userId, cache: false }).catch(() => undefined),
          );
          return all
            .filter((_guild, i) => found[i])
            .map((guild) => ({ id: guild.id, name: guild.name }));
        },
        // Channels of the server with text chat. Those where the user or the bot cannot
        // read/write are listed too, with the reason, so nothing seems to be missing.
        channelsOf: async (guildId, userId) => {
          const guild = client.guilds.cache.get(guildId);
          if (!guild) return [];
          const [channels, threads, member, bot] = await Promise.all([
            guild.channels.fetch(),
            guild.channels.fetchActiveThreads().catch(() => undefined),
            guild.members.fetch({ user: userId, cache: false }).catch(() => undefined),
            guild.members.fetchMe(),
          ]);
          if (!member) return [];
          const textual = new Set<ChannelType>([
            ChannelType.GuildText,
            ChannelType.GuildAnnouncement,
            ChannelType.GuildVoice,
            ChannelType.GuildStageVoice,
          ]);
          const out: { id: string; name: string; blocked?: 'user' | 'bot-view' | 'bot-send' }[] =
            [];
          const add = (ch: GuildBasedChannel, name: string, sendFlag: bigint) => {
            let blocked: 'user' | 'bot-view' | 'bot-send' | undefined;
            if (!ch.permissionsFor(member)?.has(PermissionFlagsBits.ViewChannel)) blocked = 'user';
            else if (!ch.permissionsFor(bot)?.has(PermissionFlagsBits.ViewChannel))
              blocked = 'bot-view';
            // Rolls are posted as embeds: without Embed Links Discord refuses them.
            else if (!ch.permissionsFor(bot)?.has([sendFlag, PermissionFlagsBits.EmbedLinks]))
              blocked = 'bot-send';
            out.push({ id: ch.id, name, ...(blocked ? { blocked } : {}) });
          };
          const sorted = [...channels.values()]
            .filter((ch): ch is NonNullable<typeof ch> => ch !== null && textual.has(ch.type))
            .sort((a, b) => a.rawPosition - b.rawPosition);
          for (const ch of sorted) {
            // Voice channels only if the user can see them: their chat is rarely wanted.
            const voice =
              ch.type === ChannelType.GuildVoice || ch.type === ChannelType.GuildStageVoice;
            if (voice && !ch.permissionsFor(member)?.has(PermissionFlagsBits.ViewChannel)) continue;
            add(ch, `#${ch.name}`, PermissionFlagsBits.SendMessages);
          }
          for (const th of threads?.threads.values() ?? []) {
            add(
              th,
              `#${th.parent?.name ?? '?'} › ${th.name}`,
              PermissionFlagsBits.SendMessagesInThreads,
            );
          }
          return out;
        },
        // Rolls from the panel go to the Chronicle's table channel, as the bot.
        // Optional: a panel roll is made and shown on the panel and the overlay anyway.
        canPost: async (channelId) => {
          const channel = await client.channels.fetch(channelId).catch(() => null);
          if (!channel || !channel.isTextBased() || channel.isDMBased()) return false;
          const me = channel.guild.members.me ?? (await channel.guild.members.fetchMe());
          return channel
            .permissionsFor(me)
            .has([
              PermissionFlagsBits.ViewChannel,
              channel.isThread()
                ? PermissionFlagsBits.SendMessagesInThreads
                : PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.EmbedLinks,
            ]);
        },
        postRoll: async (channelId, message) => {
          const channel = await client.channels.fetch(channelId);
          if (!channel?.isSendable()) throw new Error('canale non disponibile');
          const sent = await channel.send(message);
          return { url: sent.url, id: sent.id };
        },
        editRoll: async (channelId, messageId, message) => {
          const channel = await client.channels.fetch(channelId);
          if (!channel?.isTextBased()) throw new Error('canale non disponibile');
          const sent = await channel.messages.fetch(messageId);
          await sent.edit(message);
        },
        memberName: async (guildId, userId) => {
          const guild = client.guilds.cache.get(guildId);
          const member = await guild?.members
            .fetch({ user: userId, cache: false })
            .catch(() => undefined);
          return member?.displayName;
        },
      },
      config.panel.port,
    )
  : undefined;

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    panel?.close();
    void client.destroy().finally(() => {
      ctx.store.close();
      process.exit(0);
    });
  });
}

await client.login(config.token);
