// Which Gemini voice model speaks an episode, and how each character sounds on it. One episode keeps one model,
// so a character never changes voice halfway through a video. Pure functions, unit-tested.
import { AI_VOICES, type AiVoiceSound } from './constants.ts';
import type { Episode, Speaker } from './types.ts';

/** The free Gemini voice models, best first: the newest, then the older one with its own daily quota. */
export const AI_VOICE_MODELS = ['gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'] as const;
export const MAIN_AI_VOICE_MODEL: string = AI_VOICE_MODELS[0];

/** The voice and pitch a speaker gets on `model` (the older model may use a different voice for them). */
export function aiVoiceFor(speaker: Speaker, model: string): Required<AiVoiceSound> & { style: string } {
  const { voice, pitch = 0, style, fallback } = AI_VOICES[speaker];
  if (model !== MAIN_AI_VOICE_MODEL && fallback) return { voice: fallback.voice, pitch: fallback.pitch ?? 0, style };
  return { voice, pitch, style };
}

/** The model that made the episode's AI voices still in use, if it is known (older episodes did not record it). */
export function episodeVoiceModel(ep: Pick<Episode, 'audioPerScene' | 'aiVoiceScenes' | 'aiVoiceModels'>): string | undefined {
  const files = ep.audioPerScene ?? [];
  for (const [i, file] of files.entries()) {
    const model = file && ep.aiVoiceScenes?.[i] ? ep.aiVoiceModels?.[file] : undefined;
    if (model) return model;
  }
  return undefined;
}

/**
 * The models to try, best first. The newest model always comes first while it still has quota today; an
 * episode that already speaks with one model keeps it, even when that model is used up for today. `forced`
 * (from the environment) tries only that model.
 */
export function aiVoiceModelOrder(
  models: readonly string[],
  { exhausted = [], forced, episodeModel }: { exhausted?: readonly string[]; forced?: string; episodeModel?: string } = {},
): string[] {
  if (forced) return [forced];
  const allowed = episodeModel ? models.filter((model) => model === episodeModel) : models;
  return allowed.filter((model) => !exhausted.includes(model));
}
