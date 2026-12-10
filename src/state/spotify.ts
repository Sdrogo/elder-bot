import { randomBytes } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { Playing } from '../spotify/client.js';
import type { SecretBox } from './secretBox.js';

export const STYLES = ['card', 'strip'] as const;
export const POSITIONS = ['tl', 'tc', 'tr', 'bl', 'bc', 'br'] as const;
export const MODES = ['always', 'change'] as const;
export type MusicStyle = (typeof STYLES)[number];
export type MusicPosition = (typeof POSITIONS)[number];
export type MusicMode = (typeof MODES)[number];

export interface MusicSettings {
  style: MusicStyle;
  position: MusicPosition;
  /** always: on screen while it plays; change: a few seconds at each new track. */
  mode: MusicMode;
  progress: boolean;
  /** Off the Starting and Pause screens. */
  hideOnScreens: boolean;
}

export const DEFAULT_SETTINGS: MusicSettings = {
  style: 'card',
  position: 'bl',
  mode: 'always',
  progress: true,
  hideOnScreens: true,
};

/** Where a Storyteller's Spotify link stands, as the panel shows it. */
export interface SpotifyState {
  /** none: nothing yet; id: Client ID saved, not connected; ok: connected; invalid: Spotify refused. */
  state: 'none' | 'id' | 'ok' | 'invalid';
  clientId?: string;
  linkedAt?: number;
  settings: MusicSettings;
}

/** What the scene gets: the track, with the start time worked out so the bar can run alone. */
export interface MusicView {
  track: {
    id: string;
    title: string;
    artist: string;
    cover: string | null;
    durationMs: number;
    /** Epoch ms the track would have started at, while it plays; null when paused. */
    startedAt: number | null;
    progressMs: number;
  } | null;
  settings: MusicSettings;
}

interface Snapshot {
  playing: Playing | null;
  anchor: number | null;
}

const PENDING_MS = 10 * 60_000;

/**
 * Each Storyteller's Spotify connection: their own Client ID (public) and a refresh token that
 * is kept encrypted and never returned by any API or written to a log. The track on air lives
 * in memory only.
 */
export class SpotifyLinks {
  private readonly snapshots = new Map<string, Snapshot>();
  private readonly pending = new Map<
    string,
    { userId: string; verifier: string; clientId: string; until: number }
  >();

