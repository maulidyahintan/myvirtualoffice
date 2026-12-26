import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'journey-playlist-'));
process.env.KANTOR_ROOT = root;

const shared = await import('@kantor/shared');
const { ensureAsbabPlaylists, fillAsbabPlaylists } = await import('./journeyPlaylist.ts');
type Youtube = Parameters<typeof ensureAsbabPlaylists>[0];

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

function fakeYoutube(existing: { id: string; snippet: { title: string } }[] = []) {
  const create = vi.fn(async ({ requestBody }: { requestBody: { snippet: { title: string } } }) => ({ data: { id: `baru:${requestBody.snippet.title}` } }));
  const insert = vi.fn(async () => ({ data: {} }));
  const youtube = { playlists: { list: vi.fn(async () => ({ data: { items: existing } })), insert: create }, playlistItems: { list: vi.fn(async () => ({ data: { items: [] } })), insert } };
  return { youtube: youtube as unknown as NonNullable<Youtube>, create, insert };
}

let now = 0;
function uploaded(over: Partial<import('@kantor/shared').JourneyPost> = {}) {
  now += 5_000_000;
  const post = shared.createAsbabPost(111, 'uji', now);
  return shared.saveJourneyPost({ ...post, posted: { youtube: { at: 'x', url: 'https://www.youtube.com/shorts/QYO_X1gI3eM' } }, ...over });
}

beforeEach(() => {
  // the children's channel has a playlist of the same name: its id must not be used here
  fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ youtubePlaylists: { [shared.ASBAB_PLAYLIST]: 'milik-kids' } }));
  for (const post of shared.listJourneyPosts()) shared.deleteJourneyPost(post.id);
});

describe('ensureAsbabPlaylists', () => {
  it('uses a playlist the channel has, makes the missing one, and remembers both for this channel only', async () => {
    const { youtube, create } = fakeYoutube([{ id: 'lama', snippet: { title: shared.ASBAB_PLAYLIST } }]);
    const expected = { [shared.ASBAB_PLAYLIST]: 'lama', [shared.ASBAB_SHORTS_PLAYLIST]: `baru:${shared.ASBAB_SHORTS_PLAYLIST}` };

    expect(await ensureAsbabPlaylists(youtube)).toEqual(expected);
    expect(await ensureAsbabPlaylists(youtube)).toEqual(expected);

    expect(create).toHaveBeenCalledTimes(1);
    expect(shared.loadConfig()).toMatchObject({ journeyPlaylists: expected, youtubePlaylists: { [shared.ASBAB_PLAYLIST]: 'milik-kids' } });
  });
});

describe('fillAsbabPlaylists', () => {
  it('puts Shorts and long videos in their own playlist, each once', async () => {
    const short = uploaded();
    const long = uploaded({ format: 'long', posted: { youtube: { at: 'x', url: 'https://www.youtube.com/watch?v=abcdefghijk' } } });
    uploaded({ posted: undefined });
    const { youtube, insert } = fakeYoutube();

    expect(await fillAsbabPlaylists(() => youtube)).toBe(2);
    expect(await fillAsbabPlaylists(() => youtube)).toBe(0);

    expect(insert).toHaveBeenCalledTimes(2);
    expect(shared.getJourneyPost(short.id)?.youtubePlaylist?.name).toBe(shared.ASBAB_SHORTS_PLAYLIST);
    expect(shared.getJourneyPost(long.id)?.youtubePlaylist?.name).toBe(shared.ASBAB_PLAYLIST);
  });

  it('notes a failure on the post and tries it again next time', async () => {
    const post = uploaded();
    const { youtube, insert } = fakeYoutube();
    insert.mockRejectedValueOnce(new Error('kuota habis'));

    expect(await fillAsbabPlaylists(() => youtube)).toBe(0);
    expect(shared.getJourneyPost(post.id)?.log.at(-1)?.message).toContain('kuota habis');
    expect(await fillAsbabPlaylists(() => youtube)).toBe(1);
  });
});
