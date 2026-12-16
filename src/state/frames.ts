import type Database from 'better-sqlite3';

// How the frames around the webcams look in the OBS scene: 18 ready themes, the Storyteller's
// own (copies they changed and saved), the one on the table and a theme or colour per character.

/**
 * The ready themes, in the panel's order (#126): today's six, four clan style families, three
 * sects and five moods. A clan or sect theme is only a look: any Chronicle and any character may
 * use it (#126 AC3). The Stream Deck's «next theme» goes through them in this order (FR-O8).
 */
export const FRAME_THEMES = [
  'passe',
  'elysium',
  'reliq',
  'filo',
  'neon',
  'vitae',
  'gotico',
  'corte',
  'bestiale',
  'occulto',
  'camarilla',
  'anarch',
  'sabbat',
  'barocco',
  'industriale',
  'pergamena',
  'vetrata',
  'noir',
] as const;
export type FrameTheme = (typeof FRAME_THEMES)[number];
export const isFrameTheme = (v: unknown): v is FrameTheme => FRAME_THEMES.includes(v as FrameTheme);

/** Corners of the frame: round, cut (chamfer), round inwards (notch) or sharp. */
export const FRAME_CORNERS = ['round', 'chamfer', 'notch', 'square'] as const;
/** The band around the webcam: dark, see-through or none (only the line). */
export const FRAME_BANDS = ['solid', 'glass', 'none'] as const;
/** Where the name goes: on the left of the top band, in its middle, or as a tag on the line. */
export const FRAME_NAMES = ['left', 'center', 'tag'] as const;
/** The clan (or sect) symbol: on the name plate, in a medallion, a shield, a drop, or none. */
export const FRAME_SYMBOLS = ['plate', 'medal', 'shield', 'drop', 'none'] as const;
export const FRAME_SYMBOL_COLORS = ['clan', 'accent', 'gold', 'white'] as const;
/** The character's portrait in the corner: round, octagon, rounded square, or none. */
export const FRAME_PORTRAITS = ['round', 'octagon', 'rounded', 'none'] as const;
/** Where the accent colour comes from: clan, sect, chosen here, or each character's own. */
export const FRAME_COLOR_FROM = ['clan', 'sect', 'custom', 'character'] as const;
/** How the accent is painted along the line. */
export const FRAME_ACCENTS = ['solid', 'gradient'] as const;
/**
 * The accent's continuous movement: none, the colours turning around the webcam, a bright
 * comet running along it, a slow glow coming and going, or sparks lighting up along it.
 */
export const FRAME_MOTIONS = ['none', 'rotate', 'comet', 'breathe', 'sparkle'] as const;
/**
 * The name's font, one of the seven the OBS scene already loads (#126 AC4, AC15): IM Fell English
 * SC (today's), Cinzel, Cormorant SC, Playfair Display SC, Pirata One, Barlow Condensed, Oswald.
 */
export const FRAME_NAME_FONTS = [
  'fell',
  'cinzel',
  'cormorant',
  'playfair',
  'pirata',
  'barlow',
  'oswald',
] as const;
/**
 * What follows the name on the plate: nothing, the clan (the sect on the Storyteller's frame), or
 * the player's Discord name on that server. The scene is public (P-09): a player's name reaches
 * it only when the Storyteller chose `player`.
 */
export const FRAME_PLATES = ['name', 'clan', 'player'] as const;
/** A name too long for the plate: shrinks to 70%, goes on two lines, or is cut with an ellipsis. */
export const FRAME_LONG_NAMES = ['fit', 'wrap', 'cut'] as const;
/** The corner ornaments: the theme's own, none, or one of the fourteen drawings (#126 AC7). */
export const FRAME_ORNAMENTS = [
  'theme',
  'none',
  'curl',
  'studs',
  'arch',
  'laurel',
  'claw',
  'sigil',
  'ankh',
  'barbed',
  'thorns',
  'acanthus',
  'bolts',
  'flourish',
  'lead',
  'deco',
] as const;
/** The band's texture (#126 AC8); not drawn without a band, but kept. */
export const FRAME_TEXTURES = [
  'none',
  'stone',
  'leather',
  'metal',
  'parchment',
  'damask',
  'grain',
] as const;

