// Daily channel metrics snapshots in data/metrics/<date>.json, kept so growth can be measured over time.
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, paths, writeJsonAtomic } from './store.ts';
import type { MetricsSnapshot } from './monetization.ts';
import type { SocialAccount } from './facebook.ts';

/** Where an account's snapshots live: the children's channel in data/metrics, tasnie.journey beside it. */
export const metricsDir = (account: SocialAccount = 'kids') => (account === 'kids' ? paths.metrics() : `${paths.metrics()}-${account}`);

const SNAPSHOT_FILE = /^\d{4}-\d{2}-\d{2}\.json$/;

/** Save today's snapshot (replaces an earlier one of the same day). */
export function saveMetricsSnapshot(snapshot: MetricsSnapshot, account: SocialAccount = 'kids'): void {
  ensureDir(metricsDir(account));
  writeJsonAtomic(path.join(metricsDir(account), `${snapshot.date}.json`), snapshot);
}

/** All snapshots, oldest first. Unreadable files are skipped. */
export function metricsHistory(account: SocialAccount = 'kids'): MetricsSnapshot[] {
  const dir = metricsDir(account);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => SNAPSHOT_FILE.test(f))
    .sort()
    .flatMap((f) => {
      try {
        return [JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as MetricsSnapshot];
      } catch {
        // a half-written or hand-edited file must not break the dashboard
        return [];
      }
    });
}

export function latestMetrics(account: SocialAccount = 'kids'): MetricsSnapshot | undefined {
  return metricsHistory(account).at(-1);
}

/** Busy marker of a metrics collection, per account. */
export const metricsMarker = (account: SocialAccount = 'kids') => (account === 'kids' ? 'metrik' : `metrik-${account}`);
