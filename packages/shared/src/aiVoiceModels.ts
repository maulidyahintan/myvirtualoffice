// Which Gemini voice model speaks an episode, and how each character sounds on it. One episode keeps one model,
// so a character never changes voice halfway through a video. Pure functions, unit-tested.
import { AI_VOICES, MAX_VOICE_TONE_CHARS, type AiVoiceSound } from './constants.ts';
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

const WHISPER = /bisik/i;
const WHISPER_WORDS = /(?:\bsuara )?(?:\b(?:sedikit|agak) )?\b(?:ber)?bisik(?:an|-bisik)?\b/gi;
/** What is left of a whispered part that says only when it happens, e.g. "di akhir". */
const ONLY_A_MOMENT = /^(?:di|saat|menjelang)\b/i;

/** The tone without its whispering, which sounds unnatural in the AI voices; the other moods are kept. */
function withoutWhisper(tone: string): string {
  if (!WHISPER.test(tone)) return tone;
  return tone
    .split(/,|\bdan\b|\blalu\b/)
    .map((part) => ({ whispered: WHISPER.test(part), mood: part.replace(WHISPER_WORDS, ' ').replace(/\s+/g, ' ').trim() }))
    .filter(({ whispered, mood }) => mood && !(whispered && ONLY_A_MOMENT.test(mood)))
    .map(({ mood }) => mood)
    .join(', ');
}

/** A voice tone on one short line and never whispered, or undefined when empty. */
export function cleanVoiceTone(tone: string | undefined): string | undefined {
  return withoutWhisper(tone?.replace(/\s+/g, ' ').trim() ?? '').slice(0, MAX_VOICE_TONE_CHARS) || undefined;
}

/** The tone from a form with a list of ready-made tones and a box to type one: a typed tone wins. */
export function chosenVoiceTone(picked: string | undefined, typed: string | undefined): string {
  return cleanVoiceTone(typed) ?? cleanVoiceTone(picked) ?? '';
}

/**
 * The instruction plus text sent to the TTS model. A scene's tone overrides the mood of the speaker's usual
 * style but keeps the slow child pace, so a frightened line is not rushed.
 */
export function aiVoicePrompt(style: string, text: string, tone?: string): string {
  const mood = cleanVoiceTone(tone);
  if (!mood) return `${style}: ${text}`;
  return `${style}. Tapi kalimat ini diucapkan dengan nada ${mood}, dengan ekspresi yang jelas terdengar, tetap pelan dan jelas: ${text}`;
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

/** How the owner calls a model on the dashboard. */
export function aiVoiceModelLabel(model: string): string {
  return model === MAIN_AI_VOICE_MODEL ? 'model utama' : 'model cadangan';
}

/**
 * Why an episode cannot get AI voices right now: every model is used up today, or the model the episode
 * already speaks with is (it waits instead of switching voice). Undefined when it can.
 */
export function aiVoiceBlock(
  usage: { exhaustedAt?: string; exhaustedModels?: string[] },
  episodeModel?: string,
): { kind: 'all' } | { kind: 'episode-model'; model: string } | undefined {
  // the last model may have run out on an episode tied to it, which leaves `exhaustedAt` unset
  if (usage.exhaustedAt || AI_VOICE_MODELS.every((model) => usage.exhaustedModels?.includes(model))) return { kind: 'all' };
  if (episodeModel && usage.exhaustedModels?.includes(episodeModel)) return { kind: 'episode-model', model: episodeModel };
  return undefined;
}

/** The AI voice helper's last run, when it stopped early or failed: its message, to show the owner why. */
export function lastAiVoiceProblem(log: readonly { by: string; message: string }[]): string | undefined {
  const last = [...log].reverse().find((entry) => entry.by === 'pengisi-suara');
  if (!last) return undefined;
  return /berhenti:|gagal/i.test(last.message) ? last.message : undefined;
}

/** Google's free quota per model per day, roughly (failed attempts count too). */
export const FREE_VOICES_PER_MODEL_PER_DAY = 10;

/** Today's voices per model for the owner over `keyCount` keys, e.g. "model utama 9 · model cadangan 4 (±10 per model per hari)". */
export function aiVoiceUsageSummary(usage: { modelRequests?: Record<string, number>; exhaustedModels?: string[] }, keyCount = 1): string {
  const parts = AI_VOICE_MODELS.map((model) => {
    const used = usage.modelRequests?.[model] ?? 0;
    const done = usage.exhaustedModels?.includes(model) ? ' (habis)' : '';
    return `${aiVoiceModelLabel(model)} ${used}${done}`;
  });
  return `${parts.join(' · ')} — jatah Google ±${FREE_VOICES_PER_MODEL_PER_DAY * keyCount} suara per model per hari`;
}