export interface FrameLook {
  theme: FrameTheme;
  corners: (typeof FRAME_CORNERS)[number];
  /** Size of the corners, 0–10. */
  radius: number;
  band: (typeof FRAME_BANDS)[number];
  name: (typeof FRAME_NAMES)[number];
  symbol: (typeof FRAME_SYMBOLS)[number];
  symbolColor: (typeof FRAME_SYMBOL_COLORS)[number];
  portrait: (typeof FRAME_PORTRAITS)[number];
  /** Size of the portrait, 1–5 (3 = today's). */
  portraitSize: number;
  colorFrom: (typeof FRAME_COLOR_FROM)[number];
  /** One to three colours, for colorFrom `custom` (and the gradient's other stops). */
  colors: string[];
  accent: (typeof FRAME_ACCENTS)[number];
  /** Thickness of the line, 1–5. */
  line: number;
  /** Glow around the line, 0–3. */
  glow: number;
  /** Continuous movement of the accent; none unless chosen (it costs the PC some work). */
  motion: (typeof FRAME_MOTIONS)[number];
  /** Speed of the movement, 1 (slow) – 5 (fast). */
  speed: number;
  /** Short reactions to the game: Critical Win, Bestial Failure, damage, Willpower, Hunger. */
  reactions: boolean;
  /** The name's font (#126). */
  nameFont: (typeof FRAME_NAME_FONTS)[number];
  /** Size of the name, 1–5 (3 = today's). */
  nameSize: number;
  /** What follows the name: nothing, the clan, or the player's name (P-09). */
  plate: (typeof FRAME_PLATES)[number];
  /** What a name too long for the plate does. */
  longName: (typeof FRAME_LONG_NAMES)[number];
  /** The corner ornaments; `theme` is the theme's own. */
  ornament: (typeof FRAME_ORNAMENTS)[number];
  /** Size of the ornaments, 1–5 (3 = the usual). */
  ornamentSize: number;
  /** The band's texture. */
  texture: (typeof FRAME_TEXTURES)[number];
}

const base = {
  corners: 'round',
  radius: 4,
  band: 'solid',
  name: 'left',
  symbol: 'plate',
  symbolColor: 'clan',
  portrait: 'round',
  portraitSize: 3,
  colorFrom: 'clan',
  colors: ['#c0262d'],
  accent: 'solid',
  line: 2,
  glow: 0,
  motion: 'none',
  speed: 3,
  reactions: true,
  // #126: defaults that draw what a look saved before showed (AC11), so a saved theme without
  // these fields parses to them and keeps its look.
  nameFont: 'fell',
  nameSize: 3,
  plate: 'clan',
  longName: 'cut',
  ornament: 'theme',
  ornamentSize: 3,
  texture: 'none',
} as const satisfies Omit<FrameLook, 'theme'>;

/**
 * The ready themes, as the panel shows them before any change. Today's six keep their fields; the
 * twelve of #126 follow `design/126-cornici/HANDOFF.md` (the 18-theme table).
 */
