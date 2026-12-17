// A per-scene recording can disappear from packages/video/public/audio (moved, cleaned up by hand). The episode
// still pointed at it, so every render failed the same way; instead the scene is marked empty again so the
// owner can record it or fill it with the AI voice.
import type { Episode } from './types.ts';

/** Scene indexes (0-based) whose recording is set but whose file no longer exists. */
export function missingSceneAudio(episode: Pick<Episode, 'audioPerScene'>, exists: (file: string) => boolean): number[] {
  return (episode.audioPerScene ?? []).flatMap((file, i) => (file && !exists(file) ? [i] : []));
}

/** Clear the given scenes' recordings (and their AI-voice marks) so they show as still to be voiced. */
export function forgetSceneAudio(episode: Episode, scenes: readonly number[]): void {
  for (const i of scenes) {
    const file = episode.audioPerScene?.[i];
    if (!file) continue;
    episode.audioPerScene![i] = null;
    if (episode.sceneOffsets?.[i] !== undefined) episode.sceneOffsets[i] = null;
    if (episode.aiVoiceScenes?.[i] !== undefined) episode.aiVoiceScenes[i] = false;
    if (episode.aiVoiceModels) delete episode.aiVoiceModels[file];
  }
}

/** The owner's note for scenes whose recordings went missing (1-based scene numbers). */
export function missingAudioNote(scenes: readonly number[]): string {
  const numbers = scenes.map((i) => i + 1).join(', ');
  return `Suara adegan ${numbers} hilang dari folder audio. Isi ulang suaranya (rekam atau suara AI), lalu render lagi.`;
}
