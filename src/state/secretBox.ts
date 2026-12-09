import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Secrets the bot must read back in clear (an Ex Libris key is sent to its API), so a hash
// won't do. They are kept encrypted: a copy of the database alone, like the daily backup,
// doesn't give them away. The encryption key lives in a file beside the database, outside it.

const VERSION = 1;
const NONCE = 12;
const TAG = 16;

export class SecretBox {
  private readonly key: Buffer;

  constructor(key: Buffer) {
    if (key.length !== 32) throw new Error('La chiave di cifratura deve essere di 32 byte');
    this.key = key;
  }

  /** Encrypts `text`; `context` (the owner) is authenticated, so a row can't be moved to another user. */
  seal(text: string, context: string): Buffer {
    const nonce = randomBytes(NONCE);
    const cipher = createCipheriv('aes-256-gcm', this.key, nonce);
    cipher.setAAD(Buffer.from(context));
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return Buffer.concat([Buffer.from([VERSION]), nonce, body, cipher.getAuthTag()]);
  }

  /** The text, or undefined if the data is damaged, from another key or from another owner. */
  open(data: Buffer, context: string): string | undefined {
    if (data.length < 1 + NONCE + TAG || data[0] !== VERSION) return undefined;
    try {
      const decipher = createDecipheriv('aes-256-gcm', this.key, data.subarray(1, 1 + NONCE));
      decipher.setAAD(Buffer.from(context));
      decipher.setAuthTag(data.subarray(data.length - TAG));
      return Buffer.concat([
        decipher.update(data.subarray(1 + NONCE, data.length - TAG)),
        decipher.final(),
      ]).toString('utf8');
    } catch {
      return undefined;
    }
  }
}

/**
 * The encryption key: EXLIBRIS_SECRET if set, otherwise a random one generated on first start
 * in `secret.key` next to the database (mode 0600). An in-memory database gets a throwaway key.
 */
export function loadSecretKey(databasePath: string, secret?: string): Buffer {
  const given = secret?.trim();
  if (given) {
    if (given.length < 16) throw new Error('EXLIBRIS_SECRET deve avere almeno 16 caratteri');
    return createHash('sha256').update(given).digest();
  }
  if (databasePath === ':memory:') return randomBytes(32);
  const file = join(dirname(databasePath), 'secret.key');
  if (existsSync(file)) {
    const key = Buffer.from(readFileSync(file, 'utf8').trim(), 'hex');
    if (key.length !== 32) throw new Error(`${file} non contiene una chiave valida`);
    return key;
  }
  const key = randomBytes(32);
  writeFileSync(file, key.toString('hex') + '\n', { mode: 0o600 });
  chmodSync(file, 0o600);
  return key;
}
