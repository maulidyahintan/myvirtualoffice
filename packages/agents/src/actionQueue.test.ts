import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-action-queue-'));
process.env.KANTOR_ROOT = root;
const { buildEpisodeActions } = await import('./actionQueue.ts');
const { isBusy, saveActionRequest } = await import('@kantor/shared');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const request = (name: string, status: 'requested' | 'failed' | 'ready', episodeId: string) =>
  saveActionRequest({ name, description: name, characters: ['mamas'], scenes: [{ episodeId, scene: 1 }], status, created: '2026-12-01T00:00:00Z', updated: '2026-12-01T00:00:00Z' });

describe('buildEpisodeActions', () => {
  it("builds the episode's unbuilt actions one at a time and goes on past a failure", async () => {
    request('tearing-book', 'requested', 'ep-a');
    request('crawling', 'failed', 'ep-a');
    request('waving-flag', 'ready', 'ep-a');
    request('other-episode', 'requested', 'ep-b');
    const order: string[] = [];
    const busyDuringBuild: boolean[] = [];
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const build = vi.fn(async (name: string) => {
      order.push(name);
      busyDuringBuild.push(isBusy(`aksi-${name}`));
      if (name === 'crawling') throw new Error('typecheck gagal');
    });

    const result = await buildEpisodeActions('ep-a', build);

    expect(order.sort()).toEqual(['crawling', 'tearing-book']);
    expect(busyDuringBuild).toEqual([true, true]);
    expect(result).toEqual({ built: ['tearing-book'], failed: ['crawling'] });
    expect(isBusy('aksi-crawling')).toBe(false);
  });
});
