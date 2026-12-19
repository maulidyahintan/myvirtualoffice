import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-metrics-'));
process.env.KANTOR_ROOT = root;
const { latestMetrics, metricsHistory, metricsMarker, saveMetricsSnapshot } = await import('./metricsStore.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const snapshot = (date: string, subscribers: number) => ({ date, takenAt: `${date}T01:00:00Z`, youtube: { subscribers } as never });

describe('metrics per account', () => {
  it('keeps the journey snapshots apart from the children channel ones', () => {
    saveMetricsSnapshot(snapshot('2026-12-18', 100));
    saveMetricsSnapshot(snapshot('2026-12-19', 12), 'journey');
    saveMetricsSnapshot(snapshot('2026-12-18', 7), 'journey');

    expect(metricsHistory().map((s) => s.date)).toEqual(['2026-12-18']);
    expect(metricsHistory('journey').map((s) => s.youtube?.subscribers)).toEqual([7, 12]);
    expect(latestMetrics('journey')?.date).toBe('2026-12-19');
    expect(fs.existsSync(path.join(root, 'data', 'metrics-journey', '2026-12-19.json'))).toBe(true);
  });

  it('names a busy marker per account, keeping the old one for the children channel', () => {
    expect(metricsMarker()).toBe('metrik');
    expect(metricsMarker('journey')).toBe('metrik-journey');
  });
});
