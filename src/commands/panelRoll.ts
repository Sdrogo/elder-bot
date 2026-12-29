import { ActionRowBuilder, type ButtonBuilder } from 'discord.js';
import { hungerDice, vitaeMax } from '../game/character.js';
import {
  failedDice,
  performRoll,
  rerollWithWillpower,
  type RollRequest,
  type RollResponse,
} from '../game/roll.js';
import { EmbedBuilder, type APIEmbed } from 'discord.js';
import { willpowerMax } from '../game/character.js';
import { bargainRequested } from '../interactions/rollButtons.js';
import { shownTest } from '../game/shownRoll.js';
import {
  attributeChoices,
  buildSheetPool,
  checkSurge,
  decodeSpecialty,
  decodeSurgeBonus,
  recipe,
  decodeSurgeKey,
  decodeTrait,
  secondChoices,
  specialtyChoices,
  surgeBonusChoices,
  surgeChoices,
  surgeKeysOf,
  surgeLabel,
  type PoolIssue,
  type SurgeKey,
  type TraitChoice,
} from '../game/sheetPool.js';
import { isLocale, t, type Locale } from '../i18n/index.js';
import type { Character, Chronicle } from '../state/campaign.js';
import type { ShownRoll } from '../state/stage.js';
import { TERMS, frenzyNotes, rollMessage, type RollMessage } from '../ui/format.js';
import { sheetCharacter } from './campaignShared.js';
import {
  ISSUE_KEYS,
  rollFromSheet,
  shortTitle,
  surgeEndButton,
  type SheetRefusal,
} from './sheetRoll.js';
import type { Context } from './types.js';

// Rolls made from the web panel: the same pool, Hunger, Blood Surge and messages as
// /elder roll. They are rolled and shown on the panel and the overlay whatever Discord does;
// the message is also posted in the Chronicle's table channel when it has one the bot can
// write in, so the buttons on it keep working there.

/** The sheet options as the panel sends them: the same values the Discord autocomplete carries. */
export const PANEL_NAMES = {
  attribute: 'attribute',
  with: 'with',
  specialty: 'specialization',
  surge: 'surge',
  surgeBonus: 'surge_bonus',
};

export interface PanelRollInput {
  attribute: string | null;
  with: string | null;
  specialty: string | null;
  surge: string | null;
  surgeBonus: string | null;
  /** Successes needed; 0 for an open roll. */
  difficulty: number;
  bonus: number;
  reason: string | null;
  /** Trying Again (p. 98): the second attempt, whose failure is painful. */
  retry?: boolean;
  /** Taking Half (p. 94): no roll, half the pool (rounded up) as successes. Never on a retry. */
  takeHalf?: boolean;
  /** The first attempt's title, for "… (Try again)". */
  retryOf?: string;
}

/**
 * The key a Chronicle's table state (prolonged tasks, roll requests) is kept under: its
 * Discord channel, or a key of its own when it has none, so the panel can roll without one.
 */
export function tableKey(chronicle: Chronicle): string {
  return chronicle.channelId ?? `panel:${chronicle.id}`;
}

/** What a panel roll produces: the message for the channel and the same roll for the overlay. */
export interface PanelRoll {
  /** The table key (see tableKey), not always a Discord channel. */
  channelId: string;
  message: RollMessage;
  response: RollResponse;
  /** For the browser: the roll as the overlay shows it. */
  shown: (who: string) => Omit<ShownRoll, 'at'>;
  who: string;
}

export function chronicleLocale(chronicle: Chronicle): Locale {
  return isLocale(chronicle.locale) ? chronicle.locale : 'en';
}

/** Why a panel roll can't happen, in the table's language. */
export function refusal(locale: Locale, side: SheetRefusal): string {
  return t(locale, side.refuse, side.params);
}

function build(
  locale: Locale,
  response: RollResponse,
  title: string,
  who: string,
  notes: Parameters<typeof rollMessage>[3],
  extra: ButtonBuilder[],
  label: string,
  channelId: string,
): PanelRoll {
  const message = rollMessage(locale, response, `${who}: ${title}`, notes);
  if (extra.length)
    message.components.push(new ActionRowBuilder<ButtonBuilder>().addComponents(extra));
  return { channelId, message, response, shown: (name) => shownTest(name, label, response), who };
}

