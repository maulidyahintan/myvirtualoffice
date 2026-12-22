import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FPS, JOURNEY_BREATH_SECONDS, type JourneyPost } from '@kantor/shared';
import { illustrationUrls, placedVoices, renderJourneyCarousel, slideFile, voiceMixArgs } from './journeyRender.ts';

const post = (audio: (string | null)[], seconds: (number | null)[]): JourneyPost => ({
  id: 'journey-r',
  status: 'rendering',
  created: '',
  updated: '',
  idea: { theme: 't', feeling: 'f', angle: 'a', evidence: 'e' },
  script: {
    title: 't',
    beats: audio.map((_, i) => ({ kind: 'story' as const, narration: `kalimat ${i}`, onScreen: 'x' })),
    evidences: [],
    slides: [],
    caption: '',
    hashtags: [],
    shortTitle: '',
  },
  audio,
  audioSeconds: seconds,
  log: [],
});

describe('placedVoices', () => {
  it('starts each voice where its beat starts, after the voice and breath before it', () => {
    const voices = placedVoices(post(['a.wav', 'b.wav'], [2, 3]), '/dir');
    const breathFrames = Math.round(JOURNEY_BREATH_SECONDS * FPS);
    expect(voices).toEqual([
      { file: '/dir/a.wav', startMs: 0 },
      { file: '/dir/b.wav', startMs: Math.round(((2 * FPS + breathFrames) / FPS) * 1000) },
    ]);
  });

  it('skips beats without a voice', () => {
    expect(placedVoices(post([null, 'b.wav'], [null, 3]), '/dir').map((v) => v.file)).toEqual(['/dir/b.wav']);
  });
});

describe('voiceMixArgs', () => {
  it('delays every voice to its start, mixes and normalizes them, and keeps the video as is', () => {
    const args = voiceMixArgs('silent.mp4', [{ file: 'a.wav', startMs: 0 }, { file: 'b.wav', startMs: 2600 }], 'out.mp4');
    expect(args.slice(0, 8)).toEqual(['-hide_banner', '-y', '-i', 'silent.mp4', '-i', 'a.wav', '-i', 'b.wav']);
    const filter = args[args.indexOf('-filter_complex') + 1];
    expect(filter).toBe('[1:a]adelay=0|0[v0];[2:a]adelay=2600|2600[v1];[v0][v1]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[voice]');
    expect(args).toEqual(expect.arrayContaining(['-map', '0:v', '[voice]', '-c:v', 'copy', '-ar', '48000']));
    expect(args.at(-1)).toBe('out.mp4');
  });
});

describe('slideFile', () => {
  it('numbers slides so they sort in order', () => {
    expect(slideFile(3)).toBe('slide-03.jpg');
    expect(slideFile(10)).toBe('slide-10.jpg');
  });
});

describe('illustrationUrls', () => {
  it('embeds each drawn picture and leaves beats without one empty', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-pictures-'));
    fs.writeFileSync(path.join(dir, 'a.jpg'), 'jpg');
    const urls = illustrationUrls({ ...post(['x', 'y', 'z'], [1, 1, 1]), illustrations: ['a.jpg', null, 'missing.jpg'] }, dir);
    expect(urls).toEqual([`data:image/jpeg;base64,${Buffer.from('jpg').toString('base64')}`, null, null]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('is empty for a post without pictures', () => {
    expect(illustrationUrls(post(['x'], [1]), '/nowhere')).toEqual([]);
  });
});

describe('renderJourneyCarousel', () => {
  it('refuses a post without a script before drawing anything', async () => {
    await expect(renderJourneyCarousel('journey-tidak-ada-zzzz')).rejects.toThrow('belum punya naskah');
  });
});
