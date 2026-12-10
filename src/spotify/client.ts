import { createHash, randomBytes } from 'node:crypto';

// Spotify, for the "Now playing" box in the OBS scene. Authorization Code with PKCE: each
// Storyteller uses their own Spotify app, and PKCE needs no Client Secret, so there is no
// secret of an app to keep. Only the Client ID (public by design) and the refresh token
// (kept encrypted by the store) exist. Errors carry no URL, header or response text.

export type Fetch = typeof fetch;

const AUTHORIZE = 'https://accounts.spotify.com/authorize';
const TOKEN = 'https://accounts.spotify.com/api/token';
const PLAYING = 'https://api.spotify.com/v1/me/player/currently-playing?additional_types=episode';
const TIMEOUT_MS = 8000;
const MAX_RESPONSE = 256 * 1024;
/** The only permission asked: to read what is playing. */
export const SCOPE = 'user-read-currently-playing';

/** A Client ID is 32 hex characters. */
export const looksLikeClientId = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);

export type FailureKind = 'invalid' | 'rate_limited' | 'unavailable';

export class SpotifyFailure extends Error {
  constructor(
    readonly kind: FailureKind,
    /** Seconds to wait, from Retry-After, on rate_limited. */
    readonly retryAfter?: number,
  ) {
    super(`Spotify: ${kind}`);
    this.name = 'SpotifyFailure';
  }
}

export interface Pkce {
  verifier: string;
  challenge: string;
}

export function newPkce(): Pkce {
  const verifier = randomBytes(48).toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

export function authorizeUrl(
  clientId: string,
  redirectUri: string,
  challenge: string,
  state: string,
): string {
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: SCOPE,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    show_dialog: 'false',
  });
  return `${AUTHORIZE}?${q}`;
}

export interface Tokens {
  access: string;
  /** Only present when Spotify issued a new refresh token. */
  refresh?: string;
  /** Milliseconds from now. */
  expiresIn: number;
}

async function call(
  fetchFn: Fetch,
  url: string,
  init: RequestInit,
): Promise<{ status: number; body: unknown; retryAfter?: number }> {
  let res: Response;
  try {
    res = await fetchFn(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new SpotifyFailure('unavailable');
  }
  const retry = Number(res.headers.get('retry-after'));
  const text = await res.text().catch(() => '');
  let body: unknown;
  if (text && text.length <= MAX_RESPONSE) {
    try {
      body = JSON.parse(text);
    } catch {
      body = undefined;
    }
  }
  return { status: res.status, body, retryAfter: Number.isFinite(retry) ? retry : undefined };
}

function tokensOf(r: { status: number; body: unknown; retryAfter?: number }): Tokens {
  if (r.status === 429) throw new SpotifyFailure('rate_limited', r.retryAfter);
  if (r.status === 400 || r.status === 401) throw new SpotifyFailure('invalid');
  const b = r.body as Record<string, unknown> | undefined;
  if (r.status !== 200 || !b || typeof b.access_token !== 'string') {
    throw new SpotifyFailure('unavailable');
  }
  const seconds = typeof b.expires_in === 'number' ? b.expires_in : 3600;
  return {
    access: b.access_token,
    refresh: typeof b.refresh_token === 'string' ? b.refresh_token : undefined,
    expiresIn: Math.max(60, seconds) * 1000,
  };
}

const form = (data: Record<string, string>) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(data).toString(),
});

export async function exchangeCode(
  fetchFn: Fetch,
  clientId: string,
  code: string,
  verifier: string,
  redirectUri: string,
): Promise<Tokens & { refresh: string }> {
  const t = tokensOf(
    await call(
      fetchFn,
      TOKEN,
      form({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }),
    ),
  );
  if (!t.refresh) throw new SpotifyFailure('unavailable');
  return t as Tokens & { refresh: string };
}

export async function refreshTokens(
  fetchFn: Fetch,
  clientId: string,
  refresh: string,
): Promise<Tokens> {
  return tokensOf(
    await call(
      fetchFn,
      TOKEN,
      form({ grant_type: 'refresh_token', refresh_token: refresh, client_id: clientId }),
    ),
  );
}

/** What is playing, as far as the box needs it. */
export interface Playing {
  id: string;
  title: string;
  artist: string;
  /** An image on Spotify's own CDN, or null. */
  cover: string | null;
  durationMs: number;
  progressMs: number;
  playing: boolean;
}

const COVER = /^https:\/\/i\.scdn\.co\/image\/[0-9a-f]{20,64}$/;
const clip = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Checks Spotify's answer: only text and a cover from Spotify's CDN go on. */
export function cleanPlaying(body: unknown): Playing | null {
  const b = body as Record<string, unknown> | undefined;
  const item = b?.item as Record<string, unknown> | null | undefined;
  if (!b || !item || typeof item !== 'object') return null;
  const title = clip(item.name, 120);
  if (!title) return null;
  const artists = Array.isArray(item.artists)
    ? (item.artists as { name?: unknown }[]).map((a) => clip(a?.name, 80)).filter(Boolean)
    : [];
  // A podcast episode has a show instead of artists.
  const show = clip((item.show as { name?: unknown } | undefined)?.name, 80);
  const album = item.album as { images?: unknown } | undefined;
  type Img = { url?: unknown; width?: unknown };
  const list: Img[] = Array.isArray(album?.images)
    ? (album.images as Img[])
    : Array.isArray(item.images)
      ? (item.images as Img[])
      : [];
  // The smallest picture that is at least 300 px, else the biggest.
  const sorted = list
    .filter((i) => typeof i?.url === 'string' && COVER.test(i.url))
    .sort((x, y) => Number(x.width ?? 0) - Number(y.width ?? 0));
  const pick = sorted.find((i) => Number(i.width ?? 0) >= 300) ?? sorted[sorted.length - 1];
  const duration = Number(item.duration_ms);
  const progress = Number(b.progress_ms);
  return {
    id: clip(item.id, 40) || title,
    title,
    artist: artists.join(', ') || show,
    cover: pick ? (pick.url as string) : null,
    durationMs: Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0,
    progressMs: Number.isFinite(progress) && progress >= 0 ? Math.round(progress) : 0,
    playing: b.is_playing === true,
  };
}

/** The current track; null when nothing is playing (204). */
export async function currentlyPlaying(fetchFn: Fetch, access: string): Promise<Playing | null> {
  const r = await call(fetchFn, PLAYING, { headers: { Authorization: `Bearer ${access}` } });
  if (r.status === 204) return null;
  if (r.status === 401 || r.status === 403) throw new SpotifyFailure('invalid');
  if (r.status === 429) throw new SpotifyFailure('rate_limited', r.retryAfter);
  if (r.status !== 200) throw new SpotifyFailure('unavailable');
  return cleanPlaying(r.body);
}
