import {
  ExLibrisClient,
  ExLibrisFailure,
  looksLikeKey,
  DEFAULT_API_URL,
  type Fetch as ExLibrisFetch,
} from '../exlibris/client.js';
import { downloadImage } from '../exlibris/image.js';
import {
  SpotifyFailure,
  authorizeUrl as spotifyAuthorizeUrl,
  currentlyPlaying,
  exchangeCode,
  looksLikeClientId,
  newPkce,
  refreshTokens,
  type Fetch as SpotifyFetch,
} from '../spotify/client.js';
import { MODES, POSITIONS, STYLES, type MusicSettings } from '../state/spotify.js';
import {
  FILE_HOSTS,
  UUID,
  cleanCard,
  cleanDocuments,
  cleanRooms,
  cleanTags,
} from '../exlibris/shapes.js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CLANS,
  CLAN_NAMES,
  LIMITS,
  SECT_NAMES,
  TIERS,
  TIER_NAMES,
  cleanName,
  healthMax,
  slugify,
  hungerDice,
  isClan,
  isSect,
  isTier,
  isTrack,
  type Track,
  newCharacter,
  vitaeMax,
  willpowerMax,
  SECTS,
  type CharacterValues,
  type Clan,
} from '../game/character.js';
import {
  FRAME_PRESETS,
  FRAME_THEMES,
  cleanFrameName,
  isFrameColor,
  parseFrameLook,
  parseFrameRef,
  type FrameLook,
  type FrameRef,
} from '../state/frames.js';
import { decodeImpairKey, impairedCategories, type ImpairKey } from '../game/sheetPool.js';
import {
  CHRONICLE_TIERS,
  isChronicleTier,
  tierFits,
  type Character,
  type Chronicle,
  type ChronicleTier,
} from '../state/campaign.js';
import {
  coterieHavenDots,
  evaluate,
  isCoterieHaven,
  resourceTotals,
  trackerValues,
  resourceLabels,
  resourceSubjects,
  type SheetDraft,
} from '../game/creation.js';
import {
  DEFAULT_DOWNTIME_ACTIONS,
  isDowntimeActions,
  resourceState,
  type RecoverPick,
} from '../game/resources.js';
import {
  blockers,
  canUndo,
  needsApproval,
  applyAdvance,
  applyAdvances,
  costOf,
  newResourceKey,
  parseAdvance,
  requestSubject,
  resourceAdvance,
  type Advance,
  type RequestSubject,
} from '../game/advancement.js';
import { PATHS } from '../game/alpha2/background.js';
import { advanceNote } from '../game/xp.js';
import { TIER_RULES } from '../game/alpha2/tiers.js';
import type { RaiseResource } from '../state/resources.js';
import { awardAmount, parseAward, parseSessionAwards, totals } from '../game/xp.js';
import { detailsError, parseDraft } from '../game/draft.js';
import { isSaveMark, type Draft } from '../state/drafts.js';
import type { Downtime } from '../state/resources.js';
import { SESSION_DAYS, type WebSession } from '../state/sessions.js';
import {
  BACKGROUND_TYPES,
  LAYOUTS,
  MAX_BACKGROUND,
  GRID,
  MAX_PORTRAIT,
  portraitCrop,
  type PortraitInfo,
  RESOLUTIONS,
  cleanLayoutName,
  parseLayoutItems,
  camLinks,
  imageType,
  isLayout,
  type Layout,
  isResolution,
  isTransition,
  isTransitionMs,
  isScreenKind,
  parseScreenStyle,
  SCREEN_MINUTES,
  SCREEN_TITLE_MAX,
  TRANSITION_MS,
} from '../state/stage.js';
import { MASQUERADE_BOXES, type Store } from '../state/store.js';
import { LANGUAGE_NAMES, LOCALES, isLocale, t } from '../i18n/index.js';
import { authorizeUrl, identify, type Fetch, type OAuthApp } from './discord.js';
import {
  actionsOf,
  panelBargain,
  panelWillpower,
  refusal,
  rollForCharacter,
  rollForStoryteller,
  rollOptions,
  chronicleLocale,
  tableKey,
  type PanelRoll,
  type PanelRollState,
  PANEL_NAMES,
} from '../commands/panelRoll.js';
import { FRENZY_TYPES, frenzySetup, frenzyTest, type FrenzyType } from '../commands/frenzy.js';
import { prolongedRoll, prolongedStart, prolongedWillpower } from '../commands/prolonged.js';
import { contestRoll, type ContestInput } from '../commands/contest.js';
import { rollFromSheet } from '../commands/sheetRoll.js';
import { PROLONGED_TARGETS, PROLONGED_TESTS } from '../dice/prolonged.js';
import { claimRollStep, isRollStepClaimed, releaseRollStep } from '../interactions/rollButtons.js';
import { WILLPOWER_REROLL, failedDice } from '../game/roll.js';
import { shownTest } from '../game/shownRoll.js';
import type { DieRoller } from '../dice/roller.js';
import type { RollMessage } from '../ui/format.js';
import { DISCORD_CONCURRENCY, LookupCache, concurrencyLimit } from './lookups.js';

// The web panel: "Log in with Discord", then each user sees their own characters and Chronicles.
// It listens inside the container only; cloudflared is the one way in from the Internet.

const SESSION_COOKIE = 'elder_session';
const STATE_COOKIE = 'elder_oauth_state';
const STATE_MINUTES = 10;
/**
 * Requests per minute for one address (pages, the API, streams, OBS pages, unknown paths) and
 * changes per minute for one user (NFR-03); logins have their own, lower limit.
 */
const RATE_LIMIT = 120;
/**
 * Requests per minute for one address for the files the server knows by name and sends the same
 * to everyone (`isSharedFile`): one page load asks for 20 to 30 of them, so with the 120 above a
 * few reloads from one shared Wi-Fi broke the page (#157, NFR-03). A safety net, not a budget.
 */
const STATIC_LIMIT = 1200;
const LOGIN_LIMIT = 10;
const MAX_BODY = 4096;
/** A saved draft of a character sheet is bigger than any other change. */
const MAX_DRAFT_BODY = 16_384;

/** The static pages live in panel/ at the root of the repository (and of the image). */
export const STATIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'panel');

/** The OBS frame pages are the overlay program's own, served by the bot too. */
export const OVERLAY_DIR = join(STATIC_DIR, '..', 'overlay', 'static');
/** Clan and sect symbols (Paradox IP, not in git): a folder mounted read-only on the VPS. */
export const SYMBOLS_DIR = join(STATIC_DIR, '..', 'symbols');

/**
 * The character creation engine runs in the browser too, as the same modules the server runs:
 * dist/game in the image. Only these files are served, and only as JavaScript.
 */
export const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'game');
const GAME_MODULES = new Set([
  'advancement',
  'creation',
  'alpha2/background',
  'alpha2/clans',
  'alpha2/core',
  'alpha2/details',
  'alpha2/disciplines',
  'alpha2/prereq',
  'alpha2/tiers',
  'resources',
]);

const OVERLAY_FILES: Record<string, string> = {
  'common.js': 'text/javascript; charset=utf-8',
  'icons.js': 'text/javascript; charset=utf-8',
  'frame.js': 'text/javascript; charset=utf-8',
  'framekit.js': 'text/javascript; charset=utf-8',
  'frames.js': 'text/javascript; charset=utf-8',
  'overlay.css': 'text/css; charset=utf-8',
};
const SYMBOLS = new Set<string>([...CLANS, ...SECTS.filter((s) => s !== 'none')]);

/** The frames load their fonts from Google Fonts; everything else is the bot's own. */
const OVERLAY_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; " +
  "font-src https://fonts.gstatic.com; img-src 'self' https://i.scdn.co; connect-src 'self'; base-uri 'none'; " +
  // Each player's webcam comes from VDO.Ninja in a frame of its own.
  'frame-src https://vdo.ninja; ' +
  // The panel shows the scene as a live preview while the Storyteller changes the frames.
  "form-action 'none'; frame-ancestors 'self'";

/** Open live streams to OBS: in all, and for one view key. */
const MAX_STREAMS = 64;
const MAX_STREAMS_PER_USER = 16;
/** How often a stream checks the database for changes, in ms. */
const STREAM_TICK_MS = 1000;

/**
 * The panel's files, the only ones served from panel/ (any other path is not found). The home's
 * code is split by area into classic scripts that share one scope (#125, AC8): text.js (also on
 * the login page, with login.js), shared.js, personaggi.js, narratore.js, scena.js, inonda.js,
 * impostazioni.js, cornici.js, start.js. The creation wizard is ES modules split by area (#136):
 * wizard.js (the entry crea.html names), wizardtext.js, wizarddom.js, wizardstate.js and
 * wizardsteps.js; logout.js is «Esci» of the pages that are ES modules. The roll bar of the sheet
 * and Tira likewise: roll.js, rolltext.js, rolldom.js and rollother.js. The sheet's Resources
 * (#152) are sheetres.js, imported by scheda.js.
 */
const STATIC_FILES: Record<string, string> = {
  '/text.js': 'text/javascript; charset=utf-8',
  '/shared.js': 'text/javascript; charset=utf-8',
  '/personaggi.js': 'text/javascript; charset=utf-8',
  '/narratore.js': 'text/javascript; charset=utf-8',
  '/scena.js': 'text/javascript; charset=utf-8',
  '/inonda.js': 'text/javascript; charset=utf-8',
  '/impostazioni.js': 'text/javascript; charset=utf-8',
  '/cornici.js': 'text/javascript; charset=utf-8',
  '/start.js': 'text/javascript; charset=utf-8',
  '/login.js': 'text/javascript; charset=utf-8',
  '/nav.js': 'text/javascript; charset=utf-8',
  '/ui.js': 'text/javascript; charset=utf-8',
  '/toast.js': 'text/javascript; charset=utf-8',
  '/panel.css': 'text/css; charset=utf-8',
  '/wizard.js': 'text/javascript; charset=utf-8',
  '/wizardtext.js': 'text/javascript; charset=utf-8',
  '/wizarddom.js': 'text/javascript; charset=utf-8',
  '/wizardstate.js': 'text/javascript; charset=utf-8',
  '/wizardsteps.js': 'text/javascript; charset=utf-8',
  '/logout.js': 'text/javascript; charset=utf-8',
  '/wizard.css': 'text/css; charset=utf-8',
  '/roll.css': 'text/css; charset=utf-8',
  '/scheda.js': 'text/javascript; charset=utf-8',
  '/roll.js': 'text/javascript; charset=utf-8',
  '/rolltext.js': 'text/javascript; charset=utf-8',
  '/rolldom.js': 'text/javascript; charset=utf-8',
  '/rollother.js': 'text/javascript; charset=utf-8',
  '/sheetres.js': 'text/javascript; charset=utf-8',
  '/exlibris.js': 'text/javascript; charset=utf-8',
  '/exbrowse.js': 'text/javascript; charset=utf-8',
  '/tira.js': 'text/javascript; charset=utf-8',
  '/history.js': 'text/javascript; charset=utf-8',
  '/boot.js': 'text/javascript; charset=utf-8',
};

/**
 * Engine imports in browser scripts: `from '/game/x.js'`, `from './x.js'`, `import('../x.js')`.
 * Only the panel's own module paths, never a full URL.
 */
