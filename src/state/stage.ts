import type Database from 'better-sqlite3';
import { createHash, randomBytes } from 'node:crypto';

// The OBS scene around the frames: each player's webcam (VDO.Ninja), the Storyteller's
// own settings (size, layout, background) and the last roll of each Chronicle.

/** Where the frames go on the /scena page. */
export const LAYOUTS = ['grid', 'stage', 'sides'] as const;
export type Layout = (typeof LAYOUTS)[number];

/** Scene sizes: Full HD and 2K. */
export const RESOLUTIONS = { '1080': [1920, 1080], '1440': [2560, 1440] } as const;
export type Resolution = keyof typeof RESOLUTIONS;

export const BACKGROUND_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type BackgroundType = (typeof BACKGROUND_TYPES)[number];
/** Background images up to 8 MB: a 2560×1440 JPEG or WebP is far smaller. */
export const MAX_BACKGROUND = 8 * 1024 * 1024;
/** Character portraits up to 2 MB: a 1000×1000 JPEG or WebP is far smaller. */
export const MAX_PORTRAIT = 2 * 1024 * 1024;

/** A part of an image, as fractions of its width (x, w) and height (y, h). */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * How a portrait is framed, without touching the image: `cam` is the 16:9 part that fills a
 * frame while its webcam is off, `face` the square part shown round on the plate and the panel.
 */
export interface PortraitCrop {
  cam: CropRect;
  face: CropRect;
}

const cropRect = (v: unknown): CropRect | undefined => {
  if (!v || typeof v !== 'object') return undefined;
  const { x, y, w, h } = v as Record<string, unknown>;
  const n = [x, y, w, h];
  if (!n.every((k) => typeof k === 'number' && Number.isFinite(k))) return undefined;
  const r = { x: x as number, y: y as number, w: w as number, h: h as number };
  // Inside the image, with a little room for rounding, and not vanishingly small.
  const ok =
    r.x >= -0.001 &&
    r.y >= -0.001 &&
    r.w >= 0.02 &&
    r.h >= 0.02 &&
    r.x + r.w <= 1.001 &&
    r.y + r.h <= 1.001;
  if (!ok) return undefined;
  const round = (k: number) => Math.round(Math.min(1, Math.max(0, k)) * 1e5) / 1e5;
  return { x: round(r.x), y: round(r.y), w: round(r.w), h: round(r.h) };
};

/** A framing sent by the panel, checked; undefined when it is not one. */
export function portraitCrop(v: unknown): PortraitCrop | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const cam = cropRect((v as Record<string, unknown>).cam);
  const face = cropRect((v as Record<string, unknown>).face);
  return cam && face ? { cam, face } : undefined;
}

/** A portrait's tag (changes with the image) and its framing, null until one is saved. */
export interface PortraitInfo {
  tag: string;
  crop: PortraitCrop | null;
}

export const isLayout = (v: unknown): v is Layout => LAYOUTS.includes(v as Layout);

/**
 * How the scene goes from one layout to the next: at once, with the frames sliding to their
 * new places, or fading out and back in.
 */
/**
 * How the scene changes layout: at once, sliding, dipping to the background (fade), a cross
 * fade from the old layout to the new one (cross), or dipping to black (black).
 */
export const TRANSITIONS = ['none', 'slide', 'fade', 'cross', 'black'] as const;
export type Transition = (typeof TRANSITIONS)[number];
export const isTransition = (v: unknown): v is Transition => TRANSITIONS.includes(v as Transition);
/** How long a transition lasts, in milliseconds. */
export const TRANSITION_MS = { min: 200, max: 3000 } as const;
/** A one-off duration asked by the Stream Deck holds for the next layout change in this time. */
export const TRANSITION_HOLD = 10_000;

/** The scene editor's grid: 32×18 cells, 60 px each at 1080p and 80 px at 1440p. */
export const GRID = { cols: 32, rows: 18 } as const;
/** Saved layouts per Storyteller, player frames per layout, and rolls kept per Chronicle. */
export const MAX_LAYOUTS = 10;
export const MAX_LAYOUT_PLAYERS = 12;
export const ROLL_HISTORY = 10;
/** Rolls kept in each user's own history, on the panel. */
export const USER_ROLL_HISTORY = 300;

/** Who made a roll, for their own history. */
export interface RollOwner {
  userId: string;
  guildId: string | null;
  characterId?: number | null;
  /** The roll's message on Discord, when there is one. */
  link?: string | null;
}

/** A roll in a user's history: as the overlay shows it, plus where it was made. */
export interface HistoryRoll extends ShownRoll {
  id: number;
  chronicle: string | null;
  characterId: number | null;
  link: string | null;
}

/** One component of a saved layout, in grid cells: the whole frame, bands included. */
export interface LayoutBox {
  x: number;
  y: number;
  w: number;
  h: number;
  hidden?: boolean;
}

/** Where everything goes: the players' frames in their Chronicle order, the Storyteller, the rolls. */
export interface LayoutItems {
  players: LayoutBox[];
  storyteller: LayoutBox;
  roll: LayoutBox;
  /** The "Now playing" block; layouts saved before it existed have none and use the fixed position. */
  music?: LayoutBox;
}

export interface SavedLayout {
  id: number;
  name: string;
  items: LayoutItems;
}

function parseBox(v: unknown): LayoutBox | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const b = v as Record<string, unknown>;
  const int = (n: unknown, min: number, max: number) =>
    Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
  if (!int(b.x, 0, GRID.cols - 1) || !int(b.y, 0, GRID.rows - 1)) return undefined;
  if (!int(b.w, 2, GRID.cols) || !int(b.h, 2, GRID.rows)) return undefined;
  const box = { x: b.x as number, y: b.y as number, w: b.w as number, h: b.h as number };
  if (box.x + box.w > GRID.cols || box.y + box.h > GRID.rows) return undefined;
  if (b.hidden !== undefined && typeof b.hidden !== 'boolean') return undefined;
  return b.hidden ? { ...box, hidden: true } : box;
}

