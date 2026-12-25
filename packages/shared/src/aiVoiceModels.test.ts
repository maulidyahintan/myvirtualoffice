import { describe, expect, it } from 'vitest';
import { MAX_VOICE_TONE_CHARS } from './constants.ts';
import { AI_VOICE_MODELS, aiVoiceBlock, chosenVoiceTone, cleanVoiceTone, aiVoicePrompt, aiVoiceUsageSummary, aiVoiceFor, aiVoiceModelLabel, aiVoiceModelOrder, episodeVoiceModel, lastAiVoiceProblem } from './aiVoiceModels.ts';

const [MAIN, OLDER] = AI_VOICE_MODELS;

describe('aiVoiceFor', () => {
  it("keeps Mamas's raised voice on the newest model and gives him a young voice on the older one", () => {
    expect(aiVoiceFor('mamas', MAIN)).toMatchObject({ voice: 'Achird', pitch: 4 });
    expect(aiVoiceFor('mamas', OLDER)).toMatchObject({ voice: 'Leda', pitch: 1.5 });
  });

  it('keeps the narrator on Vindemiatrix on the newest model and gives a more natural voice on the older one', () => {
    expect(aiVoiceFor('narrator', MAIN)).toMatchObject({ voice: 'Vindemiatrix', pitch: 0 });
    expect(aiVoiceFor('narrator', OLDER)).toMatchObject({ voice: 'Achernar', pitch: 0 });
  });

  it('keeps Mother on the same voice on both models', () => {
    expect(aiVoiceFor('mother', MAIN).voice).toBe(aiVoiceFor('mother', OLDER).voice);
  });

  it('gives Ali the lively voice a little higher on both models', () => {
    expect(aiVoiceFor('friend', MAIN)).toMatchObject({ voice: 'Sadachbia', pitch: 2 });
    expect(aiVoiceFor('friend', OLDER)).toMatchObject({ voice: 'Sadachbia', pitch: 2 });
  });

  it('keeps the same voice on both models for a speaker without a fallback', () => {
    expect(aiVoiceFor('mother', OLDER)).toEqual(aiVoiceFor('mother', MAIN));
  });
});

describe('episodeVoiceModel', () => {
  it('is the model recorded for an AI voice still in the episode', () => {
    expect(episodeVoiceModel({ audioPerScene: [null, 'audio/b.wav'], aiVoiceScenes: [false, true], aiVoiceModels: { 'audio/b.wav': OLDER } })).toBe(OLDER);
  });

  it('ignores a recording that replaced the AI voice', () => {
    expect(episodeVoiceModel({ audioPerScene: ['audio/a.wav'], aiVoiceScenes: [false], aiVoiceModels: { 'audio/a.wav': OLDER } })).toBeUndefined();
  });

  it('is unknown for older episodes that did not record the model', () => {
    expect(episodeVoiceModel({ audioPerScene: ['audio/a.wav'], aiVoiceScenes: [true] })).toBeUndefined();
  });
});

describe('aiVoiceModelOrder', () => {
  it('always tries the newest model first', () => {
    expect(aiVoiceModelOrder(AI_VOICE_MODELS)).toEqual([MAIN, OLDER]);
  });

  it('falls back to the older model only once the newest is used up today', () => {
    expect(aiVoiceModelOrder(AI_VOICE_MODELS, { exhausted: [MAIN] })).toEqual([OLDER]);
  });

  it('keeps an episode on its model and never mixes in the other one', () => {
    expect(aiVoiceModelOrder(AI_VOICE_MODELS, { episodeModel: MAIN, exhausted: [MAIN] })).toEqual([]);
    expect(aiVoiceModelOrder(AI_VOICE_MODELS, { episodeModel: OLDER })).toEqual([OLDER]);
  });

  it('tries only the model forced in the environment', () => {
    expect(aiVoiceModelOrder(AI_VOICE_MODELS, { forced: OLDER, exhausted: [OLDER] })).toEqual([OLDER]);
  });
});

describe('aiVoiceBlock', () => {
  it('blocks every episode once all models are used up today', () => {
    expect(aiVoiceBlock({ exhaustedAt: '2026-11-19T10:00:00Z' })).toEqual({ kind: 'all' });
  });

  it("blocks an episode whose own model is used up, even though the other model still has quota", () => {
    expect(aiVoiceBlock({ exhaustedModels: [MAIN] }, MAIN)).toEqual({ kind: 'episode-model', model: MAIN });
  });

  it('lets a new episode use the model that is left', () => {
    expect(aiVoiceBlock({ exhaustedModels: [MAIN] })).toBeUndefined();
    expect(aiVoiceBlock({ exhaustedModels: [MAIN] }, OLDER)).toBeUndefined();
  });
});

describe('aiVoiceModelLabel', () => {
  it('names the models the way the owner knows them', () => {
    expect(aiVoiceModelLabel(MAIN)).toBe('model utama');
    expect(aiVoiceModelLabel(OLDER)).toBe('model cadangan');
  });
});

