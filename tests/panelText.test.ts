import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The panel's Italian and English strings (panel/text.js → TEXT), read from the file as the
// browser does: the object literal is evaluated on its own.
const dir = new URL('../panel/', import.meta.url);
const text = readFileSync(new URL('text.js', dir), 'utf8');
const literal = /^const TEXT = (\{[\s\S]*?\n\});$/m.exec(text)![1]!;
const TEXT = new Function(`return ${literal};`)() as Record<'it' | 'en', Record<string, string>>;
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('panel strings', () => {
  it('has every key in Italian and in English, with the same placeholders', () => {
    const it = Object.keys(TEXT.it).sort();
    expect(it.length).toBeGreaterThan(100);
    expect(Object.keys(TEXT.en).sort()).toEqual(it);
    for (const key of it) {
      expect(TEXT.it[key]!.trim(), key).not.toBe('');
      expect(placeholders(TEXT.en[key]!), key).toEqual(placeholders(TEXT.it[key]!));
    }
  });

  it('knows every data-t key of the home and login pages', () => {
    for (const page of ['index.html', 'login.html']) {
      const html = readFileSync(new URL(page, dir), 'utf8');
      const keys = [...html.matchAll(/data-t="([^"]+)"/g)].map((m) => m[1]!);
      expect(keys.length, page).toBeGreaterThan(0);
      for (const key of keys) expect(TEXT.it[key], `${page}: ${key}`).toBeDefined();
    }
  });

  // #125: boot.js says «Carico…» before text.js arrives; it must say what text.js says.
  it('gives the loader the same word in boot.js as in TEXT', () => {
    const boot = readFileSync(new URL('boot.js', dir), 'utf8');
    expect(boot).toContain(`it ? '${TEXT.it.loading}' : '${TEXT.en.loading}'`);
    expect(readdirSync(dir)).toContain('boot.js');
  });
});
