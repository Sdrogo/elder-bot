import { describe, expect, it } from 'vitest';
import { LIFEPATHS, MERITS } from '../src/game/alpha2/background.js';
import { CLAN_INFO, CLAN_TRAITS } from '../src/game/alpha2/clans.js';
import {
  CLAN_DETAILS,
  CLAN_TRAIT_DETAILS,
  DISCIPLINE_DETAILS,
  LIFEPATH_DETAILS,
  MERIT_DETAILS,
  POWER_DETAILS,
} from '../src/game/alpha2/details.js';
import { DISCIPLINES, POWERS } from '../src/game/alpha2/disciplines.js';

describe('expanded details', () => {
  const cases: [string, string[], Record<string, string>][] = [
    ['lifepath', LIFEPATHS.map((l) => l.id), LIFEPATH_DETAILS],
    ['merit', MERITS.map((m) => m.id), MERIT_DETAILS],
    ['discipline', [...DISCIPLINES], DISCIPLINE_DETAILS],
    ['power', POWERS.map((p) => p.id), POWER_DETAILS],
    ['clan trait', CLAN_TRAITS.map((t) => t.id), CLAN_TRAIT_DETAILS],
  ];

  it.each(cases)('covers every %s and nothing else', (_, ids, details) => {
    expect(ids.filter((id) => !details[id]?.trim())).toEqual([]);
    expect(Object.keys(details).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it('explains the Beast, Curse and Frenzy of every clan that has them', () => {
    const clans = Object.entries(CLAN_INFO).filter(([, c]) => c.beast);
    expect(Object.keys(CLAN_DETAILS).sort()).toEqual(clans.map(([id]) => id).sort());
    for (const [id] of clans) {
      const d = CLAN_DETAILS[id]!;
      expect([d.beast, d.curse, d.frenzy].every((x) => x.trim())).toBe(true);
    }
  });
});