export const FRAME_PRESETS: Record<FrameTheme, FrameLook> = {
  passe: { ...base, colors: [...base.colors], theme: 'passe' },
  elysium: {
    ...base,
    theme: 'elysium',
    corners: 'notch',
    radius: 5,
    name: 'center',
    symbol: 'medal',
    symbolColor: 'gold',
    colorFrom: 'custom',
    colors: ['#f3dc9c', '#9a7432', '#f3dc9c'],
    accent: 'gradient',
  },
  reliq: {
    ...base,
    theme: 'reliq',
    corners: 'chamfer',
    radius: 6,
    name: 'center',
    symbol: 'shield',
    portrait: 'octagon',
    colorFrom: 'custom',
    colors: ['#b8c0c8', '#5a626c'],
    accent: 'gradient',
    line: 3,
  },
  filo: {
    ...base,
    theme: 'filo',
    radius: 6,
    band: 'none',
    name: 'tag',
    portraitSize: 2,
    accent: 'gradient',
    line: 3,
    glow: 1,
  },
  neon: {
    ...base,
    theme: 'neon',
    radius: 7,
    band: 'glass',
    symbolColor: 'accent',
    portrait: 'rounded',
    colorFrom: 'custom',
    colors: ['#22e4ff', '#c44cff'],
    accent: 'gradient',
    line: 3,
    glow: 3,
  },
  vitae: {
    ...base,
    theme: 'vitae',
    radius: 6,
    symbol: 'drop',
    colorFrom: 'custom',
    colors: ['#b3121c', '#5e0810'],
    line: 3,
    glow: 1,
  },
  gotico: {
    ...base,
    theme: 'gotico',
    corners: 'notch',
    radius: 5,
    name: 'center',
    symbolColor: 'white',
    portrait: 'octagon',
    colorFrom: 'custom',
    colors: ['#cdd6f2', '#4a3f7a'],
    accent: 'gradient',
    nameFont: 'pirata',
    nameSize: 4,
    longName: 'fit',
    texture: 'stone',
  },
  corte: {
    ...base,
    theme: 'corte',
    radius: 6,
    name: 'center',
    symbol: 'medal',
    symbolColor: 'gold',
    portrait: 'rounded',
    colorFrom: 'custom',
    colors: ['#f0d896', '#a8803a'],
    accent: 'gradient',
    nameFont: 'playfair',
    longName: 'fit',
  },
  bestiale: {
    ...base,
    theme: 'bestiale',
    corners: 'chamfer',
    radius: 3,
    name: 'tag',
    symbolColor: 'accent',
    portrait: 'rounded',
    colors: [...base.colors],
    accent: 'gradient',
    line: 3,
    nameFont: 'oswald',
    longName: 'fit',
    texture: 'leather',
  },
  occulto: {
    ...base,
    theme: 'occulto',
    radius: 6,
    band: 'glass',
    name: 'center',
    symbolColor: 'accent',
    colorFrom: 'custom',
    colors: ['#a98bff', '#3fc1b0'],
    accent: 'gradient',
    glow: 2,
    motion: 'breathe',
    speed: 2,
    nameFont: 'cormorant',
    nameSize: 4,
    longName: 'fit',
  },
  camarilla: {
    ...base,
    theme: 'camarilla',
    corners: 'square',
    radius: 0,
    name: 'center',
    symbol: 'shield',
    symbolColor: 'white',
    colorFrom: 'custom',
    colors: ['#e4e0f2', '#8f7bd6'],
    accent: 'gradient',
    nameFont: 'cinzel',
    longName: 'fit',
    texture: 'metal',
  },
  anarch: {
    ...base,
    theme: 'anarch',
    corners: 'square',
    radius: 0,
    symbolColor: 'accent',
    portrait: 'rounded',
    colorFrom: 'custom',
    colors: ['#e0452c'],
    line: 3,
    nameFont: 'oswald',
    nameSize: 4,
    plate: 'player',
    longName: 'fit',
    texture: 'stone',
  },
  sabbat: {
    ...base,
    theme: 'sabbat',
    corners: 'chamfer',
    radius: 6,
    symbol: 'drop',
    portrait: 'octagon',
    colorFrom: 'custom',
    colors: ['#eadfc8', '#9a1426', '#3a0610'],
    accent: 'gradient',
    line: 3,
    glow: 1,
    nameFont: 'pirata',
    nameSize: 4,
    longName: 'fit',
    texture: 'leather',
  },
  barocco: {
    ...base,
    theme: 'barocco',
    corners: 'notch',
    radius: 7,
    symbol: 'shield',
    symbolColor: 'gold',
    colorFrom: 'custom',
    colors: ['#fbe6a8', '#b8862e', '#fbe6a8'],
    accent: 'gradient',
    glow: 1,
    nameSize: 4,
    longName: 'fit',
    ornamentSize: 4,
    texture: 'damask',
  },
  industriale: {
    ...base,
    theme: 'industriale',
    corners: 'square',
    radius: 0,
    name: 'tag',
    symbolColor: 'accent',
    portrait: 'octagon',
    colorFrom: 'custom',
    colors: ['#f2b233', '#7a8088'],
    accent: 'gradient',
    nameFont: 'barlow',
    nameSize: 4,
    plate: 'player',
    longName: 'fit',
    texture: 'metal',
  },
  pergamena: {
    ...base,
    theme: 'pergamena',
    corners: 'notch',
    symbolColor: 'accent',
    portrait: 'rounded',
    colorFrom: 'custom',
    colors: ['#5a2a1a', '#8c2a1e'],
    accent: 'gradient',
    nameSize: 4,
    longName: 'fit',
    texture: 'parchment',
  },
  vetrata: {
    ...base,
    theme: 'vetrata',
    corners: 'chamfer',
    radius: 5,
    band: 'glass',
    name: 'center',
    symbol: 'shield',
    symbolColor: 'white',
    colorFrom: 'custom',
    colors: ['#d9443a', '#e8b93a', '#3a7bd5'],
    accent: 'gradient',
    line: 3,
    glow: 1,
    nameFont: 'cinzel',
    longName: 'fit',
    ornamentSize: 4,
  },
  noir: {
    ...base,
    theme: 'noir',
    corners: 'square',
    radius: 0,
    name: 'center',
    symbol: 'none',
    portrait: 'rounded',
    colorFrom: 'custom',
    colors: ['#ece8e0', '#8a8680'],
    accent: 'gradient',
    line: 1,
    nameFont: 'cormorant',
    nameSize: 5,
    plate: 'player',
    longName: 'fit',
    texture: 'grain',
  },
};