/** A layout from the panel, checked cell by cell; undefined if anything is off the grid. */
export function parseLayoutItems(v: unknown): LayoutItems | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  if (!Array.isArray(o.players) || o.players.length > MAX_LAYOUT_PLAYERS) return undefined;
  const players = o.players.map(parseBox);
  const storyteller = parseBox(o.storyteller);
  const roll = parseBox(o.roll);
  if (!storyteller || !roll || players.some((p) => !p)) return undefined;
  const items: LayoutItems = { players: players as LayoutBox[], storyteller, roll };
  if (o.music !== undefined) {
    const music = parseBox(o.music);
    if (!music) return undefined;
    items.music = music;
  }
  return items;
}

/** Layout names: what the Stream Deck key sends, 1–32 visible characters. */
export function cleanLayoutName(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const name = [...v]
    .filter((ch) => ch.charCodeAt(0) >= 32 && ch !== '\u007f')
    .join('')
    .trim();
  return name.length >= 1 && name.length <= 32 ? name : undefined;
}
export const isResolution = (v: unknown): v is Resolution =>
  typeof v === 'string' && Object.hasOwn(RESOLUTIONS, v);

export interface StageSettings {
  resolution: Resolution;
  layout: Layout;
  /** The box with the last roll, at the bottom centre of the scene. */
  rollBox: boolean;
  /** The Storyteller's own VDO.Ninja stream id. */
  cam?: string;
  /** A short hash of the background image, which changes with it; none without one. */
  background?: string;
  /** The saved layout in use; none for the automatic one (`layout`). */
  activeLayout?: number;
  /** How the scene changes layout, and in how many milliseconds. */
  transition: Transition;
  transitionMs: number;
  /** The automatic layouts the Storyteller hid from their list in the panel. */
  hiddenPresets: Layout[];
}

/** One side of a roll as the overlay shows it: dice faces and successes. */
export interface ShownSide {
  who: string;
  normal: number[];
  hunger: number[];
  successes: number;
}

/** The last roll of a Chronicle, for the box at the bottom of the scene. */
export interface ShownRoll {
  at: number;
  /** What was rolled: the player's reason or the kind of roll. */
  label: string;
  sides: ShownSide[];
  difficulty?: number;
  /** The result in game terms: Critical Win, Bestial Failure, Vince Marco... */
  outcome: string;
  tone: 'win' | 'critical' | 'fail' | 'bestial' | 'neutral';
}

/**
 * A Document from Ex Libris on air in the roll box: a snapshot taken when the Storyteller
 * shows it, with its image downloaded once. It leaves when the next roll comes.
 */
export interface ShownDocument {
  at: number;
  name: string;
  subtitle: string | null;
  /** Who may see the Document in Ex Libris: room, master, private or selective. */
  visibility: string;
  tags: { name: string; main: boolean }[];
  /** Plain text, at most 1000 characters. */
  description: string;
  playedBy: string | null;
  /** Changes with the image; none when the Document has no (usable) image. */
  imageTag: string | null;
}

/** What the panel hands over: the card without the time and the image tag, which the stage adds. */
export type DocumentCardInput = Omit<ShownDocument, 'at' | 'imageTag'>;

/** VDO.Ninja stream ids: unguessable, letters and digits only (VDO.Ninja changes others). */
export function newCamId(): string {
  return 'elder' + randomBytes(10).toString('hex');
}

export const isCamId = (v: unknown): v is string =>
  typeof v === 'string' && /^elder[0-9a-f]{20}$/.test(v);

/** VDO.Ninja links: the player's own (sends the webcam, no microphone) and OBS's. */
export function camLinks(cam: string, label: string) {
  return {
    push: `https://vdo.ninja/?push=${cam}&webcam&audiodevice=0&label=${encodeURIComponent(label)}`,
    view: `https://vdo.ninja/?view=${cam}&cleanoutput&cover&noaudio&transparent`,
  };
}

const DEFAULTS: StageSettings = {
  resolution: '1080',
  layout: 'grid',
  rollBox: true,
  transition: 'slide',
  transitionMs: 900,
  hiddenPresets: [],
};

/** The screens that can cover the scene: before the session starts, and during a break. */
export const SCREEN_KINDS = ['starting', 'pause'] as const;
export type ScreenKind = (typeof SCREEN_KINDS)[number];
export const isScreenKind = (v: unknown): v is ScreenKind => SCREEN_KINDS.includes(v as ScreenKind);
/** A countdown of 0 to 180 minutes, in steps a person can type (half minutes at the finest). */
export const SCREEN_MINUTES = { min: 0, max: 180 } as const;
/** The screen's own words: 1–60 visible characters. */
export const SCREEN_TITLE_MAX = 60;

/** The fonts a screen can use: all from Google Fonts, which the overlay page may load. */
export const SCREEN_FONTS = [
  'fell',
  'cinzel',
  'cormorant',
  'playfair',
  'pirata',
  'barlow',
  'oswald',
] as const;
export type ScreenFont = (typeof SCREEN_FONTS)[number];
/** Where the words sit on the screen: a corner or edge, or anywhere (`free`, with x and y). */
export const SCREEN_PLACES = [
  'center',
  'bottom',
  'bottom-left',
  'bottom-right',
  'top-left',
  'top-right',
  'free',
] as const;
export type ScreenPlace = (typeof SCREEN_PLACES)[number];
export const SCREEN_ALIGNS = ['left', 'center', 'right'] as const;
export type ScreenAlign = (typeof SCREEN_ALIGNS)[number];
export const SCREEN_FITS = ['cover', 'contain'] as const;
export type ScreenFit = (typeof SCREEN_FITS)[number];