describe('lastAiVoiceProblem', () => {
  const said = (message: string) => ({ by: 'pengisi-suara', message });

  it("is the AI voice helper's last message when it stopped early or failed", () => {
    const stop = '0 adegan diisi suara AI · berhenti: jatah habis';
    expect(lastAiVoiceProblem([said('Adegan 1 diisi suara AI (1/2)'), { by: 'pemilik', message: 'Minta' }, said(stop)])).toBe(stop);
  });

  it('is nothing when the last run went well, even after an earlier problem', () => {
    expect(lastAiVoiceProblem([said('berhenti: jatah habis'), said('2 adegan diisi suara AI · semua adegan sudah ada suaranya')])).toBeUndefined();
  });

  it('is nothing before the helper ever ran', () => {
    expect(lastAiVoiceProblem([{ by: 'pemilik', message: 'Naskah disetujui' }])).toBeUndefined();
  });
});

describe('aiVoiceBlock without a day-wide mark', () => {
  it('blocks every episode once each model is used up', () => {
    expect(aiVoiceBlock({ exhaustedModels: [MAIN, OLDER] })).toEqual({ kind: 'all' });
  });
});

describe('a whispered voice tone', () => {
  it.each([
    ['lembut, sedikit berbisik', 'lembut'],
    ['berbisik curiga', 'curiga'],
    ['takjub dan berbisik kagum', 'takjub, kagum'],
    ['bercerita tenang, berbisik di akhir', 'bercerita tenang'],
    ['bercerita seram dan misterius, suara sedikit berbisik menegangkan', 'bercerita seram, misterius, menegangkan'],
  ])('keeps only the other moods of "%s"', (tone, kept) => {
    expect(cleanVoiceTone(tone)).toBe(kept);
  });

  it('is no tone at all when it only whispers', () => {
    expect(cleanVoiceTone('berbisik')).toBeUndefined();
    expect(aiVoicePrompt('Gaya', 'Halo', 'berbisik')).toBe('Gaya: Halo');
  });

  it('leaves a tone without whispering as it is', () => {
    expect(cleanVoiceTone('sedih dan pelan')).toBe('sedih dan pelan');
  });
});

describe('aiVoiceUsageSummary', () => {
  it('counts the free voices of every key', () => {
    expect(aiVoiceUsageSummary({}, 2)).toContain('±20 suara per model per hari');
  });

  it("shows today's voices per model and which are used up", () => {
    const summary = aiVoiceUsageSummary({ modelRequests: { [MAIN]: 9, [OLDER]: 4 }, exhaustedModels: [MAIN] });
    expect(summary).toContain('model utama 9 (habis)');
    expect(summary).toContain('model cadangan 4');
    expect(summary).toContain('±10 suara per model per hari');
  });

  it('starts at zero on a new day', () => {
    expect(aiVoiceUsageSummary({})).toContain('model utama 0 · model cadangan 0');
  });
});

describe('aiVoicePrompt', () => {
  const STYLE = 'Bacakan dengan hangat dan pelan';

  it('uses only the speaker style when the scene has no tone', () => {
    expect(aiVoicePrompt(STYLE, 'Halo Mamas.')).toBe('Bacakan dengan hangat dan pelan: Halo Mamas.');
    expect(aiVoicePrompt(STYLE, 'Halo Mamas.', '   ')).toBe('Bacakan dengan hangat dan pelan: Halo Mamas.');
  });

  it('adds the scene tone while keeping the slow pace', () => {
    const prompt = aiVoicePrompt(STYLE, 'Ada monster!', '  bercerita   seram ');
    expect(prompt).toContain('nada bercerita seram');
    expect(prompt).toContain('tetap pelan dan jelas');
    expect(prompt.startsWith(STYLE)).toBe(true);
    expect(prompt.endsWith(': Ada monster!')).toBe(true);
  });

  it('cuts a very long tone short', () => {
    const prompt = aiVoicePrompt(STYLE, 'Ada monster!', 'x'.repeat(MAX_VOICE_TONE_CHARS + 20));
    expect(prompt).toContain(`nada ${'x'.repeat(MAX_VOICE_TONE_CHARS)},`);
  });
});

describe('cleanVoiceTone', () => {
  it('puts a typed tone on one short line', () => {
    expect(cleanVoiceTone('  bercerita\n seram ')).toBe('bercerita seram');
    expect(cleanVoiceTone('x'.repeat(MAX_VOICE_TONE_CHARS + 5))).toHaveLength(MAX_VOICE_TONE_CHARS);
  });

  it('turns an empty tone into none', () => {
    expect(cleanVoiceTone('   ')).toBeUndefined();
    expect(cleanVoiceTone(undefined)).toBeUndefined();
  });
});

describe('chosenVoiceTone', () => {
  it('prefers a typed tone over the picked one', () => {
    expect(chosenVoiceTone('kaget', '  gemetar ketakutan ')).toBe('gemetar ketakutan');
  });

  it('uses the picked tone when nothing is typed, and none when neither is given', () => {
    expect(chosenVoiceTone('kaget', '  ')).toBe('kaget');
    expect(chosenVoiceTone('', undefined)).toBe('');
  });
});
