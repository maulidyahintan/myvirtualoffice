import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-requeue-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta', journeySchedule: { times: ['05:00', '10:30', '18:00'] } }));
fs.mkdirSync(path.join(root, 'data', 'journey'), { recursive: true });
const writePost = (id: string, scheduledFor: string) =>
  fs.writeFileSync(
    path.join(root, 'data', 'journey', `${id}.json`),
    JSON.stringify({ id, status: 'ready', scheduledFor, created: '2026-12-01T00:00:00Z', updated: '2026-12-01T00:00:00Z', idea: { theme: 't' }, posted: { youtube: { at: 'x' } }, log: [] }),
  );
writePost('journey-a', '2026-12-22T05:00');
writePost('journey-b', '2026-12-22T10:30');

const { requeueJourneySocial, requeueMessage } = await import('./journeyRequeue.ts');
const { getJourneyPost } = await import('@kantor/shared');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

describe('requeueJourneySocial', () => {
  it('writes the queued reel peak and carousel time on each post, with a log line', () => {
    expect(requeueJourneySocial('2026-12-22')).toEqual(['journey-a', 'journey-b']);
    const b = getJourneyPost('journey-b')!;
    expect(b.reelSlot).toEqual({ date: '2026-12-22', plan: 'evening' });
    expect(b.carouselAt).toBe('2026-12-22T21:30');
    expect(b.postingPlan).toBe('noon');
    expect(b.log.at(-1)?.message).toBe('Jadwal posting diatur ulang (2 sehari): reels sosmed 2026-12-22 malam, carousel 2026-12-22 21:30');
  });

  it('refuses a start that is not a date', () => {
    expect(() => requeueJourneySocial('besok')).toThrow('YYYY-MM-DD');
  });
});

describe('requeueMessage', () => {
  it('says nothing when only the day plan was written down', () => {
    expect(requeueMessage({ postingPlan: 'morning' })).toBeUndefined();
  });
});