/** How the Starting and Pause screens look; the same for both. */
export interface ScreenStyle {
  /** The words' font, and the countdown's. */
  font: ScreenFont;
  countFont: ScreenFont;
  /** Title and countdown. */
  text: string;
  /** The Chronicle's name, the line and the words at zero. */
  accent: string;
  place: ScreenPlace;
  /** With place `free`: the point the words hang from, in % of the screen, and their alignment. */
  x: number;
  y: number;
  align: ScreenAlign;
  /** Size of all the words, in % of the usual one; then each line's own, on top of it. */
  size: number;
  chronicleSize: number;
  titleSize: number;
  countSize: number;
  subSize: number;
  /** Space between the lines (% of the usual), extra space above the countdown (% of the
   * usual space, may be negative) and extra room between letters (hundredths of an em). */
  gap: number;
  countSpace: number;
  tracking: number;
  /** A dark outline around the letters (0 = none, 20 = thick) and their shadow (0–100). */
  outline: number;
  shadow: number;
  /** How much the background image is darkened, in %, and whether it fills or fits the screen. */
  dim: number;
  fit: ScreenFit;
  /** Whether the Chronicle's name shows above the title. */
  chronicle: boolean;
  /** The words and minutes last used for each screen, offered again the next time. */
  startingTitle: string;
  pauseTitle: string;
  startingMinutes: number;
  pauseMinutes: number;
}
export const SCREEN_STYLE_DEFAULT: ScreenStyle = {
  font: 'fell',
  countFont: 'barlow',
  text: '#ece6dc',
  accent: '#c9a45c',
  place: 'center',
  x: 50,
  y: 50,
  align: 'center',
  size: 100,
  chronicleSize: 100,
  titleSize: 100,
  countSize: 100,
  subSize: 100,
  gap: 100,
  countSpace: 0,
  tracking: 0,
  outline: 0,
  shadow: 80,
  dim: 55,
  fit: 'cover',
  chronicle: true,
  startingTitle: '',
  pauseTitle: '',
  startingMinutes: 10,
  pauseMinutes: 5,
};
/** The bounds of each number in a screen style. */
const SCREEN_NUMBERS = {
  x: [0, 100],
  y: [0, 100],
  size: [50, 300],
  chronicleSize: [25, 400],
  titleSize: [25, 400],
  countSize: [25, 400],
  subSize: [25, 400],
  gap: [0, 400],
  countSpace: [-200, 400],
  tracking: [-10, 60],
  outline: [0, 20],
  shadow: [0, 100],
  dim: [0, 95],
  startingMinutes: [0, 180],
  pauseMinutes: [0, 180],
} as const satisfies Partial<Record<keyof ScreenStyle, readonly [number, number]>>;
const SCREEN_CHOICES = {
  font: SCREEN_FONTS,
  countFont: SCREEN_FONTS,
  place: SCREEN_PLACES,
  align: SCREEN_ALIGNS,
  fit: SCREEN_FITS,
} as const;
const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/**
 * A screen style from untrusted input, on top of `base`; undefined when a field is wrong.
 * Missing fields keep the base's.
 */
export function parseScreenStyle(
  v: Record<string, unknown>,
  base: ScreenStyle = SCREEN_STYLE_DEFAULT,
): ScreenStyle | undefined {
  const next: Record<string, unknown> = { ...SCREEN_STYLE_DEFAULT, ...base };
  for (const [key, list] of Object.entries(SCREEN_CHOICES)) {
    if (v[key] === undefined) continue;
    if (!(list as readonly unknown[]).includes(v[key])) return undefined;
    next[key] = v[key];
  }
  for (const [key, [min, max]] of Object.entries(SCREEN_NUMBERS)) {
    if (v[key] === undefined) continue;
    if (!isIntIn(v[key], min, max)) return undefined;
    next[key] = v[key];
  }
  for (const key of ['text', 'accent'] as const) {
    if (v[key] === undefined) continue;
    if (!isColor(v[key])) return undefined;
    next[key] = (v[key] as string).toLowerCase();
  }
  if (v.chronicle !== undefined) {
    if (typeof v.chronicle !== 'boolean') return undefined;
    next.chronicle = v.chronicle;
  }
  for (const key of ['startingTitle', 'pauseTitle'] as const) {
    if (v[key] === undefined) continue;
    const text = v[key];
    if (typeof text !== 'string' || [...text].length > SCREEN_TITLE_MAX) return undefined;
    next[key] = [...text]
      .filter((ch) => ch.charCodeAt(0) >= 32 && ch !== '\u007f')
      .join('')
      .trim();
  }
  return next as unknown as ScreenStyle;
}

export interface StageScreen {
  kind: ScreenKind;
  /** When the countdown ends, in ms since 1970; null without a countdown. */
  until: number | null;
  /** Words in place of the screen's own; null for those. */
  title: string | null;
}

export const isTransitionMs = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= TRANSITION_MS.min && (v as number) <= TRANSITION_MS.max;

export class Stage {
  /** One-off transition durations from the Stream Deck, by Storyteller; kept in memory only. */
  private readonly held = new Map<
    string,
    { ms: number; kind: Transition | undefined; until: number }
  >();

