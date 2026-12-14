// The owner editing a script before approving it: one scene's narration (what is read aloud) and its short
// visual direction for the Director. Pure, unit-tested.
import { cleanVoiceTone } from './aiVoiceModels.ts';
import type { Script } from './types.ts';

/** Longest narration one scene may hold (characters): a scene is a few sentences, not a chapter. */
export const MAX_SCENE_NARRATION_CHARS = 1200;

/** Spaces and line breaks collapsed, as the narration is read and shown on one line. */
export function cleanNarration(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * The script with scene `index` (0-based) given a new narration and, when given, a new visual direction and
 * AI voice tone (an empty tone clears it); or undefined when nothing changes or the edit is not allowed
 * (empty, too long, no such scene).
 */
export function withEditedScene(script: Script, index: number, narration: string, visualDirection?: string, voiceTone?: string): Script | undefined {
  const scene = script.scenes[index];
  const text = cleanNarration(narration);
  if (!scene || !text || text.length > MAX_SCENE_NARRATION_CHARS) return undefined;
  const direction = visualDirection === undefined ? scene.visualDirection : cleanNarration(visualDirection) || scene.visualDirection;
  const tone = voiceTone === undefined ? scene.voiceTone : cleanVoiceTone(voiceTone);
  if (text === scene.narration && direction === scene.visualDirection && tone === scene.voiceTone) return undefined;
  const scenes = script.scenes.map((s, i) => (i === index ? { ...s, narration: text, visualDirection: direction, voiceTone: tone } : s));
  return { ...script, scenes };
}
