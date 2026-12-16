// Where viewers leave a video, scene by scene: YouTube's audience retention curve mapped onto the scenes of the
// rendered video. Pure, unit-tested.

/** One point of YouTube's retention curve: share of the video played (0..1) and viewers still watching there. */
export interface RetentionPoint {
  /** elapsedVideoTimeRatio: 0.01 … 1 */
  ratio: number;
  /** audienceWatchRatio: viewers watching at that moment relative to all views; above 1 when parts are rewatched */
  watch: number;
}

/** How one scene kept its viewers. */
export interface SceneRetention {
  /** scene number (1-based), or verse group for memorization videos */
  scene: number;
  /** seconds in the rendered video */
  start: number;
  end: number;
  /** viewers watching at the scene's start and end, as a share of all views (1 = everyone) */
  audienceStart: number;
  audienceEnd: number;
  /** share of the viewers present at the scene's start who left during it (0..1) */
  leftShare: number;
}

/** Retention measured for an aired episode. */
export interface EpisodeRetention {
  measuredAt: string;
  videoId: string;
  videoSeconds: number;
  scenes: SceneRetention[];
}

/** Viewers watching at one moment of the video, read between the curve's points. */
export function audienceAt(curve: RetentionPoint[], ratio: number): number {
  if (!curve.length) return 0;
  const sorted = [...curve].sort((a, b) => a.ratio - b.ratio);
  if (ratio <= sorted[0].ratio) return sorted[0].watch;
  for (let i = 1; i < sorted.length; i++) {
    const before = sorted[i - 1];
    const after = sorted[i];
    if (ratio <= after.ratio) {
      const part = (ratio - before.ratio) / (after.ratio - before.ratio);
      return before.watch + (after.watch - before.watch) * part;
    }
  }
  return sorted[sorted.length - 1].watch;
}

/** Map the retention curve onto the scenes (start & duration in seconds of the rendered video). */
export function sceneRetention(curve: RetentionPoint[], videoSeconds: number, scenes: { start: number; duration: number }[]): SceneRetention[] {
  if (!curve.length || videoSeconds <= 0) return [];
  const at = (seconds: number) => audienceAt(curve, Math.min(1, Math.max(0, seconds / videoSeconds)));
  return scenes.map((s, i) => {
    const end = s.start + s.duration;
    const audienceStart = at(s.start);
    const audienceEnd = at(end);
    const leftShare = audienceStart > 0 ? Math.max(0, 1 - audienceEnd / audienceStart) : 0;
    return { scene: i + 1, start: s.start, end, audienceStart, audienceEnd, leftShare };
  });
}

/** The scenes that lost the most of their viewers, worst first. */
export function weakestScenes(scenes: SceneRetention[], count: number): SceneRetention[] {
  return [...scenes].sort((a, b) => b.leftShare - a.leftShare).slice(0, Math.max(0, count));
}

/** A whole percentage for the owner ("42%"). */
export function percentText(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/** A video needs a couple of days of views before its curve says anything. */
export const RETENTION_MIN_AGE_DAYS = 2;
/** Retention is measured again after this many days, as new views come in. */
export const RETENTION_REFRESH_DAYS = 3;
const DAY_MS = 86_400_000;

/** Whether an aired episode's scene retention should be (re)measured now. */
export function isRetentionDue(
  ep: { youtube?: { videoId: string; publishTime?: string }; render?: { scenes?: unknown[] }; retention?: { measuredAt: string; videoId: string } },
  now: Date = new Date(),
): boolean {
  if (!ep.youtube?.videoId || !ep.render?.scenes?.length) return false;
  const aired = ep.youtube.publishTime ? Date.parse(ep.youtube.publishTime) : Number.NaN;
  if (Number.isFinite(aired) && now.getTime() - aired < RETENTION_MIN_AGE_DAYS * DAY_MS) return false;
  // a re-uploaded video has a new id and starts over
  if (!ep.retention || ep.retention.videoId !== ep.youtube.videoId) return true;
  return now.getTime() - Date.parse(ep.retention.measuredAt) >= RETENTION_REFRESH_DAYS * DAY_MS;
}