  constructor(
    private readonly db: Database.Database,
    private readonly box: SecretBox,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS spotify_links (
        user_id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        refresh_enc BLOB,
        status TEXT NOT NULL DEFAULT 'id',
        linked_at INTEGER,
        style TEXT NOT NULL DEFAULT 'card',
        position TEXT NOT NULL DEFAULT 'bl',
        mode TEXT NOT NULL DEFAULT 'always',
        progress INTEGER NOT NULL DEFAULT 1,
        hide_screens INTEGER NOT NULL DEFAULT 1);
    `);
  }

  private row(userId: string) {
    return this.db.prepare('SELECT * FROM spotify_links WHERE user_id = ?').get(userId) as
      | {
          client_id: string;
          refresh_enc: Buffer | null;
          status: string;
          linked_at: number | null;
          style: string;
          position: string;
          mode: string;
          progress: number;
          hide_screens: number;
        }
      | undefined;
  }

  settings(userId: string): MusicSettings {
    const r = this.row(userId);
    if (!r) return { ...DEFAULT_SETTINGS };
    return {
      style: (STYLES as readonly string[]).includes(r.style)
        ? (r.style as MusicStyle)
        : DEFAULT_SETTINGS.style,
      position: (POSITIONS as readonly string[]).includes(r.position)
        ? (r.position as MusicPosition)
        : DEFAULT_SETTINGS.position,
      mode: (MODES as readonly string[]).includes(r.mode)
        ? (r.mode as MusicMode)
        : DEFAULT_SETTINGS.mode,
      progress: r.progress !== 0,
      hideOnScreens: r.hide_screens !== 0,
    };
  }

  state(userId: string): SpotifyState {
    const r = this.row(userId);
    const settings = this.settings(userId);
    if (!r) return { state: 'none', settings };
    if (!r.refresh_enc) return { state: 'id', clientId: r.client_id, settings };
    const readable = this.box.open(r.refresh_enc, userId) !== undefined;
    return {
      state: r.status === 'ok' && readable ? 'ok' : 'invalid',
      clientId: r.client_id,
      linkedAt: r.linked_at ?? undefined,
      settings,
    };
  }

  /** Saves the Client ID; a different one drops the old connection. */
  setClientId(userId: string, clientId: string): void {
    const r = this.row(userId);
    if (r && r.client_id === clientId) return;
    this.db
      .prepare(
        `INSERT INTO spotify_links (user_id, client_id) VALUES (?, ?)
         ON CONFLICT (user_id) DO UPDATE SET client_id = excluded.client_id,
           refresh_enc = NULL, status = 'id', linked_at = NULL`,
      )
      .run(userId, clientId);
    this.snapshots.delete(userId);
  }

  clientIdOf(userId: string): string | undefined {
    return this.row(userId)?.client_id;
  }

  /** Keeps the refresh token Spotify issued (a new one replaces the old). */
  saveRefresh(userId: string, refresh: string): void {
    this.db
      .prepare(
        `UPDATE spotify_links SET refresh_enc = ?, status = 'ok',
           linked_at = COALESCE(linked_at, ?) WHERE user_id = ?`,
      )
      .run(this.box.seal(refresh, userId), this.now(), userId);
  }

  /** The refresh token, only while the connection is good. */
  refreshOf(userId: string): { clientId: string; refresh: string } | undefined {
    const r = this.row(userId);
    if (!r || r.status !== 'ok' || !r.refresh_enc) return undefined;
    const refresh = this.box.open(r.refresh_enc, userId);
    return refresh ? { clientId: r.client_id, refresh } : undefined;
  }

  markInvalid(userId: string): void {
    this.db.prepare("UPDATE spotify_links SET status = 'invalid' WHERE user_id = ?").run(userId);
    this.snapshots.delete(userId);
  }

  /** Forgets the connection and the Client ID; the look settings go with them. */
  unlink(userId: string): void {
    this.db.prepare('DELETE FROM spotify_links WHERE user_id = ?').run(userId);
    this.snapshots.delete(userId);
  }

  updateSettings(userId: string, patch: Partial<MusicSettings>): MusicSettings {
    const next = { ...this.settings(userId), ...patch };
    this.db
      .prepare(
        `UPDATE spotify_links SET style = ?, position = ?, mode = ?, progress = ?, hide_screens = ?
         WHERE user_id = ?`,
      )
      .run(
        next.style,
        next.position,
        next.mode,
        next.progress ? 1 : 0,
        next.hideOnScreens ? 1 : 0,
        userId,
      );
    return next;
  }

  /** Every user with a working connection. */
  connected(userId: string): boolean {
    return this.row(userId)?.status === 'ok';
  }

  // The Spotify login in progress: PKCE verifier and state, kept in memory for ten minutes.
  begin(userId: string, clientId: string, verifier: string): string {
    const state = randomBytes(24).toString('base64url');
    const now = this.now();
    for (const [k, v] of this.pending) if (v.until < now) this.pending.delete(k);
    if (this.pending.size > 200) this.pending.clear();
    this.pending.set(state, { userId, verifier, clientId, until: now + PENDING_MS });
    return state;
  }

  /** Takes the login in progress for `state`, once. */
  take(state: string): { userId: string; verifier: string; clientId: string } | undefined {
    const p = this.pending.get(state);
    this.pending.delete(state);
    return p && p.until >= this.now() ? p : undefined;
  }

  // What is on air, from the last look at Spotify.
  record(userId: string, playing: Playing | null): void {
    const now = this.now();
    const before = this.snapshots.get(userId);
    let anchor: number | null = null;
    if (playing?.playing) {
      const fresh = now - playing.progressMs;
      const same = before?.playing?.id === playing.id && before.playing.playing;
      // Keep the old estimate unless it drifted: the view then doesn't change at every look.
      anchor =
        same && before.anchor !== null && Math.abs(before.anchor - fresh) < 2500
          ? before.anchor
          : fresh;
    }
    this.snapshots.set(userId, { playing, anchor });
  }

  clear(userId: string): void {
    this.snapshots.delete(userId);
  }

  /** For the scene: null when the Storyteller has no connection. */
  view(userId: string): MusicView | null {
    if (!this.connected(userId)) return null;
    const snap = this.snapshots.get(userId);
    const p = snap?.playing;
    return {
      settings: this.settings(userId),
      track: p
        ? {
            id: p.id,
            title: p.title,
            artist: p.artist,
            cover: p.cover,
            durationMs: p.durationMs,
            startedAt: p.playing ? snap.anchor : null,
            progressMs: p.playing ? 0 : p.progressMs,
          }
        : null,
    };
  }
}
