import { describe, expect, it } from 'vitest';
import { FLAWS, LIFEPATHS, MERITS, PATHS, SIRES } from '../src/game/alpha2/background.js';
import { CLAN_INFO, CLAN_TRAITS } from '../src/game/alpha2/clans.js';
import {
  CLAN_DETAILS,
  CLAN_TRAIT_DETAILS,
  DISCIPLINE_DETAILS,
  LIFEPATH_DETAILS,
  MERIT_DETAILS,
  POWER_DETAILS,
} from '../src/game/alpha2/details.js';
import { RESOURCE_INFO, SKILL_INFO } from '../src/game/alpha2/core.js';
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

describe('short summaries in English', () => {
  // The panel follows the browser's language (FR-L2, issue #119 AC21): every summary the creation
  // wizard shows next to a name has an English line beside the Italian one.
  const lists: [string, { name: string; it: string; en: string }[]][] = [
    ['clan', Object.values(CLAN_INFO)],
    ['clan trait', [...CLAN_TRAITS]],
    ['sire', [...SIRES]],
    ['lifepath', [...LIFEPATHS]],
    ['merit', [...MERITS]],
    ['path', [...PATHS]],
    ['flaw', [...FLAWS]],
    ['skill', Object.values(SKILL_INFO)],
    ['resource', Object.values(RESOURCE_INFO)],
    ['power', [...POWERS]],
  ];
  it.each(lists)('every %s has an English summary that is not the Italian one', (_, items) => {
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.en.trim(), item.name).not.toBe('');
      expect(item.en, item.name).not.toBe(item.it);
    }
  });
});
