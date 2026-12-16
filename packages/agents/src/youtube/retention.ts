// Scene-by-scene retention of aired episodes: YouTube Analytics' retention curve mapped onto the rendered scenes,
// saved on each episode so the owner sees where children stop watching and the agents learn from it.
import { isRetentionDue, listEpisodes, sceneRetention, updateEpisode, type Episode, type RetentionPoint } from '@kantor/shared';
import { analytics, youtubeRead } from './client.ts';
import { durasiDetik } from './data.ts';

/** The YouTube Data API lists at most this many videos per call. */
const VIDEOS_PER_REQUEST = 50;
/** Analytics needs a start date; the channel's first videos are newer than this. */
const ANALYTICS_START_DATE = '2025-01-01';

/** What measuring needs from the outside world, so the flow can be tested without YouTube. */
export interface RetentionSources {
  curve(videoId: string): Promise<RetentionPoint[]>;
  durations(videoIds: string[]): Promise<Map<string, number>>;
  save(episodeId: string, retention: NonNullable<Episode['retention']>): void;
  now(): Date;
}

export interface RetentionRunResult {
  measured: number;
  failed: { episodeId: string; reason: string }[];
}

const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Measure every due episode; one video failing does not stop the others. */
export async function measureSceneRetention(episodes: Episode[], sources: RetentionSources): Promise<RetentionRunResult> {
  const now = sources.now();
  const due = episodes.filter((ep) => isRetentionDue(ep, now));
  const result: RetentionRunResult = { measured: 0, failed: [] };
  if (!due.length) return result;
  const durations = await sources.durations(due.map((ep) => ep.youtube!.videoId));
  for (const ep of due) {
    const videoId = ep.youtube!.videoId;
    try {
      const videoSeconds = durations.get(videoId);
      if (!videoSeconds) throw new Error('durasi video tidak ditemukan di YouTube');
      const curve = await sources.curve(videoId);
      // a video with too few views has no curve yet: try again next time
      if (!curve.length) continue;
      const scenes = sceneRetention(curve, videoSeconds, ep.render!.scenes!);
      sources.save(ep.id, { measuredAt: now.toISOString(), videoId, videoSeconds, scenes });
      result.measured++;
    } catch (error) {
      result.failed.push({ episodeId: ep.id, reason: reasonOf(error) });
    }
  }
  return result;
}

/** The real sources: YouTube Analytics and the Data API, saving onto the episode files. */
export function youtubeRetentionSources(): RetentionSources {
  const reports = analytics();
  if (!reports) throw new Error('Channel YouTube belum terhubung (npm run auth:youtube)');
  return {
    async curve(videoId) {
      const response = await reports.reports.query({
        ids: 'channel==MINE',
        startDate: ANALYTICS_START_DATE,
        endDate: new Date().toISOString().slice(0, 10),
        metrics: 'audienceWatchRatio',
        dimensions: 'elapsedVideoTimeRatio',
        filters: `video==${videoId}`,
      });
      return (response.data.rows ?? []).map((row) => ({ ratio: Number(row[0]), watch: Number(row[1]) }));
    },
    async durations(videoIds) {
      const seconds = new Map<string, number>();
      for (let i = 0; i < videoIds.length; i += VIDEOS_PER_REQUEST) {
        const page = await youtubeRead().videos.list({ part: ['contentDetails'], id: videoIds.slice(i, i + VIDEOS_PER_REQUEST) });
        for (const video of page.data.items ?? []) {
          if (video.id) seconds.set(video.id, durasiDetik(video.contentDetails?.duration));
        }
      }
      return seconds;
    },
    save(episodeId, retention) {
      updateEpisode(episodeId, (e) => {
        e.retention = retention;
      });
    },
    now: () => new Date(),
  };
}

/** Measure the scene retention of every aired episode that is due (CLI `retensi`, and once a day). */
export async function updateSceneRetention(): Promise<RetentionRunResult> {
  const result = await measureSceneRetention(listEpisodes(), youtubeRetentionSources());
  console.log(`✅ Retensi per adegan: ${result.measured} video diukur${result.failed.length ? `, ${result.failed.length} gagal` : ''}`);
  for (const f of result.failed) console.error(`   ${f.episodeId}: ${f.reason}`);
  return result;
}
