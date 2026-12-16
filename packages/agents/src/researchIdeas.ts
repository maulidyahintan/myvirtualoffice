// Turns an idea from Content Research into an episode idea. A memorization idea becomes a Hafalan Short of
// at most three verses, ready for prepareMemorization (verse text from equran.id, never written by AI).
// Pure, unit-tested.
import type { z } from 'zod';
import type { Idea } from '@kantor/shared/types';
import { shortVerseTo, tidyHook } from '@kantor/shared/shortsHook';
import type { IdeaSchema } from './schemas.ts';

export type ResearchIdea = z.infer<typeof IdeaSchema>;

const MEMORIZATION_SERIES = 'hafalan';
/** Surahs where the basmalah is not read separately: Al-Fatihah (it is verse 1) and At-Taubah. */
const SURAHS_WITHOUT_SEPARATE_BASMALAH = new Set([1, 9]);

/** The episode idea for a research idea; memorization ideas become Hafalan Shorts. */
export function ideaFromResearch(raw: ResearchIdea): Idea {
  const { memorization, hook, ...idea } = raw;
  const tidy = tidyHook(hook);
  if (!memorization) return { ...idea, ...(tidy && idea.format === 'short' ? { hook: tidy } : {}) };
  const verseFrom = Math.max(1, memorization.verseFrom);
  // the surah's verse count is checked again when the text is fetched
  const verseTo = shortVerseTo(verseFrom, memorization.verseTo, Number.POSITIVE_INFINITY);
  return {
    ...idea,
    series: MEMORIZATION_SERIES,
    format: 'short',
    type: 'memorization',
    ...(tidy ? { hook: tidy } : {}),
    memorization: {
      surah: memorization.surah,
      surahName: memorization.surahName,
      verseFrom,
      verseTo,
      repetitions: memorization.repetitions,
      basmalah: verseFrom === 1 && !SURAHS_WITHOUT_SEPARATE_BASMALAH.has(memorization.surah),
    },
  };
}
