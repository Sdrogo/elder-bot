// A stand-in for the Ex Libris bot API, for `npm run dev:panel` only (issue #168): it answers the
// /bot/v1 calls of src/exlibris/client.ts with sample Rooms, Tags and Documents, and the file
// host with a small picture, so the Document browser can be tried on this machine. The real bot
// never loads this file (src/index.ts passes the real fetch).
//
// Keys (any other key is refused, as Ex Libris refuses a wrong one):
//   exl_dev_collegata_0000000000  links and works
//   exl_dev_revocata_00000000000  links, then every call is refused: «the key is no longer accepted»
//   exl_dev_lenta_00000000000000  links, then the Documents take 12 s (the bot gives up at 10 s)

/** The keys the fake accepts, and how each behaves after linking. */
export const FAKE_KEYS = {
  ok: 'exl_dev_collegata_0000000000',
  revoked: 'exl_dev_revocata_00000000000',
  slow: 'exl_dev_lenta_00000000000000',
} as const;

const FILES = 'https://files.exlibris.world/dev';
/** A deterministic UUID (version 4 shape) from a small number, so the ids stay the same. */
const id = (kind: number, n: number) =>
  `${kind.toString(16).padStart(8, '0')}-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;

const ROMA = id(1, 1);
const VENEZIA = id(1, 2);
const VUOTA = id(1, 3);

const tag = (n: number, name: string, category: string | null, main: boolean) => ({
  id: id(2, n),
  name,
  category,
  main,
});
const TAGS = {
  png: tag(1, 'PNG', 'Tipo', true),
  luoghi: tag(2, 'Luoghi', 'Tipo', true),
  oggetti: tag(3, 'Oggetti', 'Tipo', true),
  fazioni: tag(4, 'Fazioni', 'Tipo', true),
  camarilla: tag(5, 'Camarilla', 'Setta', false),
  anarchici: tag(6, 'Anarchici', 'Setta', false),
  elisio: tag(7, 'Elisio', null, false),
};

interface FakeDocument {
  id: string;
  room_id: string;
  name: string;
  subtitle: string | null;
  visibility: 'room' | 'master' | 'private' | 'selective';
  tags: (typeof TAGS)[keyof typeof TAGS][];
  description: string;
  description_truncated: boolean;
  played_by: string | null;
  images: { id: string; url: string; is_favorite: boolean }[];
}

const doc = (
  n: number,
  room: string,
  name: string,
  subtitle: string | null,
  tags: FakeDocument['tags'],
  extra: Partial<FakeDocument> = {},
): FakeDocument => ({
  id: id(3, n),
  room_id: room,
  name,
  subtitle,
  visibility: 'room',
  tags,
  description: `${name}: una figura delle notti di Roma. Il testo è di prova e serve solo a vedere come si legge una descrizione lunga, tagliata a due righe nella colonna di In onda.`,
  description_truncated: false,
  played_by: null,
  images: [{ id: id(4, n), url: `${FILES}/${n}.png`, is_favorite: true }],
  ...extra,
});

/** Roma by Night: 37 Documents (more than one page of 24), every case the browser draws. */
const ROMA_DOCS: FakeDocument[] = [
  doc(1, ROMA, 'Principe Giovanni Orsini', 'Ventrue · Principe di Roma', [
    TAGS.png,
    TAGS.camarilla,
  ]),
  doc(
    2,
    ROMA,
    'La Contessa Isabella Maria Vittoria de’ Medici-Sforza di Montefeltro, Custode dell’Elisio del Quirinale',
    'Toreador · Harpy',
    [TAGS.png, TAGS.elisio],
  ),
  doc(3, ROMA, 'Lo Sceriffo', 'Brujah · Sceriffo', [TAGS.png, TAGS.camarilla], {
    visibility: 'master',
  }),
  doc(4, ROMA, 'Fratello Anselmo', 'Nosferatu', [TAGS.png], {
    visibility: 'selective',
    images: [],
    played_by: 'Luca',
  }),
  doc(5, ROMA, 'Il diario di Bruno', null, [TAGS.oggetti], { visibility: 'private' }),
  doc(6, ROMA, 'Palazzo Orsini', 'Rione Parione', [TAGS.luoghi]),
  doc(7, ROMA, 'Gli Anarchici del Testaccio', null, [TAGS.fazioni, TAGS.anarchici]),
];
const PLACES = ['Catacombe di San Callisto', 'Il Mitreo', 'Ponte Sisto', 'Villa Borghese'];
for (let n = 8; n <= 37; n += 1) {
  const kind = n % 3 === 0 ? TAGS.luoghi : n % 3 === 1 ? TAGS.png : TAGS.oggetti;
  const name =
    kind === TAGS.luoghi
      ? `${PLACES[n % PLACES.length]} ${n}`
      : kind === TAGS.png
        ? `Ghoul numero ${n}`
        : `Reliquia ${n}`;
  ROMA_DOCS.push(doc(n, ROMA, name, kind === TAGS.png ? 'Ghoul' : null, [kind]));
}

const VENEZIA_DOCS: FakeDocument[] = [
  doc(101, VENEZIA, 'Il Doge della Notte', 'Lasombra', [TAGS.png]),
  doc(102, VENEZIA, 'Ca’ d’Oro', 'Canal Grande', [TAGS.luoghi]),
];

const ROOMS = [
  { id: ROMA, name: 'Roma by Night', image_url: null, role: 'master' },
  { id: VENEZIA, name: 'Venezia, Carnevale delle Ombre', image_url: null, role: 'master' },
  { id: VUOTA, name: 'Stanza vuota', image_url: null, role: 'player' },
];
const DOCS: Record<string, FakeDocument[]> = { [ROMA]: ROMA_DOCS, [VENEZIA]: VENEZIA_DOCS };
const ROOM_TAGS: Record<string, FakeDocument['tags']> = {
  [ROMA]: Object.values(TAGS),
  [VENEZIA]: [TAGS.png, TAGS.luoghi],
};

/** A 1×1 PNG: what the bot downloads when a Document goes on air. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8+P9/PQAJYgN6BOKpFgAAAABJRU5ErkJggg==',
  'base64',
);

const wait = (ms: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** The fake: the Ex Libris API for the three keys above, a picture for any file link. */
export const fakeExLibris: typeof fetch = async (input, init) => {
  const url = new URL(String(input));
  if (url.hostname.startsWith('files')) {
    return new Response(PNG, { status: 200, headers: { 'Content-Type': 'image/png' } });
  }
  const key = (new Headers(init?.headers).get('authorization') ?? '').replace(/^Bearer /, '');
  if (!Object.values(FAKE_KEYS).includes(key as never)) return new Response('{}', { status: 401 });
  const path = url.pathname.replace(/^\/bot\/v1/, '');
  if (path === '/me') return Response.json({ id: id(9, 1), display_name: 'morgana' });
  if (key === FAKE_KEYS.revoked) return new Response('{}', { status: 401 });
  if (path === '/rooms') return Response.json(ROOMS);

  const tags = /^\/rooms\/([^/]+)\/tags$/.exec(path);
  if (tags) return Response.json(ROOM_TAGS[tags[1]!] ?? []);

  const one = /^\/rooms\/([^/]+)\/documents\/([^/]+)$/.exec(path);
  if (one) {
    const found = (DOCS[one[1]!] ?? []).find((d) => d.id === one[2]);
    return found ? Response.json(found) : new Response('{}', { status: 404 });
  }

  const list = /^\/rooms\/([^/]+)\/documents$/.exec(path);
  if (list) {
    if (key === FAKE_KEYS.slow) await wait(12_000, init?.signal);
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    const tag = url.searchParams.get('tag');
    const limit = Number(url.searchParams.get('limit') ?? 24);
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const found = (DOCS[list[1]!] ?? []).filter(
      (d) =>
        (!q || `${d.name} ${d.subtitle ?? ''}`.toLowerCase().includes(q)) &&
        (!tag || d.tags.some((t) => t.id === tag)),
    );
    return Response.json({ total: found.length, items: found.slice(offset, offset + limit) });
  }
  return new Response('{}', { status: 404 });
};
