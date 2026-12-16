// What the episode page shows for scene retention. Pure, unit-tested.
import { retentionSceneText, weakestScenes, type Episode, type SceneRetention } from '@kantor/shared';

/** How many scenes are flagged as the ones where children leave. */
export const FLAGGED_SCENE_COUNT = 3;
/** A scene is only flagged when it loses at least this share of its viewers. */
export const MIN_FLAGGED_LEFT_SHARE = 0.1;
const LABEL_MAX_CHARS = 70;

/** A short name for a measured scene: its narration (shortened), verse or compilation chapter. */
export function retentionSceneLabel(ep: Pick<Episode, 'scenes' | 'script' | 'memorization' | 'compilation'>, index: number): string {
  const text = retentionSceneText(ep, index);
  return text.length > LABEL_MAX_CHARS ? `${text.slice(0, LABEL_MAX_CHARS)}…` : text;
}

/** Numbers of the scenes where the most children left (only real drops). */
export function flaggedScenes(scenes: SceneRetention[]): Set<number> {
  return new Set(
    weakestScenes(scenes, FLAGGED_SCENE_COUNT)
      .filter((s) => s.leftShare >= MIN_FLAGGED_LEFT_SHARE)
      .map((s) => s.scene),
  );
}

/** Seconds as m:ss for the scene's place in the video. */
export function clockText(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
