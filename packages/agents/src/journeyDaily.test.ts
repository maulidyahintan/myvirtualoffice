import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-daily-'));
process.env.KANTOR_ROOT = root;
const config = (dailyJourney?: object) => fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta', dailyJourney }));
config();

const researchJourney = vi.fn();
const voiceJourney = vi.fn();
const renderJourney = vi.fn();
const writeJourney = vi.fn();
const makeLongJourneyVideos = vi.fn();
vi.mock('./journey.ts', () => ({ researchJourney: (n: number) => researchJourney(n), makeLongJourneyVideos: () => makeLongJourneyVideos() }));
vi.mock('./journeyAsbab.ts', () => ({ writePost: (id: string) => writeJourney(id) }));
vi.mock('./journeyViews.ts', () => ({ refreshReelViews: vi.fn() }));
vi.mock('./journeyVoice.ts', () => ({ voiceJourney: (id: string) => voiceJourney(id) }));
vi.mock('./journeyRender.ts', () => ({ renderJourney: (id: string) => renderJourney(id) }));
const writeJourneyCaptions = vi.fn().mockResolvedValue(undefined);
vi.mock('./journeyCaptions.ts', () => ({ writeJourneyCaptions: (id: string) => writeJourneyCaptions(id) }));

const { postsPerDay, produceJourney, readDailyJourneyState, retryJourneysAfterLimit, runDailyJourneyIfDue, runLongVideoQueue } = await import('./journeyDaily.ts');
const shared = await import('@kantor/shared');

afterAll(() => {
  vi.useRealTimers();
  fs.rmSync(root, { recursive: true, force: true });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  fs.rmSync(path.join(root, 'data'), { recursive: true, force: true });
  fs.mkdirSync(path.join(root, 'data'));
  // 10:00 in Jakarta
  vi.useFakeTimers({ now: new Date('2026-12-16T03:00:00Z') });
});

describe('postsPerDay', () => {
  it('keeps the count between one and the daily maximum', () => {
    expect(postsPerDay(undefined)).toBe(2);
    expect(postsPerDay(0)).toBe(1);
    expect(postsPerDay(2)).toBe(2);
    expect(postsPerDay(9)).toBe(3);
    expect(postsPerDay(Number.NaN)).toBe(2);
  });
});

describe('runDailyJourneyIfDue', () => {
  it('does nothing while the daily job is off', async () => {
    config();
    await runDailyJourneyIfDue();
    expect(researchJourney).not.toHaveBeenCalled();
  });

  it("proposes the day's ideas once after the set time, without writing them", async () => {
    config({ active: true, time: '08:00', perDay: 2 });
    researchJourney.mockResolvedValue([{ id: 'journey-a' }, { id: 'journey-b' }]);

    await runDailyJourneyIfDue();
    await runDailyJourneyIfDue();

    expect(researchJourney).toHaveBeenCalledTimes(1);
    expect(researchJourney).toHaveBeenCalledWith(2);
    expect(readDailyJourneyState()).toEqual({ date: '2026-12-16', result: 'ok', postIds: ['journey-a', 'journey-b'] });
  });

  it('waits before the set time', async () => {
    config({ active: true, time: '11:00', perDay: 1 });
    await runDailyJourneyIfDue();
    expect(researchJourney).not.toHaveBeenCalled();
  });

  it('records a failure and does not retry it the same day', async () => {
    config({ active: true, time: '08:00', perDay: 1 });
    researchJourney.mockRejectedValue(new Error('agen gagal'));

    await expect(runDailyJourneyIfDue()).rejects.toThrow('agen gagal');
    await runDailyJourneyIfDue();

    expect(researchJourney).toHaveBeenCalledTimes(1);
    expect(readDailyJourneyState()).toEqual({ date: '2026-12-16', result: 'failed', message: 'agen gagal' });
  });
});

