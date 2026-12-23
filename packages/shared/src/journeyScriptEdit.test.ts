import { describe, expect, it } from 'vitest';
import type { JourneyScript } from './journey.ts';
import { applyScriptEdits, isEditableScriptField, scriptChanged, scriptFieldName, SCRIPT_FIELD_MAX_CHARS } from './journeyScriptEdit.ts';

const script = (): JourneyScript => ({
  title: 'Lelah',
  shortTitle: 'Saat capek',
  caption: 'c',
  hashtags: [],
  evidences: [],
  beats: [
    { kind: 'hook', narration: 'Capek ya?', onScreen: 'Capek?' },
    { kind: 'verse', narration: 'Allah tidak membebani…', onScreen: 'Sesuai kesanggupan', arabic: 'لَا يُكَلِّفُ', translation: 'Allah tidak membebani', source: 'QS. Al-Baqarah: 286' },
  ],
  slides: [{ kind: 'cover', title: 'Capek?', body: 'Untukmu.' }],
});

const reader = (fields: Record<string, string>) => (name: string) => fields[name];

describe('applyScriptEdits', () => {
  it("takes the owner's words and keeps the Arabic and the parts left out of the form", () => {
    const result = applyScriptEdits(
      script(),
      reader({ [scriptFieldName.beat(0, 'narration')]: '  Lagi capek banget, ya?  ', [scriptFieldName.slide(0, 'body')]: 'Ini buat kamu.', [scriptFieldName.title]: 'Saat Lelah' }),
    );
    expect(result.problems).toEqual([]);
    expect(result.script?.title).toBe('Saat Lelah');
    expect(result.script?.beats[0].narration).toBe('Lagi capek banget, ya?');
    expect(result.script?.beats[1]).toMatchObject({ arabic: 'لَا يُكَلِّفُ', source: 'QS. Al-Baqarah: 286', narration: 'Allah tidak membebani…' });
    expect(result.script?.slides[0].body).toBe('Ini buat kamu.');
  });

  it('clears an optional source the owner emptied, and caps an over-long field', () => {
    const long = 'a'.repeat(SCRIPT_FIELD_MAX_CHARS.onScreen + 50);
    const result = applyScriptEdits(script(), reader({ [scriptFieldName.beat(1, 'source')]: ' ', [scriptFieldName.beat(0, 'onScreen')]: long }));
    expect(result.script?.beats[1].source).toBeUndefined();
    expect(result.script?.beats[0].onScreen).toHaveLength(SCRIPT_FIELD_MAX_CHARS.onScreen);
  });

  it("takes the owner's fix to a verse's meaning, and ignores a meaning sent for a beat without Arabic", () => {
    const result = applyScriptEdits(
      script(),
      reader({ [scriptFieldName.beat(1, 'translation')]: ' Allah tidak membebani seseorang ', [scriptFieldName.beat(0, 'translation')]: 'arti palsu' }),
    );
    expect(result.script?.beats[1].translation).toBe('Allah tidak membebani seseorang');
    expect(result.script?.beats[0].translation).toBeUndefined();
  });

  it('refuses empty narration, screen text, slide body or title, naming each', () => {
    const result = applyScriptEdits(script(), reader({ [scriptFieldName.beat(1, 'narration')]: '', [scriptFieldName.slide(0, 'body')]: '  ', [scriptFieldName.title]: '' }));
    expect(result.script).toBeUndefined();
    expect(result.problems).toEqual(['Judul tidak boleh kosong', 'Narasi adegan 2 tidak boleh kosong', 'Isi slide 1 tidak boleh kosong']);
  });
});

describe('scriptChanged', () => {
  it('tells whether anything was edited', () => {
    const before = script();
    expect(scriptChanged(before, applyScriptEdits(before, reader({})).script!)).toBe(false);
    expect(scriptChanged(before, applyScriptEdits(before, reader({ [scriptFieldName.beat(0, 'onScreen')]: 'Lelah?' })).script!)).toBe(true);
  });
});

describe('isEditableScriptField', () => {
  it('accepts the words of beats, slides and titles, and nothing else', () => {
    expect(['title', 'beat.0.narration', 'beat.12.onScreen', 'slide.3.body', 'beat.1.source', 'beat.2.translation'].every(isEditableScriptField)).toBe(true);
    expect(['beat.0.arabic', 'caption', 'beat.x.narration', 'beat.0.narration.extra', '__proto__'].some(isEditableScriptField)).toBe(false);
  });
});
