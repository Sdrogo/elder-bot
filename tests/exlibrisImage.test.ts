import { describe, expect, it, vi } from 'vitest';
import { MAX_IMAGE, downloadImage } from '../src/exlibris/image.js';

const URL_OK = 'https://files.exlibris.world/a.webp?X-Amz-Signature=s';
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBPVP8 '),
  Buffer.alloc(8),
]);
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(8),
]);

const reply = (body: ConstructorParameters<typeof Response>[0], init: ResponseInit = {}) =>
  vi.fn((async () => new Response(body, init)) as typeof fetch);

describe('downloadImage', () => {
  it('downloads once from a file host, without redirects, and reads the type from the bytes', async () => {
    const fetchFn = reply(WEBP, { headers: { 'content-type': 'text/html' } });
    expect(await downloadImage(URL_OK, fetchFn)).toEqual({ image: WEBP, type: 'image/webp' });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0]![1]).toMatchObject({ redirect: 'manual', method: 'GET' });
    expect(await downloadImage('https://files-staging.exlibris.world/x', reply(PNG))).toMatchObject(
      {
        type: 'image/png',
      },
    );
  });

  it('never calls anything but an https link on the two file hosts', async () => {
    const fetchFn = reply(WEBP);
    for (const link of [
      'http://files.exlibris.world/a.webp',
      'https://exlibris.world/a.webp',
      'https://files.exlibris.world.evil.example/a.webp',
      'https://evil.example/files.exlibris.world',
      'https://u:p@files.exlibris.world/a.webp',
      'https://files.exlibris.world:8443/a.webp',
      'file:///etc/passwd',
      'not a url',
    ]) {
      expect(await downloadImage(link, fetchFn), link).toBeUndefined();
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('gives up on redirects, errors and things that are not images', async () => {
    expect(
      await downloadImage(
        URL_OK,
        reply('', { status: 302, headers: { location: 'https://evil.example/' } }),
      ),
    ).toBeUndefined();
    expect(await downloadImage(URL_OK, reply(WEBP, { status: 403 }))).toBeUndefined();
    expect(
      await downloadImage(
        URL_OK,
        reply('<html>hi</html>', { headers: { 'content-type': 'image/png' } }),
      ),
    ).toBeUndefined();
    expect(await downloadImage(URL_OK, reply(Buffer.from('<svg/>')))).toBeUndefined();
    const failing = vi.fn((async () => {
      throw new Error('boom');
    }) as typeof fetch);
    expect(await downloadImage(URL_OK, failing)).toBeUndefined();
  });

  it('stops at 8 MB, even when Content-Length is missing or false', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(MAX_IMAGE)]);
    expect(await downloadImage(URL_OK, reply(big))).toBeUndefined();
    expect(
      await downloadImage(
        URL_OK,
        reply(PNG, { headers: { 'content-length': String(MAX_IMAGE + 1) } }),
      ),
    ).toBeUndefined();
    // A body streamed without a length, larger than the limit: cut off while it arrives.
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1024 * 1024;
        controller.enqueue(sent === 1024 * 1024 ? PNG : new Uint8Array(1024 * 1024));
        if (sent > 20 * 1024 * 1024) controller.close();
      },
    });
    expect(await downloadImage(URL_OK, reply(stream))).toBeUndefined();
    expect(sent).toBeLessThanOrEqual(10 * 1024 * 1024);
  });

  it('gives up after 10 seconds', async () => {
    // The 10 s timer is AbortSignal.timeout(10_000): ask for it, then fire it by hand.
    const controller = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal);
    try {
      const slow = vi.fn(
        ((_url: unknown, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
          })) as typeof fetch,
      );
      const pending = downloadImage(URL_OK, slow);
      controller.abort();
      expect(await pending).toBeUndefined();
      expect(timeout).toHaveBeenCalledWith(10_000);
    } finally {
      timeout.mockRestore();
    }
  });
});