  constructor(
    private readonly db: Database.Database,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS character_cams (
        character_id INTEGER PRIMARY KEY REFERENCES characters (id) ON DELETE CASCADE,
        cam TEXT NOT NULL UNIQUE);
      CREATE TABLE IF NOT EXISTS stage_settings (
        user_id TEXT PRIMARY KEY,
        resolution TEXT NOT NULL, layout TEXT NOT NULL, roll_box INTEGER NOT NULL,
        cam TEXT, background BLOB, background_type TEXT, background_tag TEXT);
      CREATE TABLE IF NOT EXISTS screen_looks (
        user_id TEXT PRIMARY KEY, style TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS screen_images (
        user_id TEXT NOT NULL, kind TEXT NOT NULL,
        image BLOB NOT NULL, type TEXT NOT NULL, tag TEXT NOT NULL,
        PRIMARY KEY (user_id, kind));
      CREATE TABLE IF NOT EXISTS character_portraits (
        character_id INTEGER PRIMARY KEY REFERENCES characters (id) ON DELETE CASCADE,
        image BLOB NOT NULL, type TEXT NOT NULL, tag TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS chronicle_rolls (
        chronicle_id INTEGER PRIMARY KEY REFERENCES chronicles (id) ON DELETE CASCADE,
        roll TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS roll_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chronicle_id INTEGER NOT NULL REFERENCES chronicles (id) ON DELETE CASCADE,
        roll TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS roll_history_chronicle ON roll_history (chronicle_id, id);
      CREATE TABLE IF NOT EXISTS user_rolls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        guild_id TEXT,
        chronicle_id INTEGER REFERENCES chronicles (id) ON DELETE SET NULL,
        character_id INTEGER REFERENCES characters (id) ON DELETE SET NULL,
        roll TEXT NOT NULL, link TEXT, at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS user_rolls_user ON user_rolls (user_id, id);
      CREATE TABLE IF NOT EXISTS stage_document (
        chronicle_id INTEGER PRIMARY KEY REFERENCES chronicles (id) ON DELETE CASCADE,
        shown_at INTEGER NOT NULL, card TEXT NOT NULL,
        image BLOB, image_type TEXT, image_tag TEXT);
      CREATE TABLE IF NOT EXISTS stage_layouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL, name TEXT NOT NULL, items TEXT NOT NULL,
        UNIQUE (user_id, name));
    `);
    // Added with the saved layouts: older databases get the column here.
    const columns = db.prepare('PRAGMA table_info(stage_settings)').all() as { name: string }[];
    if (!columns.some((c) => c.name === 'active_layout')) {
      db.exec('ALTER TABLE stage_settings ADD COLUMN active_layout INTEGER');
    }
    // Added with the framing of the portraits.
    const portraitColumns = db.prepare('PRAGMA table_info(character_portraits)').all() as {
      name: string;
    }[];
    if (!portraitColumns.some((c) => c.name === 'crop')) {
      db.exec('ALTER TABLE character_portraits ADD COLUMN crop TEXT');
    }
    // Added with the ordering of saved layouts: the old ones keep the order they were made in.
    const layoutColumns = db.prepare('PRAGMA table_info(stage_layouts)').all() as {
      name: string;
    }[];
    if (!layoutColumns.some((c) => c.name === 'position')) {
      db.exec(`ALTER TABLE stage_layouts ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
        UPDATE stage_layouts SET position = id;`);
    }
    // Added with the transitions between layouts.
    if (!columns.some((c) => c.name === 'transition')) {
      db.exec(`ALTER TABLE stage_settings ADD COLUMN transition TEXT NOT NULL DEFAULT 'slide';
        ALTER TABLE stage_settings ADD COLUMN transition_ms INTEGER NOT NULL DEFAULT 900;`);
    }
    // Added with the Starting and Pause screens.
    if (!columns.some((c) => c.name === 'screen')) {
      db.exec(`ALTER TABLE stage_settings ADD COLUMN screen TEXT;
        ALTER TABLE stage_settings ADD COLUMN screen_until INTEGER;
        ALTER TABLE stage_settings ADD COLUMN screen_title TEXT;`);
    }
    // Added with hiding automatic layouts: a comma-separated list of their ids.
    if (!columns.some((c) => c.name === 'hidden_presets')) {
      db.exec("ALTER TABLE stage_settings ADD COLUMN hidden_presets TEXT NOT NULL DEFAULT ''");
    }
  }

  // Webcams of the characters.

  camOf(characterId: number): string | undefined {
    const row = this.db
      .prepare('SELECT cam FROM character_cams WHERE character_id = ?')
      .get(characterId) as { cam: string } | undefined;
    return row?.cam;
  }

  /** A new webcam link for a character: the old one stops showing in OBS. */
  renewCam(characterId: number): string {
    const cam = newCamId();
    this.db
      .prepare(
        `INSERT INTO character_cams (character_id, cam) VALUES (?, ?)
         ON CONFLICT (character_id) DO UPDATE SET cam = excluded.cam`,
      )
      .run(characterId, cam);
    return cam;
  }

  removeCam(characterId: number): void {
    this.db.prepare('DELETE FROM character_cams WHERE character_id = ?').run(characterId);
  }

  // Portraits of the characters, shown on the overlay.

  /** A new image: its framing starts again from the automatic one. */
  setPortrait(characterId: number, image: Buffer, type: BackgroundType): void {
    this.db
      .prepare(
        `INSERT INTO character_portraits (character_id, image, type, tag) VALUES (?, ?, ?, ?)
         ON CONFLICT (character_id) DO UPDATE SET
           image = excluded.image, type = excluded.type, tag = excluded.tag, crop = NULL`,
      )
      .run(characterId, image, type, imageTag(image));
  }

  /** A short hash of the portrait, which changes with it; undefined without one. */
  portraitTag(characterId: number): string | undefined {
    const row = this.db
      .prepare('SELECT tag FROM character_portraits WHERE character_id = ?')
      .get(characterId) as { tag: string } | undefined;
    return row?.tag;
  }

  /** The tag and framing of a character's portrait; undefined without one. */
  portraitInfo(characterId: number): PortraitInfo | undefined {
    const row = this.db
      .prepare('SELECT tag, crop FROM character_portraits WHERE character_id = ?')
      .get(characterId) as { tag: string; crop: string | null } | undefined;
    if (!row) return undefined;
    let crop: PortraitCrop | null;
    try {
      crop = row.crop ? (portraitCrop(JSON.parse(row.crop)) ?? null) : null;
    } catch {
      crop = null;
    }
    return { tag: row.tag, crop };
  }

  /** Saves how the portrait is framed (null: back to automatic); false without a portrait. */
  setPortraitCrop(characterId: number, crop: PortraitCrop | null): boolean {
    const done = this.db
      .prepare('UPDATE character_portraits SET crop = ? WHERE character_id = ?')
      .run(crop ? JSON.stringify(crop) : null, characterId);
    return done.changes > 0;
  }

  portrait(characterId: number): { image: Buffer; type: string } | undefined {
    return this.db
      .prepare('SELECT image, type FROM character_portraits WHERE character_id = ?')
      .get(characterId) as { image: Buffer; type: string } | undefined;
  }

  removePortrait(characterId: number): void {
    this.db.prepare('DELETE FROM character_portraits WHERE character_id = ?').run(characterId);
  }

  // The Storyteller's scene.

  settings(userId: string): StageSettings {
    const row = this.db
      .prepare(
        `SELECT resolution, layout, roll_box, cam, background_tag, active_layout, transition,
           transition_ms, hidden_presets
         FROM stage_settings WHERE user_id = ?`,
      )
      .get(userId) as
      | {
          resolution: string;
          layout: string;
          roll_box: number;
          cam: string | null;
          background_tag: string | null;
          active_layout: number | null;
          transition: string;
          transition_ms: number;
          hidden_presets: string;
        }
      | undefined;
    if (!row) return { ...DEFAULTS };
    return {
      resolution: isResolution(row.resolution) ? row.resolution : DEFAULTS.resolution,
      layout: isLayout(row.layout) ? row.layout : DEFAULTS.layout,
      rollBox: row.roll_box === 1,
      transition: isTransition(row.transition) ? row.transition : DEFAULTS.transition,
      transitionMs: isTransitionMs(row.transition_ms) ? row.transition_ms : DEFAULTS.transitionMs,
      hiddenPresets: LAYOUTS.filter((l) => row.hidden_presets.split(',').includes(l)),
      ...(row.cam ? { cam: row.cam } : {}),
      ...(row.background_tag ? { background: row.background_tag } : {}),
      ...(row.active_layout !== null ? { activeLayout: row.active_layout } : {}),
    };
  }

  private ensure(userId: string) {
    this.db
      .prepare(
        `INSERT INTO stage_settings (user_id, resolution, layout, roll_box) VALUES (?, ?, ?, ?)
         ON CONFLICT (user_id) DO NOTHING`,
      )
      .run(userId, DEFAULTS.resolution, DEFAULTS.layout, DEFAULTS.rollBox ? 1 : 0);
  }

  update(
    userId: string,
    patch: Partial<
      Pick<
        StageSettings,
        'resolution' | 'layout' | 'rollBox' | 'transition' | 'transitionMs' | 'hiddenPresets'
      >
    >,
  ): StageSettings {
    this.ensure(userId);
    const next = { ...this.settings(userId), ...patch };
    this.db
      .prepare(
        `UPDATE stage_settings SET resolution = ?, layout = ?, roll_box = ?, transition = ?,
           transition_ms = ?, hidden_presets = ?
         WHERE user_id = ?`,
      )
      .run(
        next.resolution,
        next.layout,
        next.rollBox ? 1 : 0,
        next.transition,
        next.transitionMs,
        LAYOUTS.filter((l) => next.hiddenPresets.includes(l)).join(','),
        userId,
      );
    return this.settings(userId);
  }

  /**
   * A duration and/or kind for the next layout change only, from a Stream Deck key (0 = at
   * once); it holds for TRANSITION_HOLD, long enough for the scene to see the change.
   */
  holdTransition(userId: string, ms: number | undefined, kind?: Transition): void {
    const now = this.settings(userId);
    this.held.set(userId, {
      ms: ms ?? now.transitionMs,
      kind,
      until: this.now() + TRANSITION_HOLD,
    });
  }

  /** How the scene changes layout now: the settings, or a duration a Stream Deck key asked. */
  transitionOf(userId: string): { transition: Transition; ms: number } {
    const { transition, transitionMs } = this.settings(userId);
    const held = this.held.get(userId);
    if (held && held.until > this.now()) {
      return held.ms === 0
        ? { transition: 'none', ms: 0 }
        : { transition: held.kind ?? transition, ms: held.ms };
    }
    this.held.delete(userId);
    return { transition, ms: transitionMs };
  }

  /** The Starting or Pause screen over the scene, if one is up. */
  screen(userId: string): StageScreen | undefined {
    const row = this.db
      .prepare('SELECT screen, screen_until, screen_title FROM stage_settings WHERE user_id = ?')
      .get(userId) as
      | { screen: string | null; screen_until: number | null; screen_title: string | null }
      | undefined;
    if (!row || !isScreenKind(row.screen)) return undefined;
    return {
      kind: row.screen,
      until: row.screen_until,
      title: row.screen_title,
    };
  }

  /**
   * Puts a screen over the scene. `minutes` starts a countdown (none: no countdown); `title`
   * replaces the screen's own words.
   */
  showScreen(
    userId: string,
    kind: ScreenKind,
    minutes: number | null,
    title: string | null,
  ): StageScreen {
    this.ensure(userId);
    const until = minutes === null ? null : this.now() + Math.round(minutes * 60_000);
    // Offered again the next time this screen goes up.
    const style = this.screenStyle(userId);
    this.setScreenStyle(userId, {
      ...style,
      [`${kind}Title`]: title ?? '',
      ...(minutes === null ? { [`${kind}Minutes`]: 0 } : {}),
      ...(minutes !== null && Number.isInteger(minutes) ? { [`${kind}Minutes`]: minutes } : {}),
    });
    this.db
      .prepare(
        'UPDATE stage_settings SET screen = ?, screen_until = ?, screen_title = ? WHERE user_id = ?',
      )
      .run(kind, until, title, userId);
    return { kind, until, title };
  }

  /** Adds minutes to the countdown on the screen (from now, if it has ended or has none). */
  extendScreen(userId: string, minutes: number): StageScreen | undefined {
    const now = this.screen(userId);
    if (!now) return undefined;
    const from = Math.max(now.until ?? 0, this.now());
    const until = Math.max(this.now(), from + Math.round(minutes * 60_000));
    this.db
      .prepare('UPDATE stage_settings SET screen_until = ? WHERE user_id = ?')
      .run(until, userId);
    return { ...now, until };
  }

  /** How the screens look: the saved style, with defaults for what it lacks. */
  screenStyle(userId: string): ScreenStyle {
    const row = this.db.prepare('SELECT style FROM screen_looks WHERE user_id = ?').get(userId) as
      { style: string } | undefined;
    if (!row) return { ...SCREEN_STYLE_DEFAULT };
    try {
      const saved: unknown = JSON.parse(row.style);
      if (saved && typeof saved === 'object') {
        return parseScreenStyle(saved as Record<string, unknown>) ?? { ...SCREEN_STYLE_DEFAULT };
      }
    } catch {
      // A broken row: the defaults.
    }
    return { ...SCREEN_STYLE_DEFAULT };
  }

  setScreenStyle(userId: string, style: ScreenStyle): void {
    this.db
      .prepare(
        `INSERT INTO screen_looks (user_id, style) VALUES (?, ?)
         ON CONFLICT (user_id) DO UPDATE SET style = excluded.style`,
      )
      .run(userId, JSON.stringify(style));
  }

  /** The background image of one screen; the scene's own shows when it has none. */
  setScreenImage(userId: string, kind: ScreenKind, image: Buffer, type: BackgroundType): void {
    this.db
      .prepare(
        `INSERT INTO screen_images (user_id, kind, image, type, tag) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (user_id, kind) DO UPDATE SET image = excluded.image,
           type = excluded.type, tag = excluded.tag`,
      )
      .run(userId, kind, image, type, imageTag(image));
  }

  screenImage(userId: string, kind: ScreenKind): { image: Buffer; type: string } | undefined {
    return this.db
      .prepare('SELECT image, type FROM screen_images WHERE user_id = ? AND kind = ?')
      .get(userId, kind) as { image: Buffer; type: string } | undefined;
  }

  /** The tags of the screens' images, which change with them. */
  screenImageTags(userId: string): Partial<Record<ScreenKind, string>> {
    const rows = this.db
      .prepare('SELECT kind, tag FROM screen_images WHERE user_id = ?')
      .all(userId) as { kind: string; tag: string }[];
    const tags: Partial<Record<ScreenKind, string>> = {};
    for (const r of rows) if (isScreenKind(r.kind)) tags[r.kind] = r.tag;
    return tags;
  }

  removeScreenImage(userId: string, kind: ScreenKind): void {
    this.db.prepare('DELETE FROM screen_images WHERE user_id = ? AND kind = ?').run(userId, kind);
  }

  /** Back to the scene. */
  hideScreen(userId: string): void {
    this.db
      .prepare(
        'UPDATE stage_settings SET screen = NULL, screen_until = NULL, screen_title = NULL WHERE user_id = ?',
      )
      .run(userId);
  }

  /** The Storyteller's own webcam link, new each time. */
  renewStorytellerCam(userId: string): string {
    this.ensure(userId);
    const cam = newCamId();
    this.db.prepare('UPDATE stage_settings SET cam = ? WHERE user_id = ?').run(cam, userId);
    return cam;
  }

  removeStorytellerCam(userId: string): void {
    this.db.prepare('UPDATE stage_settings SET cam = NULL WHERE user_id = ?').run(userId);
  }

  setBackground(userId: string, image: Buffer, type: BackgroundType): void {
    this.ensure(userId);
    const tag = imageTag(image);
    this.db
      .prepare(
        `UPDATE stage_settings SET background = ?, background_type = ?, background_tag = ?
         WHERE user_id = ?`,
      )
      .run(image, type, tag, userId);
  }

  background(userId: string): { image: Buffer; type: string } | undefined {
    const row = this.db
      .prepare('SELECT background, background_type FROM stage_settings WHERE user_id = ?')
      .get(userId) as { background: Buffer | null; background_type: string | null } | undefined;
    return row?.background && row.background_type
      ? { image: row.background, type: row.background_type }
      : undefined;
  }

  removeBackground(userId: string): void {
    this.db
      .prepare(
        `UPDATE stage_settings SET background = NULL, background_type = NULL,
           background_tag = NULL WHERE user_id = ?`,
      )
      .run(userId);
  }

  // The Storyteller's saved layouts.

  layouts(userId: string): SavedLayout[] {
    const rows = this.db
      .prepare('SELECT id, name, items FROM stage_layouts WHERE user_id = ? ORDER BY position, id')
      .all(userId) as { id: number; name: string; items: string }[];
    return rows.flatMap((r) => {
      const items = parseLayoutItems(JSON.parse(r.items));
      return items ? [{ id: r.id, name: r.name, items }] : [];
    });
  }

  /** Saves a new layout (no `id`) or replaces one; the name must be the user's only one. */
  saveLayout(
    userId: string,
    layout: { id?: number; name: string; items: LayoutItems },
  ): SavedLayout | 'limit' | 'duplicate' | 'missing' {
    const mine = this.layouts(userId);
    const clash = mine.find(
      (l) => l.name.toLowerCase() === layout.name.toLowerCase() && l.id !== layout.id,
    );
    if (clash) return 'duplicate';
    const items = JSON.stringify(layout.items);
    if (layout.id !== undefined) {
      const info = this.db
        .prepare('UPDATE stage_layouts SET name = ?, items = ? WHERE id = ? AND user_id = ?')
        .run(layout.name, items, layout.id, userId);
      if (!info.changes) return 'missing';
      return { id: layout.id, name: layout.name, items: layout.items };
    }
    if (mine.length >= MAX_LAYOUTS) return 'limit';
    // A new layout goes last.
    const info = this.db
      .prepare(
        `INSERT INTO stage_layouts (user_id, name, items, position)
         VALUES (?, ?, ?, (SELECT COALESCE(MAX(position), 0) + 1 FROM stage_layouts
                           WHERE user_id = ?))`,
      )
      .run(userId, layout.name, items, userId);
    return { id: Number(info.lastInsertRowid), name: layout.name, items: layout.items };
  }

  /**
   * Moves a saved layout earlier (delta < 0) or later in the list: the order of the panel's
   * cards and of the Stream Deck's ?step=. False when the user has no layout with that id.
   */
  moveLayout(userId: string, id: number, delta: number): boolean {
    const ids = this.layouts(userId).map((l) => l.id);
    const from = ids.indexOf(id);
    if (from === -1) return false;
    const to = Math.max(0, Math.min(ids.length - 1, from + delta));
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    const set = this.db.prepare(
      'UPDATE stage_layouts SET position = ? WHERE id = ? AND user_id = ?',
    );
    this.db.transaction(() => ids.forEach((lid, i) => set.run(i + 1, lid, userId)))();
    return true;
  }

  deleteLayout(userId: string, id: number): boolean {
    const info = this.db
      .prepare('DELETE FROM stage_layouts WHERE id = ? AND user_id = ?')
      .run(id, userId);
    if (info.changes) {
      this.db
        .prepare(
          'UPDATE stage_settings SET active_layout = NULL WHERE user_id = ? AND active_layout = ?',
        )
        .run(userId, id);
    }
    return info.changes > 0;
  }

  /** Puts a saved layout on the scene, or the automatic one with `undefined`. */
  useLayout(userId: string, id: number | undefined): boolean {
    if (id !== undefined && !this.layouts(userId).some((l) => l.id === id)) return false;
    this.ensure(userId);
    this.db
      .prepare('UPDATE stage_settings SET active_layout = ? WHERE user_id = ?')
      .run(id ?? null, userId);
    return true;
  }

  /** The saved layout on the scene, if any. */
  activeLayout(userId: string): SavedLayout | undefined {
    const id = this.settings(userId).activeLayout;
    return id === undefined ? undefined : this.layouts(userId).find((l) => l.id === id);
  }

  // The last roll of each Chronicle, and each user's own history.

  /**
   * Keeps a roll: on the overlay of its Chronicle (when it has one) and in the history of who
   * made it (when known).
   */
  recordRoll(chronicleId: number | null, roll: Omit<ShownRoll, 'at'>, owner?: RollOwner): void {
    const id = this.db.transaction(() => {
      const at = this.now();
      if (chronicleId !== null) this.recordRollNow(chronicleId, roll, at);
      return owner ? this.recordUserRoll(chronicleId, roll, owner, at) : undefined;
    })();
    if (owner && id !== undefined && this.rollListeners.size) {
      const saved = this.userRoll(owner.userId, id);
      if (saved) {
        for (const listener of this.rollListeners) {
          try {
            listener(owner.userId, saved);
          } catch (error) {
            console.error('Cronologia non avvisata:', (error as Error).message);
          }
        }
      }
    }
  }

  private readonly rollListeners = new Set<(userId: string, roll: HistoryRoll) => void>();

  /** Called with every roll that enters a user's history; returns the way to stop. */
  onUserRoll(listener: (userId: string, roll: HistoryRoll) => void): () => void {
    this.rollListeners.add(listener);
    return () => this.rollListeners.delete(listener);
  }

  private userRoll(userId: string, id: number): HistoryRoll | undefined {
    return this.userRolls(userId, { before: id + 1, limit: 1 }).rolls.find((r) => r.id === id);
  }

  private recordUserRoll(
    chronicleId: number | null,
    roll: Omit<ShownRoll, 'at'>,
    owner: RollOwner,
    at: number,
  ): number {
    const { lastInsertRowid } = this.db
      .prepare(
        `INSERT INTO user_rolls (user_id, guild_id, chronicle_id, character_id, roll, link, at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        owner.userId,
        owner.guildId,
        chronicleId,
        owner.characterId ?? null,
        JSON.stringify(roll),
        owner.link ?? null,
        at,
      );
    this.db
      .prepare(
        `DELETE FROM user_rolls WHERE user_id = ? AND id <= (
           SELECT id FROM user_rolls WHERE user_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?)`,
      )
      .run(owner.userId, owner.userId, USER_ROLL_HISTORY);
    return Number(lastInsertRowid);
  }

  /** A user's own rolls, newest first; `before` (an id) for the next page. */
  userRolls(
    userId: string,
    {
      before,
      limit = 30,
      characterId,
    }: { before?: number; limit?: number; characterId?: number } = {},
  ) {
    const rows = this.db
      .prepare(
        `SELECT r.id, r.chronicle_id, r.character_id, r.roll, r.link, r.at, ch.name AS chronicle
         FROM user_rolls r LEFT JOIN chronicles ch ON ch.id = r.chronicle_id
         WHERE r.user_id = ? AND r.id < ? AND (? IS NULL OR r.character_id = ?)
         ORDER BY r.id DESC LIMIT ?`,
      )
      .all(
        userId,
        before ?? Number.MAX_SAFE_INTEGER,
        characterId ?? null,
        characterId ?? null,
        limit + 1,
      ) as {
      id: number;
      character_id: number | null;
      roll: string;
      link: string | null;
      at: number;
      chronicle: string | null;
    }[];
    const rolls: HistoryRoll[] = rows.slice(0, limit).map((r) => ({
      ...(JSON.parse(r.roll) as Omit<ShownRoll, 'at'>),
      at: r.at,
      id: r.id,
      chronicle: r.chronicle,
      characterId: r.character_id,
      link: r.link,
    }));
    return { rolls, more: rows.length > limit };
  }

  private recordRollNow(chronicleId: number, roll: Omit<ShownRoll, 'at'>, at: number): void {
    // A new roll takes the roll box back from the Document on air.
    this.hideDocument(chronicleId);
    this.db
      .prepare(
        `INSERT INTO chronicle_rolls (chronicle_id, roll, at) VALUES (?, ?, ?)
         ON CONFLICT (chronicle_id) DO UPDATE SET roll = excluded.roll, at = excluded.at`,
      )
      .run(chronicleId, JSON.stringify({ ...roll, at }), at);
    // The history for tall roll boxes: the last few rolls, oldest dropped.
    this.db
      .prepare('INSERT INTO roll_history (chronicle_id, roll) VALUES (?, ?)')
      .run(chronicleId, JSON.stringify({ ...roll, at }));
    this.db
      .prepare(
        `DELETE FROM roll_history WHERE chronicle_id = ? AND id NOT IN (
           SELECT id FROM roll_history WHERE chronicle_id = ? ORDER BY id DESC LIMIT ?)`,
      )
      .run(chronicleId, chronicleId, ROLL_HISTORY);
  }

  /** The last rolls of a Chronicle, newest first. */
  recentRolls(chronicleId: number): ShownRoll[] {
    const rows = this.db
      .prepare('SELECT roll FROM roll_history WHERE chronicle_id = ? ORDER BY id DESC LIMIT ?')
      .all(chronicleId, ROLL_HISTORY) as { roll: string }[];
    return rows.map((r) => JSON.parse(r.roll) as ShownRoll);
  }

  // The Document from Ex Libris on air, one per Chronicle.

  /** Puts a Document on air, in place of the one before. */
  showDocument(
    chronicleId: number,
    card: DocumentCardInput,
    image?: { image: Buffer; type: BackgroundType },
  ): void {
    const shown = {
      name: card.name,
      subtitle: card.subtitle,
      visibility: card.visibility,
      tags: card.tags,
      description: card.description,
      playedBy: card.playedBy,
    };
    this.db
      .prepare(
        `INSERT INTO stage_document (chronicle_id, shown_at, card, image, image_type, image_tag)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (chronicle_id) DO UPDATE SET shown_at = excluded.shown_at, card = excluded.card,
           image = excluded.image, image_type = excluded.image_type, image_tag = excluded.image_tag`,
      )
      .run(
        chronicleId,
        this.now(),
        JSON.stringify(shown),
        image?.image ?? null,
        image?.type ?? null,
        image ? imageTag(image.image) : null,
      );
  }

  /** Takes the Document off air; true if there was one. */
  hideDocument(chronicleId: number): boolean {
    return (
      this.db.prepare('DELETE FROM stage_document WHERE chronicle_id = ?').run(chronicleId)
        .changes > 0
    );
  }

  document(chronicleId: number): ShownDocument | undefined {
    const row = this.db
      .prepare('SELECT shown_at, card, image_tag FROM stage_document WHERE chronicle_id = ?')
      .get(chronicleId) as { shown_at: number; card: string; image_tag: string | null } | undefined;
    if (!row) return undefined;
    const card = JSON.parse(row.card) as Omit<ShownDocument, 'at' | 'imageTag'>;
    return { ...card, at: row.shown_at, imageTag: row.image_tag };
  }

  documentImage(chronicleId: number): { image: Buffer; type: string } | undefined {
    const row = this.db
      .prepare('SELECT image, image_type FROM stage_document WHERE chronicle_id = ?')
      .get(chronicleId) as { image: Buffer | null; image_type: string | null } | undefined;
    return row?.image && row.image_type ? { image: row.image, type: row.image_type } : undefined;
  }

  lastRoll(chronicleId: number): ShownRoll | undefined {
    const row = this.db
      .prepare('SELECT roll FROM chronicle_rolls WHERE chronicle_id = ?')
      .get(chronicleId) as { roll: string } | undefined;
    return row ? (JSON.parse(row.roll) as ShownRoll) : undefined;
  }
}

/** A short hash of an image for cache-busting URLs: it changes when the image does. */
export function imageTag(image: Buffer): string {
  return createHash('sha256').update(image).digest('base64url').slice(0, 12);
}

/** The image type from its first bytes; the browser's own Content-Type is not trusted. */
export function imageType(data: Buffer): BackgroundType | undefined {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg';
  if (
    data.subarray(0, 4).toString('latin1') === 'RIFF' &&
    data.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return undefined;
}
