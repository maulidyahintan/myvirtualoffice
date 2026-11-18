// Font size of Arabic text on a card: the longer the text, the smaller the letters, so it always fits.

/** Upper length bounds (characters) and the font size (px) for text up to that length. */
const SIZE_STEPS: readonly (readonly [maxLength: number, fontSizePx: number])[] = [
  [40, 104],
  [80, 88],
  [140, 72],
  [220, 60],
];
const LONGEST_FONT_SIZE_PX = 50;
/** A portrait (Shorts) card is narrower, so its letters are this much smaller. */
const VERTICAL_SCALE = 0.82;

/** Font size (px) for Arabic `text` on a card, smaller on a portrait video. */
export function arabicFontSize(text: string, isVertical: boolean): number {
  const step = SIZE_STEPS.find(([maxLength]) => text.length < maxLength);
  const base = step ? step[1] : LONGEST_FONT_SIZE_PX;
  return isVertical ? Math.round(base * VERTICAL_SCALE) : base;
}
