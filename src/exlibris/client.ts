// Read-only client for the Ex Libris bot API (GET /bot/v1/...). The key travels only in the
// Authorization header; errors carry no URL, header or response text, so nothing that reaches
// a log can contain it.

export type Fetch = typeof fetch;

export const DEFAULT_API_URL = 'https://api.exlibris.world';
const TIMEOUT_MS = 10_000;
/** Shown when the account has no display name. */
export const FALLBACK_NAME = 'Account Ex Libris';
const MAX_RESPONSE = 2 * 1024 * 1024;

/** Keys are `exl_` + 43 base64url characters; the API accepts up to 64 in all. */
const KEY_SHAPE = /^exl_[A-Za-z0-9_-]{16,60}$/;
export const looksLikeKey = (v: unknown): v is string => typeof v === 'string' && KEY_SHAPE.test(v);

export type FailureKind = 'invalid_key' | 'not_found' | 'rate_limited' | 'unavailable';

export class ExLibrisFailure extends Error {
  constructor(
    readonly kind: FailureKind,
    /** Seconds to wait, from Retry-After, on rate_limited. */
    readonly retryAfter?: number,
  ) {
    super(`Ex Libris: ${kind}`);
    this.name = 'ExLibrisFailure';
  }
}

export interface Account {
  id: string;
  name: string;
}

/** The API address from the environment: https, or http only for a local test server. */
export function parseApiUrl(raw: string | undefined): string {
  const value = (raw?.trim() || DEFAULT_API_URL).replace(/\/+$/, '');
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('EXLIBRIS_API_URL non è un indirizzo valido');
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.pathname !== '/' || url.search || url.username || (url.protocol !== 'https:' && !local)) {
    throw new Error(
      'EXLIBRIS_API_URL deve essere solo l’indirizzo https, per esempio https://api.exlibris.world',
    );
  }
  return url.origin;
}

export class ExLibrisClient {
  constructor(
    readonly apiUrl: string,
    private readonly fetchFn: Fetch = fetch,
  ) {}

  /** GET `path` (under /bot/v1) as the owner of `key`; the parsed JSON. */
  async get(path: string, key: string): Promise<unknown> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.apiUrl}/bot/v1${path}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ExLibrisFailure('unavailable');
    }
    if (response.status === 401) throw new ExLibrisFailure('invalid_key');
    if (response.status === 404) throw new ExLibrisFailure('not_found');
    if (response.status === 429) {
      const wait = Number(response.headers.get('retry-after'));
      throw new ExLibrisFailure('rate_limited', Number.isFinite(wait) && wait > 0 ? wait : 60);
    }
    if (!response.ok) throw new ExLibrisFailure('unavailable');
    try {
      const text = await response.text();
      if (text.length > MAX_RESPONSE) throw new Error('too large');
      return JSON.parse(text) as unknown;
    } catch {
      throw new ExLibrisFailure('unavailable');
    }
  }

  /** Who the key belongs to: GET /bot/v1/me. */
  async me(key: string): Promise<Account> {
    const body = await this.get('/me', key);
    const o = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    // display_name is null when the user never set a name in Ex Libris.
    if (
      typeof o.id !== 'string' ||
      (o.display_name !== null && typeof o.display_name !== 'string')
    ) {
      throw new ExLibrisFailure('unavailable');
    }
    const name = o.display_name?.trim().slice(0, 80);
    return { id: o.id, name: name || FALLBACK_NAME };
  }
}
