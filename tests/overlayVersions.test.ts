import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The overlay files frame.html names are kept by browsers and Cloudflare for a year at that
 * number (#137): a file that changes without a new number stays old on stream. This keeps each
 * file's content hash next to its number (tests/fixtures/overlay-versions.json; security review
 * of PR #166, low 1). After a change: raise the number in frame.html and every page that names
 * the file, then write the new number and hash in the fixture (the failure message gives both).
 */
const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const sha256 = (path: string) =>
  createHash('sha256')
    .update(readFileSync(new URL(path, root)))
    .digest('hex')
    .slice(0, 16);

/** The number frame.html names for each overlay file. */
function named(): Map<string, string> {
  const versions = new Map<string, string>();
  for (const [, file, v] of read('overlay/static/frame.html').matchAll(
    /(?:src|href)="static\/([a-z]+\.(?:js|css))\?v=(\d+)"/g,
  )) {
    versions.set(file!, v!);
  }
  return versions;
}
const recorded = JSON.parse(read('tests/fixtures/overlay-versions.json')) as Record<
  string,
  { v: string; sha256: string }
>;

describe('overlay file versions (#137)', () => {
  it('records every file frame.html names, and nothing else', () => {
    expect(Object.keys(recorded).sort()).toEqual([...named().keys()].sort());
  });

  it.each([...named()])('%s has a new number whenever its content changes', (file, v) => {
    const hash = sha256(`overlay/static/${file}`);
    const was = recorded[file]!;
    if (was.v === v) {
      expect(
        hash,
        `overlay/static/${file} changed but frame.html still names ?v=${v}: raise its number in ` +
          `frame.html and in every page that names it, then record it in ` +
          `tests/fixtures/overlay-versions.json`,
      ).toBe(was.sha256);
    } else {
      expect(
        { v, sha256: hash },
        `overlay/static/${file} is now ?v=${v} in frame.html: record the new number and hash in ` +
          `tests/fixtures/overlay-versions.json`,
      ).toEqual(was);
    }
  });

  it('is asked at the number frame.html names wherever the code names a number', () => {
    const versions = named();
    const places = [
      ...readdirSync(new URL('panel/', root)).map((f) => `panel/${f}`),
      ...readdirSync(new URL('overlay/static/', root)).map((f) => `overlay/static/${f}`),
    ].filter((f) => /\.(?:html|js)$/.test(f));
    for (const place of places) {
      for (const [, file, v] of read(place).matchAll(
        /\/overlay\/static\/([a-z]+\.(?:js|css))\?v=(\d+)/g,
      )) {
        expect(v, `${place} names ${file}?v=${v}, frame.html ${versions.get(file!)}`).toBe(
          versions.get(file!),
        );
      }
    }
  });
});
