// The first three seconds decide whether a viewer swipes a Short away. A Short therefore opens straight on
// its hook (no logo card), and a memorization Short shows its hook as big text over the first recitation.
// Pure helpers, unit-tested.
import type { Episode } from './types.ts';

/** How long the hook text stays on screen at the start of a memorization Short. */
export const HOOK_SECONDS = 3;
/** A hook is read in a glance: at most this many words. */
export const HOOK_MAX_WORDS = 10;
/** A memorization Short teaches one small portion: at most this many verses. */
export const MEMORIZATION_SHORT_MAX_VERSES = 3;

/** The hook with spaces tidied and cut to HOOK_MAX_WORDS words, or undefined when it is empty. */
export function tidyHook(text?: string): string | undefined {
  const words = text?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!words.length) return undefined;
  return words.slice(0, HOOK_MAX_WORDS).join(' ');
}

/** Default hook for a memorization Short whose idea brought none, e.g. "Hafal Al-Mulk ayat 1–3, yuk!". */
export function memorizationHook(surahName: string, verseFrom: number, verseTo: number): string {
  const range = verseFrom === verseTo ? `ayat ${verseFrom}` : `ayat ${verseFrom}–${verseTo}`;
  return `Hafal ${surahName} ${range}, yuk!`;
}

/** The last verse of a memorization Short starting at `verseFrom`, kept within the surah and MEMORIZATION_SHORT_MAX_VERSES. */
export function shortVerseTo(verseFrom: number, verseTo: number, verseCount: number): number {
  const from = Math.max(1, verseFrom);
  return Math.min(verseCount, Math.max(from, Math.min(verseTo, from + MEMORIZATION_SHORT_MAX_VERSES - 1)));
}

/** Hook text for a memorization Short (its idea's hook, else "Hafal … ayat …, yuk!"); none for other videos. */
export function memorizationShortHook(ep: Pick<Episode, 'idea' | 'memorization'>): string | undefined {
  const info = ep.idea.memorization;
  if (ep.idea.type !== 'memorization' || ep.idea.format !== 'short' || !info) return undefined;
  return tidyHook(ep.idea.hook) ?? memorizationHook(ep.memorization?.surahName ?? info.surahName, info.verseFrom, info.verseTo);
}