/** A roll from a character's own sheet, for their owner. */
export function rollForCharacter(
  ctx: Context,
  character: Character,
  chronicle: Chronicle,
  input: PanelRollInput,
  roller = ctx.roller,
): PanelRoll | SheetRefusal {
  const locale = chronicleLocale(chronicle);
  const channelId = tableKey(chronicle);
  const { campaign } = ctx.store;
  // Rolling from this sheet makes it the one played, so Hunger, Willpower and the overlay agree.
  if (campaign.activeCharacter(channelId, character.ownerId)?.id !== character.id) {
    campaign.selectCharacter(character.id, character.ownerId);
  }
  const side = rollFromSheet(
    ctx,
    locale,
    { guildId: character.guildId, channelId },
    character.ownerId,
    character.ownerId,
    input,
    PANEL_NAMES,
  );
  if ('refuse' in side) return side;
  const hunger = hungerDice(side.character.values);
  const request: RollRequest = {
    channelId,
    userId: character.ownerId,
    dice: side.pool.dice,
    difficulty: input.difficulty,
    modifier: input.bonus,
    hunger,
    takeHalf: (input.takeHalf ?? false) && !input.retry,
    retry: input.retry ?? false,
  };
  const response = performRoll(request, { ...(roller ? { roller } : {}) });
  const label = input.retryOf
    ? `${input.retryOf} · ${TERMS.tryAgain}`
    : (input.reason ?? shortTitle(side.pool));
  const title = input.retryOf
    ? t(locale, 'roll.retryTitle', { title: input.reason ?? shortTitle(side.pool) })
    : label;
  const notes = [
    ...side.notes,
    {
      name: 'Hunger',
      value: t(locale, 'character.hungerFromVitae', {
        name: side.character.name,
        hunger,
        vitae: side.character.values.vitae,
        max: vitaeMax(side.character.values),
      }),
    },
  ];
  return build(
    locale,
    response,
    title,
    side.character.name,
    notes,
    surgeEndButton(locale, side),
    label,
    channelId,
  );
}

/** A free roll by the Storyteller: a number of dice, for an NPC or for the table. */
export function rollForStoryteller(
  ctx: Context,
  chronicle: Chronicle,
  storytellerId: string,
  displayName: string,
  input: { dice: number; npc: boolean; difficulty: number; bonus: number; reason: string | null },
  roller = ctx.roller,
): PanelRoll | SheetRefusal {
  const locale = chronicleLocale(chronicle);
  const channelId = tableKey(chronicle);
  const request: RollRequest = {
    channelId,
    userId: storytellerId,
    dice: input.dice,
    difficulty: input.difficulty,
    modifier: input.bonus,
    hunger: 0,
    takeHalf: false,
    retry: false,
  };
  const response = performRoll(request, { npc: input.npc, ...(roller ? { roller } : {}) });
  const label = input.reason ?? t(locale, input.npc ? 'npc.name' : 'roll.title');
  return build(locale, response, label, displayName, [], [], label, channelId);
}

export interface RollOptions {
  attributes: TraitChoice[];
  second: TraitChoice[];
  specialties: TraitChoice[];
  surges: TraitChoice[];
  surgeBonuses: TraitChoice[];
  /** The surge traits already in this roll (the Attribute, the Discipline of a power). */
  surgeInRoll: SurgeKey[];
  hunger: number;
  vitae: number;
  /** Blood Surges running for the scene: "Strength +1". */
  activeSurges: string[];
  /**
   * The pool picked so far, as the roll will count it (the Blood Surge picked included), or why
   * it can't be rolled yet: `issue` in the Chronicle's language for Discord's words, `code` for
   * the panel to say it in its own (issue #119, AC19).
   */
  pool?: { recipe: string; dice: number } | { issue: string; code: PoolIssue };
  /**
   * The Blood Surge picked, before the roll: its dots, the Vitae it spends and the Vitae and
   * Hunger it leaves (it is spent before the test, so the roll takes that Hunger), or why it
   * can't be taken.
   */
  surge?: { dots: number; cost: number; vitae: number; hunger: number } | { code: PoolIssue };
}

/**
 * The choices of the roll bar for a character's sheet, given what is picked so far:
 * the lists the Discord autocomplete shows, minus the 25-item limit.
 */
export function rollOptions(
  ctx: Context,
  character: Character,
  picked: {
    attribute: string | null;
    with: string | null;
    specialty?: string | null;
    surge: string | null;
    surgeBonus?: string | null;
  },
  locale: Locale = 'en',
): RollOptions | undefined {
  const found = sheetCharacter(ctx, {
    guildId: character.guildId,
    channelId: null,
    userId: character.ownerId,
    character,
  });
  if (!found.sheet) return undefined;
  const { sheet } = found;
  const { campaign } = ctx.store;
  const surges = campaign.getSurges(character.id);
  const impairments = campaign.getImpairments(character.id);
  const attribute = decodeTrait(picked.attribute);
  const second = decodeTrait(picked.with);
  const key = decodeSurgeKey(picked.surge);
  const specialty = decodeSpecialty(picked.specialty);
  // The Surge the bar has picked, checked and priced as the roll will (sheetRoll.ts): no bonus
  // picked is +1. Nothing is spent here.
  let surge: RollOptions['surge'];
  let poolSurges = surges;
  if (key) {
    const dots = decodeSurgeBonus(picked.surgeBonus) ?? 1;
    const check = checkSurge(sheet, character.values, surges, { key, dots });
    if (typeof check === 'string') surge = { code: check };
    else {
      const vitae = character.values.vitae - check.cost;
      surge = {
        dots,
        cost: check.cost,
        vitae,
        hunger: hungerDice({ ...character.values, vitae }),
      };
      poolSurges = check.surges;
    }
  }
  let pool: RollOptions['pool'];
  if (attribute || second) {
    const built = buildSheetPool({
      sheet,
      values: character.values,
      surges: poolSurges,
      impairments,
      ...(attribute ? { attribute } : {}),
      ...(second
        ? {
            second:
              second.kind === 'skill' && specialty !== undefined
                ? { ...second, specialty }
                : second,
          }
        : {}),
    });
    pool =
      typeof built === 'string'
        ? { issue: t(locale, ISSUE_KEYS[built]), code: built }
        : { recipe: recipe(built), dice: built.dice };
  }
  return {
    ...(pool ? { pool } : {}),
    ...(surge ? { surge } : {}),
    attributes: attributeChoices(sheet, character.values, surges, impairments),
    second: secondChoices(
      sheet,
      character.values,
      surges,
      attribute?.kind === 'attr' ? attribute.id : undefined,
      impairments,
    ),
    specialties: specialtyChoices(sheet, second),
    surges: surgeChoices(sheet, character.values, surges, surgeKeysOf(attribute, second)),
    surgeBonuses: key ? surgeBonusChoices(sheet, character.values, surges, key) : [],
    surgeInRoll: surgeKeysOf(attribute, second),
    hunger: hungerDice(character.values),
    vitae: character.values.vitae,
    activeSurges: (Object.entries(surges) as [SurgeKey, number][]).map(
      ([k, dots]) => `${surgeLabel(k)} +${dots}`,
    ),
  };
}

