import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-metrics-agents-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const youtubeMetrics = vi.fn();
vi.mock('./youtube/data.ts', () => ({ youtubeMetrics: (account: string) => youtubeMetrics(account) }));
vi.mock('./facebookStats.ts', () => ({ facebookMetrics: vi.fn() }));
vi.mock('./youtube/retention.ts', () => ({ updateSceneRetention: vi.fn() }));

const { collectMetrics, collectMetricsIfDue } = await import('./metrics.ts');
const shared = await import('@kantor/shared');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
beforeEach(() => {
  youtubeMetrics.mockReset().mockResolvedValue({ subscribers: 5 });
  fs.rmSync(path.join(root, 'data'), { recursive: true, force: true });
});

describe('collectMetrics', () => {
  it('reads the journey channel and saves its snapshot apart', async () => {
    await collectMetrics('journey');
    expect(youtubeMetrics).toHaveBeenCalledWith('journey');
    expect(shared.metricsHistory('journey')).toHaveLength(1);
    expect(shared.metricsHistory()).toHaveLength(0);
  });

  it('also takes the journey snapshot in the daily run once its channel is connected', async () => {
    fs.mkdirSync(path.join(root, 'data', 'secrets'), { recursive: true });
    fs.writeFileSync(path.join(root, 'data', 'secrets', shared.youtubeTokenFileName('journey')), '{}');
    await collectMetricsIfDue();
    expect(youtubeMetrics.mock.calls.map(([account]) => account)).toEqual(['kids', 'journey']);

    await collectMetricsIfDue();
    expect(youtubeMetrics).toHaveBeenCalledTimes(2);
  });
});
