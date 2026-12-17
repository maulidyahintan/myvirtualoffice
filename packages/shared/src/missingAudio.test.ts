import { describe, expect, it } from 'vitest';
import { forgetSceneAudio, missingAudioNote, missingSceneAudio } from './missingAudio.ts';
import type { Episode } from './types.ts';

const episode = (): Episode =>
  ({
    audioPerScene: ['audio/a-1.wav', null, 'audio/a-3.wav'],
    sceneOffsets: [0.4, null, 0],
    aiVoiceScenes: [true, false, true],
    aiVoiceModels: { 'audio/a-1.wav': 'gemini-x', 'audio/a-3.wav': 'gemini-x' },
  }) as unknown as Episode;

describe('missingSceneAudio', () => {
  it('lists the scenes whose recording file is gone, skipping empty scenes', () => {
    expect(missingSceneAudio(episode(), (f) => f === 'audio/a-3.wav')).toEqual([0]);
  });

  it('is empty when every recording is there or the episode has none', () => {
    expect(missingSceneAudio(episode(), () => true)).toEqual([]);
    expect(missingSceneAudio({}, () => false)).toEqual([]);
  });
});

describe('forgetSceneAudio', () => {
  it('clears the recording, its start offset and its AI-voice marks', () => {
    const ep = episode();
    forgetSceneAudio(ep, [0]);
    expect(ep.audioPerScene).toEqual([null, null, 'audio/a-3.wav']);
    expect(ep.sceneOffsets).toEqual([null, null, 0]);
    expect(ep.aiVoiceScenes).toEqual([false, false, true]);
    expect(ep.aiVoiceModels).toEqual({ 'audio/a-3.wav': 'gemini-x' });
  });
});

describe('missingAudioNote', () => {
  it('names the scenes counted from one', () => {
    expect(missingAudioNote([0, 2])).toBe('Suara adegan 1, 3 hilang dari folder audio. Isi ulang suaranya (rekam atau suara AI), lalu render lagi.');
  });
});
