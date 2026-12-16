import { describe, expect, it, vi } from 'vitest';
import type { Episode } from '@kantor/shared';
import { measureSceneRetention, type RetentionSources } from './retention.ts';

const NOW = new Date('2026-12-16T00:00:00Z');

function airedEpisode(id: string, videoId: string): Episode {
  return {
    id,
    youtube: { videoId, url: `https://youtu.be/${videoId}`, publishTime: '2026-12-01T00:00:00Z' },
    render: { video: `${id}.mp4`, time: '2026-11-30T00:00:00Z', scenes: [{ start: 0, duration: 5 }, { start: 5, duration: 5 }] },
  } as Episode;
}

function sources(overrides: Partial<RetentionSources> = {}): RetentionSources {
  return {
    curve: vi.fn(async () => [
      { ratio: 0.01, watch: 1 },
      { ratio: 1, watch: 0.5 },
    ]),
    durations: vi.fn(async (ids: string[]) => new Map(ids.map((id) => [id, 10]))),
    save: vi.fn(),
    now: () => NOW,
    ...overrides,
  };
}

describe('measureSceneRetention', () => {
  it('saves the retention of each scene of a due episode', async () => {
    const src = sources();
    const result = await measureSceneRetention([airedEpisode('ep-1', 'v1')], src);
    expect(result).toEqual({ measured: 1, failed: [] });
    const [episodeId, retention] = vi.mocked(src.save).mock.calls[0];
    expect(episodeId).toBe('ep-1');
    expect(retention).toMatchObject({ videoId: 'v1', videoSeconds: 10, measuredAt: NOW.toISOString() });
    expect(retention.scenes).toHaveLength(2);
  });

  it('asks YouTube nothing when no episode is due', async () => {
    const src = sources();
    const notAired = { id: 'draft' } as Episode;
    expect(await measureSceneRetention([notAired], src)).toEqual({ measured: 0, failed: [] });
    expect(src.durations).not.toHaveBeenCalled();
  });

  it('keeps going when one video fails, and reports which one', async () => {
    const src = sources({
      curve: vi.fn(async (videoId: string) => {
        if (videoId === 'broken') throw new Error('quota');
        return [{ ratio: 1, watch: 0.5 }];
      }),
    });
    const result = await measureSceneRetention([airedEpisode('ep-1', 'broken'), airedEpisode('ep-2', 'v2')], src);
    expect(result.measured).toBe(1);
    expect(result.failed).toEqual([{ episodeId: 'ep-1', reason: 'quota' }]);
  });

  it('reports a video YouTube no longer knows, and skips one without a curve yet', async () => {
    const src = sources({
      durations: vi.fn(async () => new Map([['v2', 10]])),
      curve: vi.fn(async () => []),
    });
    const result = await measureSceneRetention([airedEpisode('ep-1', 'gone'), airedEpisode('ep-2', 'v2')], src);
    expect(result).toEqual({ measured: 0, failed: [{ episodeId: 'ep-1', reason: 'durasi video tidak ditemukan di YouTube' }] });
    expect(src.save).not.toHaveBeenCalled();
  });
});
