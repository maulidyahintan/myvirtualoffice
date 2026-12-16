// Which word of a verse is being read, so it can light up while the child reads along. Without word timing from
// the recording, each word gets a share of the reading time by its length. Pure, unit-tested.

/** The reciter needs the end of each reading for its last word and a breath, like the story subtitles. */
export const SPOKEN_SHARE_OF_READING = 0.9;

/** Share of the reading (0..1) at which each word starts, weighted by the word's length. */
export function wordStartShares(words: string[]): number[] {
  const weights = words.map((w) => w.length + 1);
  const total = weights.reduce((a, b) => a + b, 0);
  let before = 0;
  return weights.map((weight) => {
    const start = total ? (before / total) * SPOKEN_SHARE_OF_READING : 0;
    before += weight;
    return start;
  });
}

/** The word being read at `share` of the reading (0..1), or -1 before the reading starts. */
export function currentWordIndex(words: string[], share: number): number {
  if (!words.length || share < 0) return -1;
  return wordStartShares(words).findLastIndex((start) => share >= start);
}

/** Words of a verse line, split on spaces (Arabic waqf marks stay with their word). */
export function verseWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}
