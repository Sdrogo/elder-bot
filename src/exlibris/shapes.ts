// What the panel takes from Ex Libris answers. Every field is checked and cut to size, so the
// browser never gets more than it draws, and a changed or odd answer can't break the page.

/** The only hosts a file link may point to (Garage S3 behind signed links). */
export const FILE_HOSTS = ['files.exlibris.world', 'files-staging.exlibris.world'] as const;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const VISIBILITIES = ['room', 'master', 'private', 'selective'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export interface RoomInfo {
  id: string;
  name: string;
  imageUrl: string | null;
  role: 'master' | 'player';
}

export interface TagInfo {
  id: string;
  name: string;
  category: string | null;
  main: boolean;
}

export interface DocumentCard {
  id: string;
  roomId: string;
  name: string;
  subtitle: string | null;
  visibility: Visibility;
  tags: TagInfo[];
  description: string;
  descriptionTruncated: boolean;
  playedBy: string | null;
  images: { id: string; url: string; favorite: boolean }[];
}

const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const text = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' ? v.slice(0, max) : undefined;

const nullable = (v: unknown, max: number): string | null => text(v, max) || null;

/** An https link on one of Ex Libris's file hosts, no credentials, default port; else null. */
export function fileUrl(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 2048) return null;
  try {
    const url = new URL(v);
    const ok =
      url.protocol === 'https:' &&
      (FILE_HOSTS as readonly string[]).includes(url.hostname) &&
      !url.username &&
      !url.password &&
      url.port === '';
    return ok ? url.href : null;
  } catch {
    return null;
  }
}

export function cleanRooms(body: unknown): RoomInfo[] {
  if (!Array.isArray(body)) return [];
  const rooms: RoomInfo[] = [];
  for (const item of body.slice(0, 200)) {
    const r = record(item);
    const name = text(r.name, 120);
    if (typeof r.id !== 'string' || !UUID.test(r.id) || !name) continue;
    rooms.push({
      id: r.id,
      name,
      imageUrl: fileUrl(r.image_url),
      role: r.role === 'master' ? 'master' : 'player',
    });
  }
  return rooms;
}

export function cleanTags(body: unknown): TagInfo[] {
  if (!Array.isArray(body)) return [];
  const tags: TagInfo[] = [];
  for (const item of body.slice(0, 500)) {
    const t = record(item);
    const name = text(t.name, 60);
    if (typeof t.id !== 'string' || !UUID.test(t.id) || !name) continue;
    tags.push({ id: t.id, name, category: nullable(t.category, 60), main: t.main === true });
  }
  return tags;
}

export function cleanCard(item: unknown): DocumentCard | undefined {
  const d = record(item);
  const name = text(d.name, 200);
  if (typeof d.id !== 'string' || !UUID.test(d.id) || !name) return undefined;
  if (typeof d.room_id !== 'string' || !UUID.test(d.room_id)) return undefined;
  const visibility = VISIBILITIES.find((v) => v === d.visibility);
  if (!visibility) return undefined;
  const images = (Array.isArray(d.images) ? d.images : []).slice(0, 20).flatMap((i) => {
    const img = record(i);
    const url = fileUrl(img.url);
    return url && typeof img.id === 'string' && UUID.test(img.id)
      ? [{ id: img.id, url, favorite: img.is_favorite === true }]
      : [];
  });
  return {
    id: d.id,
    roomId: d.room_id,
    name,
    subtitle: nullable(d.subtitle, 200),
    visibility,
    tags: cleanTags(d.tags).slice(0, 30),
    description: text(d.description, 1000) ?? '',
    descriptionTruncated: d.description_truncated === true,
    playedBy: nullable(d.played_by, 120),
    images,
  };
}

export function cleanDocuments(body: unknown): { total: number; items: DocumentCard[] } {
  const b = record(body);
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 100).flatMap((i) => {
    const card = cleanCard(i);
    return card ? [card] : [];
  });
  const total =
    Number.isInteger(b.total) && (b.total as number) >= 0 ? (b.total as number) : items.length;
  return { total, items };
}
