// Progress shown to the child in a memorization video: one star per verse, and a celebration at the end.
// Pure, unit-tested.

/** Above this many verses the stars get too small to read, so only "Ayat 2 dari 12" is shown. */
export const MAX_VERSE_STARS = 10;

export type VerseStarState = 'done' | 'current' | 'todo';

/**
 * One state per memorized verse: verses before the current one are done, the current one is being read.
 * On the basmalah (`currentVerse` 0) every star is still to do. Empty when there are too many verses for stars.
 */
export function verseStars(totalVerses: number, currentVerse: number): VerseStarState[] {
  if (totalVerses < 1 || totalVerses > MAX_VERSE_STARS) return [];
  return Array.from({ length: totalVerses }, (_, i) => {
    const verse = i + 1;
    if (verse < currentVerse) return 'done';
    return verse === currentVerse ? 'current' : 'todo';
  });
}

/** The position label in the header: the basmalah has no verse number. */
export function verseProgressLabel(totalVerses: number, currentVerse: number): string {
  return currentVerse < 1 ? 'Basmalah' : `Ayat ${currentVerse} dari ${totalVerses}`;
}

/** The cheer at the end of a memorization video, so the child has a reason to watch to the last verse. */
export function memorizationCheer(surahName: string, totalVerses: number): { title: string; subtitle: string } {
  return {
    title: 'Hore, Adik hebat!',
    subtitle: `${totalVerses} ayat Surat ${surahName} sudah selesai`,
  };
}