const CHOICES = {
  corners: FRAME_CORNERS,
  band: FRAME_BANDS,
  name: FRAME_NAMES,
  symbol: FRAME_SYMBOLS,
  symbolColor: FRAME_SYMBOL_COLORS,
  portrait: FRAME_PORTRAITS,
  colorFrom: FRAME_COLOR_FROM,
  accent: FRAME_ACCENTS,
  motion: FRAME_MOTIONS,
  nameFont: FRAME_NAME_FONTS,
  plate: FRAME_PLATES,
  longName: FRAME_LONG_NAMES,
  ornament: FRAME_ORNAMENTS,
  texture: FRAME_TEXTURES,
} as const;
const NUMBERS = {
  radius: [0, 10],
  portraitSize: [1, 5],
  line: [1, 5],
  glow: [0, 3],
  speed: [1, 5],
  nameSize: [1, 5],
  ornamentSize: [1, 5],
} as const;

export const isFrameColor = (v: unknown): v is string =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/**
 * A look from untrusted input, on top of `from` (its theme's preset when the input names
 * another theme); undefined when a field is wrong, or a value is not in its list (#126 AC12).
 * Missing fields keep the start's: a look saved before #126 gets the additive defaults and so
 * the look it had (AC11).
 */
export function parseFrameLook(v: unknown, from?: FrameLook): FrameLook | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined;
  const input = v as Record<string, unknown>;
  if (input.theme !== undefined && !isFrameTheme(input.theme)) return undefined;
  const theme = (input.theme as FrameTheme | undefined) ?? from?.theme ?? 'passe';
  const start = from && from.theme === theme ? from : FRAME_PRESETS[theme];
  const next: Record<string, unknown> = { ...start, colors: [...start.colors], theme };
  for (const [key, list] of Object.entries(CHOICES)) {
    if (input[key] === undefined) continue;
    if (!(list as readonly unknown[]).includes(input[key])) return undefined;
    next[key] = input[key];
  }
  for (const [key, [min, max]] of Object.entries(NUMBERS)) {
    if (input[key] === undefined) continue;
    const n = input[key];
    if (!Number.isInteger(n) || (n as number) < min || (n as number) > max) return undefined;
    next[key] = n;
  }
  if (input.reactions !== undefined) {
    if (typeof input.reactions !== 'boolean') return undefined;
    next.reactions = input.reactions;
  }
  if (input.colors !== undefined) {
    const colors = input.colors;
    if (!Array.isArray(colors) || colors.length < 1 || colors.length > 3) return undefined;
    if (!colors.every(isFrameColor)) return undefined;
    next.colors = colors.map((c) => c.toLowerCase());
  }
  return next as unknown as FrameLook;
}

export const MAX_FRAME_THEMES = 10;
export const FRAME_NAME_MAX = 40;

export interface SavedFrameTheme {
  id: number;
  name: string;
  look: FrameLook;
}

/** A theme reference: a ready theme's id, or `saved:<id>` for one of the Storyteller's own. */
export type FrameRef = FrameTheme | `saved:${number}`;

export function parseFrameRef(v: unknown): FrameRef | undefined {
  if (isFrameTheme(v)) return v;
  if (typeof v === 'string' && /^saved:[1-9][0-9]{0,15}$/.test(v)) return v as FrameRef;
  return undefined;
}

export function cleanFrameName(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const name = [...v]
    .filter((ch) => ch.charCodeAt(0) >= 32 && ch !== '\u007f')
    .join('')
    .trim();
  return name && [...name].length <= FRAME_NAME_MAX ? name : undefined;
}

/** A character's own frame: a theme in place of the table's, and/or their colour. */
export interface CharacterFrame {
  theme: FrameRef | null;
  color: string | null;
}

