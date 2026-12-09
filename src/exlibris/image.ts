import { imageType, type BackgroundType } from '../state/stage.js';
import type { Fetch } from './client.js';
import { fileUrl } from './shapes.js';

/** Images up to 8 MB, like backgrounds; Ex Libris sends WebP of at most 1920 px. */
export const MAX_IMAGE = 8 * 1024 * 1024;
const TIMEOUT_MS = 10_000;

/**
 * Downloads an Ex Libris image once, to keep it with the card on air. Only https links on
 * Ex Libris's own file hosts; no redirects; 10 seconds; 8 MB counted as the bytes arrive (a
 * missing or false Content-Length doesn't help); the type comes from the first bytes, never
 * from the answer's Content-Type. The Ex Libris key is never sent: the link is signed.
 * Any failure gives undefined and the card goes on air without its image.
 */
export async function downloadImage(
  link: string,
  fetchFn: Fetch = fetch,
): Promise<{ image: Buffer; type: BackgroundType } | undefined> {
  const url = fileUrl(link);
  if (!url) return undefined;
  try {
    const response = await fetchFn(url, {
      method: 'GET',
      redirect: 'manual',
      headers: { Accept: 'image/webp,image/png,image/jpeg' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status !== 200 || !response.body) return undefined;
    const declared = Number(response.headers.get('content-length'));
    if (declared > MAX_IMAGE) return undefined;
    const chunks: Buffer[] = [];
    let size = 0;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_IMAGE) {
        await reader.cancel().catch(() => {});
        return undefined;
      }
      chunks.push(Buffer.from(value));
    }
    const image = Buffer.concat(chunks);
    const type = imageType(image);
    return type ? { image, type } : undefined;
  } catch {
    return undefined;
  }
}