describe('runLongVideoQueue', () => {
  const longPost = (theme: string) => shared.saveJourneyPost({ ...shared.createJourneyIdeaPost({ theme } as never, 'uji'), format: 'long', status: 'needs_review' });

  it('reads the YouTube views, then starts the long videos missing from the queue', async () => {
    config({ active: true, time: '08:00', perDay: 2 });
    const refreshViews = vi.fn().mockResolvedValue(3);
    makeLongJourneyVideos.mockResolvedValue([]);
    await runLongVideoQueue(refreshViews);
    expect(refreshViews).toHaveBeenCalledTimes(1);
    expect(makeLongJourneyVideos).toHaveBeenCalledTimes(1);
  });

  it('still starts them with the last views when YouTube cannot be read', async () => {
    config({ active: true, time: '08:00', perDay: 2 });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    makeLongJourneyVideos.mockResolvedValue([]);
    await runLongVideoQueue(vi.fn().mockRejectedValue(new Error('kuota habis')));
    warn.mockRestore();
    expect(makeLongJourneyVideos).toHaveBeenCalledTimes(1);
  });

  it('does nothing while two long videos are in the making, and starts one once one is posted', async () => {
    config({ active: true, time: '08:00', perDay: 2 });
    const first = longPost('lelah');
    longPost('cemas');
    const refreshViews = vi.fn().mockResolvedValue(0);
    makeLongJourneyVideos.mockResolvedValue([]);
    await runLongVideoQueue(refreshViews);
    expect(makeLongJourneyVideos).not.toHaveBeenCalled();
    shared.updateJourneyPost(first.id, (p) => {
      p.status = 'posted';
    });
    await runLongVideoQueue(refreshViews);
    expect(makeLongJourneyVideos).toHaveBeenCalledTimes(1);
  });

  it('waits while the daily job is off', async () => {
    config();
    await runLongVideoQueue(vi.fn());
    expect(makeLongJourneyVideos).not.toHaveBeenCalled();
  });
});

describe('produceJourney', () => {
  it('renders once every beat is voiced', async () => {
    voiceJourney.mockResolvedValue({ status: 'rendering' });
    await produceJourney('journey-a');
    expect(renderJourney).toHaveBeenCalledWith('journey-a');
  });

  it('writes the platform captions first, and still voices the reel when they fail', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    writeJourneyCaptions.mockRejectedValue(new Error('agen sibuk'));
    voiceJourney.mockResolvedValue({ status: 'rendering' });

    await produceJourney('journey-a');

    expect(writeJourneyCaptions).toHaveBeenCalledWith('journey-a');
    expect(renderJourney).toHaveBeenCalledWith('journey-a');
  });

  it('writes no platform captions for a long video, which keeps its own YouTube description', async () => {
    const long = shared.saveJourneyPost({ ...shared.createJourneyIdeaPost({ theme: 'cemas' } as never, 'uji'), format: 'long' });
    voiceJourney.mockResolvedValue({ status: 'rendering' });
    await produceJourney(long.id);
    expect(writeJourneyCaptions).not.toHaveBeenCalled();
    expect(renderJourney).toHaveBeenCalledWith(long.id);
  });

  it('does not render while voices are missing', async () => {
    voiceJourney.mockResolvedValue({ status: 'failed', note: 'Jatah habis' });
    await produceJourney('journey-a');
    expect(renderJourney).not.toHaveBeenCalled();
  });
});

describe('retryJourneysAfterLimit', () => {
  it('renders again a voiced post that stopped on the usage limit, and leaves other failures alone', async () => {
    const make = (note: string, theme: string) => {
      const post = shared.createJourneyIdeaPost({ theme, feeling: 'capek', angle: '', evidence: '' } as never, 'uji');
      const script = { title: 't', beats: [{ kind: 'hook', narration: 'Capek?', onScreen: 'Capek?' }], evidences: [], slides: [], caption: 'c', hashtags: [], shortTitle: 's' };
      return shared.saveJourneyPost({ ...post, status: 'failed', note, updated: '2026-12-18T08:00:00.000Z', script: script as never, audio: ['suara-1.wav'] });
    };
    const limited = make("Render gagal: You've hit your session limit · resets 6:10pm (Asia/Jakarta)", 'lelah');
    make('Render gagal: ffmpeg crashed', 'cemas');
    renderJourney.mockClear();

    expect(await retryJourneysAfterLimit('2026-12-18T12:00:00.000Z')).toEqual([limited.id]);
    expect(renderJourney).toHaveBeenCalledTimes(1);
    expect(renderJourney).toHaveBeenCalledWith(limited.id);
  });
});
