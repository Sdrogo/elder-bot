import { ActionRowBuilder, type ButtonBuilder } from 'discord.js';
import { hungerDice, vitaeMax } from '../game/character.js';
import { performRoll, type RollRequest, type RollResponse } from '../game/roll.js';
import { shownTest } from '../game/shownRoll.js';
import {
  attributeChoices,
  buildSheetPool,
  decodeSpecialty,
  recipe,
  decodeSurgeKey,
  decodeTrait,
  secondChoices,
  specialtyChoices,
  surgeBonusChoices,
  surgeChoices,
  surgeKeysOf,
  type TraitChoice,
} from '../game/sheetPool.js';
import { isLocale, t, type Locale } from '../i18n/index.js';
import type { Character, Chronicle } from '../state/campaign.js';
import type { ShownRoll } from '../state/stage.js';
import { rollMessage, type RollMessage } from '../ui/format.js';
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
// /elder roll, posted in the Chronicle's table channel so the buttons on them keep working.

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
}

/** What a panel roll produces: the message for the channel and the same roll for the overlay. */
export interface PanelRoll {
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
  const channelId = chronicle.channelId;
  if (!channelId) return { refuse: 'panelRoll.noChannel' };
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
    takeHalf: false,
    retry: false,
  };
  const response = performRoll(request, { ...(roller ? { roller } : {}) });
  const label = input.reason ?? shortTitle(side.pool);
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
    label,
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
  const channelId = chronicle.channelId;
  if (!channelId) return { refuse: 'panelRoll.noChannel' };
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
  hunger: number;
  vitae: number;
  /** The pool picked so far, as the roll will count it, or why it can't be rolled yet. */
  pool?: { recipe: string; dice: number } | { issue: string };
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
  let pool: RollOptions['pool'];
  if (attribute || second) {
    const built = buildSheetPool({
      sheet,
      values: character.values,
      surges,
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
        ? { issue: t(locale, ISSUE_KEYS[built]) }
        : { recipe: recipe(built), dice: built.dice };
  }
  return {
    ...(pool ? { pool } : {}),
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
    hunger: hungerDice(character.values),
    vitae: character.values.vitae,
  };
}
