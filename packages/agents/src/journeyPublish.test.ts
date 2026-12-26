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
  const fillPlaylists = vi.fn(async () => 1);
  const insert = vi.fn(async ({ media }: { media: { body: NodeJS.ReadableStream } }) => {
    await text(media.body);
    return { data: { id: 'yt1' } };
  });
  const deps: Deps = {
    youtube: () => ({ videos: { insert }, channels: { list: async () => ({ data: { items: [{ snippet: { title: 'Tasnie Journey' } }] } }) } }) as never,
    now: () => NOW,
    fillPlaylists,
  };
  return { deps, insert, fillPlaylists };
}

beforeEach(() => savePost());

describe('publishJourney to YouTube', () => {
  it("schedules a Short on the journey channel at the post's slot, not for kids, with the AI voice disclosed", async () => {
    savePost({ scheduledFor: '2026-12-18T16:00' });
    const { deps, insert } = fakes();

    const upload = await publishJourney(ID, 'youtube', deps);

    const body = insert.mock.calls[0][0] as unknown as { requestBody: { snippet: { title: string }; status: Record<string, unknown> } };
    expect(body.requestBody.snippet.title).toBe('Saat kamu lelah #Shorts');
    expect(shared.getJourneyPost(ID)?.status).toBe('ready');
    expect(body.requestBody.status).toMatchObject({ privacyStatus: 'private', publishAt: '2026-12-18T09:00:00.000Z', selfDeclaredMadeForKids: false, containsSyntheticMedia: true });
    expect(upload).toMatchObject({ url: 'https://www.youtube.com/shorts/yt1', account: 'Tasnie Journey' });
    expect(shared.getJourneyPost(ID)?.posted?.youtube?.url).toBe('https://www.youtube.com/shorts/yt1');
  });

  it('uploads a long video as a regular video without #Shorts, and the post is done once it is on YouTube', async () => {
    savePost({ format: 'long', scheduledFor: '2026-12-18T16:00' });
    const { deps, insert } = fakes();

    const upload = await publishJourney(ID, 'youtube', deps);

    const body = insert.mock.calls[0][0] as unknown as { requestBody: { snippet: { title: string } } };
    expect(body.requestBody.snippet.title).toBe('Saat kamu lelah');
    expect(upload.url).toBe('https://www.youtube.com/watch?v=yt1');
    expect(shared.getJourneyPost(ID)?.status).toBe('posted');
  });

  it('uses the title and caption written for YouTube', async () => {
    savePost({ captions: { youtube: { caption: 'Khusus YouTube', hashtags: ['tawakal'], title: 'Judul YouTube' } } });
    const { deps, insert } = fakes();

    await publishJourney(ID, 'youtube', deps);

    const snippet = (insert.mock.calls[0][0] as unknown as { requestBody: { snippet: { title: string; description: string } } }).requestBody.snippet;
    expect(snippet).toMatchObject({ title: 'Judul YouTube #Shorts', description: 'Khusus YouTube\n\n#Tawakal' });
  });

  it('puts an asbabun nuzul episode in its playlist once it is uploaded, and no other post', async () => {
    const { deps, fillPlaylists } = fakes();
    await publishJourney(ID, 'youtube', deps);
    expect(fillPlaylists).not.toHaveBeenCalled();

    savePost({ asbab: { surah: 111, kind: 'asbab', verses: '1' } });
    fillPlaylists.mockImplementation(async () => (shared.getJourneyPost(ID)?.posted?.youtube ? 1 : 0));
    await publishJourney(ID, 'youtube', deps);
    await expect(fillPlaylists.mock.results[0].value).resolves.toBe(1);
  });

  it('goes public right away when the planned time has passed', async () => {
    savePost({ scheduledFor: '2026-12-16T19:00' });
    const { deps, insert } = fakes();

    await publishJourney(ID, 'youtube', deps);

    expect((insert.mock.calls[0][0] as unknown as { requestBody: { status: { privacyStatus: string } } }).requestBody.status.privacyStatus).toBe('public');
  });
});

describe('publishJourney failures', () => {
  it('notes on the post why it failed and leaves it unposted', async () => {
    const { deps } = fakes();

    await expect(publishJourney(ID, 'youtube', { ...deps, youtube: () => { throw new Error('Channel belum terhubung'); } })).rejects.toThrow('belum terhubung');
    expect(shared.getJourneyPost(ID)?.note).toContain('Upload otomatis ke YouTube Shorts gagal');
    expect(shared.getJourneyPost(ID)?.posted?.youtube).toBeUndefined();
  });

  it('refuses a reel the owner has not approved', async () => {
    savePost({ status: 'needs_review' });
    const { deps } = fakes();

    await expect(publishJourney(ID, 'youtube', deps)).rejects.toThrow('belum disetujui');
  });
});
