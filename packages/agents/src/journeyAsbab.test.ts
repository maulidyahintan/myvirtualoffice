import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'journey-asbab-'));
process.env.KANTOR_ROOT = root;
const runAgent = vi.fn();
const writeJourney = vi.fn();
const writeLongVideo = vi.fn();
vi.mock('./run-agent.ts', () => ({ runAgent: (spec: unknown) => runAgent(spec) }));
vi.mock('./journey.ts', () => ({ writeJourney: (id: string) => writeJourney(id), writeLongVideo: (post: unknown, now: number) => writeLongVideo(post, now) }));

const { researchAsbab, writePost } = await import('./journeyAsbab.ts');
const { asbabGuide } = await import('./asbabGuide.ts');
const { createAsbabPost, createLongJourneyPost, getJourneyPost, saveJourneyPost } = await import('@kantor/shared');

const verse = { nomorAyat: 1, teksArab: 'تَبَّتْ', teksLatin: '', teksIndonesia: 'Binasalah' };
const hadithText = { arabic: 'صعد النبي الصفا', indonesian: 'Nabi naik ke bukit Shafa' };
const sources = { surah: vi.fn(async () => ({ ayat: [verse] })), hadith: vi.fn(async () => [hadithText]) };
const finding = { kind: 'asbab', verses: '1', hadith: 'HR. Bukhari no. 4971, dari Ibnu Abbas', feeling: 'kenapa Abu Lahab?', angle: 'a', evidence: 'QS. Al-Lahab: 1' };

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
beforeEach(() => {
  for (const mock of [runAgent, writeJourney, writeLongVideo]) mock.mockReset();
  writeJourney.mockImplementation(async (id: string) => getJourneyPost(id));
  writeLongVideo.mockImplementation(async (post: Parameters<typeof createLongJourneyPost>[0], now: number) => createLongJourneyPost(post, 'uji', now + 1));
});

describe('researchAsbab', () => {
  it('keeps the finding with the texts copied from the sources', async () => {
    const { id } = createAsbabPost(111, 'uji', 1);
    runAgent.mockResolvedValueOnce(finding).mockResolvedValueOnce({ tellsIt: true, reason: '' });

    await researchAsbab(id, sources);

    const post = getJourneyPost(id)!;
    expect(post.asbab).toMatchObject({ surah: 111, kind: 'asbab', verses: '1', hadith: finding.hadith });
    expect(post.asbab!.texts).toEqual([{ label: 'QS. Al-Lahab: 1', arabic: 'تَبَّتْ', indonesian: 'Binasalah' }, { label: finding.hadith, ...hadithText }]);
    expect(asbabGuide(post)).toContain('Nabi naik ke bukit Shafa');
  });

  it('sends back a hadith whose text tells something else, and takes the story of the surah instead', async () => {
    const { id } = createAsbabPost(111, 'uji', 2_000_000);
    runAgent
      .mockResolvedValueOnce(finding)
      .mockResolvedValueOnce({ tellsIt: false, reason: 'tentang wudhu' })
      .mockResolvedValueOnce({ ...finding, kind: 'kisah' });

    await researchAsbab(id, sources);

    expect(runAgent.mock.calls[2][0].prompt).toContain('tentang wudhu');
    const post = getJourneyPost(id)!;
    expect(post.asbab).toMatchObject({ kind: 'kisah' });
    expect(post.asbab!.hadith).toBeUndefined();
    expect(asbabGuide(post)).toContain('JANGAN menyebutnya asbabun nuzul');
  });

  it('stops with the reason when no usable source is found', async () => {
    const { id } = createAsbabPost(111, 'uji', 3_000_000);
    runAgent.mockResolvedValue({ ...finding, verses: '9' });
    await expect(researchAsbab(id, sources)).rejects.toThrow('belum menemukan sumber');
    expect(getJourneyPost(id)!.asbab!.kind).toBeUndefined();
  });
});

describe('writePost', () => {
  const researched = (now: number) => {
    const post = createAsbabPost(111, 'uji', now);
    return saveJourneyPost({ ...post, asbab: { surah: 111, kind: 'kisah', verses: '1', texts: [] } });
  };

  it('writes the long video after the reel, once', async () => {
    const { id } = researched(4_000_000);
    await writePost(id, sources);
    await writePost(id, sources);
    expect(writeJourney).toHaveBeenCalledTimes(2);
    expect(writeLongVideo).toHaveBeenCalledTimes(1);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('keeps the written reel when the long video fails', async () => {
    const { id } = researched(5_000_000);
    writeLongVideo.mockRejectedValue(new Error('gagal'));
    await expect(writePost(id, sources)).resolves.toMatchObject({ id });
  });

  it('makes no video for other posts', async () => {
    const post = saveJourneyPost({ ...createAsbabPost(111, 'uji', 6_000_000), asbab: undefined });
    await writePost(post.id, sources);
    expect(writeLongVideo).not.toHaveBeenCalled();
    expect(asbabGuide(post)).toBe('');
  });
});
