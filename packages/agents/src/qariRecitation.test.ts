import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-qari-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ maxAutoRevisions: 2, timeZone: 'Asia/Jakarta' }));

const REPEATED_WAV = Buffer.from('repeated-wav');
const ffmpeg = vi.fn(async (args: string[]) => {
  fs.writeFileSync(args.at(-1)!, REPEATED_WAV);
  return '';
});
vi.mock('./render.ts', () => ({ ffmpeg: (args: string[]) => ffmpeg(args) }));

const { downloadQariVerse, fillQariRecitations } = await import('./qariRecitation.ts');
const { getEpisode, saveEpisode, paths, qariInProgress, recordedQari, setQariProgress } = await import('@kantor/shared');
type Episode = import('@kantor/shared').Episode;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const MP3 = Buffer.from('mp3-bytes');
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  ffmpeg.mockClear();
  fetchMock.mockImplementation(async () => new Response(new Uint8Array(MP3), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

function episode(id: string, overrides: Partial<Episode> = {}, repetitions = 1): Episode {
  const verse = (number: number) => ({ number, arabic: '', latin: '', meaning: '', background: 'dawn' as const, moods: [] });
  return {
    id,
    created: '2026-12-23T01:00:00Z',
    modified: '2026-12-23T01:00:00Z',
    status: 'needs_audio',
    revisionCount: 0,
    log: [],
    idea: {
      title: 'Hafalan',
      series: 'memorization',
      age: '1-10',
      moralMessage: '',
      type: 'memorization',
      memorization: { surah: 98, surahName: 'Al-Bayyinah', verseFrom: 1, verseTo: 2, repetitions, basmalah: true },
      reason: '',
      references: [],
      format: 'standard',
    },
    memorization: { surahName: 'Al-Bayyinah', surahMeaning: 'Bukti Nyata', verses: [verse(0), verse(1), verse(2)], segmentStarts: [0, 5, 10] },
    ...overrides,
  } as Episode;
}

const audioPath = (file: string) => path.join(paths.videoPkg(), 'public', file);
const lastLog = (id: string) => getEpisode(id).log.at(-1)?.message;

describe('downloadQariVerse', () => {
  it('returns the bytes of the verse file', async () => {
    await expect(downloadQariVerse(98, 1, 'husary')).resolves.toEqual(MP3);
    expect(fetchMock.mock.calls[0][0]).toBe('https://everyayah.com/data/Husary_128kbps/098001.mp3');
  });

  it('names the verse when the server refuses', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 404 }));
    await expect(downloadQariVerse(98, 3, 'husary')).rejects.toThrow('98:3 gagal diunduh (HTTP 404)');
  });
});

describe('fillQariRecitations', () => {
  it('fills every empty verse with the mp3 and switches to per-verse recording', async () => {
    saveEpisode(episode('qari-all'));

    await fillQariRecitations('qari-all');

    const ep = getEpisode('qari-all');
    expect(ep.recordingMode).toBe('per-scene');
    expect(ep.audioPerScene).toHaveLength(3);
    for (const file of ep.audioPerScene!) expect(fs.readFileSync(audioPath(file!))).toEqual(MP3);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://everyayah.com/data/Husary_128kbps/001001.mp3',
      'https://everyayah.com/data/Husary_128kbps/098001.mp3',
      'https://everyayah.com/data/Husary_128kbps/098002.mp3',
    ]);
    expect(ep.memorization?.segmentStarts).toBeUndefined();
    expect(ffmpeg).not.toHaveBeenCalled();
    expect(lastLog('qari-all')).toMatch(/3 ayat diisi bacaan/);
  });

  it('keeps the verses the owner already recorded', async () => {
    saveEpisode(episode('qari-keep', { recordingMode: 'per-scene', audioPerScene: [null, 'audio/own.m4a', null] }));

    await fillQariRecitations('qari-keep');

    const ep = getEpisode('qari-keep');
    expect(ep.audioPerScene?.[1]).toBe('audio/own.m4a');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('reads with the chosen qari and names the file after them', async () => {
    saveEpisode(episode('qari-chosen'));

    await fillQariRecitations('qari-chosen', 'alafasy');

    expect(fetchMock.mock.calls.every(([url]) => String(url).includes('/Alafasy_128kbps/'))).toBe(true);
    expect(getEpisode('qari-chosen').audioPerScene?.map(recordedQari)).toEqual(['alafasy', 'alafasy', 'alafasy']);
  });

  it('goes on with the qari already heard in the episode when none is chosen', async () => {
    saveEpisode(episode('qari-same', { recordingMode: 'per-scene', audioPerScene: ['audio/x-adegan-1-qari-sudais-mb1.mp3', null, null] }));

    await fillQariRecitations('qari-same');

    expect(getEpisode('qari-same').audioPerScene?.map(recordedQari)).toEqual(['sudais', 'sudais', 'sudais']);
  });

  it('repeats each verse but reads the basmalah once', async () => {
    saveEpisode(episode('qari-repeat', {}, 3));

    await fillQariRecitations('qari-repeat');

    const ep = getEpisode('qari-repeat');
    expect(ffmpeg).toHaveBeenCalledTimes(2);
    expect(ffmpeg.mock.calls[0][0].filter((arg) => arg === '-i')).toHaveLength(3);
    const [basmalah, ...verses] = ep.audioPerScene!;
    expect(fs.readFileSync(audioPath(basmalah!))).toEqual(MP3);
    expect(verses).toHaveLength(2);
    for (const file of verses) {
      expect(file).toMatch(/\.wav$/);
      expect(fs.readFileSync(audioPath(file!))).toEqual(REPEATED_WAV);
    }
  });

  it('stops at a failed download and keeps the verses filled before it', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(new Uint8Array(MP3), { status: 200 }))
      .mockResolvedValueOnce(new Response('', { status: 500 }));
    saveEpisode(episode('qari-fail'));

    await fillQariRecitations('qari-fail');

    const ep = getEpisode('qari-fail');
    expect(ep.audioPerScene).toEqual([expect.stringContaining('qari'), null, null]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(ep.log.map((l) => l.message)).toContainEqual(expect.stringMatching(/berhenti di ayat 1/));
  });

  it('shows the verse being fetched and clears it when every verse is filled', async () => {
    const seen: (number | undefined)[] = [];
    fetchMock.mockImplementation(async () => {
      seen.push(qariInProgress('qari-progress'));
      return new Response(new Uint8Array(MP3), { status: 200 });
    });
    saveEpisode(episode('qari-progress'));

    await fillQariRecitations('qari-progress');

    expect(seen).toEqual([0, 1, 2]);
    expect(qariInProgress('qari-progress')).toBeUndefined();
  });

  it('clears the progress of the click when the run cannot start or a download fails', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500 }));
    saveEpisode(episode('qari-clear-fail'));
    saveEpisode(episode('qari-clear-whole', { audioFile: 'audio/whole.mp3' }));

    for (const id of ['qari-clear-fail', 'qari-clear-whole']) {
      setQariProgress(id, 0);
      await fillQariRecitations(id);
      expect(qariInProgress(id)).toBeUndefined();
    }
  });

  it('only logs why when the episode has a whole recording', async () => {
    saveEpisode(episode('qari-whole', { audioFile: 'audio/whole.mp3' }));

    await fillQariRecitations('qari-whole');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(getEpisode('qari-whole').audioPerScene).toBeUndefined();
    expect(lastLog('qari-whole')).toMatch(/mode rekam per ayat/);
  });
});
