// Short "up next" cards between the videos of a compilation, so a long video feels like one show and children
// know something new is coming. Pure, unit-tested.

/** Length of one card between two videos. */
export const COMPILATION_BRIDGE_SECONDS = 3;

/** Text and position shown on the card before video `position` (1-based) of `total`. */
// a type alias, not an interface: Remotion needs composition props assignable to Record<string, unknown>
export type CompilationBridgeProps = {
  nextTitle: string;
  position: number;
  total: number;
};

/**
 * Where each video's chapter starts when a card plays before every video but the first. The card belongs to the
 * chapter of the video it announces, so a chapter link opens on "Setelah ini: …".
 */
export function chapterStartsWithBridges(durations: number[], bridgeSeconds = COMPILATION_BRIDGE_SECONDS): number[] {
  let cardStart = 0;
  return durations.map((duration, i) => {
    const start = Math.round(cardStart * 10) / 10;
    // the next chapter opens on its card, right after this video; the first video has no card
    cardStart += duration + (i > 0 ? bridgeSeconds : 0);
    return start;
  });
}

/** The cards, one before each video after the first. */
export function compilationBridges(titles: string[]): CompilationBridgeProps[] {
  return titles.slice(1).map((nextTitle, i) => ({ nextTitle, position: i + 2, total: titles.length }));
}
