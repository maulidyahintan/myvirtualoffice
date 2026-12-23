import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-views-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));
vi.mock('./youtube/client.ts', () => ({ youtubeWrite: () => undefined }));

const { refreshReelViews } = await import('./journeyViews.ts');
const shared = await import('@kantor/shared');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const save = (theme: string, over: Partial<import('@kantor/shared').JourneyPost>) =>
  shared.saveJourneyPost({ ...shared.createJourneyIdeaPost({ theme } as never, 'uji'), status: 'posted', ...over });

describe('refreshReelViews', () => {
  it("keeps each YouTube reel's views on its post, leaving out long videos and reels not on YouTube", async () => {
    const reel = save('lelah', { posted: { youtube: { at: 'x', url: 'https://www.youtube.com/shorts/aaaaaaaaaaa' } } });
    const notOnYoutube = save('cemas', { posted: { instagram: { at: 'x' } } });
    const long = save('marah', { format: 'long', posted: { youtube: { at: 'x', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb' } } });
    const read = vi.fn().mockResolvedValue(new Map([['aaaaaaaaaaa', 1234]]));
    const now = new Date('2026-12-23T10:00:00Z');

    expect(await refreshReelViews(read, now)).toBe(1);

    expect(read).toHaveBeenCalledWith(['aaaaaaaaaaa']);
    expect(shared.getJourneyPost(reel.id)?.youtubeViews).toEqual({ count: 1234, at: now.toISOString() });
    expect(shared.getJourneyPost(notOnYoutube.id)?.youtubeViews).toBeUndefined();
    expect(shared.getJourneyPost(long.id)?.youtubeViews).toBeUndefined();
  });
});