const MODULE_IMPORT =
  /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\/game\/[a-z0-9/]+\.js|\.{1,2}\/[^'"?]+\.js)\2/g;

/**
 * The version each panel page names for each panel file (`/text.js` -> `1`), read from the pages.
 * Only that number is a version that exists: any other `?v=` would be today's file stored under
 * an address a later deploy will name (#125, AC7).
 */
export async function pageVersions(dir: string): Promise<Map<string, string>> {
  const versions = new Map<string, string>();
  for (const page of (await readdir(dir)).filter((f) => f.endsWith('.html'))) {
    const html = await readFile(join(dir, page), 'utf8');
    for (const [, file, v] of html.matchAll(/(?:src|href)="(\/[a-z]+\.(?:js|css))\?v=(\d+)"/g)) {
      versions.set(file!, v!);
    }
  }
  return versions;
}

/**
 * Gives every engine import a version, so that a browser or Cloudflare never pairs a new
 * panel script with an engine module kept from the previous deploy.
 */
export function versionImports(code: string, version: string): string {
  return code.replace(MODULE_IMPORT, (_all, head: string, quote: string, spec: string) => {
    return `${head}${quote}${spec}?v=${version}${quote}`;
  });
}

/** Images from Ex Libris's file hosts (signed links), for the Documents' thumbnails. */
const EXLIBRIS_IMAGES = `img-src 'self' ${FILE_HOSTS.map((h) => `https://${h}`).join(' ')}`;

/** The Ex Libris page also shows thumbnails straight from Ex Libris's file hosts (signed links). */
const EXLIBRIS_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; " +
  `${EXLIBRIS_IMAGES}; ` +
  "connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'";

/** The panel's policy: every page but the home and the Ex Libris page. */
const PANEL_CSP =
  // Google Fonts only for the preview of the OBS screens, which use the same fonts.
  "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; " +
  "font-src https://fonts.gstatic.com; img-src 'self'; connect-src 'self'; " +
  // The OBS scene's own page, as a live preview of the frames.
  "frame-src 'self'; " +
  "form-action 'self' https://discord.com; frame-ancestors 'none'; base-uri 'none'";

/**
 * The home (a logged-in user's index.html): the panel's policy, with images also from Ex Libris's
 * file hosts, because In onda shows the Document browser on a computer (#168). Images only, the
 * same two hosts as the Ex Libris page; nothing else is widened.
 */
const HOME_CSP = PANEL_CSP.replace("img-src 'self'", EXLIBRIS_IMAGES);

const SECURITY_HEADERS = {
  'Content-Security-Policy': PANEL_CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/** What became of a panel roll's message on Discord. */
export type DiscordPost = 'posted' | 'no-channel' | 'cannot-post' | 'failed' | 'off';

export interface PanelDeps {
  store: Store;
  /** Public address, no trailing slash: https://elder.example.com */
  publicUrl: string;
  clientId: string;
  clientSecret: string;
  fetchFn?: Fetch;
  /** The Ex Libris API (EXLIBRIS_API_URL) and its fetch, replaceable in tests. */
  exlibrisApiUrl?: string;
  exlibrisFetch?: ExLibrisFetch;
  /** Spotify's fetch, replaceable in tests. */
  spotifyFetch?: SpotifyFetch;
  staticDir?: string;
  overlayDir?: string;
  symbolsDir?: string;
  gameDir?: string;
  /** Appended to engine imports; a fresh one on every start by default. */
  assetVersion?: string;
  now?: () => number;
  /**
   * The Discord servers the bot shares with a user, where they can create characters.
   * Without it, only the servers where they already have a character or a Chronicle count.
   */
  guildsOf?: (userId: string) => Promise<Guild[]>;
  /** Text channels of a server where both the user and the bot can read and write. */
  channelsOf?: (guildId: string, userId: string) => Promise<Guild[]>;
  /** A member's name on a server, or undefined when they are not on it. */
  memberName?: (guildId: string, userId: string) => Promise<string | undefined>;
  /** Whether the bot can post in a channel; checked before a roll spends any Vitae. */
  canPost?: (channelId: string) => Promise<boolean>;
  /** Posts a roll in a channel; resolves to the message's link and id. Without it, no panel rolls. */
  postRoll?: (channelId: string, message: RollMessage) => Promise<{ url: string; id: string }>;
  /** Changes a posted roll: a Willpower reroll, Beast's Bargain asked, Try again taken. */
  editRoll?: (
    channelId: string,
    messageId: string,
    message: Partial<RollMessage> & { components: RollMessage['components'] },
  ) => Promise<void>;
  /** The dice, replaceable in tests. */
  roller?: DieRoller;
  /** The longest /api/me waits for Discord (DISCORD_WAIT_MS by default), replaceable in tests. */
  discordWaitMs?: number;
}

export interface Guild {
  id: string;
  name: string;
  /** Set on channels that cannot be chosen: who lacks which permission. */
  blocked?: 'user' | 'bot-view' | 'bot-send';
}

/**
 * How long a Discord lookup (a user's servers, a server's channels, a member's name) counts as
 * fresh: a decision reads it again after this, and /api/me refreshes it in the background.
 */
const GUILDS_TTL_MS = 5 * 60_000;
/** Past this age a lookup is not shown either: /api/me waits for Discord again. */
const STALE_MAX_MS = 24 * 60 * 60_000;
/** The longest /api/me waits for Discord; then it answers without the missing names (#125). */
const DISCORD_WAIT_MS = 1500;

/**
 * Whether a request asks for a file the server knows by name and sends the same to everyone,
 * with no login and no key: `/healthz`, a panel file (`STATIC_FILES`), an engine module
 * (`GAME_MODULES`), an OBS page's file (`OVERLAY_FILES`) or the sheet's clan or sect symbol
 * (`/symbols/<SYMBOLS>.png`, the same for everyone; the route itself still asks for a login).
 * Only these leave the per-address limit for `STATIC_LIMIT` (#157); a path that is not on these
 * lists is not one of them.
 */
function isSharedFile(method: string, path: string): boolean {
  if (method !== 'GET') return false;
  if (path === '/healthz' || Object.hasOwn(STATIC_FILES, path)) return true;
  const symbol = /^\/symbols\/([a-z0-9-]+)\.png$/.exec(path);
  if (symbol) return SYMBOLS.has(symbol[1]!);
  const game = /^\/game\/([a-z0-9/]+)\.js$/.exec(path);
  if (game) return GAME_MODULES.has(game[1]!);
  return (
    path.startsWith('/overlay/static/') &&
    Object.hasOwn(OVERLAY_FILES, path.slice('/overlay/static/'.length))
  );
}

/** The Resource routes of a sheet: #152's, and «Acquire Resources» requests (#158). */
const RESOURCE_ACTIONS = new Set([
  'spend',
  'undo',
  'recover',
  'lose',
  'ask',
  'withdraw',
  'answer',
  'acquire',
]);

/** A fixed one-minute window per key. Old windows are dropped so the map stays small. */
class RateLimiter {
  private hits = new Map<string, { window: number; count: number }>();
  constructor(private readonly now: () => number) {}

  allow(key: string, limit: number): boolean {
    const window = Math.floor(this.now() / 60_000);
    const entry = this.hits.get(key);
    if (!entry || entry.window !== window) {
      if (this.hits.size > 10_000) this.hits.clear();
      this.hits.set(key, { window, count: 1 });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const name = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (name && !(name in out)) out[name] = value;
  }
  return out;
}

function sameSecret(a: string | undefined, b: string): boolean {
  if (typeof a !== 'string') return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** An open Downtime as the panel gets it (#152): its actions per character and when it began. */
/** The name of a Resource asked for and not on the sheet yet («Contact: Mechanic», #176). */
function newResourceName(d: SheetDraft, key: string, detail: string | undefined): string {
  const advance = resourceAdvance(key, detail);
  return advance ? requestSubject(d, advance, 0).trait : key;
}

function downtimeView(d: Downtime | undefined): { actions: number; startedAt: number } | null {
  return d ? { actions: d.actions, startedAt: d.startedAt } : null;
}

/**
 * Who may change a character from the panel: its owner or the Storyteller of its Chronicle.
 * Server admins are not known here (the login reads only the user's id), so they use Discord.
 */
export function canEditOnPanel(
  userId: string,
  c: Character,
  getChronicle: (id: number) => Chronicle | undefined,
): boolean {
  if (c.ownerId === userId) return true;
  if (c.chronicleId === undefined) return false;
  return getChronicle(c.chronicleId)?.storytellerId === userId;
}

/** A sheet choice the Storyteller must approve, with their answer. */
interface SheetApproval {
  code: string;
  target?: string;
  status: 'pending' | 'approved' | 'rejected';
}

/**
 * One row of Narratore's «Da approvare» card (#138): a sheet choice (answered with
 * …/approval {index, code}) or an XP request (answered with …/answer {request}). Sent only on
 * the Chronicles the user runs (P-02, P-03).
 */
type WaitingItem =
  | {
      kind: 'sheet';
      character: number;
      index: number;
      code: string;
      /** The choice as stored, sent back with the answer so a changed choice is refused. */
      target: string;
      name: string;
    }
  | ({ kind: 'xp'; character: number; request: number; cost: number } & RequestSubject)
  | {
      /** A lost Resource dot asked back with «Acquire Resources» (#158): «Wealth 1 → 2». */
      kind: 'resource';
      character: number;
      request: number;
      name: string;
      from: number;
      to: number;
    };

/** What the panel shows of a character: the saved values plus everything worked out from them. */
export function characterView(
  c: Character,
  chronicles: Map<number, Chronicle>,
  viewerId = '',
  cam?: string,
  pending = 0,
  portrait?: PortraitInfo,
  impairments: readonly string[] = [],
  path?: string,
) {
  const v = c.values;
  const chronicle = c.chronicleId !== undefined ? chronicles.get(c.chronicleId) : undefined;
  const editable = c.ownerId === viewerId || (!!viewerId && chronicle?.storytellerId === viewerId);
  return {
    id: c.id,
    guild: c.guildId,
    name: c.name,
    clan: CLAN_NAMES[c.clan],
    clanId: c.clan,
    tier: TIER_NAMES[v.tier],
    tierId: v.tier,
    chronicle: chronicle?.name ?? null,
    owned: c.ownerId === viewerId,
    editable,
    // Tracker-only characters can get a full sheet from the creation wizard.
    sheet: !!c.hasSheet,
    // Sheet choices still waiting for the Storyteller (Brood Child, a Path).
    pending,
    // The player's VDO.Ninja links, only for those who may change the character.
    cam: cam && editable ? camLinks(cam, c.name) : null,
    // A short hash of the portrait, for its URL; null without one.
    portrait: portrait?.tag ?? null,
    // How the portrait is framed (circle + 16:9 cam); null = automatic.
    portraitCrop: portrait?.crop ?? null,
    attributes: { stamina: v.stamina, composure: v.composure, resolve: v.resolve },
    health: { current: v.health, max: healthMax(v), baneful: v.baneful },
    vitae: { current: v.vitae, max: vitaeMax(v) },
    hunger: hungerDice(v),
    willpower: { current: v.willpower, max: willpowerMax(v) },
    humanity: { rank: v.humanity, violations: v.violations },
    // The Path the sheet follows, by its English name (D-04): the panel writes it where it would
    // write «Humanity» (#167). Left out for a character on Humanity, or with no sheet.
    ...(path ? { rank: path } : {}),
    baneful: v.baneful,
    // Impairment from the Storyteller (groups of Attributes or single ones), until the scene ends.
    impairments: [...impairments],
    // What the empty trackers Impair by themselves: the groups.
    impaired: impairedCategories(v),
  };
}

/** The Document on air for a Chronicle, with "Played by" in the Chronicle's language. */
function shownDocument(store: Store, chronicle: Chronicle) {
  const doc = store.stage.document(chronicle.id);
  if (!doc) return undefined;
  const locale = isLocale(chronicle.locale) ? chronicle.locale : 'en';
  const visibility = (
    ['room', 'master', 'private', 'selective'].includes(doc.visibility) ? doc.visibility : 'room'
  ) as 'room' | 'master' | 'private' | 'selective';
  return {
    ...doc,
    playedByLabel: t(locale, 'exlibris.playedBy'),
    visibilityLabel: t(locale, `exlibris.vis.${visibility}`),
  };
}

/**
 * What the OBS overlay gets: the Storyteller's Chronicle on air, with its characters in the
 * overlay's own shape. Character ids are slugs of their names, unique within the Chronicle,
 * because OBS Browser Sources and Stream Deck keys use them (`?pg=lucrezia`).
 */
/** The ready frame themes by the names the panel shows, for the Stream Deck's ?tema=. */
const FRAME_THEME_NAMES: Record<(typeof FRAME_THEMES)[number], string> = {
  passe: 'Passe-partout',
  elysium: 'Elysium',
  reliq: 'Reliquiario',
  filo: 'Filo',
  neon: 'Neon',
  vitae: 'Vitae',
  gotico: 'Gotico',
  corte: 'Corte',
  bestiale: 'Bestiale',
  occulto: 'Occulto',
  camarilla: 'Camarilla',
  anarch: 'Anarch',
  sabbat: 'Sabbat',
  barocco: 'Barocco',
  industriale: 'Industriale',
  pergamena: 'Pergamena',
  vetrata: 'Vetrata',
  noir: 'Noir',
};

/** The automatic layouts by the names the panel shows, in Italian and English. */
const PRESET_NAMES: Record<string, Layout> = {
  griglia: 'grid',
  grid: 'grid',
  palco: 'stage',
  stage: 'stage',
  'ai lati': 'sides',
  sides: 'sides',
};

export interface OverlayViewOptions {
  /** The VDO.Ninja ids of the webcams; false for a key without webcams. */
  cams?: boolean;
  /** Every Chronicle of the Storyteller, for the dock and the Stream Deck; not for OBS's pages. */
  chronicles?: boolean;
  /**
   * A person's Discord name on a server, as last known (never waits); undefined when not known.
   * Asked only for the frames whose look shows the player (`plate: 'player'`): the scene is
   * public (P-09, Invariant 3), so a name reaches it only when the Storyteller chose to show it.
   */
  names?: (guildId: string, userId: string) => string | undefined;
}

export function overlayView(
  store: Store,
  userId: string,
  { cams = true, chronicles = true, names }: OverlayViewOptions = {},
) {
  const { campaign } = store;
  const runs = campaign.chroniclesRunBy(userId);
  const isLive = (c: Chronicle) => campaign.liveChronicle(c.guildId, c.storytellerId)?.id === c.id;
  const live = runs.find(isLive);
  const characters = live ? overlayCharacters(campaign.members(live.id)) : [];
  const stage = store.stage.settings(userId);
  const [width, height] = RESOLUTIONS[stage.resolution];
  const custom = store.stage.activeLayout(userId);
  const move = store.stage.transitionOf(userId);
  const tableLook = store.frames.lookOf(userId, store.frames.onAir(userId)) ?? FRAME_PRESETS.passe;
  const nameIfShown = (look: FrameLook, guildId: string, personId: string) =>
    (look.plate === 'player' && names?.(guildId, personId)) || null;
  return {
    // The /scena page: its size, where the frames go, the background and the roll box.
    stage: {
      width,
      height,
      layout: stage.layout,
      rollBox: stage.rollBox,
      background: stage.background ?? null,
      cam: (cams && stage.cam) || null,
      // How a change of layout looks: none, slide or fade, and how long it takes.
      transition: move.transition,
      transitionMs: move.ms,
      // A saved layout from the editor, in cells of the grid; null for the automatic one.
      grid: GRID,
      custom: custom ? { name: custom.name, items: custom.items } : null,
      // How the frames look: the theme on the table (characters may have their own below).
      frame: tableLook,
    },
    // The Starting or Pause screen over the whole scene, with its countdown; null for none.
    screen: screenView(store, userId),
    // The track Spotify is playing for this Storyteller; null without a connection.
    music: store.spotify.view(userId),
    roll: (live && store.stage.lastRoll(live.id)) ?? null,
    // A Document from Ex Libris in the roll box's place, until the next roll.
    document: (live && shownDocument(store, live)) ?? null,
    // The last rolls, newest first, for a roll box taller than it is wide.
    rolls: custom && live ? store.stage.recentRolls(live.id) : [],
    chronicle: live
      ? {
          slug: live.slug,
          name: live.name,
          sect: live.sect,
          masquerade: live.masquerade,
          // The Storyteller's Discord name, only for a table's theme with «Nome e giocatore».
          storyteller: nameIfShown(tableLook, live.guildId, live.storytellerId),
        }
      : null,
    ...(chronicles
      ? { chronicles: runs.map((c) => ({ slug: c.slug, name: c.name, live: isLive(c) })) }
      : {}),
    characters: characters.map(({ id, c }) => {
      const v = c.values;
      const frame = characterFrameView(store, userId, c.id);
      return {
        id,
        name: c.name,
        clan: c.clan,
        health: { max: healthMax(v), current: v.health, baneful: v.baneful },
        vitae: { max: vitaeMax(v), current: v.vitae },
        willpower: { max: willpowerMax(v), current: v.willpower },
        humanity: { rank: v.humanity, violations: v.violations },
        hunger: hungerDice(v),
        cam: (cams && store.stage.camOf(c.id)) || null,
        portrait: store.stage.portraitTag(c.id) ?? null,
        portraitCrop: store.stage.portraitInfo(c.id)?.crop ?? null,
        frame,
        // The player's Discord name, only when this frame's look shows it (P-09); null if unknown.
        player: nameIfShown(frame.look ?? tableLook, c.guildId, c.ownerId),
      };
    }),
  };
}

/** A character's own frame on the scene: a theme in place of the table's, and their colour. */
function characterFrameView(store: Store, storytellerId: string, characterId: number) {
  const own = store.frames.character(characterId);
  return {
    look: own.theme ? (store.frames.lookOf(storytellerId, own.theme) ?? null) : null,
    color: own.color,
  };
}

/** The screen on air for the overlay: what it says, how it looks and its own image's tag. */
function screenView(store: Store, userId: string) {
  const screen = store.stage.screen(userId);
  if (!screen) return null;
  return {
    ...screen,
    style: store.stage.screenStyle(userId),
    image: store.stage.screenImageTags(userId)[screen.kind] ?? null,
  };
}

/** Characters with their overlay ids: the name's slug, with -2, -3 ... when two share it. */
function overlayCharacters(members: Character[]) {
  const used = new Set<string>(['storyteller']);
  return members.map((c) => {
    const base = slugify(c.name) || `pg-${c.id}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return { id, c };
  });
}

/** The overlay's tracker names (track + field) on the bot's trackers. */
function overlayTrack(track: unknown, field: unknown): Track | 'masquerade' | undefined {
  const f = field ?? 'current';
  if (track === 'masquerade' && f === 'current') return 'masquerade';
  if (track === 'health')
    return f === 'current' ? 'health' : f === 'baneful' ? 'baneful' : undefined;
  if (track === 'vitae' || track === 'willpower') return f === 'current' ? track : undefined;
  if (track === 'humanity') {
    return f === 'current' ? 'humanity' : f === 'violations' ? 'violations' : undefined;
  }
  return undefined;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isInt = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** The fields of a character form that are present and valid; `error` names the first bad one. */
function characterFields(body: Record<string, unknown>) {
  const out: {
    name?: string;
    clan?: Clan;
    values: Partial<CharacterValues>;
    error?: string;
  } = { values: {} };
  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? cleanName(body.name) : undefined;
    if (!name) return { ...out, error: 'name' };
    out.name = name;
  }
  if (body.clan !== undefined) {
    if (!isClan(body.clan)) return { ...out, error: 'clan' };
    out.clan = body.clan;
  }
  if (body.tier !== undefined) {
    if (!isTier(body.tier)) return { ...out, error: 'tier' };
    out.values.tier = body.tier;
  }
  for (const key of ['stamina', 'composure', 'resolve'] as const) {
    if (body[key] === undefined) continue;
    if (!isInt(body[key], 1, LIMITS.attribute)) return { ...out, error: key };
    out.values[key] = body[key];
  }
  return out;
}

export function createPanelHandler(deps: PanelDeps) {
  const now = deps.now ?? Date.now;
  const fetchFn = deps.fetchFn ?? fetch;
  const staticDir = deps.staticDir ?? STATIC_DIR;
  const secure = deps.publicUrl.startsWith('https://');
  const app: OAuthApp = {
    clientId: deps.clientId,
    clientSecret: deps.clientSecret,
    redirectUri: `${deps.publicUrl}/callback`,
  };
  const limiter = new RateLimiter(now);
  const { store } = deps;
  const exlibris = new ExLibrisClient(deps.exlibrisApiUrl ?? DEFAULT_API_URL, deps.exlibrisFetch);
  const overlayDir = deps.overlayDir ?? OVERLAY_DIR;
  /**
   * A hash of the overlay's own files: an OBS page still running older ones (OBS keeps a
   * Browser Source open across a deploy) sees it change when its stream reconnects, and
   * reloads itself.
   */
  let overlayBuild: Promise<string> | undefined;
  const overlayVersion = () =>
    (overlayBuild ??= Promise.all(
      [...Object.keys(OVERLAY_FILES), 'frame.html'].map((f) =>
        readFile(join(overlayDir, f)).catch(() => Buffer.alloc(0)),
      ),
    ).then((files) => {
      const hash = createHash('sha256');
      for (const f of files) hash.update(f);
      return hash.digest('base64url').slice(0, 12);
    }));
  const symbolsDir = deps.symbolsDir ?? SYMBOLS_DIR;
  const gameDir = deps.gameDir ?? GAME_DIR;
  const gameCache = new Map<string, Buffer>();
  /** New on every start, so each deploy loads the engine modules afresh. */
  const assetVersion = deps.assetVersion ?? Date.now().toString(36);
  let panelVersions: Promise<Map<string, string>> | undefined;
  /**
   * Whether `?v=` names this start's version of a panel file: the number the pages name, or
   * this start's version for a module another one imports (roll.js, history.js). One `v` and
   * nothing else, so a file has one kept address per version.
   */
  async function namesThisVersion(url: URL, path: string): Promise<boolean> {
    const v = url.searchParams.get('v');
    if (v === null || [...url.searchParams.keys()].length !== 1) return false;
    if (v === assetVersion) return true;
    // A failed read falls back to "checked again" for now and is read again next time, never a
    // rejection kept until a restart (security review of PR #166).
    panelVersions ??= pageVersions(staticDir).catch(() => {
      panelVersions = undefined;
      return new Map<string, string>();
    });
    return (await panelVersions).get(path) === v;
  }
  let overlayVersions: Promise<Map<string, string>> | undefined;
  /**
   * Whether `?v=` names the version of an overlay file that OBS's page (frame.html) names, and
   * nothing else (#137): kept for good there, like a panel file. The panel's pages name the same
   * numbers (tests/panel.test.ts). frame.html itself is never kept: it names the versions.
   */
  async function namesOverlayVersion(url: URL, file: string): Promise<boolean> {
    const v = url.searchParams.get('v');
    if (v === null || [...url.searchParams.keys()].length !== 1) return false;
    overlayVersions ??= readFile(join(overlayDir, 'frame.html'), 'utf8').then(
      (html) => {
        const named = new Map<string, string>();
        for (const [, f, n] of html.matchAll(
          /(?:src|href)="static\/([a-z]+\.(?:js|css))\?v=(\d+)"/g,
        )) {
          named.set(f!, n!);
        }
        return named;
      },
      // As for the panel's pages: no-cache for now, read again next time.
      () => {
        overlayVersions = undefined;
        return new Map<string, string>();
      },
    );
    return (await overlayVersions).get(file) === v;
  }
  /**
   * Whether `?v=` is this start's version and nothing else: the address an importer names for a
   * module (versionImports). A module that imports others is kept for good only there, since its
   * imports carry the same version (#136): a new start is a new address.
   */
  const namesThisStart = (url: URL) =>
    url.searchParams.get('v') === assetVersion && [...url.searchParams.keys()].length === 1;
  const streams = new Map<
    ServerResponse,
    { userId: string; cams: boolean; last: string; stop: () => void }
  >();

  /** Ends one OBS stream now; its own close handler stops the pings. */
  function closeStream(res: ServerResponse) {
    const s = streams.get(res);
    if (!s) return;
    streams.delete(res);
    s.stop();
  }

  /**
   * What OBS's pages get: no list of Chronicles, webcams only with the full view key, and the
   * players' names a look shows, as last known (a name not read yet comes a tick later).
   */
  const streamView = (userId: string, cams: boolean) =>
    overlayView(store, userId, { cams, chronicles: false, names: knownName });
  let ticker: NodeJS.Timeout | undefined;

  // Spotify: each Storyteller with an OBS stream open and a connection gets looked at every few
  // seconds, from here and never from the browser. The access token lives in memory only.
  const SPOTIFY_EVERY_MS = 4000;
  const spotifyFetch = deps.spotifyFetch ?? fetch;
  const music = new Map<
    string,
    { access?: string; until: number; nextAt: number; busy: boolean; failures: number }
  >();

  function lookAtSpotify(userId: string) {
    if (!store.spotify.connected(userId)) {
      music.delete(userId);
      return;
    }
    const m = music.get(userId) ?? { until: 0, nextAt: 0, busy: false, failures: 0 };
    music.set(userId, m);
    if (m.busy || now() < m.nextAt) return;
    m.busy = true;
    void (async () => {
      let fresh = false;
      try {
        if (!m.access || now() >= m.until) {
          fresh = true;
          const link = store.spotify.refreshOf(userId);
          if (!link) return;
          const t = await refreshTokens(spotifyFetch, link.clientId, link.refresh);
          m.access = t.access;
          m.until = now() + t.expiresIn - 60_000;
          if (t.refresh) store.spotify.saveRefresh(userId, t.refresh);
        }
        store.spotify.record(userId, await currentlyPlaying(spotifyFetch, m.access));
        m.failures = 0;
        m.nextAt = now() + SPOTIFY_EVERY_MS;
      } catch (error) {
        if (error instanceof SpotifyFailure && error.kind === 'invalid') {
          // An old access token refused: get a new one. A new one refused, or the refresh
          // token refused: the Storyteller must connect again.
          if (!fresh) {
            m.access = undefined;
            m.nextAt = 0;
          } else {
            store.spotify.markInvalid(userId);
            music.delete(userId);
          }
          return;
        }
        m.failures += 1;
        const wait =
          error instanceof SpotifyFailure && error.kind === 'rate_limited'
            ? (error.retryAfter ?? 30) * 1000
            : Math.min(60_000, SPOTIFY_EVERY_MS * 2 ** m.failures);
        m.nextAt = now() + wait;
      } finally {
        m.busy = false;
      }
    })();
  }

  /**
   * Every second, each OBS stream gets the Chronicle on air again if anything changed, from
   * Discord, the panel or the Stream Deck alike: the database is the one source of truth.
   */
  function tick() {
    for (const userId of new Set([...streams.values()].map((s) => s.userId))) lookAtSpotify(userId);
    const views = new Map<string, string>();
    for (const [res, s] of streams) {
      const key = `${s.userId}:${s.cams}`;
      let view = views.get(key);
      if (view === undefined) {
        view = JSON.stringify(streamView(s.userId, s.cams));
        views.set(key, view);
      }
      if (view !== s.last) {
        s.last = view;
        res.write(`data: ${view}\n\n`);
      }
    }
  }

  /** The overlay pages for OBS: /overlay/scena, /overlay/frame, their files and the stream. */
  async function overlayPage(req: IncomingMessage, res: ServerResponse, url: URL) {
    const headers = { 'Content-Security-Policy': OVERLAY_CSP };
    const access = store.viewKeys.access(url.searchParams.get('v'));
    const userId = access?.userId;
    const name = url.pathname.slice('/overlay/'.length);
    if (name.startsWith('static/')) {
      const file = name.slice('static/'.length);
      if (!Object.hasOwn(OVERLAY_FILES, file)) return json(res, 404, { error: 'not found' });
      const body = await readFile(join(overlayDir, file));
      const immutable = await namesOverlayVersion(url, file);
      return sendFile(req, res, body, OVERLAY_FILES[file]!, headers, immutable);
    }
    if (!access || !userId) {
      return send(
        res,
        401,
        'Chiave di visione mancante o non valida: copia di nuovo l’indirizzo dal pannello.',
        'text/plain; charset=utf-8',
        headers,
      );
    }
    if (name === 'scena' || name === 'frame') {
      const body = await readFile(join(overlayDir, 'frame.html'));
      return send(res, 200, body, 'text/html; charset=utf-8', headers);
    }
    const symbol = /^symbols\/([a-z0-9-]+)\.png$/.exec(name);
    if (symbol) {
      const key = symbol[1]!;
      if (!SYMBOLS.has(key)) return json(res, 404, { error: 'no symbol' });
      const body = await readFile(join(symbolsDir, `${key}.png`)).catch(() => undefined);
      if (!body) return json(res, 404, { error: 'no symbol' });
      return sendFile(req, res, body, 'image/png', headers);
    }
    const portrait = /^portraits\/([a-z0-9-]{1,80})$/.exec(name);
    if (portrait) {
      // Only the characters of the Storyteller's Chronicle on air, by their overlay id.
      const { campaign } = store;
      const live = campaign
        .chroniclesRunBy(userId)
        .find((c) => campaign.liveChronicle(c.guildId, c.storytellerId)?.id === c.id);
      const member = live
        ? overlayCharacters(campaign.members(live.id)).find((m) => m.id === portrait[1])
        : undefined;
      const image = member && store.stage.portrait(member.c.id);
      if (!image) return json(res, 404, { error: 'no portrait' });
      return sendFile(req, res, image.image, image.type, headers);
    }
    if (name === 'document-image') {
      // The image of the Document on air in the Chronicle on air, nothing else.
      const { campaign } = store;
      const live = campaign
        .chroniclesRunBy(userId)
        .find((c) => campaign.liveChronicle(c.guildId, c.storytellerId)?.id === c.id);
      const image = live && store.stage.documentImage(live.id);
      if (!image) return json(res, 404, { error: 'no image' });
      return sendFile(req, res, image.image, image.type, headers);
    }
    if (name === 'screen-image') {
      const kind = url.searchParams.get('kind');
      const found = isScreenKind(kind) ? store.stage.screenImage(userId, kind) : undefined;
      if (!found) return json(res, 404, { error: 'no image' });
      return sendFile(req, res, found.image, found.type, headers);
    }
    if (name === 'background') {
      const found = store.stage.background(userId);
      if (!found) return json(res, 404, { error: 'no background' });
      return sendFile(req, res, found.image, found.type, headers);
    }
    if (name === 'events') {
      // A full house never turns OBS away: the oldest stream of this key's owner gives way, or
      // the oldest of whoever holds the most. A leaked key can't keep the real scene off air.
      const mine = [...streams].filter(([, s]) => s.userId === userId);
      if (mine.length >= MAX_STREAMS_PER_USER) {
        closeStream(mine[0]![0]);
      } else if (streams.size >= MAX_STREAMS) {
        const counts = new Map<string, number>();
        for (const s of streams.values()) counts.set(s.userId, (counts.get(s.userId) ?? 0) + 1);
        const [busiest] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
        closeStream([...streams].find(([, s]) => s.userId === busiest)![0]);
      }
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        // Cloudflare must pass each event on at once instead of buffering the response.
        'X-Accel-Buffering': 'no',
        Connection: 'keep-alive',
      });
      const view = JSON.stringify(streamView(userId, access.cams));
      res.write(`retry: 2000\nevent: version\ndata: ${await overlayVersion()}\n\n`);
      // The bot's clock, so a progress bar doesn't depend on the PC that runs OBS.
      res.write(`event: time\ndata: ${now()}\n\n`);
      res.write(`data: ${view}\n\n`);
      streams.set(res, { userId, cams: access.cams, last: view, stop: () => req.destroy() });
      ticker ??= setInterval(tick, STREAM_TICK_MS);
      const ping = setInterval(() => res.write(': ping\n\n'), 20_000);
      req.on('close', () => {
        clearInterval(ping);
        streams.delete(res);
        if (streams.size === 0) {
          clearInterval(ticker);
          ticker = undefined;
        }
      });
      return;
    }
    return json(res, 404, { error: 'not found' });
  }
  /** Open roll-history streams per user. */
  const historyStreams = new Map<string, number>();

  // Discord lookups (issue #125): at most DISCORD_CONCURRENCY at once, one read per key, and
  // two ways to read them: `fresh` where the answer decides something, `shown` where it is only
  // displayed (/api/me), which never waits for an entry it already has.
  const discord = concurrencyLimit(DISCORD_CONCURRENCY);
  const cacheOf = <V>(max: number, load: (key: string) => Promise<V>) =>
    new LookupCache<V>({ ttlMs: GUILDS_TTL_MS, maxStaleMs: STALE_MAX_MS, max, now, load });
  const guildCache = cacheOf(1000, (userId) => discord(() => deps.guildsOf!(userId)));
  const channelCache = cacheOf(1000, (key) => {
    const [guildId, userId] = key.split(':') as [string, string];
    return discord(() => deps.channelsOf!(guildId, userId));
  });
  const nameCache = cacheOf(5000, (key) => {
    const [guildId, userId] = key.split(':') as [string, string];
    return discord(() => deps.memberName!(guildId, userId));
  });
  type Read = 'fresh' | 'shown';
  /** A name for display on the scene, never awaited: the last known, or undefined (#126 AC6). */
  const knownName = (guildId: string, userId: string) =>
    deps.memberName ? nameCache.peek(`${guildId}:${userId}`) : undefined;

  /**
   * Servers where the user may create a character: shared with the bot, or already used.
   * Creating a character or a Chronicle reads them `fresh` (Invariant 1).
   */
  async function guildsFor(userId: string, how: Read = 'fresh'): Promise<Guild[]> {
    let guilds: Guild[] = [];
    if (deps.guildsOf) {
      try {
        guilds = [...(await guildCache[how](userId))];
      } catch (error) {
        console.error('Server Discord non letti:', (error as Error).message);
      }
    }
    return withKnownGuilds(userId, guilds);
  }

  /** Adds the servers where the user already has a character or a Chronicle. */
  function withKnownGuilds(userId: string, guilds: Guild[]): Guild[] {
    const known = new Set(guilds.map((g) => g.id));
    const { campaign } = store;
    for (const c of [...campaign.charactersOwnedBy(userId), ...campaign.chroniclesRunBy(userId)]) {
      if (!known.has(c.guildId)) {
        known.add(c.guildId);
        guilds.push({ id: c.guildId, name: c.guildId });
      }
    }
    return guilds;
  }

  /**
   * Channels where a user may play a Chronicle on that server; empty without the bot's help.
   * Choosing a Chronicle's channel reads them `fresh` (Invariant 1).
   */
  async function channelsFor(guildId: string, userId: string, how: Read = 'fresh') {
    if (!deps.channelsOf) return [];
    try {
      return await channelCache[how](`${guildId}:${userId}`);
    } catch (error) {
      console.error('Canali Discord non letti:', (error as Error).message);
      return [];
    }
  }

  /**
   * A user's name on a server; undefined when they are not a member. A hand-over checks the
   * recipient with a `fresh` read (Invariant 1).
   */
  async function nameOn(
    guildId: string,
    userId: string,
    how: Read = 'fresh',
  ): Promise<string | undefined> {
    if (!deps.memberName) {
      // Without Discord (tests, local runs), only people the bot already knows count.
      return store.campaign.peopleOf(guildId).includes(userId) ? userId : undefined;
    }
    try {
      return await nameCache[how](`${guildId}:${userId}`);
    } catch (error) {
      console.error('Membro Discord non letto:', (error as Error).message);
      return undefined;
    }
  }

  /** People the bot knows on a server, for handing over a character or a Chronicle. */
  async function peopleFor(guildId: string, userId: string): Promise<Guild[]> {
    const ids = store.campaign
      .peopleOf(guildId)
      .filter((id) => id !== userId)
      .slice(0, 50);
    const names = await Promise.all(ids.map((id) => nameOn(guildId, id)));
    const people = ids.flatMap((id, i) => (names[i] === undefined ? [] : [{ id, name: names[i] }]));
    return people.sort((a, b) => a.name.localeCompare(b.name));
  }

  /** A Discord user id typed or picked on the panel, checked against the server. */
  async function recipient(guildId: string, value: unknown, userId: string) {
    if (typeof value !== 'string' || !/^\d{5,20}$/.test(value) || value === userId)
      return undefined;
    return (await nameOn(guildId, value)) === undefined ? undefined : value;
  }

  const cookie = (name: string, value: string, maxAgeSeconds: number) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure ? '; Secure' : ''}`;

  function send(
    res: ServerResponse,
    status: number,
    body: string | Buffer,
    type = 'text/plain; charset=utf-8',
    headers: Record<string, string | string[]> = {},
  ) {
    res.writeHead(status, {
      ...SECURITY_HEADERS,
      'Content-Type': type,
      'Cache-Control': 'no-store',
      ...headers,
    });
    res.end(body);
  }

  const json = (res: ServerResponse, status: number, data: unknown) =>
    send(res, status, JSON.stringify(data), 'application/json; charset=utf-8');

  const redirect = (res: ServerResponse, location: string, cookies: string[] = []) =>
    send(res, 302, '', 'text/plain; charset=utf-8', {
      Location: location,
      ...(cookies.length ? { 'Set-Cookie': cookies } : {}),
    });

  /**
   * Sends a script, stylesheet or image. By default browsers must check it again on every load:
   * Cloudflare stretches a short max-age to hours in the browser, which kept an old panel script
   * running after an update; no-cache with an ETag costs one 304 instead. `immutable` is for an
   * address that names its version (`?v=`): a new version is a new address, so browsers and
   * Cloudflare keep it for a year without asking again (#125, AC7). The file holds no user data.
   */
  function sendFile(
    req: IncomingMessage,
    res: ServerResponse,
    body: Buffer,
    type: string,
    headers: Record<string, string> = {},
    immutable = false,
  ) {
    const etag = `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`;
    const cache = {
      ...headers,
      ETag: etag,
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ...SECURITY_HEADERS, ...cache });
      res.end();
      return;
    }
    send(res, 200, body, type, cache);
  }

  /**
   * One engine module as browser JavaScript. The image has the compiled .js files; running from
   * the sources (tsx, tests) there are only .ts files, turned into JavaScript on first request.
   */
  async function gameModule(name: string): Promise<Buffer> {
    const cached = gameCache.get(name);
    if (cached) return cached;
    let body: Buffer;
    try {
      body = await readFile(join(gameDir, `${name}.js`));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      const source = await readFile(join(gameDir, `${name}.ts`), 'utf8');
      const ts = (await import('typescript')).default;
      const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
      });
      body = Buffer.from(outputText);
    }
    body = Buffer.from(versionImports(body.toString('utf8'), assetVersion));
    gameCache.set(name, body);
    return body;
  }

  const draftView = (d: Draft) => ({ id: d.id, updatedAt: d.updatedAt, data: d.data });

  /** Drafts of the creation wizard: list, read, save, delete. Only the owner sees them. */
  async function draftsApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    idText: string | undefined,
    sub: string | undefined,
  ) {
    const id = idText === undefined ? undefined : Number(idText);
    if (sub === 'create') {
      if (method !== 'POST') return json(res, 404, { error: 'not found' });
      return createFromDraft(req, res, me, id!);
    }
    if (method === 'GET') {
      if (id === undefined) {
        return json(res, 200, { drafts: store.drafts.ownedBy(me.userId).map(draftView) });
      }
      const draft = store.drafts.get(id, me.userId);
      return draft
        ? json(res, 200, { draft: draftView(draft) })
        : json(res, 404, { error: 'not found' });
    }
    if (method !== 'POST' && method !== 'DELETE') return json(res, 404, { error: 'not found' });
    if (method === 'DELETE' && id === undefined) return json(res, 404, { error: 'not found' });
    const bytes = await readBytes(req, MAX_DRAFT_BODY);
    if (bytes === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    if (method === 'DELETE') {
      return store.drafts.delete(id!, me.userId)
        ? send(res, 204, '')
        : json(res, 404, { error: 'not found' });
    }
    const body = parseObject(bytes.toString('utf8'));
    const data = body ? parseDraft(body.data) : undefined;
    if (!data) return json(res, 400, { error: 'invalid body' });
    // The character's details are the player's words: too long is refused, not cut (#140).
    const tooLong = detailsError(body!.data);
    if (tooLong) return json(res, 400, { error: 'invalid', field: tooLong });
    // Which save this is (#143): absent from a page older than the numbers, then kept as today.
    const mark = body!.save;
    if (mark !== undefined && !isSaveMark(mark)) return json(res, 400, { error: 'invalid body' });
    if (id === undefined) {
      const created = store.drafts.create(me.userId, data, mark);
      if (created === 'limit') return json(res, 409, { error: 'limit' });
      return json(res, 200, { draft: draftView(created) });
    }
    const updated = store.drafts.update(id, me.userId, data, mark);
    if (!updated) return json(res, 404, { error: 'not found' });
    // An older save of this page that arrived late: OK, so the page doesn't retry it.
    return json(res, 200, {
      draft: draftView(updated.draft),
      ...(updated.stale ? { stale: true } : {}),
    });
  }

  /**
   * POST /api/drafts/:id/create {guild}: a complete draft becomes a character with its full
   * sheet, or completes the tracker-only character it was opened from. The server runs the
   * rules again: what the browser says is never trusted.
   */
  async function createFromDraft(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    id: number,
  ) {
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const body = text.trim() ? parseObject(text) : {};
    if (!body) return json(res, 400, { error: 'invalid body' });
    const draft = store.drafts.get(id, me.userId);
    if (!draft) return json(res, 404, { error: 'not found' });
    const d = draft.data;
    const result = evaluate(d);
    if (!result.complete || !d.clan) return json(res, 400, { error: 'incomplete' });
    const name = cleanName(d.name ?? '');
    if (!name) return json(res, 400, { error: 'invalid', field: 'name' });
    // The bot still calls the Giovanni line by its V5 name.
    const clan: Clan = d.clan === 'giovanni' ? 'hecata' : d.clan;
    // The `editing` flag is about the draft, not the sheet.
    const kept = { ...d };
    delete kept.editing;
    const sheet: { data: unknown; approvals: SheetApproval[] } = {
      data: kept,
      approvals: result.approvals.map((a) => ({ ...a, status: 'pending' as const })),
    };
    const { campaign } = store;
    let character: Character | undefined;
    if (d.characterId !== undefined) {
      const old = campaign.getCharacter(d.characterId);
      if (!old) return json(res, 404, { error: 'not found' });
      // Completing a tracker-only character is for its owner; changing a full sheet is also open
      // to the Chronicle's Storyteller, like every other change to the character.
      const allowed = d.editing
        ? canEditOnPanel(me.userId, old, (n) => campaign.getChronicle(n))
        : old.ownerId === me.userId;
      if (!allowed) return json(res, 404, { error: 'not found' });
      if (!!old.hasSheet !== !!d.editing) return json(res, 409, { error: 'has sheet' });
      // Choices the Storyteller already answered keep their answer while they stay the same.
      const before = (campaign.getSheet(old.id)?.approvals ?? []) as SheetApproval[];
      sheet.approvals = sheet.approvals.map((a) => {
        const same = before.find((b) => b.code === a.code && b.target === a.target);
        return same ? { ...a, status: same.status } : a;
      });
      // Attributes bought with XP stay on top of the sheet from creation.
      const now = applyAdvances(parseDraft(d) ?? d, campaign.advancesOf(old.id));
      const { tier, stamina, composure, resolve } = trackerValues(now);
      const updated = campaign.updateCharacter(
        old.id,
        { name, clan, values: { tier, stamina, composure, resolve } },
        me.userId,
      );
      if (updated === 'duplicate' || updated === 'limit' || updated === 'tier') {
        return json(res, 409, { error: updated });
      }
      if (!updated) return json(res, 404, { error: 'not found' });
      campaign.attachSheet(old.id, sheet);
      character = campaign.getCharacter(old.id);
    } else {
      const guild = (await guildsFor(me.userId)).find((g) => g.id === body.guild);
      if (!guild) return json(res, 400, { error: 'invalid', field: 'guild' });
      const created = campaign.createCharacter({
        guildId: guild.id,
        ownerId: me.userId,
        name,
        clan,
        values: newCharacter(trackerValues(d)),
        sheet,
      });
      if (created === 'duplicate' || created === 'limit') return json(res, 409, { error: created });
      character = created;
    }
    store.drafts.delete(id, me.userId);
    const chronicles = new Map<number, Chronicle>();
    const ch =
      character?.chronicleId === undefined
        ? undefined
        : campaign.getChronicle(character.chronicleId);
    if (ch) chronicles.set(ch.id, ch);
    return json(res, 200, {
      character:
        character &&
        characterView(
          character,
          chronicles,
          me.userId,
          undefined,
          0,
          undefined,
          campaign.getImpairments(character.id),
          pathOf(character),
        ),
      approvals: result.approvals,
    });
  }

  /**
   * The name of the Path a character's sheet follows, as `rankName` says it for the XP shop and
   * the sheet (#162); undefined on Humanity, with no sheet, or for a Path the packet doesn't
   * know. Whoever is sent the character can already open that sheet (P-01); it never goes to the
   * OBS view.
   */
  function pathOf(c: Character): string | undefined {
    if (!c.hasSheet) return undefined;
    const path = (store.campaign.getSheet(c.id)?.data as SheetDraft | undefined)?.path;
    return PATHS.find((p) => p.id === path)?.name;
  }

  /** How many of a character's sheet choices still wait for the Storyteller. */
  function pendingOf(c: Character): number {
    if (!c.hasSheet) return 0;
    const approvals = store.campaign.getSheet(c.id)?.approvals ?? [];
    return (
      approvals.filter((a) => (a as SheetApproval).status === 'pending').length +
      store.campaign.xpRequests(c.id).length +
      store.resources.waitingRequests(c.id, c.chronicleId).length
    );
  }

  /**
   * What waits for the Storyteller on a character, in the order of the sheet: its pending
   * choices, then its XP requests, then its requests for a lost Resource dot back in the open
   * Downtime (#158). The same items `pendingOf` counts.
   */
  function waitingOf(c: Character): WaitingItem[] {
    if (!c.hasSheet) return [];
    const { campaign } = store;
    const sheet = campaign.getSheet(c.id);
    if (!sheet) return [];
    const out: WaitingItem[] = [];
    (sheet.approvals as SheetApproval[]).forEach((a, index) => {
      if (a.status !== 'pending') return;
      // A Path is stored by id; a Brood Child's mate and a custom Lifepath by what the player wrote.
      const name =
        a.code === 'path' ? (PATHS.find((p) => p.id === a.target)?.name ?? a.target) : a.target;
      out.push({
        kind: 'sheet',
        character: c.id,
        index,
        code: a.code,
        target: a.target ?? '',
        name: name ?? '',
      });
    });
    const requests = campaign.xpRequests(c.id);
    const resourceAsks = store.resources.waitingRequests(c.id, c.chronicleId);
    if (!requests.length && !resourceAsks.length) return out;
    const now = applyAdvances(sheet.data as SheetDraft, campaign.advancesOf(c.id));
    for (const r of requests) {
      out.push({
        kind: 'xp',
        character: c.id,
        request: r.id,
        cost: r.cost,
        ...requestSubject(now, r.advance, c.values.humanity),
      });
    }
    if (!resourceAsks.length) return out;
    const dots = resourceTotals(now);
    const labels = resourceLabels(now);
    const marks = store.resources.marksOf(c.id);
    for (const r of resourceAsks) {
      const from = resourceState(dots.get(r.resource) ?? 0, marks.get(r.resource)).rating;
      out.push({
        kind: 'resource',
        character: c.id,
        request: r.id,
        name: labels.get(r.resource) ?? newResourceName(now, r.resource, r.detail),
        from,
        to: from + 1,
      });
    }
    return out;
  }

  /**
   * XP on a sheet. POST …/spend {advance}: the owner buys something now. …/request {advance}:
   * the owner asks for what needs the Storyteller (Humanity, out-of-clan). …/cancel {request}:
   * the owner withdraws it. …/answer {request, approved}: the Storyteller's answer, which buys
   * it. …/refund {entry}: the Storyteller undoes a purchase and the XP comes back.
   */
  async function xpApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    c: Character,
    base: SheetDraft,
    isStoryteller: boolean,
    sub: string,
    payload: () => unknown,
  ) {
    const { campaign } = store;
    if (method !== 'POST') return json(res, 404, { error: 'not found' });
    const ownerOnly = sub === 'spend' || sub === 'request' || sub === 'cancel';
    if (ownerOnly ? c.ownerId !== me.userId : !isStoryteller) {
      return json(res, 403, { error: ownerOnly ? 'owner only' : 'storyteller only' });
    }
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const body = parseObject(text);
    if (!body) return json(res, 400, { error: 'invalid body' });
    const advances = campaign.advancesOf(c.id);
    const now = applyAdvances(base, advances);

    /** Attributes and Humanity live on the trackers too: bring them in line with the sheet. */
    const syncTrackers = (sheet: SheetDraft, humanityDelta = 0) => {
      const { stamina, composure, resolve } = trackerValues(sheet);
      const humanity = (campaign.getCharacter(c.id) ?? c).values.humanity + humanityDelta;
      campaign.updateCharacter(
        c.id,
        { values: { stamina, composure, resolve, humanity } },
        me.userId,
      );
    };
    /** Humanity goes up only with no violations marked, and never past 10. */
    const humanityBlocked = () => {
      const v = (campaign.getCharacter(c.id) ?? c).values;
      return v.violations > 0 || v.humanity >= LIMITS.humanity;
    };
    /** Buys `advance` for the character as it is now; the error to send, or undefined. */
    const buy = (advance: Advance, approved: boolean): string | undefined => {
      const needs = needsApproval(now, advance);
      if (blockers(now, advance).length || (needs && !approved)) return 'not allowed';
      if (advance.kind === 'humanity' && humanityBlocked()) return 'not allowed';
      const cost = costOf(now, advance);
      const note = advanceNote(advance);
      if (campaign.spendXp(c.id, me.userId, cost, advance, note) === 'short') return 'short';
      syncTrackers(applyAdvance(now, advance), advance.kind === 'humanity' ? 1 : 0);
      return undefined;
    };

    if (sub === 'spend' || sub === 'request') {
      const advance = parseAdvance(body.advance);
      if (!advance) return json(res, 400, { error: 'invalid body' });
      if (sub === 'spend') {
        const error = buy(advance, false);
        return error ? json(res, 409, { error }) : json(res, 200, payload());
      }
      if (!needsApproval(now, advance) || blockers(now, advance).length) {
        return json(res, 409, { error: 'not allowed' });
      }
      if (advance.kind === 'humanity' && humanityBlocked()) {
        return json(res, 409, { error: 'not allowed' });
      }
      const cost = costOf(now, advance);
      const made = campaign.requestXp(c.id, advance, cost);
      return made === 'duplicate'
        ? json(res, 409, { error: 'duplicate' })
        : json(res, 200, payload());
    }

    if (sub === 'cancel' || sub === 'answer') {
      const found = campaign.xpRequests(c.id).find((r) => r.id === body.request);
      if (!found) return json(res, 404, { error: 'not found' });
      if (sub === 'cancel' || body.approved !== true) {
        campaign.closeXpRequest(c.id, found.id, 'refused');
        return json(res, 200, payload());
      }
      const error = buy(found.advance, true);
      if (error) return json(res, 409, { error });
      campaign.closeXpRequest(c.id, found.id, 'done');
      return json(res, 200, payload());
    }

    // refund
    const spends = campaign.activeSpends(c.id);
    const index = spends.findIndex((s) => s.id === body.entry);
    if (index < 0) return json(res, 404, { error: 'not found' });
    if (!canUndo(base, advances, index)) return json(res, 409, { error: 'dependent' });
    if (!campaign.refundXp(c.id, me.userId, spends[index]!.id)) {
      return json(res, 404, { error: 'not found' });
    }
    const undone = spends[index]!.advance;
    const rest = applyAdvances(base, campaign.advancesOf(c.id));
    syncTrackers(rest, undone.kind === 'humanity' ? -1 : 0);
    return json(res, 200, payload());
  }

  /**
   * Resource dots on a sheet (#152), each answering with the sheet (`sheetPayload`):
   * POST …/resources/spend {resource} and …/resources/undo {resource}: the owner or the
   * Storyteller of its Chronicle spends a dot, or takes the last spend back within a few seconds.
   * …/resources/recover {picks: [{resource, dots}]}: one Recover Resources action in the
   * Chronicle's open Downtime (Player Packet p. 113). …/resources/lose {resource, which}: the
   * Storyteller only loses a dot for good, 'spent' or 'unspent' (403 for the owner, P-03). Who
   * may not see the character got 404 in sheetApi already (P-01). `resource` is a key of the
   * sheet's own Resources (resourceKey); the coterie haven is shared and not spent here.
   * «Acquire Resources» (#158, #176, Player Packet p. 113; never XP, p. 65): one dot of a
   * Resource for one downtime action, always with the Storyteller's word: a dot lost for good
   * back, or with none lost one more dot, up to the most a trait has at the sheet's tier (409
   * 'at-max'). …/resources/ask {resource} (the owner or the Storyteller) asks for it in the open
   * Downtime, …/withdraw {request} takes a waiting request back, …/answer {request, approved}
   * and …/acquire {resource} (the dot with no request) are the Storyteller's only (403 for the
   * owner, P-03), each using one downtime action. ask and acquire also take {kind, detail} in
   * place of {resource}: a Resource the sheet doesn't have, which starts at 1 dot. A new dot is
   * written in the XP log at 0 XP, where the Storyteller can undo it like a purchase. An answer to a request not waiting in the
   * open Downtime any more is 409 'answered', as …/approval (#151).
   */
  async function resourcesApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    c: Character,
    isStoryteller: boolean,
    action: string,
    payload: () => unknown,
  ) {
    const { campaign } = store;
    if (method !== 'POST' || !RESOURCE_ACTIONS.has(action)) {
      return json(res, 404, { error: 'not found' });
    }
    const storytellerOnly = action === 'lose' || action === 'answer' || action === 'acquire';
    if (storytellerOnly && !isStoryteller) return json(res, 403, { error: 'storyteller only' });
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const body = parseObject(text);
    if (!body) return json(res, 400, { error: 'invalid body' });
    // Read again after the body (as …/approval, #151): the character, its Chronicle and the sheet
    // as they are now. No await from here to the write, and each write reads its marks again in
    // one transaction, so two quick taps can't spend one dot or use one action twice.
    const getChronicle = (n: number) => campaign.getChronicle(n);
    const now = campaign.getCharacter(c.id);
    const saved = campaign.getSheet(c.id);
    if (!now || !saved || !canEditOnPanel(me.userId, now, getChronicle)) {
      return json(res, 404, { error: 'not found' });
    }
    const chronicle = now.chronicleId === undefined ? undefined : getChronicle(now.chronicleId);
    if (storytellerOnly && chronicle?.storytellerId !== me.userId) {
      return json(res, 403, { error: 'storyteller only' });
    }
    const sheetNow = applyAdvances(saved.data as SheetDraft, campaign.advancesOf(c.id));
    const resourceDots = resourceTotals(sheetNow);
    const maxDots = TIER_RULES[sheetNow.tier].maxDots;
    // A new dot goes on the sheet as an entry of the XP log at 0 XP, inside the transaction that
    // uses the downtime action: when it can't be written, nothing is.
    const subjects = resourceSubjects(sheetNow);
    const raise: RaiseResource = (resource, detail) => {
      // Named as the sheet already writes it («Haven: Squat»), or as typed for a new one.
      const advance = resourceAdvance(resource, subjects.get(resource) ?? detail);
      if (
        !advance ||
        campaign.spendXp(c.id, me.userId, 0, advance, advanceNote(advance)) !== 'ok'
      ) {
        throw new Error('Resource dot not written');
      }
    };
    const known = (v: unknown): v is string => typeof v === 'string' && resourceDots.has(v);
    const answer = (result: object | string) =>
      typeof result === 'string' ? json(res, 409, { error: result }) : json(res, 200, payload());

    if (action === 'recover') {
      const picks = Array.isArray(body.picks) ? (body.picks as unknown[]) : undefined;
      if (!picks || !picks.length || picks.length > 4) {
        return json(res, 400, { error: 'invalid body' });
      }
      const parsed: RecoverPick[] = [];
      for (const p of picks) {
        const pick = typeof p === 'object' && p !== null ? (p as Record<string, unknown>) : {};
        if (!known(pick.resource) || !isInt(pick.dots, 1, 10)) {
          return json(res, 400, { error: 'invalid body' });
        }
        parsed.push({ resource: pick.resource, dots: pick.dots });
      }
      return answer(store.resources.recover(c.id, now.chronicleId, parsed, resourceDots));
    }
    if (action === 'withdraw' || action === 'answer') {
      if (!isInt(body.request, 1, Number.MAX_SAFE_INTEGER)) {
        return json(res, 400, { error: 'invalid', field: 'request' });
      }
      if (action === 'withdraw') {
        return store.resources.withdraw(c.id, now.chronicleId, body.request)
          ? json(res, 200, payload())
          : json(res, 409, { error: 'answered' });
      }
      if (typeof body.approved !== 'boolean') {
        return json(res, 400, { error: 'invalid', field: 'approved' });
      }
      return answer(
        store.resources.answer(
          c.id,
          now.chronicleId,
          body.request,
          body.approved,
          resourceDots,
          me.userId,
          maxDots,
          raise,
        ),
      );
    }
    if (action === 'ask' || action === 'acquire') {
      // A Resource of the sheet by its key, or a new one by type and subject (#176).
      const fresh = body.resource === undefined;
      const key = fresh
        ? newResourceKey(body.kind, body.detail)
        : known(body.resource)
          ? body.resource
          : undefined;
      if (key === undefined) return json(res, 400, { error: 'invalid', field: 'resource' });
      const total = resourceDots.get(key) ?? 0;
      const detail = fresh ? String(body.detail).trim() : undefined;
      return answer(
        action === 'ask'
          ? store.resources.ask(c.id, now.chronicleId, key, total, me.userId, maxDots, detail)
          : store.resources.acquire(
              c.id,
              now.chronicleId,
              key,
              total,
              me.userId,
              maxDots,
              raise,
              detail,
            ),
      );
    }
    if (!known(body.resource)) return json(res, 400, { error: 'invalid', field: 'resource' });
    const total = resourceDots.get(body.resource)!;
    if (action === 'spend') return answer(store.resources.spend(c.id, body.resource, total));
    if (action === 'undo') return answer(store.resources.undo(c.id, body.resource, total));
    if (body.which !== 'spent' && body.which !== 'unspent') {
      return json(res, 400, { error: 'invalid', field: 'which' });
    }
    return answer(store.resources.lose(c.id, body.resource, total, body.which));
  }

  /**
   * GET /api/characters/:id/sheet: the full sheet, for the owner and the Storyteller of its
   * Chronicle. POST …/approval {index, approved, code?}: the Storyteller's answer to one choice.
   * A choice is answered once: one already answered, or whose `code` no longer matches (the
   * sheet was saved again), is refused with 409 'answered' (#138, AC6).
   */
  async function sheetApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    id: number,
    sub: string,
  ) {
    const { campaign } = store;
    const c = campaign.getCharacter(id);
    const getChronicle = (n: number) => campaign.getChronicle(n);
    if (!c || !canEditOnPanel(me.userId, c, getChronicle)) {
      return json(res, 404, { error: 'not found' });
    }
    const sheet = campaign.getSheet(c.id);
    if (!sheet) return json(res, 404, { error: 'not found' });
    const chronicle = c.chronicleId === undefined ? undefined : getChronicle(c.chronicleId);
    const canApprove = chronicle?.storytellerId === me.userId;
    /**
     * The coterie haven is shared: its dots are the sum of what every sheet in the Chronicle
     * puts in. Each member's part is listed so the table can see who contributed.
     */
    const coterieOf = () => {
      if (c.chronicleId === undefined) return undefined;
      const members = campaign
        .sheetsInChronicle(c.chronicleId)
        .map((m) => ({ ...m, dots: coterieHavenDots(m.data as SheetDraft) }))
        .filter((m) => m.dots > 0);
      if (!members.length) return undefined;
      const subject = members
        .flatMap((m) => (m.data as SheetDraft).extraResources)
        .find((r) => isCoterieHaven(r) && r.detail.trim())?.detail;
      return {
        total: members.reduce((n, m) => n + m.dots, 0),
        ...(subject ? { subject: subject.trim() } : {}),
        members: members.map((m) => ({ id: m.id, name: m.name, dots: m.dots })),
      };
    };
    /**
     * The sheet as it is now (creation + purchases), the XP log, the character, and its spent
     * and lost Resource dots with its share of an open Downtime (#152).
     */
    const sheetPayload = () => {
      const fresh = campaign.getCharacter(c.id) ?? c;
      const log = campaign.xpLog(c.id);
      const saved = campaign.getSheet(c.id) ?? sheet;
      return {
        character: characterView(
          fresh,
          chronicles,
          me.userId,
          undefined,
          pendingOf(c),
          store.stage.portraitInfo(c.id),
          campaign.getImpairments(c.id),
          pathOf(c),
        ),
        sheet: {
          ...saved,
          data: applyAdvances(saved.data as SheetDraft, campaign.advancesOf(c.id)),
        },
        canApprove,
        coterie: coterieOf(),
        xp: { ...totals(log), log, requests: campaign.xpRequests(c.id) },
        resources: {
          marks: [...store.resources.marksOf(c.id)].map(([resource, m]) => ({ resource, ...m })),
          downtime: store.resources.downtimeOf(c.id, fresh.chronicleId) ?? null,
          requests: store.resources
            .requestsOf(c.id, fresh.chronicleId)
            .map(({ id, resource, detail, status }) => ({
              id,
              resource,
              ...(detail ? { detail } : {}),
              status,
            })),
        },
      };
    };
    const chronicles = new Map<number, Chronicle>(chronicle ? [[chronicle.id, chronicle]] : []);
    if (sub === 'edit') {
      // POST …/edit: a draft with this sheet, for the wizard to change it as a whole.
      if (method !== 'POST') return json(res, 404, { error: 'not found' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
        return json(res, 429, { error: 'too many requests' });
      }
      const open = store.drafts
        .ownedBy(me.userId)
        .find(
          (x) => x.data.characterId === c.id && x.data.editing && x.updatedAt >= sheet.createdAt,
        );
      if (open) return json(res, 200, { draft: draftView(open) });
      const data = parseDraft({
        ...(sheet.data as object),
        name: c.name,
        characterId: c.id,
        editing: true,
      });
      if (!data) return json(res, 400, { error: 'invalid body' });
      const created = store.drafts.create(me.userId, data);
      if (created === 'limit') return json(res, 409, { error: 'limit' });
      return json(res, 200, { draft: draftView(created) });
    }
    if (sub === 'sheet' && method === 'GET') {
      return json(res, 200, sheetPayload());
    }
    if (sub.startsWith('resources/')) {
      const action = sub.slice('resources/'.length);
      return resourcesApi(req, res, me, method, c, canApprove, action, sheetPayload);
    }
    if (['spend', 'request', 'answer', 'cancel', 'refund'].includes(sub)) {
      return xpApi(
        req,
        res,
        me,
        method,
        c,
        sheet.data as SheetDraft,
        canApprove,
        sub,
        sheetPayload,
      );
    }
    if (sub !== 'approval' || method !== 'POST') return json(res, 404, { error: 'not found' });
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!canApprove) return json(res, 403, { error: 'storyteller only' });
    const body = parseObject(text);
    // Read again after the body: another answer may have landed while this one was on its way
    // (security review of #151). No await between this read and the write below.
    const approvals = (campaign.getSheet(c.id)?.approvals ?? []) as SheetApproval[];
    if (
      !body ||
      !isInt(body.index, 0, approvals.length - 1) ||
      typeof body.approved !== 'boolean'
    ) {
      return json(res, 400, { error: 'invalid body' });
    }
    const asked = approvals[body.index]!;
    if (
      asked.status !== 'pending' ||
      (body.code !== undefined && body.code !== asked.code) ||
      (body.target !== undefined && body.target !== (asked.target ?? ''))
    ) {
      return json(res, 409, { error: 'answered' });
    }
    approvals[body.index] = {
      ...approvals[body.index]!,
      status: body.approved ? 'approved' : 'rejected',
    };
    campaign.setApprovals(c.id, approvals);
    return json(res, 200, { approvals });
  }

  async function page(res: ServerResponse, file: string, headers: Record<string, string> = {}) {
    send(res, 200, await readFile(join(staticDir, file)), 'text/html; charset=utf-8', headers);
  }

  /** Reads a request body, refusing anything larger than MAX_BODY (undefined). */
  async function readBody(req: IncomingMessage): Promise<string | undefined> {
    return (await readBytes(req, MAX_BODY))?.toString('utf8');
  }

  /** A request body as bytes, undefined when it is larger than `max`. */
  async function readBytes(req: IncomingMessage, max: number): Promise<Buffer | undefined> {
    const declared = Number(req.headers['content-length']);
    if (declared > max) return undefined;
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += (chunk as Buffer).length;
      if (size > max) return undefined;
      chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks);
  }

  /**
   * A character's portrait: GET shows it in the panel, PUT (the image itself) replaces it,
   * DELETE removes it. Owner and the Chronicle's Storyteller only, like the trackers.
   */
  async function portraitApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    id: number,
  ) {
    const character = store.campaign.getCharacter(id);
    const allowed =
      !!character && canEditOnPanel(me.userId, character, (c) => store.campaign.getChronicle(c));
    if (method === 'GET') {
      const found = allowed ? store.stage.portrait(id) : undefined;
      if (!found) return json(res, 404, { error: 'not found' });
      return sendFile(req, res, found.image, found.type);
    }
    if (method !== 'PUT' && method !== 'DELETE') return json(res, 404, { error: 'not found' });
    const data = await readBytes(req, MAX_PORTRAIT);
    if (data === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    // The same answer for "not there" and "not yours": ids can't be probed.
    if (!allowed) return json(res, 404, { error: 'not found' });
    if (method === 'DELETE') {
      store.stage.removePortrait(id);
      return json(res, 200, { ok: true });
    }
    const type = imageType(data);
    if (!type) return json(res, 415, { error: 'PNG, JPEG or WebP only' });
    store.stage.setPortrait(id, data, type);
    return json(res, 200, { ok: true, portrait: store.stage.portraitTag(id) });
  }

  /**
   * How a portrait is framed: PUT {cam, face} (fractions of the image) saves it, PUT null goes
   * back to the automatic framing. The image itself is never changed.
   */
  async function portraitCropApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    id: number,
  ) {
    if (method !== 'PUT') return json(res, 404, { error: 'not found' });
    const raw = await readBody(req);
    if (raw === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const character = store.campaign.getCharacter(id);
    const allowed =
      !!character && canEditOnPanel(me.userId, character, (c) => store.campaign.getChronicle(c));
    if (!allowed) return json(res, 404, { error: 'not found' });
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return json(res, 400, { error: 'bad framing' });
    }
    const crop = body === null ? null : portraitCrop(body);
    if (crop === undefined) return json(res, 400, { error: 'bad framing' });
    if (!store.stage.setPortraitCrop(id, crop)) return json(res, 404, { error: 'no portrait' });
    return json(res, 200, { ok: true, crop });
  }

  /** What the panel's Frames tab needs. */
  /** The Chronicle on air among those the user runs (P-02), if any. */
  function liveRunBy(userId: string) {
    const { campaign } = store;
    return campaign
      .chroniclesRunBy(userId)
      .find((c) => campaign.liveChronicle(c.guildId, c.storytellerId)?.id === c.id);
  }

  /**
   * The Cornici tab's data. `nameOf` gives the Discord names /api/me already read, so that the
   * preview of a draft with «Nome e giocatore» shows them (#126 PR 2): the players of the
   * Chronicle on air that this user runs, and the user's own name for the Storyteller's frame.
   * They stay in the panel; the scene gets them only for a look on air (P-09, Invariant 3).
   */
  function framesPanel(userId: string, nameOf: (guildId: string, userId: string) => string | null) {
    const { campaign } = store;
    const live = liveRunBy(userId);
    return {
      themes: FRAME_THEMES,
      presets: FRAME_PRESETS,
      saved: store.frames.saved(userId),
      onAir: store.frames.onAir(userId),
      storyteller: live ? nameOf(live.guildId, userId) : null,
      characters: live
        ? overlayCharacters(campaign.members(live.id)).map(({ id: scene, c }) => ({
            id: c.id,
            // The character's id on the scene, for the preview's names.
            scene,
            name: c.name,
            clan: c.clan,
            player: nameOf(c.guildId, c.ownerId),
            ...store.frames.character(c.id),
          }))
        : [],
    };
  }

  /**
   * The Ex Libris Document on air in the Chronicle on air that this user runs (P-02), for the
   * «Documento Ex Libris» block of Scena OBS; null when there is none.
   */
  function documentOnAir(userId: string) {
    const { campaign } = store;
    const live = campaign
      .chroniclesRunBy(userId)
      .find((c) => campaign.liveChronicle(c.guildId, c.storytellerId)?.id === c.id);
    const doc = live && store.stage.document(live.id);
    return doc && live ? { name: doc.name, subtitle: doc.subtitle, chronicle: live.slug } : null;
  }

  /** The characters whose frame this Storyteller may change: those in their Chronicles. */
  function storytellerOf(userId: string, characterId: number): boolean {
    const c = store.campaign.getCharacter(characterId);
    if (!c || c.chronicleId === undefined) return false;
    return store.campaign.getChronicle(c.chronicleId)?.storytellerId === userId;
  }

  /** The Storyteller's scene: size, layout, roll box, their webcam and the background. */
  async function stageChange(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    action: string | undefined,
    idText?: string,
  ) {
    const method = req.method ?? 'GET';
    const screenImageKind = action?.startsWith('screen-image-')
      ? action.slice('screen-image-'.length)
      : undefined;
    const isBackground = action === 'background' || screenImageKind !== undefined;
    if (action === 'onair') {
      // GET /api/stage/onair: the layout on the scene, for the panel to notice a change made
      // from the Stream Deck. Cheap, so the panel can ask every couple of seconds.
      if (method !== 'GET' || idText !== undefined) return json(res, 404, { error: 'not found' });
      const now = store.stage.settings(me.userId);
      return json(res, 200, {
        layout: now.layout,
        active: now.activeLayout ?? null,
        screen: store.stage.screen(me.userId)?.kind ?? null,
        // A new roll takes the Document off: Scena OBS notices it here too.
        document: documentOnAir(me.userId),
      });
    }
    if (idText !== undefined && action !== 'layouts' && action !== 'frame-themes') {
      return json(res, 404, { error: 'not found' });
    }
    const data = await readBytes(req, isBackground ? MAX_BACKGROUND : MAX_BODY);
    if (data === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    // Only Storytellers have a scene.
    if (!store.campaign.chroniclesRunBy(me.userId).length) {
      return json(res, 403, { error: 'storytellers only' });
    }
    const { stage } = store;
    const ok = () => json(res, 200, { ok: true });

    if (screenImageKind !== undefined) {
      // PUT/DELETE /api/stage/screen-image-starting (or -pause): that screen's own background.
      if (!isScreenKind(screenImageKind)) return json(res, 404, { error: 'not found' });
      if (method === 'DELETE') {
        stage.removeScreenImage(me.userId, screenImageKind);
        return ok();
      }
      if (method !== 'PUT') return json(res, 404, { error: 'not found' });
      const type = imageType(data);
      if (!type) return json(res, 415, { error: 'PNG, JPEG or WebP only' });
      stage.setScreenImage(me.userId, screenImageKind, data, type);
      return ok();
    }
    if (isBackground) {
      if (method === 'DELETE') {
        stage.removeBackground(me.userId);
        return ok();
      }
      if (method !== 'PUT') return json(res, 404, { error: 'not found' });
      const type = imageType(data);
      if (!type) return json(res, 415, { error: 'PNG, JPEG or WebP only' });
      stage.setBackground(me.userId, data, type);
      return ok();
    }
    if (action === 'cam') {
      if (method === 'DELETE') stage.removeStorytellerCam(me.userId);
      else if (method === 'POST') stage.renewStorytellerCam(me.userId);
      else return json(res, 404, { error: 'not found' });
      return ok();
    }
    if (action === 'layouts' && method === 'DELETE' && idText !== undefined) {
      return stage.deleteLayout(me.userId, Number(idText))
        ? ok()
        : json(res, 404, { error: 'not found' });
    }
    if (action === 'frame-themes' && method === 'DELETE' && idText !== undefined) {
      return store.frames.remove(me.userId, Number(idText))
        ? ok()
        : json(res, 404, { error: 'not found' });
    }
    if (method !== 'POST' || idText !== undefined) return json(res, 404, { error: 'not found' });
    const body = parseObject(data.toString('utf8'));
    if (!body) return json(res, 400, { error: 'invalid body' });
    if (action === 'layouts') {
      // POST /api/stage/layouts {id?, name, items}: a new layout, or changes to one.
      const name = cleanLayoutName(body.name);
      const items = parseLayoutItems(body.items);
      if (!name) return json(res, 400, { error: 'invalid', field: 'name' });
      if (!items) return json(res, 400, { error: 'invalid', field: 'items' });
      if (body.id !== undefined && !isInt(body.id, 1, Number.MAX_SAFE_INTEGER)) {
        return json(res, 400, { error: 'invalid', field: 'id' });
      }
      const saved = stage.saveLayout(me.userId, {
        ...(body.id !== undefined ? { id: body.id } : {}),
        name,
        items,
      });
      if (saved === 'missing') return json(res, 404, { error: 'not found' });
      if (typeof saved === 'string') return json(res, 409, { error: saved });
      return json(res, 200, { layout: saved });
    }
    if (action === 'frame-themes') {
      // POST /api/stage/frame-themes {id?, name, look, use?}: a new own theme, or changes to
      // one; with use: true it also goes on the table.
      const name = cleanFrameName(body.name);
      const look = parseFrameLook(body.look);
      if (!name) return json(res, 400, { error: 'invalid', field: 'name' });
      if (!look) return json(res, 400, { error: 'invalid', field: 'look' });
      if (body.id !== undefined && !isInt(body.id, 1, Number.MAX_SAFE_INTEGER)) {
        return json(res, 400, { error: 'invalid', field: 'id' });
      }
      const saved = store.frames.save(me.userId, {
        ...(body.id !== undefined ? { id: body.id } : {}),
        name,
        look,
      });
      if (saved === 'missing') return json(res, 404, { error: 'not found' });
      if (typeof saved === 'string') return json(res, 409, { error: saved });
      if (body.use === true) store.frames.use(me.userId, `saved:${saved.id}`);
      return json(res, 200, { theme: saved });
    }
    if (action === 'frame') {
      // POST /api/stage/frame {theme}: a ready theme ('neon') or an own one ('saved:3') on the
      // table.
      const ref = parseFrameRef(body.theme);
      if (!ref) return json(res, 400, { error: 'invalid', field: 'theme' });
      return store.frames.use(me.userId, ref) ? ok() : json(res, 404, { error: 'not found' });
    }
    if (action === 'frame-character') {
      // POST /api/stage/frame-character {id, theme?, color?}: a character's own theme and
      // colour; null for the table's theme and the clan's colour.
      if (!isInt(body.id, 1, Number.MAX_SAFE_INTEGER) || !storytellerOf(me.userId, body.id)) {
        return json(res, 404, { error: 'not found' });
      }
      const patch: { theme?: FrameRef | null; color?: string | null } = {};
      if (body.theme !== undefined) {
        const ref = body.theme === null ? null : parseFrameRef(body.theme);
        if (ref === undefined || (ref !== null && !store.frames.lookOf(me.userId, ref))) {
          return json(res, 400, { error: 'invalid', field: 'theme' });
        }
        patch.theme = ref;
      }
      if (body.color !== undefined) {
        if (body.color !== null && !isFrameColor(body.color)) {
          return json(res, 400, { error: 'invalid', field: 'color' });
        }
        patch.color = body.color === null ? null : (body.color as string).toLowerCase();
      }
      return json(res, 200, { ok: true, frame: store.frames.setCharacter(body.id, patch) });
    }
    if (action === 'screen-style') {
      // POST /api/stage/screen-style {font?, text?, accent?, place?, size?, dim?, chronicle?}
      const style = parseScreenStyle(body, stage.screenStyle(me.userId));
      if (!style) return json(res, 400, { error: 'invalid' });
      stage.setScreenStyle(me.userId, style);
      return json(res, 200, { ok: true, style });
    }
    if (action === 'screen') {
      // POST /api/stage/screen {kind, minutes?, title?}: the Starting or Pause screen;
      // {add: minutes} more time on the countdown; {kind: null} back to the scene.
      const answer = screenChange(me.userId, body);
      return json(res, answer.status, answer.body);
    }
    if (action === 'order') {
      // POST /api/stage/order {id, delta}: a saved layout one place earlier (-1) or later (+1).
      if (!isInt(body.id, 1, Number.MAX_SAFE_INTEGER) || !isInt(body.delta, -10, 10)) {
        return json(res, 400, { error: 'invalid' });
      }
      return stage.moveLayout(me.userId, body.id, body.delta)
        ? ok()
        : json(res, 404, { error: 'not found' });
    }
    if (action === 'layout') {
      // POST /api/stage/layout {id}: that saved layout on the scene; {id: null} the automatic one.
      if (body.id !== null && !isInt(body.id, 1, Number.MAX_SAFE_INTEGER)) {
        return json(res, 400, { error: 'invalid', field: 'id' });
      }
      return stage.useLayout(me.userId, body.id ?? undefined)
        ? ok()
        : json(res, 404, { error: 'not found' });
    }
    if (action !== undefined) return json(res, 404, { error: 'not found' });
    const patch: Parameters<typeof stage.update>[1] = {};
    if (body.resolution !== undefined) {
      if (!isResolution(body.resolution))
        return json(res, 400, { error: 'invalid', field: 'resolution' });
      patch.resolution = body.resolution;
    }
    if (body.layout !== undefined) {
      if (!isLayout(body.layout)) return json(res, 400, { error: 'invalid', field: 'layout' });
      patch.layout = body.layout;
    }
    if (body.rollBox !== undefined) {
      if (typeof body.rollBox !== 'boolean')
        return json(res, 400, { error: 'invalid', field: 'rollBox' });
      patch.rollBox = body.rollBox;
    }
    if (body.transition !== undefined) {
      if (!isTransition(body.transition))
        return json(res, 400, { error: 'invalid', field: 'transition' });
      patch.transition = body.transition;
    }
    if (body.transitionMs !== undefined) {
      if (!isTransitionMs(body.transitionMs))
        return json(res, 400, { error: 'invalid', field: 'transitionMs' });
      patch.transitionMs = body.transitionMs;
    }
    if (body.hiddenPresets !== undefined) {
      const hidden = body.hiddenPresets;
      if (!Array.isArray(hidden) || !hidden.every(isLayout)) {
        return json(res, 400, { error: 'invalid', field: 'hiddenPresets' });
      }
      patch.hiddenPresets = hidden;
    }
    stage.update(me.userId, patch);
    return ok();
  }

  /**
   * A change to the Starting/Pause screen, from the panel or the Stream Deck alike:
   * {kind, minutes?, title?} puts one up, {kind: null} takes it down, {add} adds minutes.
   */
  function screenChange(
    userId: string,
    body: Record<string, unknown>,
  ): { status: number; body: Record<string, unknown> } {
    const { stage } = store;
    const minutesOk = (v: unknown): v is number =>
      typeof v === 'number' &&
      Number.isFinite(v) &&
      v >= SCREEN_MINUTES.min &&
      v <= SCREEN_MINUTES.max &&
      Number.isInteger(v * 2);
    if (body.kind === null) {
      stage.hideScreen(userId);
      return { status: 200, body: { ok: true, screen: null } };
    }
    if (body.kind !== undefined) {
      if (!isScreenKind(body.kind)) {
        return { status: 400, body: { error: 'invalid', field: 'kind' } };
      }
      const minutes = body.minutes ?? null;
      if (minutes !== null && !minutesOk(minutes)) {
        return { status: 400, body: { error: 'invalid', field: 'minutes' } };
      }
      let title: string | null = null;
      if (body.title !== undefined && body.title !== null) {
        if (typeof body.title !== 'string') {
          return { status: 400, body: { error: 'invalid', field: 'title' } };
        }
        const clean = [...body.title]
          .filter((ch) => ch.charCodeAt(0) >= 32 && ch !== '\u007f')
          .join('')
          .trim();
        if (clean.length > SCREEN_TITLE_MAX) {
          return { status: 400, body: { error: 'invalid', field: 'title' } };
        }
        title = clean || null;
      }
      return {
        status: 200,
        body: { ok: true, screen: stage.showScreen(userId, body.kind, minutes, title) },
      };
    }
    if (body.add !== undefined) {
      const add = body.add;
      if (typeof add !== 'number' || !Number.isInteger(add * 2) || Math.abs(add) > 180) {
        return { status: 400, body: { error: 'invalid', field: 'add' } };
      }
      const screen = stage.extendScreen(userId, add);
      if (!screen) return { status: 409, body: { error: 'no screen' } };
      return { status: 200, body: { ok: true, screen } };
    }
    return { status: 400, body: { error: 'kind or add needed' } };
  }

  /** A JSON object body; null when it is missing, malformed or not an object. */
  function parseObject(text: string): Record<string, unknown> | null {
    try {
      const value: unknown = JSON.parse(text);
      return isRecord(value) ? value : null;
    } catch {
      return null;
    }
  }

  function session(req: IncomingMessage): { token: string; session: WebSession } | undefined {
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    const found = store.sessions.get(token);
    return found && token ? { token, session: found } : undefined;
  }

  /** A change must come from the panel itself: same origin and the session's CSRF token. */
  function trustedChange(req: IncomingMessage, s: WebSession): boolean {
    const origin = req.headers.origin;
    if (origin !== undefined && origin !== deps.publicUrl) return false;
    const token = req.headers['x-csrf-token'];
    return sameSecret(Array.isArray(token) ? token[0] : token, s.csrf);
  }

  /** The Storyteller's changes to their own Chronicles. */
  async function chronicleChange(
    res: ServerResponse,
    userId: string,
    body: Record<string, unknown>,
    idText: string | undefined,
    action: string | undefined,
  ) {
    const { campaign } = store;
    const ok = () => json(res, 200, { ok: true });
    const name = (v: unknown) => (typeof v === 'string' ? cleanName(v) : undefined);

    if (idText === undefined) {
      // POST /api/chronicles {guild, name, sect}: a new Chronicle, on air if none is.
      const guild = (await guildsFor(userId)).find((g) => g.id === body.guild);
      if (!guild) return json(res, 400, { error: 'invalid', field: 'guild' });
      const chronicleName = name(body.name);
      if (!chronicleName) return json(res, 400, { error: 'invalid', field: 'name' });
      if (!isSect(body.sect)) return json(res, 400, { error: 'invalid', field: 'sect' });
      // The tier of play: '' or none takes any character.
      const tier = body.tier === undefined || body.tier === '' ? undefined : body.tier;
      if (tier !== undefined && !isChronicleTier(tier)) {
        return json(res, 400, { error: 'invalid', field: 'tier' });
      }
      const created = campaign.createChronicle({
        guildId: guild.id,
        storytellerId: userId,
        name: chronicleName,
        sect: body.sect,
        tier,
      });
      if (created === 'duplicate' || created === 'limit') return json(res, 409, { error: created });
      if (!campaign.liveChronicle(guild.id, userId)) campaign.setLive(created.id);
      return ok();
    }

    const chronicle = campaign.getChronicle(Number(idText));
    if (!chronicle || chronicle.archived || chronicle.storytellerId !== userId) {
      return json(res, 404, { error: 'not found' });
    }
    const member = () => {
      const id = body.character;
      return typeof id === 'number' && campaign.members(chronicle.id).some((m) => m.id === id)
        ? id
        : undefined;
    };

    switch (action) {
      case 'live':
        campaign.setLive(chronicle.id);
        return ok();
      case 'end':
        // End of a session at the Chronicle's table: prolonged tasks still open are dropped.
        if (chronicle.channelId) store.endSession(chronicle.channelId);
        // Without a table channel the scene still ends for the Chronicle's characters.
        else campaign.clearChronicleImpairments(chronicle.id);
        return ok();
      case 'impair': {
        // POST …/impair {character, targets: [group | Attribute]}: the Storyteller's Impairment
        // for the scene, replacing the list. An empty list ends it.
        const id = member();
        const targets = Array.isArray(body.targets) ? (body.targets as unknown[]) : undefined;
        if (id === undefined || !targets || targets.length > 12) {
          return json(res, 400, { error: 'invalid body' });
        }
        const keys = targets.map((k) => (typeof k === 'string' ? decodeImpairKey(k) : undefined));
        if (keys.some((k) => k === undefined)) return json(res, 400, { error: 'invalid body' });
        // The list now in force, so the panel redraws only that character (#119, AC8).
        const impairments = campaign.setImpairments(id, keys as ImpairKey[]);
        return json(res, 200, { ok: true, impairments });
      }
      case 'archive':
        campaign.archiveChronicle(chronicle.id);
        // Its open Downtime ends with it: nobody could end it later (#152).
        store.resources.endDowntime(chronicle.id);
        return ok();
      case 'downtime': {
        // POST …/downtime {actions?}: a Downtime for the Chronicle (#152); each character gets
        // `actions` (2 by default, Player Packet p. 113) until the Storyteller ends it.
        const actions = body.actions === undefined ? DEFAULT_DOWNTIME_ACTIONS : body.actions;
        if (!isDowntimeActions(actions)) return json(res, 400, { error: 'invalid body' });
        const started = store.resources.startDowntime(chronicle.id, actions);
        if (started === 'open') return json(res, 409, { error: 'open' });
        return json(res, 200, { ok: true, downtime: downtimeView(started) });
      }
      case 'downtime-end':
        // The actions not used are lost (#152, the product owner's answer 1).
        if (!store.resources.endDowntime(chronicle.id)) {
          return json(res, 409, { error: 'no downtime' });
        }
        return json(res, 200, { ok: true, downtime: null });
      case 'xp': {
        // POST …/xp, the Storyteller's award, in one of three shapes:
        // - {awards: [{character, conditions}]}: each character its own session reasons;
        // - {characters: [ids] | 'all', conditions}: the same reasons for everyone named;
        // - {characters: [id], other, note}: a free amount (Diablerie, downtime) for ONE
        //   character, since only the one who earned it gets it.
        const members = campaign.members(chronicle.id);
        if (body.awards !== undefined) {
          const awards = parseSessionAwards(body.awards);
          if (!awards || !awards.every((a) => members.some((m) => m.id === a.character))) {
            return json(res, 400, { error: 'invalid body' });
          }
          campaign.addXp(
            awards.map(
              (a) =>
                [
                  a.character,
                  awardAmount({ conditions: a.conditions }),
                  a.conditions.join(','),
                ] as const,
            ),
            userId,
            'session',
            '',
          );
          return ok();
        }
        const award = parseAward(body);
        const chosen =
          body.characters === 'all'
            ? members
            : Array.isArray(body.characters)
              ? members.filter((m) => (body.characters as unknown[]).includes(m.id))
              : [];
        if (!award || !chosen.length) return json(res, 400, { error: 'invalid body' });
        if ('other' in award && (body.characters === 'all' || chosen.length !== 1)) {
          return json(res, 400, { error: 'one character' });
        }
        const note = 'conditions' in award ? award.conditions.join(',') : award.note;
        campaign.addXp(
          chosen.map((m) => [m.id, awardAmount(award)] as const),
          userId,
          'conditions' in award ? 'session' : 'other',
          note,
        );
        return ok();
      }
      case 'transfer': {
        const to = await recipient(chronicle.guildId, body.to, userId);
        if (!to) return json(res, 400, { error: 'invalid', field: 'to' });
        if (campaign.chronicles(chronicle.guildId, to).length >= LIMITS.chroniclesPerStoryteller) {
          return json(res, 409, { error: 'limit' });
        }
        campaign.transferChronicle(chronicle.id, to);
        return ok();
      }
      case 'masquerade': {
        if (!isInt(body.delta, -MASQUERADE_BOXES, MASQUERADE_BOXES)) {
          return json(res, 400, { error: 'invalid body' });
        }
        const value = Math.min(MASQUERADE_BOXES, Math.max(0, chronicle.masquerade + body.delta));
        campaign.setMasquerade(chronicle.id, value);
        // The new value, so the panel changes only the Chronicle's header (#119, AC8).
        return json(res, 200, { ok: true, masquerade: value });
      }
      case 'move': {
        const id = member();
        if (id === undefined || (body.delta !== -1 && body.delta !== 1)) {
          return json(res, 400, { error: 'invalid body' });
        }
        campaign.moveMember(chronicle.id, id, body.delta);
        return ok();
      }
      case 'remove': {
        const id = member();
        if (id === undefined) return json(res, 400, { error: 'invalid body' });
        campaign.leave(id);
        return ok();
      }
      default: {
        // POST /api/chronicles/:id {name?, sect?}
        const patch: { name?: string; sect?: (typeof SECTS)[number] } = {};
        if (body.name !== undefined) {
          const n = name(body.name);
          if (!n) return json(res, 400, { error: 'invalid', field: 'name' });
          patch.name = n;
        }
        if (body.sect !== undefined) {
          if (!isSect(body.sect)) return json(res, 400, { error: 'invalid', field: 'sect' });
          patch.sect = body.sect;
        }
        let tier: ChronicleTier | undefined | null = null;
        if (body.tier !== undefined) {
          if (body.tier !== '' && !isChronicleTier(body.tier)) {
            return json(res, 400, { error: 'invalid', field: 'tier' });
          }
          tier = body.tier === '' ? undefined : body.tier;
        }
        // The channel where it is played ('' frees it) and the bot's language at its table.
        let channel: string | null | undefined;
        if (body.channel !== undefined) {
          if (body.channel === '') channel = null;
          else {
            const channels = await channelsFor(chronicle.guildId, userId);
            if (!channels.some((c) => c.id === body.channel && !c.blocked)) {
              return json(res, 400, { error: 'invalid', field: 'channel' });
            }
            channel = body.channel as string;
          }
        }
        if (body.locale !== undefined && body.locale !== '' && !isLocale(body.locale)) {
          return json(res, 400, { error: 'invalid', field: 'locale' });
        }
        // Checked before anything changes: a refused tier leaves the Chronicle as it was.
        if (
          tier !== null &&
          campaign.members(chronicle.id).some((c) => !tierFits(c.values.tier, tier))
        ) {
          return json(res, 409, { error: 'tier' });
        }
        campaign.updateChronicle(chronicle.id, patch);
        if (tier !== null) campaign.setChronicleTier(chronicle.id, tier);
        if (channel === null) campaign.unbindChannel(chronicle.id);
        else if (channel !== undefined && channel !== chronicle.channelId) {
          store.bindChronicle(channel, chronicle.id);
        }
        if (body.locale !== undefined) {
          campaign.setChronicleLocale(
            chronicle.id,
            isLocale(body.locale) ? body.locale : undefined,
          );
        }
        return ok();
      }
    }
  }

  /**
   * The OBS overlay's API. It authenticates with an overlay key (Authorization: Bearer), not
   * with the session cookie, and is meant for the overlay program, never for a browser page:
   * a request with an Origin header is refused, so no web page can use a key it doesn't hold.
   */
  async function overlayApi(req: IncomingMessage, res: ServerResponse, url: URL) {
    const path = url.pathname;
    if (req.headers.origin !== undefined) return json(res, 403, { error: 'forbidden' });
    // Stream Deck plugins: Authorization: Bearer, or the X-Elder-Token header of the overlay.
    const auth = req.headers.authorization;
    const header = req.headers['x-elder-token'];
    const userId = store.overlayKeys.userOf(
      auth?.startsWith('Bearer ')
        ? auth.slice(7).trim()
        : Array.isArray(header)
          ? header[0]
          : header,
    );
    if (!userId) return json(res, 401, { error: 'invalid overlay key' });
    const { campaign } = store;
    const method = req.method ?? 'GET';

    if (method === 'GET' && path === '/api/overlay') {
      const body = JSON.stringify(overlayView(store, userId));
      // The overlay asks every few seconds: answer 304 when nothing changed.
      const etag = `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`;
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { ...SECURITY_HEADERS, ETag: etag, 'Cache-Control': 'no-cache' });
        res.end();
        return;
      }
      return send(res, 200, body, 'application/json; charset=utf-8', {
        ETag: etag,
        'Cache-Control': 'no-cache',
      });
    }

    if (
      method !== 'POST' ||
      ![
        '/api/overlay/adjust',
        '/api/overlay/live',
        '/api/overlay/scene-end',
        '/api/overlay/layout',
        '/api/overlay/document/hide',
        '/api/overlay/screen',
        '/api/overlay/frames',
      ].includes(path)
    ) {
      return json(res, 404, { error: 'not found' });
    }
    if (!limiter.allow(`change:${userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    const parsed = text.trim() ? parseObject(text) : {};
    if (!parsed) return json(res, 400, { error: 'invalid body' });
    // Stream Deck keys often put everything in the address: ?pg=lucrezia&track=vitae&delta=-1
    const body: Record<string, unknown> = { ...Object.fromEntries(url.searchParams), ...parsed };
    body.chronicle ??= body.cronaca;
    body.delta = body.delta === undefined ? 1 : Number(body.delta);
    const runs = campaign.chroniclesRunBy(userId);

    if (path === '/api/overlay/live') {
      // Stream Deck: one key per Chronicle puts it on air.
      const target = runs.find((c) => c.slug === body.chronicle);
      if (!target) return json(res, 404, { error: 'no Chronicle with that id' });
      campaign.setLive(target.id);
      return json(res, 200, { ok: true });
    }

    if (path === '/api/overlay/scene-end') {
      // Stream Deck: ?cronaca=<id> ends the scene of that Chronicle (the one on air without it):
      // every Blood Surge and every Impairment from the Storyteller ends. The session goes on.
      const onAir = runs.find((c) => campaign.liveChronicle(c.guildId, userId)?.id === c.id);
      const target =
        body.chronicle === undefined ? onAir : runs.find((c) => c.slug === body.chronicle);
      if (!target) {
        return json(res, 404, { error: 'no Chronicle with that id' });
      }
      campaign.clearChronicleSurges(target.id);
      campaign.clearChronicleImpairments(target.id);
      return json(res, 200, { ok: true });
    }

    if (path === '/api/overlay/document/hide') {
      // Stream Deck: takes the Ex Libris Document off the roll box of the Chronicle on air.
      const onAir = runs.find((c) => campaign.liveChronicle(c.guildId, userId)?.id === c.id);
      if (!onAir) return json(res, 409, { error: 'no Chronicle on air' });
      return json(res, 200, { ok: true, hidden: store.stage.hideDocument(onAir.id) });
    }

    if (path === '/api/overlay/screen') {
      // Stream Deck: ?show=starting&min=10 (or show=pause), ?add=5 more minutes, ?show=off.
      const show = body.show ?? body.kind;
      const answer = screenChange(userId, {
        ...(show !== undefined ? { kind: show === 'off' || show === '0' ? null : show } : {}),
        ...(body.min !== undefined ? { minutes: Number(body.min) } : {}),
        ...(body.add !== undefined ? { add: Number(body.add) } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
      });
      return json(res, answer.status, answer.body);
    }

    if (path === '/api/overlay/frames') {
      // Stream Deck: ?tema=Neon (a ready theme's or an own theme's name, or its id) puts that
      // theme on the table; ?step=1 (or -1) goes to the next (or previous) one.
      const order: FrameRef[] = [
        ...FRAME_THEMES,
        ...store.frames.saved(userId).map((t) => `saved:${t.id}` as const),
      ];
      const wanted = body.tema ?? body.theme ?? body.name;
      let ref: FrameRef | undefined;
      if (typeof wanted === 'string') {
        const key = wanted.trim().toLowerCase();
        const own = store.frames.saved(userId).find((t) => t.name.toLowerCase() === key);
        ref =
          (own ? (`saved:${own.id}` as const) : undefined) ??
          parseFrameRef(key) ??
          FRAME_THEMES.find((t) => FRAME_THEME_NAMES[t].toLowerCase() === key);
        if (!ref || !store.frames.lookOf(userId, ref)) {
          return json(res, 404, { error: 'no frame theme with that name' });
        }
      } else if (body.step !== undefined) {
        const step = Number(body.step);
        if (!Number.isInteger(step)) return json(res, 400, { error: 'bad step' });
        const from = order.indexOf(store.frames.onAir(userId));
        const n = order.length;
        ref = order[(((Math.max(0, from) + step) % n) + n) % n];
      } else {
        return json(res, 400, { error: 'tema or step needed' });
      }
      store.frames.use(userId, ref!);
      return json(res, 200, { ok: true, theme: ref });
    }

    if (path === '/api/overlay/layout') {
      // Stream Deck: ?name=Combattimento puts that saved layout on the scene, ?step=1 (or -1)
      // goes to the next (or previous) one, ?auto=1 back to the automatic layout.
      const saved = store.stage.layouts(userId);
      let target: (typeof saved)[number] | undefined;
      // &ms=1500 makes this one change last 1.5 s; &ms=0 makes it at once; &transition=black
      // (or cross, fade, slide, none) changes this one's kind.
      if (body.ms !== undefined || body.transition !== undefined) {
        const ms = body.ms === undefined ? undefined : Number(body.ms);
        if (ms !== undefined && (!Number.isInteger(ms) || (ms !== 0 && !isTransitionMs(ms)))) {
          return json(res, 400, {
            error: `bad ms: 0, or ${TRANSITION_MS.min}-${TRANSITION_MS.max}`,
          });
        }
        if (body.transition !== undefined && !isTransition(body.transition)) {
          return json(res, 400, { error: 'bad transition: none, slide, fade, cross or black' });
        }
        store.stage.holdTransition(
          userId,
          ms,
          body.transition === undefined ? undefined : body.transition,
        );
      }
      if (body.auto !== undefined && body.auto !== '0' && body.auto !== false) {
        store.stage.useLayout(userId, undefined);
        return json(res, 200, { ok: true, layout: null });
      }
      // ?preset=stage (or ?name=Palco when no saved layout has that name): one of the
      // automatic layouts, in place of any saved one.
      const wanted = typeof body.name === 'string' ? body.name.trim().toLowerCase() : undefined;
      const preset =
        body.preset ??
        (wanted !== undefined && !saved.some((l) => l.name.toLowerCase() === wanted)
          ? PRESET_NAMES[wanted]
          : undefined);
      if (preset !== undefined) {
        if (!isLayout(preset)) return json(res, 404, { error: 'no layout with that name' });
        store.stage.update(userId, { layout: preset });
        store.stage.useLayout(userId, undefined);
        return json(res, 200, { ok: true, layout: preset });
      }
      if (wanted !== undefined) {
        target = saved.find((l) => l.name.toLowerCase() === wanted);
        if (!target) return json(res, 404, { error: 'no layout with that name' });
      } else if (body.step !== undefined) {
        const step = Number(body.step);
        if (!Number.isInteger(step) || !saved.length) {
          return json(res, 400, { error: 'bad step, or no saved layouts' });
        }
        const current = saved.findIndex((l) => l.id === store.stage.settings(userId).activeLayout);
        // From the automatic layout, +1 goes to the first saved one and -1 to the last.
        const from = current === -1 ? (step > 0 ? -1 : saved.length) : current;
        const n = saved.length;
        target = saved[(((from + step) % n) + n) % n];
      } else {
        return json(res, 400, { error: 'name, step or auto needed' });
      }
      store.stage.useLayout(userId, target!.id);
      return json(res, 200, { ok: true, layout: target!.name });
    }

    // POST /api/overlay/adjust {pg, track, field?, delta}: the overlay's Stream Deck keys.
    const live = runs.find((c) => campaign.liveChronicle(c.guildId, userId)?.id === c.id);
    if (!live) return json(res, 409, { error: 'no Chronicle on air' });
    const track = overlayTrack(body.track, body.field);
    if (!track || !isInt(body.delta, -30, 30)) {
      return json(res, 400, { error: 'unknown track or field, or bad delta' });
    }
    if (track === 'masquerade') {
      const value = Math.min(MASQUERADE_BOXES, Math.max(0, live.masquerade + body.delta));
      campaign.setMasquerade(live.id, value);
      return json(res, 200, { ok: true, value });
    }
    const found = overlayCharacters(campaign.members(live.id)).find((m) => m.id === body.pg);
    if (!found) return json(res, 404, { error: 'no character with that id on air' });
    const updated = campaign.setTrack(
      found.c.id,
      track,
      found.c.values[track] + body.delta,
      userId,
    );
    return json(res, 200, { ok: true, value: updated?.values[track] });
  }

  const roomCache = new Map<string, { at: number; rooms: ReturnType<typeof cleanRooms> }>();

  /** Asks Ex Libris as this Storyteller; answers the panel itself on failure. */
  async function exlibrisGet(
    res: ServerResponse,
    userId: string,
    path: string,
  ): Promise<unknown | undefined> {
    const key = store.exlibris.keyOf(userId, exlibris.apiUrl);
    if (!key) {
      json(res, 409, { error: 'not linked' });
      return undefined;
    }
    if (!limiter.allow(`exlibris-api:${userId}`, 100)) {
      json(res, 429, { error: 'too many requests' });
      return undefined;
    }
    try {
      return await exlibris.get(path, key);
    } catch (error) {
      if (!(error instanceof ExLibrisFailure)) throw error;
      if (error.kind === 'invalid_key') {
        store.exlibris.markInvalid(userId);
        roomCache.delete(userId);
        json(res, 409, { error: 'invalid key' });
      } else if (error.kind === 'not_found') json(res, 404, { error: 'not found' });
      else if (error.kind === 'rate_limited') {
        json(res, 429, { error: 'rate limited', retryAfter: error.retryAfter });
      } else json(res, 502, { error: 'unavailable' });
      return undefined;
    }
  }

  async function exlibrisBrowse(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
    me: WebSession,
  ) {
    const path = url.pathname;
    const method = req.method ?? 'GET';
    const { campaign } = store;

    if (method === 'GET' && path === '/api/exlibris/rooms') {
      const cached = roomCache.get(me.userId);
      let rooms = cached && now() - cached.at < 60_000 ? cached.rooms : undefined;
      if (!rooms) {
        const body = await exlibrisGet(res, me.userId, '/rooms');
        if (body === undefined) return;
        rooms = cleanRooms(body);
        if (roomCache.size > 1000) roomCache.clear();
        roomCache.set(me.userId, { at: now(), rooms });
      }
      // The last Room of each Chronicle, by its id in the panel.
      const last: Record<string, string> = {};
      for (const c of campaign.chroniclesRunBy(me.userId)) {
        const room = store.exlibris.rooms(me.userId).get(c.id);
        if (room) last[c.slug] = room;
      }
      return json(res, 200, { rooms, last });
    }

    const room = /^\/api\/exlibris\/rooms\/([^/]+)\/(tags|documents)$/.exec(path);
    if (method === 'GET' && room) {
      const roomId = room[1]!;
      if (!UUID.test(roomId)) return json(res, 400, { error: 'bad room' });
      if (room[2] === 'tags') {
        const body = await exlibrisGet(res, me.userId, `/rooms/${roomId}/tags`);
        if (body === undefined) return;
        return json(res, 200, { tags: cleanTags(body) });
      }
      const q = url.searchParams.get('q') ?? '';
      const tag = url.searchParams.get('tag');
      const limit = url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : 24;
      const offset = url.searchParams.has('offset') ? Number(url.searchParams.get('offset')) : 0;
      if (
        q.length > 100 ||
        (tag !== null && !UUID.test(tag)) ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100 ||
        !Number.isInteger(offset) ||
        offset < 0 ||
        offset > 100_000
      ) {
        return json(res, 400, { error: 'bad query' });
      }
      const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      if (q.trim()) query.set('q', q.trim());
      if (tag) query.set('tag', tag);
      const body = await exlibrisGet(res, me.userId, `/rooms/${roomId}/documents?${query}`);
      if (body === undefined) return;
      return json(res, 200, cleanDocuments(body));
    }

    // What is on air now, per Chronicle: the panel asks again every few seconds, because a new
    // roll takes the Document off.
    if (method === 'GET' && path === '/api/exlibris/onair') {
      const onAir: Record<string, { name: string; subtitle: string | null; at: number }> = {};
      for (const c of campaign.chroniclesRunBy(me.userId)) {
        const doc = store.stage.document(c.id);
        if (doc) onAir[c.slug] = { name: doc.name, subtitle: doc.subtitle, at: doc.at };
      }
      return json(res, 200, { onAir });
    }

    // Puts a Document on air. The bot reads it again from Ex Libris with the Storyteller's key,
    // so Ex Libris decides what they may show and the browser can't send made-up cards.
    if (method === 'POST' && path === '/api/exlibris/show') {
      const text = await readBody(req);
      if (text === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      const body = parseObject(text);
      const chronicle = campaign.chroniclesRunBy(me.userId).find((c) => c.slug === body?.chronicle);
      const roomId = body?.room_id;
      const documentId = body?.document_id;
      if (
        !chronicle ||
        typeof roomId !== 'string' ||
        !UUID.test(roomId) ||
        typeof documentId !== 'string' ||
        !UUID.test(documentId)
      ) {
        return json(res, 400, { error: 'bad request' });
      }
      const found = await exlibrisGet(res, me.userId, `/rooms/${roomId}/documents/${documentId}`);
      if (found === undefined) return;
      const card = cleanCard(found);
      if (!card || card.id.toLowerCase() !== documentId.toLowerCase()) {
        return json(res, 502, { error: 'unavailable' });
      }
      const favourite = card.images.find((i) => i.favorite) ?? card.images[0];
      const image = favourite ? await downloadImage(favourite.url, deps.exlibrisFetch) : undefined;
      store.stage.showDocument(
        chronicle.id,
        {
          name: card.name,
          subtitle: card.subtitle,
          visibility: card.visibility,
          tags: card.tags.map((t) => ({ name: t.name, main: t.main })),
          description: card.description,
          playedBy: card.playedBy,
        },
        image,
      );
      // imageFailed: the Document has an image that could not be fetched; it goes on air without.
      return json(res, 200, { ok: true, imageFailed: Boolean(favourite) && !image });
    }

    if (method === 'DELETE' && path === '/api/exlibris/show') {
      if ((await readBody(req)) === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      const chronicle = campaign
        .chroniclesRunBy(me.userId)
        .find((c) => c.slug === url.searchParams.get('chronicle'));
      if (!chronicle) return json(res, 400, { error: 'bad request' });
      store.stage.hideDocument(chronicle.id);
      return send(res, 204, '');
    }

    // The Room to open next time for a Chronicle: {chronicle: slug, room_id}.
    if (method === 'POST' && path === '/api/exlibris/room') {
      const text = await readBody(req);
      if (text === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      const body = parseObject(text);
      const chronicle = campaign.chroniclesRunBy(me.userId).find((c) => c.slug === body?.chronicle);
      if (!chronicle || typeof body?.room_id !== 'string' || !UUID.test(body.room_id)) {
        return json(res, 400, { error: 'bad request' });
      }
      store.exlibris.setRoom(me.userId, chronicle.id, body.room_id);
      return send(res, 204, '');
    }

    return json(res, 404, { error: 'not found' });
  }

  /**
   * Rolls from the panel, posted in the Chronicle's table channel like /elder roll.
   * GET /api/characters/:id/roll-options?attribute&with&specialization&surge&surge_bonus: the
   * choices of the roll bar, and the pool and Blood Surge as the roll would take them.
   * POST /api/characters/:id/roll {attribute, with, specialization, surge, surge_bonus,
   * difficulty, bonus, reason}: the owner rolls from the sheet.
   * POST /api/chronicles/:id/roll {dice, npc, difficulty, bonus, reason}: the Storyteller's
   * free roll.
   */
  async function rollApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    url: URL,
    kind: 'characters' | 'chronicles',
    id: number,
    sub: 'roll' | 'roll-options' | 'surge-end',
  ) {
    const { campaign } = store;
    const ctx = { store, ...(deps.roller ? { roller: deps.roller } : {}) };
    const character = kind === 'characters' ? campaign.getCharacter(id) : undefined;
    // Only the owner rolls a character: the buttons on the roll answer to them alone.
    if (kind === 'characters' && (!character || character.ownerId !== me.userId)) {
      return json(res, 404, { error: 'not found' });
    }
    const chronicle =
      kind === 'chronicles'
        ? campaign.getChronicle(id)
        : character!.chronicleId === undefined
          ? undefined
          : campaign.getChronicle(character!.chronicleId);
    if (kind === 'chronicles' && (!chronicle || chronicle.storytellerId !== me.userId)) {
      return json(res, 404, { error: 'not found' });
    }
    // The table: the roll is made on the panel either way; `channel` says if it also goes
    // to Discord.
    const where = chronicle
      ? { chronicle: chronicle.name, channel: Boolean(chronicle.channelId && deps.postRoll) }
      : null;

    if (sub === 'roll-options') {
      if (method !== 'GET' || kind !== 'characters') return json(res, 404, { error: 'not found' });
      const options = rollOptions(
        ctx,
        character!,
        {
          attribute: url.searchParams.get('attribute'),
          with: url.searchParams.get('with'),
          specialty: url.searchParams.get('specialization'),
          surge: url.searchParams.get('surge'),
          surgeBonus: url.searchParams.get('surge_bonus'),
        },
        chronicle ? chronicleLocale(chronicle) : 'en',
      );
      if (!options) return json(res, 409, { error: 'no sheet' });
      return json(res, 200, { ...options, table: where, enabled: true });
    }

    if (method !== 'POST') return json(res, 404, { error: 'not found' });
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    if (sub === 'surge-end') {
      // The "End Blood Surge" button of the roll message, from the sheet.
      if (kind !== 'characters') return json(res, 404, { error: 'not found' });
      campaign.clearSurges(character!.id);
      return send(res, 204, '');
    }
    const body = parseObject(text);
    if (!body) return json(res, 400, { error: 'invalid body' });
    if (!chronicle) return json(res, 409, { error: 'no chronicle' });
    const optional = (v: unknown, max = 100) =>
      v === undefined || v === null || v === ''
        ? null
        : typeof v === 'string' && v.length <= max
          ? v
          : undefined;
    const number = (v: unknown, min: number, max: number) =>
      v === undefined || v === null || v === '' ? 0 : isInt(v, min, max) ? v : undefined;
    const difficulty = number(body.difficulty, 0, 15);
    const bonus = number(body.bonus, -10, 10);
    const reason = optional(body.reason);
    if (difficulty === undefined) return json(res, 400, { error: 'invalid', field: 'difficulty' });
    if (bonus === undefined) return json(res, 400, { error: 'invalid', field: 'bonus' });
    if (reason === undefined) return json(res, 400, { error: 'invalid', field: 'reason' });
    if (body.take_half !== undefined && typeof body.take_half !== 'boolean') {
      return json(res, 400, { error: 'invalid', field: 'take_half' });
    }
    const cleanReason = reason?.replace(/\s+/g, ' ').trim() || null;

    let rolled:
      | PanelRoll
      | {
          refuse: Parameters<typeof refusal>[1]['refuse'];
          params?: Record<string, string | number>;
        };
    let who: string;
    if (kind === 'characters') {
      const picks: Record<string, string | null> = {};
      for (const [key, field] of [
        ['attribute', 'attribute'],
        ['with', 'with'],
        ['specialty', 'specialization'],
        ['surge', 'surge'],
        ['surgeBonus', 'surge_bonus'],
      ] as const) {
        const value = optional(body[field], 80);
        if (value === undefined) return json(res, 400, { error: 'invalid', field });
        picks[key] = value;
      }
      // A power alone is enough (Power test): it brings its own Attribute.
      if (!picks.attribute && !picks.with) {
        return json(res, 400, { error: 'invalid', field: 'attribute' });
      }
      rolled = rollForCharacter(ctx, character!, chronicle, {
        attribute: picks.attribute ?? null,
        with: picks.with ?? null,
        specialty: picks.specialty ?? null,
        surge: picks.surge ?? null,
        surgeBonus: picks.surgeBonus ?? null,
        difficulty,
        bonus,
        reason: cleanReason,
        takeHalf: body.take_half === true,
      });
      who = character!.name;
    } else {
      if (!isInt(body.dice, 0, 30)) return json(res, 400, { error: 'invalid', field: 'dice' });
      if (body.npc !== undefined && typeof body.npc !== 'boolean') {
        return json(res, 400, { error: 'invalid', field: 'npc' });
      }
      const name = (await deps.memberName?.(chronicle.guildId, me.userId)) ?? me.name;
      rolled = rollForStoryteller(ctx, chronicle, me.userId, name, {
        dice: body.dice,
        npc: body.npc === true,
        difficulty,
        bonus,
        reason: cleanReason,
      });
      who = name;
    }
    if ('refuse' in rolled) {
      return json(res, 422, {
        error: 'refused',
        message: refusal(chronicleLocale(chronicle), rolled),
      });
    }
    return finishRoll(
      res,
      chronicle,
      rolled,
      who,
      kind === 'characters'
        ? {
            ownerId: me.userId,
            characterId: character!.id,
            picks: {
              attribute: optional(body.attribute, 80) ?? null,
              with: optional(body.with, 80) ?? null,
            },
            reason: cleanReason,
          }
        : undefined,
    );
  }

  /**
   * Posts a message of a panel roll in the Chronicle's table channel, when there is one the bot
   * can write in. Never in the way of the roll: `discord` says what happened, for the panel.
   */
  async function publish(
    chronicle: Chronicle,
    message: RollMessage,
  ): Promise<{ posted?: { url: string; id: string; channelId: string }; discord: DiscordPost }> {
    const channelId = chronicle.channelId;
    if (!deps.postRoll) return { discord: 'off' };
    if (!channelId) return { discord: 'no-channel' };
    if (deps.canPost && !(await deps.canPost(channelId).catch(() => false))) {
      return { discord: 'cannot-post' };
    }
    try {
      const posted = await deps.postRoll(channelId, message);
      return { posted: { ...posted, channelId }, discord: 'posted' };
    } catch (error) {
      console.error('Tiro dal pannello non inviato su Discord:', (error as Error).message);
      return { discord: 'failed' };
    }
  }

  /**
   * Shows a panel roll on the overlay, posts it on Discord when it can, and answers the browser
   * with the dice and the steps the roll still offers. A character's roll is kept for those
   * steps (Willpower, Beast's Bargain, Try again); the Storyteller's free rolls keep theirs on
   * Discord.
   */
  async function finishRoll(
    res: ServerResponse,
    chronicle: Chronicle,
    rolled: PanelRoll,
    who: string,
    owner?: {
      ownerId: string;
      characterId: number;
      picks: PanelRollState['picks'];
      reason: string | null;
    },
    /** More for the browser's answer: a frenzy roll says whether it was resisted. */
    extra: Record<string, unknown> = {},
  ) {
    const shown = rolled.shown(who);
    const { posted, discord } = await publish(chronicle, rolled.message);
    recordShown(chronicle, shown, {
      userId: owner?.ownerId ?? rolled.response.request.userId,
      characterId: owner?.characterId ?? null,
      link: posted?.url ?? null,
    });
    if (!owner || rolled.response.kind !== 'rolled') {
      return json(res, 200, { roll: shown, link: posted?.url, discord, ...extra });
    }
    const actions = actionsOf(rolled.response);
    // The Storyteller answers a Beast's Bargain on the Discord message: none, no Bargain.
    if (!posted) actions.bargain = false;
    const token = randomBytes(16).toString('base64url');
    rememberRoll(token, {
      ownerId: owner.ownerId,
      characterId: owner.characterId,
      chronicleId: chronicle.id,
      guildId: chronicle.guildId,
      channelId: rolled.channelId,
      posted: posted ? { channelId: posted.channelId, messageId: posted.id } : null,
      link: posted?.url ?? null,
      locale: chronicleLocale(chronicle),
      label: shown.label,
      title: rolled.message.embeds[0]!.toJSON().title ?? shown.label,
      who,
      request: rolled.response.request,
      faces: { normal: rolled.response.result.dice, hunger: rolled.response.result.hunger },
      embed: rolled.message.embeds[0]!.toJSON(),
      picks: owner.picks,
      reason: owner.reason,
      actions,
    });
    return json(res, 200, {
      roll: shown,
      link: posted?.url,
      discord,
      token,
      actions,
      ...autoWin(rolled.response),
      ...extra,
    });
  }

  /** Puts a panel roll on the overlay and in the history of who made it. */
  function recordShown(
    chronicle: Chronicle,
    shown: Parameters<typeof store.stage.recordRoll>[1],
    owner: { userId: string; characterId: number | null; link: string | null },
  ) {
    try {
      store.stage.recordRoll(chronicle.id, shown, { ...owner, guildId: chronicle.guildId });
    } catch (error) {
      // The roll itself matters more than the overlay.
      console.error('Tiro non salvato per l’overlay:', (error as Error).message);
    }
  }

  /** Automatic win (p. 94): a pool of twice the Difficulty or more; the Storyteller may grant it. */
  function autoWin(response: PanelRoll['response']) {
    const { request, pool } = response;
    return request.difficulty && pool.total >= 2 * request.difficulty ? { automaticWin: true } : {};
  }

  /** Panel rolls whose next steps can still be taken, newest last; kept in memory for 3 hours. */
  const panelRolls = new Map<string, PanelRollState & { reason: string | null; at: number }>();
  const PANEL_ROLL_MS = 3 * 60 * 60_000;
  function rememberRoll(token: string, state: PanelRollState & { reason: string | null }) {
    const cutoff = now() - PANEL_ROLL_MS;
    for (const [key, value] of panelRolls) {
      if (value.at < cutoff || panelRolls.size > 2000) panelRolls.delete(key);
      else break;
    }
    panelRolls.set(token, { ...state, at: now() });
  }

  /**
   * POST /api/rolls/:token/willpower {dice?: number[]} (none: up to 3 failures),
   * …/bargain, …/retry {attribute, with, specialization, reason}: the steps of a panel roll,
   * the same as its buttons on Discord, which they keep in step with.
   */
  async function rollStepApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    token: string,
    step: 'willpower' | 'bargain' | 'retry',
  ) {
    if (method !== 'POST') return json(res, 404, { error: 'not found' });
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const body = text.trim() ? parseObject(text) : {};
    if (!body) return json(res, 400, { error: 'invalid body' });
    const state = panelRolls.get(token);
    if (!state || state.ownerId !== me.userId || state.at < now() - PANEL_ROLL_MS) {
      return json(res, 404, { error: 'not found' });
    }
    const ctx = { store, ...(deps.roller ? { roller: deps.roller } : {}) };
    // A step is taken once, on the panel or by the button of the Discord message.
    const claimKey = state.posted?.messageId ?? `panel:${token}`;
    const refused = (r: {
      refuse: Parameters<typeof refusal>[1]['refuse'];
      params?: Record<string, string | number>;
    }) => json(res, 422, { error: 'refused', message: refusal(state.locale, r) });
    const used = () =>
      json(res, 409, { error: 'used', message: t(state.locale, 'button.alreadyUsed') });
    const edit = async (message: Parameters<NonNullable<PanelDeps['editRoll']>>[2]) => {
      if (!state.posted || !deps.editRoll) return;
      try {
        await deps.editRoll(state.posted.channelId, state.posted.messageId, message);
      } catch (error) {
        console.error('Messaggio del tiro non aggiornato:', (error as Error).message);
      }
    };

    if (step === 'willpower') {
      if (!state.actions.willpower) return used();
      let picked: number[] | 'auto' = 'auto';
      if (body.dice !== undefined) {
        const dice = body.dice;
        if (
          !Array.isArray(dice) ||
          !dice.length ||
          dice.length > WILLPOWER_REROLL ||
          !dice.every((i) => isInt(i, 0, state.faces.normal.length - 1))
        ) {
          return json(res, 400, { error: 'invalid', field: 'dice' });
        }
        picked = dice as number[];
      }
      if (!claimRollStep(claimKey, 'willpower')) {
        state.actions.willpower = false;
        return used();
      }
      const done = panelWillpower(ctx, state, picked);
      if ('refuse' in done) {
        releaseRollStep(claimKey, 'willpower');
        return refused(done);
      }
      await edit({ content: done.message.content ?? '', ...done.message });
      const shown = shownTest(state.who, done.label, done.response);
      const chronicle = store.campaign.getChronicle(state.chronicleId);
      if (chronicle) {
        recordShown(chronicle, shown, {
          userId: state.ownerId,
          characterId: state.characterId,
          link: state.link,
        });
      }
      // The steps the new result allows, minus those already taken on the Discord message:
      // the panel shows those as done there (issue #119, open point 5).
      const actions = actionsOf(done.response);
      const elsewhere = (['bargain', 'retry'] as const).filter(
        (s) => actions[s] && isRollStepClaimed(claimKey, s),
      );
      for (const s of elsewhere) actions[s] = false;
      Object.assign(state, {
        request: done.response.request,
        faces: { normal: done.response.result.dice, hunger: done.response.result.hunger },
        embed: done.message.embeds[0]!.toJSON(),
        actions,
      });
      return json(res, 200, {
        roll: shown,
        rerolled: done.response.rerolled,
        token,
        actions: state.actions,
        elsewhere,
        ...autoWin(done.response),
        // A frenzy roll: what the dice say now (#173).
        ...(state.request.frenzy ? { resisted: done.response.result.outcome === 'success' } : {}),
      });
    }

    if (step === 'bargain') {
      if (!state.actions.bargain || !claimRollStep(claimKey, 'bargain')) {
        state.actions.bargain = false;
        return used();
      }
      await edit(panelBargain(state));
      state.actions = { ...state.actions, bargain: false, retry: false, willpower: false };
      return json(res, 200, { token, actions: state.actions, bargain: 'asked' });
    }

    // Try again (p. 98): another Attribute or Skill, Difficulty +1, a failure is painful.
    if (!state.actions.retry) return used();
    const pick = (v: unknown) =>
      v === undefined || v === null || v === ''
        ? null
        : typeof v === 'string' && v.length <= 80
          ? v
          : undefined;
    const attribute = pick(body.attribute);
    const second = pick(body.with);
    const specialty = pick(body.specialization);
    if (attribute === undefined || second === undefined || specialty === undefined) {
      return json(res, 400, { error: 'invalid body' });
    }
    if (!attribute && !second) return json(res, 400, { error: 'invalid', field: 'attribute' });
    if (attribute === state.picks.attribute && second === state.picks.with) {
      return json(res, 422, { error: 'same pool' });
    }
    const character = store.campaign.getCharacter(state.characterId);
    const chronicle = store.campaign.getChronicle(state.chronicleId);
    if (!character || character.ownerId !== me.userId || !chronicle) {
      return json(res, 404, { error: 'not found' });
    }
    if (!claimRollStep(claimKey, 'retry')) {
      state.actions.retry = false;
      return used();
    }
    const rolled = rollForCharacter(ctx, character, chronicle, {
      attribute,
      with: second,
      specialty,
      surge: null,
      surgeBonus: null,
      difficulty: state.request.difficulty + 1,
      bonus: state.request.modifier,
      reason: state.reason,
      retry: true,
      retryOf: state.label,
    });
    if ('refuse' in rolled) {
      releaseRollStep(claimKey, 'retry');
      return refused(rolled);
    }
    // Only one second attempt: the first roll loses its buttons, as on Discord.
    state.actions = { willpower: false, failed: 0, bargain: false, retry: false };
    await edit({ components: [] });
    panelRolls.delete(token);
    return finishRoll(res, chronicle, rolled, character.name, {
      ownerId: me.userId,
      characterId: character.id,
      picks: { attribute, with: second },
      reason: state.reason,
    });
  }

  /**
   * The other tests of a character, from the roll bar's "Altri tiri":
   * POST …/frenzy {type, difficulty?, bonus?}: resisting frenzy (Self-Control, capped at Humanity).
   * GET …/prolonged: the task running at the table; POST …/prolonged {action: start|roll|cancel}.
   * GET …/opponents?character&attribute&with: the other characters of the Chronicle and,
   * for the one picked, the choices of their sheet. POST …/contest: a contested test.
   */
  async function moreRollsApi(
    req: IncomingMessage,
    res: ServerResponse,
    me: WebSession,
    method: string,
    url: URL,
    id: number,
    sub: 'frenzy' | 'prolonged' | 'contest' | 'opponents',
  ) {
    const { campaign } = store;
    const ctx = { store, ...(deps.roller ? { roller: deps.roller } : {}) };
    const character = campaign.getCharacter(id);
    if (!character || character.ownerId !== me.userId)
      return json(res, 404, { error: 'not found' });
    const chronicle =
      character.chronicleId === undefined
        ? undefined
        : campaign.getChronicle(character.chronicleId);
    // The table key: the Discord channel, or the Chronicle's own key without one.
    const channelId = chronicle ? tableKey(chronicle) : undefined;
    const locale = chronicle ? chronicleLocale(chronicle) : 'en';
    const others = () =>
      chronicle ? campaign.members(chronicle.id).filter((c) => c.ownerId !== me.userId) : [];

    if (method === 'GET') {
      if (sub === 'prolonged') {
        const task = channelId ? store.getProlonged(channelId, me.userId) : undefined;
        return json(res, 200, { task: task ?? null });
      }
      if (sub !== 'opponents') return json(res, 404, { error: 'not found' });
      const list = others();
      const pickedId = Number(url.searchParams.get('character'));
      const picked = list.find((c) => c.id === pickedId);
      const options = picked
        ? rollOptions(
            ctx,
            picked,
            {
              attribute: url.searchParams.get('attribute'),
              with: url.searchParams.get('with'),
              specialty: url.searchParams.get('specialization'),
              surge: null,
            },
            locale,
          )
        : undefined;
      return json(res, 200, {
        players: list.map((c) => ({ id: c.id, name: c.name, sheet: c.hasSheet })),
        ...(options
          ? {
              options: {
                attributes: options.attributes,
                second: options.second,
                specialties: options.specialties,
                ...(options.pool ? { pool: options.pool } : {}),
              },
            }
          : {}),
      });
    }

    if (method !== 'POST') return json(res, 404, { error: 'not found' });
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    const body = text.trim() ? parseObject(text) : {};
    if (!body) return json(res, 400, { error: 'invalid body' });
    if (!chronicle || !channelId) return json(res, 409, { error: 'no chronicle' });
    const str = (v: unknown, max = 80) =>
      v === undefined || v === null || v === ''
        ? null
        : typeof v === 'string' && v.length <= max
          ? v
          : undefined;
    const num = (v: unknown, min: number, max: number, fallback: number | null = 0) =>
      v === undefined || v === null || v === '' ? fallback : isInt(v, min, max) ? v : undefined;
    const bonus = num(body.bonus, -10, 10) ?? 0;
    if (bonus === undefined) return json(res, 400, { error: 'invalid', field: 'bonus' });
    const refused = (r: {
      refuse: Parameters<typeof refusal>[1]['refuse'];
      params?: Record<string, string | number>;
    }) => json(res, 422, { error: 'refused', message: refusal(locale, r) });
    // Rolling from this sheet makes it the one played, as a roll from the bar does.
    if (campaign.activeCharacter(channelId, me.userId)?.id !== character.id) {
      campaign.selectCharacter(character.id, me.userId);
    }
    const post = async (
      message: Parameters<NonNullable<PanelDeps['postRoll']>>[1],
      shown?: Parameters<typeof store.stage.recordRoll>[1],
      extra: Record<string, unknown> = {},
      onPosted?: (posted: { channelId: string; id: string }) => void,
    ) => {
      const { posted, discord } = await publish(chronicle, message);
      if (posted) onPosted?.(posted);
      if (shown) {
        recordShown(chronicle, shown, {
          userId: me.userId,
          characterId: character.id,
          link: posted?.url ?? null,
        });
      }
      return json(res, 200, {
        ...(shown ? { roll: shown } : {}),
        link: posted?.url,
        discord,
        ...extra,
      });
    };

    if (sub === 'frenzy') {
      if (!(FRENZY_TYPES as readonly unknown[]).includes(body.type)) {
        return json(res, 400, { error: 'invalid', field: 'type' });
      }
      const type = body.type as FrenzyType;
      const hunger = hungerDice(character.values);
      const given = num(body.difficulty, 1, 15, null);
      if (given === undefined) return json(res, 400, { error: 'invalid', field: 'difficulty' });
      // The pool as the character stands now (Impairment, Blood Surge) and the Difficulty: a
      // hunger frenzy's Hunger dice, a clan frenzy's 3 + generation modifier, a Brujah's curse.
      const set = frenzySetup(ctx, locale, {
        type,
        character,
        dice: null,
        humanity: null,
        hunger,
        difficulty: given,
      });
      if ('refuse' in set) return refused(set);
      const done = frenzyTest({
        locale,
        channelId,
        userId: me.userId,
        who: character.name,
        type,
        ...set,
        hunger,
        bonus,
        ...(ctx.roller ? { roller: ctx.roller } : {}),
      });
      // Kept like a roll from the bar, for its Willpower step (P-01: the owner's own character).
      return finishRoll(
        res,
        chronicle,
        {
          channelId,
          message: done.message,
          response: done.response,
          shown: (who) => shownTest(who, done.label, done.response),
          who: character.name,
        },
        character.name,
        {
          ownerId: me.userId,
          characterId: character.id,
          picks: { attribute: null, with: null },
          reason: null,
        },
        { resisted: done.won },
      );
    }

    if (sub === 'prolonged') {
      if (body.action === 'cancel') {
        store.deleteProlonged(channelId, me.userId);
        store.deleteProlongedLast(channelId, me.userId);
        return json(res, 200, { task: null });
      }
      // Willpower on the last test of the task: {dice?: number[]} (none: up to 3 failures).
      if (body.action === 'willpower') {
        const last = store.getProlongedLast(channelId, me.userId);
        if (!last) return refused({ refuse: 'prolonged.willpowerStale' });
        let picked: number[] | 'auto' = 'auto';
        if (body.dice !== undefined) {
          const dice = body.dice;
          if (
            !Array.isArray(dice) ||
            !dice.length ||
            dice.length > WILLPOWER_REROLL ||
            !dice.every((i) => isInt(i, 0, last.normal.length - 1))
          ) {
            return json(res, 400, { error: 'invalid', field: 'dice' });
          }
          picked = dice as number[];
        }
        const done = prolongedWillpower(store, locale, channelId, me.userId, character.name, {
          faces: { normal: last.normal, hunger: last.hunger },
          picked,
          // The roll was made from this sheet: this character pays.
          spender: campaign.getCharacter(character.id)!,
          actorId: me.userId,
          ...(ctx.roller ? { roller: ctx.roller } : {}),
        });
        if ('refuse' in done) return refused(done);
        // The test's message on Discord shows the reroll too, and loses its buttons.
        if (last.posted && deps.editRoll) {
          await deps
            .editRoll(last.posted.channelId, last.posted.messageId, done.message)
            .catch((error: Error) =>
              console.error('Messaggio del Prolonged task non aggiornato:', error.message),
            );
        }
        const shown = done.shown(character.name);
        recordShown(chronicle, shown, { userId: me.userId, characterId: character.id, link: null });
        return json(res, 200, {
          roll: shown,
          rerolled: done.rerolled,
          task: done.status === 'ongoing' ? done.task : null,
          status: done.status,
          progress: done.task,
        });
      }
      if (body.action === 'start') {
        const name = str(body.name, 80)?.replace(/\s+/g, ' ').trim();
        if (!name) return json(res, 400, { error: 'invalid', field: 'name' });
        if (!(PROLONGED_TARGETS as readonly unknown[]).includes(body.target)) {
          return json(res, 400, { error: 'invalid', field: 'target' });
        }
        if (!(PROLONGED_TESTS as readonly unknown[]).includes(body.tests)) {
          return json(res, 400, { error: 'invalid', field: 'tests' });
        }
        const started = prolongedStart(store, locale, channelId, me.userId, character.name, {
          name,
          target: body.target as number,
          tests: body.tests as number,
        });
        return post({ embeds: started.embeds, components: started.components }, undefined, {
          task: started.task,
        });
      }
      if (body.action !== 'roll') return json(res, 400, { error: 'invalid', field: 'action' });
      if (!store.getProlonged(channelId, me.userId)) return refused({ refuse: 'prolonged.none' });
      const picks = [str(body.attribute), str(body.with), str(body.specialization)];
      if (picks.some((p) => p === undefined)) return json(res, 400, { error: 'invalid body' });
      const [attribute, second, specialty] = picks as (string | null)[];
      if (!attribute && !second) return json(res, 400, { error: 'invalid', field: 'attribute' });
      // The pool comes from the sheet, Blood Surges running included; none is bought here.
      const side = rollFromSheet(
        ctx,
        locale,
        { guildId: character.guildId, channelId },
        me.userId,
        me.userId,
        { attribute: attribute ?? null, with: second ?? null, specialty: specialty ?? null },
        PANEL_NAMES,
      );
      if ('refuse' in side) return refused(side);
      const done = prolongedRoll(store, locale, channelId, me.userId, character.name, {
        dice: side.pool.dice,
        bonus,
        hunger: hungerDice(side.character.values),
        ...(ctx.roller ? { roller: ctx.roller } : {}),
      });
      if ('refuse' in done) return refused(done);
      return post(
        done.message,
        done.shown(character.name),
        {
          task: done.status === 'ongoing' ? done.task : null,
          status: done.status,
          progress: done.task,
          // Willpower on this test, as on any roll (p. 104).
          willpower: done.response.willpowerAvailable
            ? { failed: failedDice(done.response.result.dice).length }
            : null,
        },
        (posted) => {
          const last = store.getProlongedLast(channelId, me.userId);
          if (last) {
            store.saveProlongedLast(channelId, me.userId, {
              ...last,
              posted: { channelId: posted.channelId, messageId: posted.id },
            });
          }
        },
      );
    }

    if (sub === 'contest') {
      const mine = {
        attribute: str(body.attribute),
        with: str(body.with),
        specialty: str(body.specialization),
        surge: str(body.surge),
        surgeBonus: str(body.surge_bonus),
      };
      if (Object.values(mine).some((v) => v === undefined)) {
        return json(res, 400, { error: 'invalid body' });
      }
      if (!mine.attribute && !mine.with) {
        return json(res, 400, { error: 'invalid', field: 'attribute' });
      }
      const reason = str(body.reason, 100);
      if (reason === undefined) return json(res, 400, { error: 'invalid', field: 'reason' });
      const opp = isRecord(body.opponent) ? body.opponent : undefined;
      if (!opp) return json(res, 400, { error: 'invalid', field: 'opponent' });
      let opponent: { id: string; name: string } | null = null;
      let theirs: ContestInput['theirs'];
      let npcName: string | null = null;
      if (opp.character !== undefined) {
        // Another player's character in this Chronicle, from their sheet.
        const them = others().find((c) => c.id === opp.character);
        if (!them) return json(res, 400, { error: 'invalid', field: 'opponent' });
        const theirPicks = [str(opp.attribute), str(opp.with), str(opp.specialization)];
        if (theirPicks.some((p) => p === undefined)) {
          return json(res, 400, { error: 'invalid', field: 'opponent' });
        }
        const [a, w, sp] = theirPicks as (string | null)[];
        opponent = { id: them.ownerId, name: them.name };
        theirs = {
          dice: null,
          attribute: a ?? null,
          with: w ?? null,
          specialty: sp ?? null,
          hunger: null,
        };
        if (!a && !w) return json(res, 400, { error: 'invalid', field: 'opponent' });
      } else {
        // An NPC: a number of dice, and its Attribute (half the pool) for ties.
        if (!isInt(opp.dice, 0, 30)) return json(res, 400, { error: 'invalid', field: 'opponent' });
        const tie = num(opp.attribute, 0, 15, null);
        if (tie === undefined) return json(res, 400, { error: 'invalid', field: 'opponent' });
        npcName = str(opp.name, 60)?.replace(/\s+/g, ' ').trim() || null;
        theirs = {
          dice: opp.dice,
          attribute: tie === null ? null : String(tie),
          with: null,
          specialty: null,
          hunger: null,
        };
      }
      const done = contestRoll(
        ctx,
        locale,
        { guildId: character.guildId, channelId },
        { id: me.userId, name: character.name },
        {
          mine: { dice: null, ...(mine as Omit<ContestInput['mine'], 'dice'>) },
          opponent,
          theirs,
          reason: reason?.replace(/\s+/g, ' ').trim() || null,
          npcName,
        },
      );
      if ('refuse' in done) return refused(done);
      return post(done.message, done.shown(character.name));
    }
    return json(res, 404, { error: 'not found' });
  }

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    // Only cloudflared reaches this port, and it passes on the visitor's address.
    const forwarded = req.headers['cf-connecting-ip'];
    const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded) ?? req.socket.remoteAddress;
    const url = new URL(req.url ?? '/', 'http://panel.invalid');
    const path = url.pathname;
    const method = req.method ?? 'GET';
    // The files that are the same for everyone have their own, higher limit (#157); anything
    // else, an unknown path that only looks like a file included, counts against the 120.
    const allowed = isSharedFile(method, path)
      ? limiter.allow(`static:${ip}`, STATIC_LIMIT)
      : limiter.allow(`ip:${ip}`, RATE_LIMIT);
    if (!allowed) return send(res, 429, 'Too many requests');

    if (method === 'GET' && path === '/healthz') return send(res, 200, 'ok');

    // A panel file asked at the version the pages name is kept for good (AC7): a change raises
    // the number, hence a new address. Any other ?v= is checked again on every load, so nobody
    // can store today's file under a number a later deploy will name. A module that imports
    // others (scheda.js, tira.js, wizard.js, the modules they import) is kept for good only at
    // this start's version, where its importers ask for it (#136): at the page's number its
    // imports would carry the running bot's version under an address the next start names too.
    if (method === 'GET' && Object.hasOwn(STATIC_FILES, path)) {
      const file = await readFile(join(staticDir, path.slice(1)));
      const code = path.endsWith('.js') ? file.toString('utf8') : undefined;
      const versioned = code === undefined ? code : versionImports(code, assetVersion);
      const body = versioned === undefined ? file : Buffer.from(versioned);
      const immutable =
        versioned === code ? await namesThisVersion(url, path) : namesThisStart(url);
      return sendFile(req, res, body, STATIC_FILES[path]!, {}, immutable);
    }

    // An engine module is kept for good only at this start's version, the one its importers ask
    // for: a page never mixes modules of two deploys.
    const gamePath = /^\/game\/([a-z0-9/]+)\.js$/.exec(path);
    if (method === 'GET' && gamePath && GAME_MODULES.has(gamePath[1]!)) {
      const immutable = url.searchParams.get('v') === assetVersion;
      const body = await gameModule(gamePath[1]!);
      return sendFile(req, res, body, 'text/javascript; charset=utf-8', {}, immutable);
    }

    if (method === 'GET' && path === '/') {
      return session(req)
        ? page(res, 'index.html', { 'Content-Security-Policy': HOME_CSP })
        : page(res, 'login.html');
    }

    // The guided character creation: its own page, same login.
    if (method === 'GET' && path === '/crea') {
      return session(req) ? page(res, 'crea.html') : redirect(res, '/', []);
    }
    if (method === 'GET' && path === '/scheda') {
      return session(req) ? page(res, 'scheda.html') : redirect(res, '/', []);
    }

    // The Tira page: the roll on one side, the live history on the other.
    if (method === 'GET' && path === '/tira') {
      return session(req) ? page(res, 'tira.html') : redirect(res, '/', []);
    }
    // The first history page's address, kept for links already saved.
    if (method === 'GET' && path === '/tiri') {
      return redirect(res, `/tira${url.search}`, []);
    }

    if (method === 'GET' && path === '/exlibris') {
      return session(req)
        ? page(res, 'exlibris.html', { 'Content-Security-Policy': EXLIBRIS_CSP })
        : redirect(res, '/', []);
    }

    if (method === 'GET' && path === '/login') {
      if (!limiter.allow(`login:${ip}`, LOGIN_LIMIT)) return send(res, 429, 'Too many requests');
      const state = randomBytes(24).toString('base64url');
      return redirect(res, authorizeUrl(app, state), [
        cookie(STATE_COOKIE, state, STATE_MINUTES * 60),
      ]);
    }

    if (method === 'GET' && path === '/callback') {
      if (!limiter.allow(`login:${ip}`, LOGIN_LIMIT)) return send(res, 429, 'Too many requests');
      const expected = parseCookies(req.headers.cookie)[STATE_COOKIE];
      const state = url.searchParams.get('state') ?? undefined;
      const code = url.searchParams.get('code');
      const clearState = cookie(STATE_COOKIE, '', 0);
      // A user who cancels on Discord comes back with ?error=access_denied.
      if (!code || !expected || !sameSecret(state, expected)) {
        return redirect(res, '/?login=failed', [clearState]);
      }
      let user;
      try {
        user = await identify(app, code, fetchFn);
      } catch (error) {
        console.error('Login Discord non riuscito:', (error as Error).message);
        return redirect(res, '/?login=failed', [clearState]);
      }
      const { token } = store.sessions.create(user.id, user.name);
      return redirect(res, '/', [clearState, cookie(SESSION_COOKIE, token, SESSION_DAYS * 86400)]);
    }

    if (method === 'GET' && path.startsWith('/overlay/')) return overlayPage(req, res, url);

    if (path === '/api/overlay' || path.startsWith('/api/overlay/')) {
      return overlayApi(req, res, url);
    }

    const current = session(req);
    if (!current) return json(res, 401, { error: 'login required' });
    const me = current.session;

    // Clan and sect symbols for the sheet, from the same folder outside the repo as the overlay's
    // (Paradox IP, never in git). A missing file is a 404 and the page shows no symbol.
    const symbolPath = /^\/symbols\/([a-z0-9-]+)\.png$/.exec(path);
    if (method === 'GET' && symbolPath) {
      const key = symbolPath[1]!;
      if (!SYMBOLS.has(key)) return json(res, 404, { error: 'no symbol' });
      const body = await readFile(join(symbolsDir, `${key}.png`)).catch(() => undefined);
      if (!body) return json(res, 404, { error: 'no symbol' });
      return sendFile(req, res, body, 'image/png');
    }

    if (method === 'POST' && path === '/logout') {
      if ((await readBody(req)) === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      store.sessions.delete(current.token);
      return send(res, 204, '', 'text/plain; charset=utf-8', {
        'Set-Cookie': cookie(SESSION_COOKIE, '', 0),
      });
    }

    // The user's new rolls as they happen, for the Tira page (Server-Sent Events).
    if (method === 'GET' && path === '/api/roll-history/events') {
      const mine = historyStreams.get(me.userId) ?? 0;
      if (mine >= MAX_STREAMS_PER_USER) return json(res, 503, { error: 'too many listeners' });
      historyStreams.set(me.userId, mine + 1);
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        // Cloudflare must pass each event on at once instead of buffering the response.
        'X-Accel-Buffering': 'no',
        Connection: 'keep-alive',
      });
      res.write('retry: 2000\n\n');
      const stop = store.stage.onUserRoll((userId, roll) => {
        if (userId === me.userId) res.write(`data: ${JSON.stringify(roll)}\n\n`);
      });
      const ping = setInterval(() => res.write(': ping\n\n'), 20_000);
      req.on('close', () => {
        clearInterval(ping);
        stop();
        const left = (historyStreams.get(me.userId) ?? 1) - 1;
        if (left > 0) historyStreams.set(me.userId, left);
        else historyStreams.delete(me.userId);
      });
      return;
    }

    // The user's own rolls, from the panel and from Discord, newest first.
    if (method === 'GET' && path === '/api/roll-history') {
      const before = Number(url.searchParams.get('before'));
      const character = Number(url.searchParams.get('character'));
      const page = store.stage.userRolls(me.userId, {
        ...(Number.isSafeInteger(before) && before > 0 ? { before } : {}),
        ...(Number.isSafeInteger(character) && character > 0 ? { characterId: character } : {}),
        limit: 30,
      });
      return json(res, 200, page);
    }

    if (method === 'GET' && path === '/api/me') {
      const { campaign } = store;
      const characters = campaign.charactersOwnedBy(me.userId);
      const runs = campaign.chroniclesRunBy(me.userId);
      const chronicleIds = new Set([
        ...runs.map((c) => c.id),
        ...characters.flatMap((c) => (c.chronicleId === undefined ? [] : [c.chronicleId])),
      ]);
      const chronicles = new Map<number, Chronicle>();
      for (const id of chronicleIds) {
        const c = campaign.getChronicle(id);
        if (c) chronicles.set(id, c);
      }
      const view = (c: Character) =>
        characterView(
          c,
          chronicles,
          me.userId,
          store.stage.camOf(c.id),
          pendingOf(c),
          store.stage.portraitInfo(c.id),
          campaign.getImpairments(c.id),
          pathOf(c),
        );
      const stage = store.stage.settings(me.userId);
      // Everything asked of Discord here is only shown, so it is read `shown` (a known value at
      // once), all at the same time, and for at most discordWaitMs: what is missing then stays
      // out, as when Discord fails (#125, AC3 and AC4).
      let timer: NodeJS.Timeout | undefined;
      const timeUp = new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), deps.discordWaitMs ?? DISCORD_WAIT_MS);
      });
      const inTime = <T>(lookup: Promise<T>) => Promise.race([lookup, timeUp]);
      // The names of the channels where the Chronicles are played.
      const playedOn = [...new Set(runs.filter((c) => c.channelId).map((c) => c.guildId))];
      // On a Chronicle's cards the Storyteller sees whose each character is: after a hand-over the
      // character leaves the old owner's list, and here it shows the new player's name.
      const players = [
        ...new Set(
          runs.flatMap((c) =>
            campaign
              .members(c.id)
              .filter((m) => m.ownerId !== me.userId)
              .map((m) => `${m.guildId}:${m.ownerId}`),
          ),
        ),
      ];
      // The Cornici preview also shows the Storyteller's own name, on the Chronicle on air's
      // server, for their frame and their own characters (#126 PR 2). Only with Discord: without
      // it nameOn answers with the id, which is not a name to show.
      const liveRun = liveRunBy(me.userId);
      if (liveRun && deps.memberName) {
        const mine = `${liveRun.guildId}:${me.userId}`;
        if (!players.includes(mine)) players.push(mine);
      }
      const [channelLists, playerNames, discordGuilds] = await Promise.all([
        Promise.all(playedOn.map((g) => inTime(channelsFor(g, me.userId, 'shown')))),
        Promise.all(
          players.map((key) => {
            const [guildId, userId] = key.split(':') as [string, string];
            return inTime(nameOn(guildId, userId, 'shown'));
          }),
        ),
        inTime(guildsFor(me.userId, 'shown')),
      ]);
      clearTimeout(timer);
      const channelNames = new Map<string, string>();
      for (const ch of channelLists.flatMap((list) => list ?? [])) channelNames.set(ch.id, ch.name);
      const names = new Map(players.map((key, i) => [key, playerNames[i]]));
      const memberView = (c: Character) => ({
        ...view(c),
        player: c.ownerId === me.userId ? null : (names.get(`${c.guildId}:${c.ownerId}`) ?? null),
      });
      // Whether a character's Chronicle is on air: the card in Personaggi says so (#119).
      const onAir = (c: Character) => {
        const ch = c.chronicleId === undefined ? undefined : chronicles.get(c.chronicleId);
        return !!ch && campaign.liveChronicle(ch.guildId, ch.storytellerId)?.id === ch.id;
      };
      return json(res, 200, {
        user: { id: me.userId, name: me.name },
        csrf: me.csrf,
        characters: characters.map((c) => ({ ...view(c), chronicleLive: onAir(c) })),
        chronicles: runs.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          sect: SECT_NAMES[c.sect],
          sectId: c.sect,
          tier: c.tier ? TIER_NAMES[c.tier] : null,
          tierId: c.tier ?? '',
          guild: c.guildId,
          masquerade: c.masquerade,
          channel: c.channelId ?? '',
          channelName: c.channelId ? (channelNames.get(c.channelId) ?? c.channelId) : null,
          locale: c.locale ?? '',
          live: campaign.liveChronicle(c.guildId, c.storytellerId)?.id === c.id,
          characters: campaign.members(c.id).map(memberView),
          // «Da approvare» (#138): `runs` are the user's own Chronicles, so only their
          // Storyteller gets this list (P-02, P-03); a player gets the count alone.
          waiting: campaign.members(c.id).flatMap(waitingOf),
          // The open Downtime (#152), for the Storyteller's header in Narratore.
          downtime: downtimeView(store.resources.openDowntime(c.id)),
        })),
        guilds: discordGuilds ?? withKnownGuilds(me.userId, []),
        overlayKey: store.overlayKeys.createdAt(me.userId) ?? null,
        // The OBS addresses, for Storytellers: the view key and the ids of the frames on air.
        overlay: runs.length
          ? {
              viewKey: store.viewKeys.get(me.userId),
              // For the sources that show no webcam: roll box, music, the panel's preview.
              noCamsKey: store.viewKeys.noCams(me.userId),
              // The Chronicles that can go on air, for the Stream Deck's keys.
              chronicles: overlayView(store, me.userId).chronicles,
              characters: overlayView(store, me.userId).characters.map((c) => ({
                id: c.id,
                name: c.name,
              })),
              stage: {
                resolution: stage.resolution,
                layout: stage.layout,
                rollBox: stage.rollBox,
                transition: stage.transition,
                transitionMs: stage.transitionMs,
                hiddenPresets: stage.hiddenPresets,
                background: stage.background ?? null,
                cam: stage.cam ? camLinks(stage.cam, 'Storyteller') : null,
              },
              layouts: LAYOUTS,
              saved: store.stage.layouts(me.userId),
              activeLayout: stage.activeLayout ?? null,
              screen: store.stage.screen(me.userId) ?? null,
              document: documentOnAir(me.userId),
              screenStyle: store.stage.screenStyle(me.userId),
              screenImages: store.stage.screenImageTags(me.userId),
              grid: GRID,
              // The frames around the webcams: ready themes, own ones, the one on the table and
              // each character's own, for the characters of the Chronicle on air.
              frames: framesPanel(me.userId, (guildId, userId) =>
                deps.memberName ? (names.get(`${guildId}:${userId}`) ?? null) : null,
              ),
              resolutions: Object.keys(RESOLUTIONS),
              backgroundTypes: BACKGROUND_TYPES,
            }
          : null,
        options: {
          clans: CLANS.map((id) => ({ id, name: CLAN_NAMES[id] })),
          tiers: TIERS.map((id) => ({ id, name: TIER_NAMES[id] })),
          sects: SECTS.map((id) => ({ id, name: SECT_NAMES[id] })),
          chronicleTiers: CHRONICLE_TIERS.map((id) => ({ id, name: TIER_NAMES[id] })),
          languages: LOCALES.map((id) => ({ id, name: LANGUAGE_NAMES[id] })),
          maxAttribute: LIMITS.attribute,
          maxName: LIMITS.nameLength,
        },
      });
    }

    // GET /api/guilds/:id/channels|people: choices for the Chronicle and hand-over forms.
    const guildPath = /^\/api\/guilds\/([0-9A-Za-z]{1,20})\/(channels|people)$/.exec(path);
    if (guildPath && method === 'GET') {
      const guildId = guildPath[1]!;
      if (!(await guildsFor(me.userId)).some((g) => g.id === guildId)) {
        return json(res, 404, { error: 'not found' });
      }
      const list =
        guildPath[2] === 'channels'
          ? await channelsFor(guildId, me.userId)
          : await peopleFor(guildId, me.userId);
      return json(res, 200, { [guildPath[2]!]: list });
    }

    // Spotify (Storytellers): their own Spotify app's Client ID, then the login (PKCE, no secret).
    // The redirect address to put in the Spotify app is {panel}/spotify/callback.
    if (method === 'GET' && path === '/spotify/connect') {
      const clientId = store.spotify.clientIdOf(me.userId);
      if (!clientId || !store.campaign.chroniclesRunBy(me.userId).length) {
        return redirect(res, '/?spotify=failed#scena', []);
      }
      if (!limiter.allow(`spotify-login:${me.userId}`, 10))
        return send(res, 429, 'Too many requests');
      const pkce = newPkce();
      const state = store.spotify.begin(me.userId, clientId, pkce.verifier);
      return redirect(
        res,
        spotifyAuthorizeUrl(clientId, `${deps.publicUrl}/spotify/callback`, pkce.challenge, state),
        [],
      );
    }
    if (method === 'GET' && path === '/spotify/callback') {
      const login = store.spotify.take(url.searchParams.get('state') ?? '');
      const code = url.searchParams.get('code');
      // The login must be this user's own, started from the panel.
      if (!login || login.userId !== me.userId || !code || code.length > 600) {
        return redirect(res, '/?spotify=failed#scena', []);
      }
      try {
        const t = await exchangeCode(
          spotifyFetch,
          login.clientId,
          code,
          login.verifier,
          `${deps.publicUrl}/spotify/callback`,
        );
        // The Client ID may have been changed while the login was open.
        if (store.spotify.clientIdOf(me.userId) !== login.clientId) throw new Error('changed');
        store.spotify.saveRefresh(me.userId, t.refresh);
        music.delete(me.userId);
      } catch (error) {
        console.error('Collegamento Spotify non riuscito:', (error as Error).message);
        return redirect(res, '/?spotify=failed#scena', []);
      }
      return redirect(res, '/?spotify=ok#scena', []);
    }

    // GET the state; PUT {clientId}; POST {style, position, mode, progress, hideOnScreens};
    // DELETE forgets everything. No answer ever contains a token.
    if (path === '/api/spotify' && ['GET', 'PUT', 'POST', 'DELETE'].includes(method)) {
      if (!store.campaign.chroniclesRunBy(me.userId).length) {
        return json(res, 403, { error: 'storytellers only' });
      }
      const redirectUri = `${deps.publicUrl}/spotify/callback`;
      if (method === 'GET') {
        return json(res, 200, { ...store.spotify.state(me.userId), redirectUri });
      }
      const text = await readBody(req);
      if (text === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
        return json(res, 429, { error: 'too many requests' });
      }
      if (method === 'DELETE') {
        store.spotify.unlink(me.userId);
        music.delete(me.userId);
        return json(res, 200, { ...store.spotify.state(me.userId), redirectUri });
      }
      const body = parseObject(text);
      if (!body) return json(res, 400, { error: 'bad request' });
      if (method === 'PUT') {
        const id = typeof body.clientId === 'string' ? body.clientId.trim().toLowerCase() : '';
        if (!looksLikeClientId(id)) return json(res, 400, { error: 'bad client id' });
        store.spotify.setClientId(me.userId, id);
        music.delete(me.userId);
        return json(res, 200, { ...store.spotify.state(me.userId), redirectUri });
      }
      if (!store.spotify.clientIdOf(me.userId)) return json(res, 400, { error: 'no client id' });
      const patch: Partial<MusicSettings> = {};
      if (body.style !== undefined) {
        if (!(STYLES as readonly unknown[]).includes(body.style)) {
          return json(res, 400, { error: 'bad style' });
        }
        patch.style = body.style as MusicSettings['style'];
      }
      if (body.position !== undefined) {
        if (!(POSITIONS as readonly unknown[]).includes(body.position)) {
          return json(res, 400, { error: 'bad position' });
        }
        patch.position = body.position as MusicSettings['position'];
      }
      if (body.mode !== undefined) {
        if (!(MODES as readonly unknown[]).includes(body.mode)) {
          return json(res, 400, { error: 'bad mode' });
        }
        patch.mode = body.mode as MusicSettings['mode'];
      }
      for (const key of ['progress', 'hideOnScreens'] as const) {
        if (body[key] !== undefined) {
          if (typeof body[key] !== 'boolean') return json(res, 400, { error: `bad ${key}` });
          patch[key] = body[key] as boolean;
        }
      }
      store.spotify.updateSettings(me.userId, patch);
      return json(res, 200, { ...store.spotify.state(me.userId), redirectUri });
    }

    // Ex Libris account (Storytellers only): GET the state, PUT the key, DELETE it. The key is
    // checked against Ex Libris before it is kept, and no answer ever contains it.
    if (path === '/api/exlibris' && method === 'GET') {
      if (!store.campaign.chroniclesRunBy(me.userId).length) {
        return json(res, 403, { error: 'storytellers only' });
      }
      return json(res, 200, store.exlibris.state(me.userId, exlibris.apiUrl));
    }

    if (path === '/api/exlibris/key' && (method === 'PUT' || method === 'DELETE')) {
      const text = await readBody(req);
      if (text === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      if (!store.campaign.chroniclesRunBy(me.userId).length) {
        return json(res, 403, { error: 'storytellers only' });
      }
      if (method === 'DELETE') {
        store.exlibris.unlink(me.userId);
        roomCache.delete(me.userId);
        return send(res, 204, '');
      }
      if (!limiter.allow(`exlibris-link:${me.userId}`, 10)) {
        return json(res, 429, { error: 'too many requests' });
      }
      const body = parseObject(text);
      const key = typeof body?.key === 'string' ? body.key.trim() : undefined;
      if (!looksLikeKey(key)) return json(res, 400, { error: 'bad key' });
      try {
        const account = await exlibris.me(key);
        store.exlibris.link(me.userId, exlibris.apiUrl, key, account);
        roomCache.delete(me.userId);
      } catch (error) {
        if (!(error instanceof ExLibrisFailure)) throw error;
        if (error.kind === 'invalid_key') return json(res, 422, { error: 'invalid key' });
        if (error.kind === 'rate_limited') {
          return json(res, 429, { error: 'rate limited', retryAfter: error.retryAfter });
        }
        return json(res, 502, { error: 'unavailable' });
      }
      return json(res, 200, store.exlibris.state(me.userId, exlibris.apiUrl));
    }

    // Ex Libris browsing (Storytellers, linked account): the bot asks Ex Libris with the stored
    // key and passes on only the checked fields. Rooms are kept a minute: the key is limited
    // to 120 calls a minute, and the Room list rarely changes.
    if (path.startsWith('/api/exlibris/') && path !== '/api/exlibris/key') {
      if (!store.campaign.chroniclesRunBy(me.userId).length) {
        return json(res, 403, { error: 'storytellers only' });
      }
      return exlibrisBrowse(req, res, url, me);
    }

    // Every change below: a JSON body, the CSRF token and the panel's own origin.
    if (path === '/api/overlay-view-key' && method === 'POST') {
      if ((await readBody(req)) === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      store.viewKeys.renew(me.userId);
      // The old key showed the VDO.Ninja ids, and the same id can send a video in a webcam's
      // place: every webcam on the Storyteller's scene gets a new one, the players a new link.
      for (const chronicle of store.campaign.chroniclesRunBy(me.userId)) {
        for (const c of store.campaign.members(chronicle.id)) {
          if (store.stage.camOf(c.id)) store.stage.renewCam(c.id);
        }
      }
      if (store.stage.settings(me.userId).cam) store.stage.renewStorytellerCam(me.userId);
      // Whoever opened a stream with the old key stops getting the scene now, not at reconnect.
      for (const [stream, s] of streams) if (s.userId === me.userId) closeStream(stream);
      return json(res, 200, { ok: true });
    }

    if (path === '/api/overlay-key' && (method === 'POST' || method === 'DELETE')) {
      if ((await readBody(req)) === undefined) return json(res, 413, { error: 'body too large' });
      if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
      if (method === 'DELETE') {
        store.overlayKeys.revoke(me.userId);
        return send(res, 204, '');
      }
      // Shown once: the database keeps only its hash.
      return json(res, 200, { key: store.overlayKeys.create(me.userId) });
    }

    const draftPath = /^\/api\/drafts(?:\/(\d{1,12})(?:\/(create))?)?$/.exec(path);
    if (draftPath) return draftsApi(req, res, me, method, draftPath[1], draftPath[2]);

    const stagePath =
      /^\/api\/stage(?:\/(cam|background|layouts|layout|order|onair|screen|screen-style|screen-image-starting|screen-image-pause|frame|frame-themes|frame-character))?(?:\/(\d{1,12}))?$/.exec(
        path,
      );
    if (stagePath) return stageChange(req, res, me, stagePath[1], stagePath[2]);

    const portraitPath = /^\/api\/characters\/(\d{1,12})\/portrait(\/crop)?$/.exec(path);
    if (portraitPath) {
      const id = Number(portraitPath[1]);
      if (portraitPath[2]) return portraitCropApi(req, res, me, method, id);
      return portraitApi(req, res, me, method, id);
    }

    const stepPath = /^\/api\/rolls\/([A-Za-z0-9_-]{22})\/(willpower|bargain|retry)$/.exec(path);
    if (stepPath) {
      return rollStepApi(
        req,
        res,
        me,
        method,
        stepPath[1]!,
        stepPath[2] as 'willpower' | 'bargain' | 'retry',
      );
    }

    const rollPath =
      /^\/api\/(characters|chronicles)\/(\d{1,12})\/(roll|roll-options|surge-end|frenzy|prolonged|contest|opponents)$/.exec(
        path,
      );
    if (rollPath) {
      const [, kind, idText, sub] = rollPath;
      if (['frenzy', 'prolonged', 'contest', 'opponents'].includes(sub!)) {
        if (kind !== 'characters') return json(res, 404, { error: 'not found' });
        return moreRollsApi(
          req,
          res,
          me,
          method,
          url,
          Number(idText),
          sub as 'frenzy' | 'prolonged' | 'contest' | 'opponents',
        );
      }
      return rollApi(
        req,
        res,
        me,
        method,
        url,
        kind as 'characters' | 'chronicles',
        Number(idText),
        sub as 'roll' | 'roll-options' | 'surge-end',
      );
    }

    const sheetPath =
      /^\/api\/characters\/(\d{1,12})\/(sheet|approval|edit|spend|request|answer|cancel|refund|resources\/(?:spend|undo|recover|lose|ask|withdraw|answer|acquire))$/.exec(
        path,
      );
    if (sheetPath) return sheetApi(req, res, me, method, Number(sheetPath[1]), sheetPath[2]!);

    const characterPath = /^\/api\/characters(?:\/(\d{1,12})(?:\/(track|cam|give))?)?$/.exec(path);
    const chroniclePath =
      /^\/api\/chronicles(?:\/(\d{1,12})(?:\/(live|masquerade|move|remove|end|archive|transfer|xp|impair|downtime|downtime-end))?)?$/.exec(
        path,
      );
    if (!(characterPath || chroniclePath) || !['POST', 'DELETE'].includes(method)) {
      return json(res, 404, { error: 'not found' });
    }
    const text = await readBody(req);
    if (text === undefined) return json(res, 413, { error: 'body too large' });
    if (!trustedChange(req, me)) return json(res, 403, { error: 'forbidden' });
    if (!limiter.allow(`change:${me.userId}`, RATE_LIMIT)) {
      return json(res, 429, { error: 'too many requests' });
    }
    // Deleting, a new webcam link and the Chronicle's buttons (on air, end, archive) need no body.
    const noBody = method === 'DELETE' || !text.trim();
    const body = noBody ? {} : parseObject(text);
    if (!body) return json(res, 400, { error: 'invalid body' });
    const { campaign } = store;
    const getChronicle = (id: number) => campaign.getChronicle(id);
    const done = (c: Character) => {
      const chronicles = new Map<number, Chronicle>();
      const ch = c.chronicleId === undefined ? undefined : getChronicle(c.chronicleId);
      if (ch) chronicles.set(ch.id, ch);
      return json(res, 200, {
        character: characterView(
          c,
          chronicles,
          me.userId,
          store.stage.camOf(c.id),
          // The panel draws the card again from this answer: it keeps its "to approve" badge.
          pendingOf(c),
          store.stage.portraitInfo(c.id),
          campaign.getImpairments(c.id),
          pathOf(c),
        ),
      });
    };

    if (chroniclePath) {
      if (method !== 'POST') return json(res, 404, { error: 'not found' });
      return chronicleChange(res, me.userId, body, chroniclePath[1], chroniclePath[2]);
    }

    const [, idText, sub] = characterPath!;
    const track = sub === 'track';
    if (idText === undefined) {
      // POST /api/characters: a new character, on a server the user shares with the bot.
      if (method !== 'POST') return json(res, 404, { error: 'not found' });
      const fields = characterFields(body);
      if (fields.error) return json(res, 400, { error: 'invalid', field: fields.error });
      const guilds = await guildsFor(me.userId);
      const guild = guilds.find((g) => g.id === body.guild);
      if (!guild) return json(res, 400, { error: 'invalid', field: 'guild' });
      const { name, clan } = fields;
      const { tier, stamina, composure, resolve } = fields.values;
      if (!name || !clan || !tier || !stamina || !composure || !resolve) {
        return json(res, 400, { error: 'missing fields' });
      }
      const created = campaign.createCharacter({
        guildId: guild.id,
        ownerId: me.userId,
        name,
        clan,
        values: newCharacter({ tier, stamina, composure, resolve }),
      });
      if (created === 'duplicate' || created === 'limit') return json(res, 409, { error: created });
      return done(created);
    }

    const character = campaign.getCharacter(Number(idText));
    if (!character || !canEditOnPanel(me.userId, character, getChronicle)) {
      // The same answer for "not there" and "not yours": ids can't be probed.
      return json(res, 404, { error: 'not found' });
    }

    if (sub === 'cam') {
      // POST /api/characters/:id/cam: a new VDO.Ninja link, the old one stops working.
      if (method === 'POST') store.stage.renewCam(character.id);
      else store.stage.removeCam(character.id);
      return done(character);
    }

    if (sub === 'give') {
      // POST /api/characters/:id/give {to}: the owner hands the character to another player.
      if (method !== 'POST' || character.ownerId !== me.userId) {
        return json(res, 403, { error: 'owner only' });
      }
      const to = await recipient(character.guildId, body.to, me.userId);
      if (!to) return json(res, 400, { error: 'invalid', field: 'to' });
      const moved = campaign.transferCharacter(character.id, me.userId, to);
      if (moved === 'duplicate' || moved === 'limit') return json(res, 409, { error: moved });
      // The old owner knows the webcam push link: renew it so only the new player can send.
      if (moved && store.stage.camOf(character.id)) store.stage.renewCam(character.id);
      return moved ? send(res, 204, '') : json(res, 404, { error: 'not found' });
    }

    if (method === 'DELETE') {
      if (track || character.ownerId !== me.userId) return json(res, 403, { error: 'owner only' });
      campaign.deleteCharacter(character.id);
      return send(res, 204, '');
    }

    if (track) {
      // POST /api/characters/:id/track {track, delta}: one step of a tracker, clamped to the rules.
      if (!isTrack(body.track) || !isInt(body.delta, -10, 10)) {
        return json(res, 400, { error: 'invalid body' });
      }
      const value = character.values[body.track] + body.delta;
      const updated = campaign.setTrack(character.id, body.track, value, me.userId);
      return updated ? done(updated) : json(res, 404, { error: 'not found' });
    }

    // POST /api/characters/:id: name, clan, tier or Attributes.
    const fields = characterFields(body);
    if (fields.error) return json(res, 400, { error: 'invalid', field: fields.error });
    const updated = campaign.updateCharacter(
      character.id,
      {
        ...(fields.name ? { name: fields.name } : {}),
        ...(fields.clan ? { clan: fields.clan } : {}),
        values: fields.values,
      },
      me.userId,
    );
    if (updated === 'duplicate' || updated === 'limit' || updated === 'tier') {
      return json(res, 409, { error: updated });
    }
    return updated ? done(updated) : json(res, 404, { error: 'not found' });
  };
}
/** Starts the panel on its internal port. Errors are logged and answered with a 500. */
export function startPanel(deps: PanelDeps, port: number): Server {
  const handle = createPanelHandler(deps);
  const server = createServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error('Errore del pannello:', error);
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal error');
    });
  });
  // Slow clients can't hold connections open for long.
  server.headersTimeout = 10_000;
  server.requestTimeout = 15_000;
  server.listen(port, () => console.log(`Pannello in ascolto sulla porta ${port}`));
  return server;
}