export class FrameLooks {
  constructor(private readonly db: Database.Database) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS frame_themes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL, name TEXT NOT NULL, look TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        UNIQUE (user_id, name));
      CREATE TABLE IF NOT EXISTS frame_settings (
        user_id TEXT PRIMARY KEY, theme TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS character_frames (
        character_id INTEGER PRIMARY KEY REFERENCES characters (id) ON DELETE CASCADE,
        theme TEXT, color TEXT);
    `);
  }

  saved(userId: string): SavedFrameTheme[] {
    const rows = this.db
      .prepare('SELECT id, name, look FROM frame_themes WHERE user_id = ? ORDER BY position, id')
      .all(userId) as { id: number; name: string; look: string }[];
    return rows.flatMap((r) => {
      let look: FrameLook | undefined;
      try {
        look = parseFrameLook(JSON.parse(r.look));
      } catch {
        look = undefined;
      }
      return look ? [{ id: r.id, name: r.name, look }] : [];
    });
  }

  /** Saves a new theme (no `id`) or replaces one; the name must be the user's only one. */
  save(
    userId: string,
    theme: { id?: number; name: string; look: FrameLook },
  ): SavedFrameTheme | 'limit' | 'duplicate' | 'missing' {
    const mine = this.saved(userId);
    const clash = mine.find(
      (t) => t.name.toLowerCase() === theme.name.toLowerCase() && t.id !== theme.id,
    );
    if (clash) return 'duplicate';
    const look = JSON.stringify(theme.look);
    if (theme.id !== undefined) {
      const info = this.db
        .prepare('UPDATE frame_themes SET name = ?, look = ? WHERE id = ? AND user_id = ?')
        .run(theme.name, look, theme.id, userId);
      if (!info.changes) return 'missing';
      return { id: theme.id, name: theme.name, look: theme.look };
    }
    if (mine.length >= MAX_FRAME_THEMES) return 'limit';
    const info = this.db
      .prepare(
        `INSERT INTO frame_themes (user_id, name, look, position)
         VALUES (?, ?, ?, (SELECT COALESCE(MAX(position), 0) + 1 FROM frame_themes
                           WHERE user_id = ?))`,
      )
      .run(userId, theme.name, look, userId);
    return { id: Number(info.lastInsertRowid), name: theme.name, look: theme.look };
  }

  /** Deletes a saved theme; the table and the characters that used it go back to the default. */
  remove(userId: string, id: number): boolean {
    const info = this.db
      .prepare('DELETE FROM frame_themes WHERE id = ? AND user_id = ?')
      .run(id, userId);
    if (!info.changes) return false;
    const ref = `saved:${id}`;
    this.db
      .prepare("UPDATE frame_settings SET theme = 'passe' WHERE user_id = ? AND theme = ?")
      .run(userId, ref);
    this.db.prepare('UPDATE character_frames SET theme = NULL WHERE theme = ?').run(ref);
    return true;
  }

  /** The theme on the table: a ready one by default. */
  onAir(userId: string): FrameRef {
    const row = this.db
      .prepare('SELECT theme FROM frame_settings WHERE user_id = ?')
      .get(userId) as { theme: string } | undefined;
    return parseFrameRef(row?.theme) ?? 'passe';
  }

  /** Puts a theme on the table; false for a saved theme that is not the user's. */
  use(userId: string, ref: FrameRef): boolean {
    if (!this.lookOf(userId, ref)) return false;
    this.db
      .prepare(
        `INSERT INTO frame_settings (user_id, theme) VALUES (?, ?)
         ON CONFLICT (user_id) DO UPDATE SET theme = excluded.theme`,
      )
      .run(userId, ref);
    return true;
  }

  /** The look of a theme reference, as this user sees it; undefined for another's theme. */
  lookOf(userId: string, ref: FrameRef): FrameLook | undefined {
    if (isFrameTheme(ref)) return FRAME_PRESETS[ref];
    const id = Number(ref.slice('saved:'.length));
    return this.saved(userId).find((t) => t.id === id)?.look;
  }

  character(characterId: number): CharacterFrame {
    const row = this.db
      .prepare('SELECT theme, color FROM character_frames WHERE character_id = ?')
      .get(characterId) as { theme: string | null; color: string | null } | undefined;
    return {
      theme: parseFrameRef(row?.theme) ?? null,
      color: row?.color && isFrameColor(row.color) ? row.color : null,
    };
  }

  setCharacter(characterId: number, patch: Partial<CharacterFrame>): CharacterFrame {
    const next = { ...this.character(characterId), ...patch };
    if (next.theme === null && next.color === null) {
      this.db.prepare('DELETE FROM character_frames WHERE character_id = ?').run(characterId);
    } else {
      this.db
        .prepare(
          `INSERT INTO character_frames (character_id, theme, color) VALUES (?, ?, ?)
           ON CONFLICT (character_id) DO UPDATE SET theme = excluded.theme, color = excluded.color`,
        )
        .run(characterId, next.theme, next.color);
    }
    return next;
  }
}
