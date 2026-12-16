import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-illustrate-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ maxAutoRevisions: 2, timeZone: 'Asia/Jakarta' }));

const runAgent = vi.fn();
const drawPicture = vi.fn();
vi.mock('./run-agent.ts', () => ({ runAgent: (...args: unknown[]) => runAgent(...args) }));
vi.mock('./illustrate.ts', async (original) => ({ ...(await original<typeof import('./illustrate.ts')>()), drawPicture: (...args: unknown[]) => drawPicture(...args) }));

const { illustrateJourney, pictureFile, JOURNEY_PICTURE } = await import('./journeyIllustrate.ts');
const { IllustrationUnavailable } = await import('./illustrate.ts');
const { getJourneyPost, saveJourneyPost, journeyFilesDir } = await import('@kantor/shared');
type JourneyPost = import('@kantor/shared').JourneyPost;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

function post(id: string, beats = 3): JourneyPost {
  return {
    id,
    status: 'needs_review',
    created: '2026-12-16T01:00:00Z',
    updated: '2026-12-16T01:00:00Z',
    idea: { theme: 'lelah', feeling: 'capek', angle: 'Maryam', evidence: 'QS. Maryam: 23' },
    script: {
      title: 'Lelah',
      beats: Array.from({ length: beats }, (_, i) => ({ kind: 'story' as const, narration: `kalimat ${i + 1}`, onScreen: `layar ${i + 1}` })),
      evidences: [],
      slides: [],
      caption: '',
      hashtags: [],
      shortTitle: '',
    },
    log: [],
  };
}

const visuals = (count: number) => ({ visuals: Array.from({ length: count }, (_, i) => `picture ${i + 1}`) });

beforeEach(() => {
  runAgent.mockReset();
  drawPicture.mockReset();
});

describe('illustrateJourney', () => {
  it('asks the art director once and draws a vertical picture for every beat', async () => {
    saveJourneyPost(post('journey-i1'));
    runAgent.mockResolvedValue(visuals(3));
    drawPicture.mockResolvedValue(Buffer.from('jpg'));

    expect(await illustrateJourney('journey-i1')).toBe(3);

    const done = getJourneyPost('journey-i1')!;
    expect(done.visuals).toEqual(['picture 1', 'picture 2', 'picture 3']);
    expect(done.illustrations).toEqual([pictureFile(1), pictureFile(2), pictureFile(3)]);
    expect(drawPicture).toHaveBeenCalledWith('picture 2', JOURNEY_PICTURE);
    expect(runAgent.mock.calls[0][0]).toMatchObject({ peran: 'journey-ilustrator', guide: 'journey' });
    expect(fs.existsSync(path.join(journeyFilesDir('journey-i1'), pictureFile(1)))).toBe(true);
  });

  it('keeps going later from the beat where the free allocation ran out', async () => {
    saveJourneyPost(post('journey-i2'));
    runAgent.mockResolvedValue(visuals(3));
    drawPicture.mockResolvedValueOnce(Buffer.from('jpg')).mockRejectedValueOnce(new IllustrationUnavailable('habis'));

    expect(await illustrateJourney('journey-i2')).toBe(1);
    expect(getJourneyPost('journey-i2')!.illustrations).toEqual([pictureFile(1), null, null]);

    drawPicture.mockResolvedValue(Buffer.from('jpg'));
    expect(await illustrateJourney('journey-i2')).toBe(3);
    expect(runAgent).toHaveBeenCalledTimes(1);
    expect(drawPicture.mock.calls.map(([prompt]) => prompt)).toEqual(['picture 1', 'picture 2', 'picture 2', 'picture 3']);
  });

  it('refuses descriptions that do not match the beats', async () => {
    saveJourneyPost(post('journey-i3'));
    runAgent.mockResolvedValue(visuals(2));
    await expect(illustrateJourney('journey-i3')).rejects.toThrow('2 gambar untuk 3 beat');
  });

  it('needs a script', async () => {
    saveJourneyPost({ ...post('journey-i4'), script: undefined });
    await expect(illustrateJourney('journey-i4')).rejects.toThrow('belum punya naskah');
  });

  it('never asks for living beings in the picture style', () => {
    expect(JOURNEY_PICTURE.style).toMatch(/no humans/);
    expect(JOURNEY_PICTURE.height).toBeGreaterThan(JOURNEY_PICTURE.width);
  });
});
