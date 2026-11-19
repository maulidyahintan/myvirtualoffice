import { describe, expect, it } from 'vitest';
import { AI_VOICE_MODELS, aiVoiceFor, aiVoiceModelOrder, episodeVoiceModel } from './aiVoiceModels.ts';

const [MAIN, OLDER] = AI_VOICE_MODELS;

describe('aiVoiceFor', () => {
  it("keeps Mamas's raised voice on the newest model and gives him a young voice on the older one", () => {
    expect(aiVoiceFor('mamas', MAIN)).toMatchObject({ voice: 'Achird', pitch: 4 });
    expect(aiVoiceFor('mamas', OLDER)).toMatchObject({ voice: 'Leda', pitch: 1.5 });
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
