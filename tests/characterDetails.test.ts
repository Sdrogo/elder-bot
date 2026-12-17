// The character's details at the wizard's last step (issue #140): the Player Packet's Character
// Details (p. 56, Step 9) plus Concept and Ambition, all optional, kept with the draft and the sheet.

import { describe, expect, it } from 'vitest';
import { CHARACTER_DETAILS, cleanDetail, evaluate } from '../src/game/creation.js';
import { detailsError, parseDraft } from '../src/game/draft.js';
import { brujah } from './fixtures/sheets.js';

const filled = {
  concept: 'Pugile di strada che non sa perdere',
  ambition: 'Riprendersi la palestra del padre',
  apparentAge: 'Sui trenta',
  actualAge: '52 anni',
  nostalgicDecade: 'Gli anni Novanta',
  notes: 'Una cicatrice sul sopracciglio.\nFuma anche se non serve più.',
};

describe('character details (#140)', () => {
  it('has the six optional fields with their limits: 80 for a line, 500 for the note', () => {
    expect(CHARACTER_DETAILS).toEqual([
      { key: 'concept', max: 80 },
      { key: 'ambition', max: 80 },
      { key: 'apparentAge', max: 80 },
      { key: 'actualAge', max: 80 },
      { key: 'nostalgicDecade', max: 80 },
      { key: 'notes', max: 500, multiline: true },
    ]);
  });

  it('keeps them with the draft, as written', () => {
    const d = parseDraft({ ...brujah(), ...filled })!;
    expect(d).toMatchObject(filled);
  });

  it('opens a draft saved before them with the fields empty, and asks for none of them', () => {
    // The old shape: a draft as JSON without any of the six keys.
    const old = parseDraft(JSON.parse(JSON.stringify(brujah())))!;
    for (const { key } of CHARACTER_DETAILS) expect(old).not.toHaveProperty(key);
    // All optional: a complete sheet stays complete without them.
    expect(evaluate(old).complete).toBe(true);
  });

  it('strips control characters; a line keeps no line breaks, the note keeps them', () => {
    expect(cleanDetail('Pugile\u0000 di\tstrada\u0007', false)).toBe('Pugile di strada');
    expect(cleanDetail('Una\r\nriga\nsola', false)).toBe('Una riga sola');
    expect(cleanDetail('Prima\r\nseconda\u001b[31m\n\nterza', true)).toBe(
      'Prima\nseconda[31m\n\nterza',
    );
    // Direction overrides would turn the text around on screen.
    expect(cleanDetail('abc\u202Edef\u2066', false)).toBe('abcdef');
    expect(cleanDetail('\u0085\u009f  ', false)).toBe('');
    // Invisible characters and Unicode line separators (security review of #148): a field
    // made only of them is empty, and a one-line field gets no hidden line break.
    expect(cleanDetail('\u200b\u200c\u200d\ufeff', false)).toBe('');
    expect(cleanDetail('a\u200eb\u200fc\u061cd', false)).toBe('abcd');
    expect(cleanDetail('una\u2028riga\u2029sola', false)).toBe('una riga sola');
    expect(cleanDetail('prima\u2028seconda', true)).toBe('prima\nseconda');
    const d = parseDraft({ ...brujah(), concept: '  Pugile\u0000  ', notes: 'a\u0008\nb' })!;
    expect(d.concept).toBe('Pugile');
    expect(d.notes).toBe('a\nb');
  });

  it('drops empty and non-text values instead of keeping them', () => {
    const d = parseDraft({
      ...brujah(),
      concept: '   ',
      ambition: 42,
      apparentAge: ['x'],
      actualAge: '',
      nostalgicDecade: null,
      notes: '\u0000',
    })!;
    for (const { key } of CHARACTER_DETAILS) expect(d).not.toHaveProperty(key);
  });

  it('names the first field over its limit, counted after cleaning', () => {
    expect(detailsError({ ...brujah(), ...filled })).toBeUndefined();
    expect(detailsError({ ...brujah(), concept: 'x'.repeat(80) })).toBeUndefined();
    expect(detailsError({ ...brujah(), concept: 'x'.repeat(81) })).toBe('concept');
    expect(detailsError({ ...brujah(), nostalgicDecade: 'x'.repeat(81) })).toBe('nostalgicDecade');
    expect(detailsError({ ...brujah(), notes: 'x'.repeat(500) })).toBeUndefined();
    expect(detailsError({ ...brujah(), notes: 'x'.repeat(501) })).toBe('notes');
    // Control characters don't count: they are not kept.
    expect(
      detailsError({ ...brujah(), ambition: 'x'.repeat(80) + '\u0000\u0000' }),
    ).toBeUndefined();
    // Not an object, or no details: nothing to refuse here (parseDraft decides the rest).
    expect(detailsError(undefined)).toBeUndefined();
    expect(detailsError({ tier: 'neonate' })).toBeUndefined();
  });
});
