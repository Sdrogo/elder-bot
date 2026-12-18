import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Which frames the OBS scene draws again on a new state (#135, AC7): `sceneChanges` in
 * overlay/static/common.js. null means every frame (AC2); otherwise the keys of the frames whose
 * own data changed ('pg:<id>', 'storyteller', 'roll'), and the others are left as they are (AC1).
 */
type State = Record<string, unknown> & {
  stage: Record<string, unknown>;
  chronicle: Record<string, unknown> | null;
  characters: Record<string, unknown>[];
};
interface Elder {
  sceneChanges(before: State | null, now: State): Set<string> | null;
}

function load(): Elder {
  const code = readFileSync(new URL('../overlay/static/common.js', import.meta.url), 'utf8');
  const win: { ELDER?: Elder } = {};
  new Function('window', 'document', code)(win, {});
  return win.ELDER!;
}
const E = load();

const character = (id: string, health = 7) => ({
  id,
  name: id,
  clan: 'brujah',
  health: { max: 8, current: health, baneful: 0 },
  vitae: { max: 10, current: 7 },
  willpower: { max: 6, current: 4 },
  humanity: { rank: 7, violations: 0 },
  hunger: 1,
  cam: null,
  portrait: null,
  portraitCrop: null,
  frame: { look: null, color: null },
  player: null,
});

/** A scene as the server sends it (overlayView), with two characters. */
function scene(): State {
  return {
    stage: {
      width: 1920,
      height: 1080,
      layout: 'grid',
      rollBox: true,
      background: null,
      cam: null,
      transition: 'slide',
      transitionMs: 600,
      grid: { cols: 32, rows: 18 },
      custom: null,
      frame: { theme: 'reliq', motion: 'comet' },
    },
    screen: null,
    music: null,
    roll: null,
    document: null,
    rolls: [],
    chronicle: {
      slug: 'notti',
      name: 'Notti',
      sect: 'camarilla',
      masquerade: 2,
      storyteller: null,
    },
    characters: [character('bruno'), character('lucrezia')],
  };
}
/** The same scene, changed by `change`: a deep copy, as each stream event is a new object. */
function changed(change: (s: State) => void): State {
  const s = structuredClone(scene());
  change(s);
  return s;
}
const keys = (r: Set<string> | null) => (r === null ? null : [...r].sort());

describe('which frames the OBS scene draws again (#135)', () => {
  it('draws everything the first time and after a scene with no Chronicle', () => {
    expect(E.sceneChanges(null, scene())).toBeNull();
    expect(E.sceneChanges({ ...scene(), chronicle: null }, scene())).toBeNull();
  });

  it('draws nothing again when the state is the same', () => {
    expect(keys(E.sceneChanges(scene(), scene()))).toEqual([]);
  });

  it('draws again only the frame of the character whose trackers changed (AC1)', () => {
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.characters[1]!.health = { max: 8, current: 3, baneful: 0 })),
        ),
      ),
    ).toEqual(['pg:lucrezia']);
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.characters[0]!.hunger = 4)),
        ),
      ),
    ).toEqual(['pg:bruno']);
  });

  it("draws again a character's frame for anything shown on it: name, webcam, portrait, own theme, player", () => {
    const edits: ((c: Record<string, unknown>) => void)[] = [
      (c) => (c.name = 'Bruno il Rosso'),
      (c) => (c.clan = 'gangrel'),
      (c) => (c.cam = 'abc'),
      (c) => (c.portrait = 't2'),
      (c) => (c.portraitCrop = { cam: { x: 0, y: 0, w: 1, h: 1 } }),
      (c) => (c.frame = { look: { theme: 'noir' }, color: null }),
      (c) => (c.frame = { look: null, color: '#112233' }),
      (c) => (c.player = 'Dev Giocatore'),
    ];
    for (const edit of edits) {
      expect(
        keys(
          E.sceneChanges(
            scene(),
            changed((s) => edit(s.characters[0]!)),
          ),
        ),
        String(edit),
      ).toEqual(['pg:bruno']);
    }
  });

  it("draws again the Storyteller's frame for the Masquerade and the Storyteller's name", () => {
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.chronicle!.masquerade = 3)),
        ),
      ),
    ).toEqual(['storyteller']);
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.chronicle!.storyteller = 'Dev')),
        ),
      ),
    ).toEqual(['storyteller']);
  });

  it('draws again the roll box for a roll, a Document or the last rolls', () => {
    const roll = { at: 5, label: 'Forza', sides: [], tone: 'win' };
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.roll = roll)),
        ),
      ),
    ).toEqual(['roll']);
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.document = { at: 1, name: 'Lettera' })),
        ),
      ),
    ).toEqual(['roll']);
    expect(
      keys(
        E.sceneChanges(
          scene(),
          changed((s) => (s.rolls = [roll])),
        ),
      ),
    ).toEqual(['roll']);
  });

  it('draws again several frames when several changed in one update', () => {
    const r = E.sceneChanges(
      scene(),
      changed((s) => {
        s.characters[0]!.hunger = 3;
        s.chronicle!.masquerade = 5;
      }),
    );
    expect(keys(r)).toEqual(['pg:bruno', 'storyteller']);
  });

  it('draws every frame again for a change that touches them all (AC2)', () => {
    const all: ((s: State) => void)[] = [
      // A new theme on the table, another layout, size, roll box or saved layout.
      (s) => (s.stage.frame = { theme: 'noir', motion: 'comet' }),
      (s) => (s.stage.layout = 'stage'),
      (s) => ((s.stage.width = 2560), (s.stage.height = 1440)),
      (s) => (s.stage.rollBox = false),
      (s) => (s.stage.custom = { name: 'Mio', items: {} }),
      (s) => (s.stage.grid = { cols: 16, rows: 9 }),
      // The Storyteller's webcam, the Chronicle on air and its sect (every frame's colour).
      (s) => (s.stage.cam = 'st-cam'),
      (s) => (s.chronicle!.slug = 'altra'),
      (s) => (s.chronicle!.sect = 'anarch'),
      // A player joining, leaving, or the order changing.
      (s) => s.characters.push(character('isotta')),
      (s) => s.characters.pop(),
      (s) => s.characters.reverse(),
      (s) => (s.characters[1]!.id = 'lucrezia-2'),
    ];
    for (const change of all) {
      expect(E.sceneChanges(scene(), changed(change)), String(change)).toBeNull();
    }
  });

  it('draws nothing again for what is not on the frames: music, screens, background, transition', () => {
    const none: ((s: State) => void)[] = [
      (s) => (s.music = { track: { id: 'x', title: 'Song' }, settings: {} }),
      (s) => (s.screen = { kind: 'pause' }),
      (s) => (s.stage.background = 'bg2'),
      (s) => (s.stage.transition = 'fade'),
      (s) => (s.stage.transitionMs = 900),
      (s) => (s.chronicle!.name = 'Notti di Prova'),
    ];
    for (const change of none) {
      expect(keys(E.sceneChanges(scene(), changed(change))), String(change)).toEqual([]);
    }
  });
});
