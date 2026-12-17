import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-publish-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const shared = await import('@kantor/shared');
const { publishJourney } = await import('./journeyPublish.ts');
type Deps = import('./journeyPublish.ts').JourneyPublishDeps;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const ID = 'journey-terbit';
const NOW = new Date('2026-12-17T00:00:00Z');

function savePost(fields: Partial<import('@kantor/shared').JourneyPost> = {}) {
  const dir = shared.journeyFilesDir(ID);
  fs.writeFileSync(path.join(dir, 'reel.mp4'), 'video');
  const post = shared.createJourneyIdeaPost({ theme: 'lelah', feeling: 'capek', angle: '', evidence: '' }, 'uji');
  shared.saveJourneyPost({
    ...post,
    id: ID,
    status: 'ready',
    script: { title: 'Saat lelah', shortTitle: 'Saat kamu lelah', caption: 'Untuk kamu.', hashtags: ['renungan'], beats: [], evidences: [], slides: [] } as never,
    files: { reel: 'reel.mp4' },
    ...fields,
  });
}

function fakes() {
  const insert = vi.fn(async ({ media }: { media: { body: NodeJS.ReadableStream } }) => {
    await text(media.body);
    return { data: { id: 'yt1' } };
  });
  const reel = vi.fn(async () => 'fb1');
  const deps: Deps = {
    youtube: () => ({ videos: { insert }, channels: { list: async () => ({ data: { items: [{ snippet: { title: 'Tasnie Journey' } }] } }) } }) as never,
    facebook: () => ({ pageId: 'p', pageName: 'Tasnie Journey', pageToken: 't', connectedAt: '' }),
    reel: reel as never,
    now: () => NOW,
  };
  return { deps, insert, reel };
}

beforeEach(() => savePost());

describe('publishJourney to YouTube', () => {
  it('schedules a Short on the journey channel at the planned time, not for kids, with the AI voice disclosed', async () => {
    savePost({ scheduledFor: '2026-12-18T19:00' });
    const { deps, insert } = fakes();

    const upload = await publishJourney(ID, 'youtube', deps);

    const body = insert.mock.calls[0][0] as unknown as { requestBody: { snippet: { title: string }; status: Record<string, unknown> } };
    expect(body.requestBody.snippet.title).toBe('Saat kamu lelah #Shorts');
    expect(body.requestBody.status).toMatchObject({ privacyStatus: 'private', publishAt: '2026-12-18T12:00:00.000Z', selfDeclaredMadeForKids: false, containsSyntheticMedia: true });
    expect(upload).toMatchObject({ url: 'https://www.youtube.com/shorts/yt1', account: 'Tasnie Journey' });
    expect(shared.getJourneyPost(ID)?.posted?.youtube?.url).toBe('https://www.youtube.com/shorts/yt1');
  });

  it('goes public right away when the planned time has passed', async () => {
    savePost({ scheduledFor: '2026-12-16T19:00' });
    const { deps, insert } = fakes();

    await publishJourney(ID, 'youtube', deps);

    expect((insert.mock.calls[0][0] as unknown as { requestBody: { status: { privacyStatus: string } } }).requestBody.status.privacyStatus).toBe('public');
  });
});

describe('publishJourney to Facebook', () => {
  it('posts a Reel on the journey Page with the Facebook caption', async () => {
    const { deps, reel } = fakes();

    await publishJourney(ID, 'facebook', deps);

    expect(reel).toHaveBeenCalledWith(expect.objectContaining({ pageName: 'Tasnie Journey' }), expect.stringContaining('reel.mp4'), {
      title: 'Saat kamu lelah',
      description: 'Untuk kamu.\n\n#Renungan',
      unix: undefined,
    });
    expect(shared.getJourneyPost(ID)?.posted?.facebook?.url).toBe('https://www.facebook.com/reel/fb1');
  });

  it('notes on the post why it failed when the Page is not connected', async () => {
    const { deps } = fakes();

    await expect(publishJourney(ID, 'facebook', { ...deps, facebook: () => undefined })).rejects.toThrow('belum dihubungkan');
    expect(shared.getJourneyPost(ID)?.note).toContain('Upload otomatis ke Facebook Reels gagal');
    expect(shared.getJourneyPost(ID)?.posted?.facebook).toBeUndefined();
  });

  it('refuses a reel the owner has not approved', async () => {
    savePost({ status: 'needs_review' });
    const { deps } = fakes();

    await expect(publishJourney(ID, 'facebook', deps)).rejects.toThrow('belum disetujui');
  });
});