/** The steps a roll still offers on the panel, as on its Discord buttons. */
export interface RollActions {
  willpower: boolean;
  /** Failed normal dice a one-click Willpower reroll would take (up to 3). */
  failed: number;
  bargain: boolean;
  retry: boolean;
}

export function actionsOf(response: RollResponse, npc = false): RollActions {
  if (response.kind !== 'rolled' || npc) {
    return { willpower: false, failed: 0, bargain: false, retry: false };
  }
  return {
    willpower: response.willpowerAvailable,
    failed: failedDice(response.result.dice).length,
    bargain: response.bargainAvailable,
    retry: response.retryAvailable,
  };
}

/** A roll made on the panel, kept so the panel can take its next steps. */
export interface PanelRollState {
  ownerId: string;
  characterId: number;
  chronicleId: number;
  guildId: string;
  /** The table key (see tableKey). */
  channelId: string;
  /** The roll's message on Discord, when it was posted there. */
  posted: { channelId: string; messageId: string } | null;
  /** Its link on Discord, for the history. */
  link: string | null;
  locale: Locale;
  /** The overlay label and the embed title of the roll as it is now. */
  label: string;
  title: string;
  who: string;
  request: RollRequest;
  faces: { normal: number[]; hunger: number[] };
  embed: APIEmbed;
  /** What was picked on the sheet, for Try again (another Attribute or Skill). */
  picks: { attribute: string | null; with: string | null };
  actions: RollActions;
}

/**
 * Push Yourself (p. 104) from the panel: 1 Willpower from the character played at the table,
 * then the picked normal dice (or up to 3 failures) are rolled again.
 */
export function panelWillpower(
  ctx: Context,
  state: PanelRollState,
  picked: number[] | 'auto',
  roller = ctx.roller,
):
  | { message: RollMessage; response: ReturnType<typeof rerollWithWillpower>; label: string }
  | SheetRefusal {
  const { campaign } = ctx.store;
  // The roll was made from this character's sheet: they pay, whatever is selected since.
  const spender = campaign.getCharacter(state.characterId);
  if (spender && spender.values.willpower <= 0) {
    return { refuse: 'willpower.none', params: { name: spender.name } };
  }
  const dice = picked === 'auto' ? failedDice(state.faces.normal) : picked;
  if (!dice.length) return { refuse: 'willpower.noFailures' };
  const response = rerollWithWillpower(
    state.request,
    state.faces.normal,
    state.faces.hunger,
    dice,
    roller,
  );
  const changes = response.rerolled.map(([from, to]) => `${from} → ${to}`).join(', ');
  let spent = t(state.locale, 'willpower.spent', { changes });
  if (spender) {
    const after = campaign.setTrack(
      spender.id,
      'willpower',
      spender.values.willpower - 1,
      state.ownerId,
    );
    if (after) {
      spent += `\n${t(state.locale, 'willpower.left', {
        name: after.name,
        left: after.values.willpower,
        max: willpowerMax(after.values),
      })}`;
    }
  }
  const message = rollMessage(state.locale, response, state.title, [
    // A frenzy roll keeps what it said about its pool and Difficulty (#173).
    ...(state.request.frenzy ? frenzyNotes(state.embed.fields, state.request.frenzy) : []),
    { name: TERMS.willpower, value: spent },
  ]);
  return { message, response, label: `${state.label} · ${TERMS.willpower}` };
}

/** Beast's Bargain asked from the panel: the Storyteller grants or refuses it on Discord. */
export function panelBargain(state: PanelRollState) {
  return bargainRequested(state.locale, new EmbedBuilder(state.embed), state.request);
}
