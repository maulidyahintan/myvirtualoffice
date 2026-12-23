// Font size of Arabic text on a card: the longer the text, the smaller the letters, so it always fits; and the
// layout of a prayer card (which lines it shows, how big).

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

/** Arabic size on a prayer card that also shows latin and meaning (px). */
const PRAYER_ARABIC_PX = 76;
const PRAYER_ARABIC_VERTICAL_PX = 64;
/** Size of the meaning on a prayer card, and the smaller one for a long meaning (px). */
const MEANING_PX = 40;
const LONG_MEANING_PX = 32;
const LONG_MEANING_CHARS = 180;

/** What a prayer card shows and how big; `withoutLatin` shows the Arabic and its meaning, `arabicOnly` the Arabic alone. */
export interface PrayerCardLayout {
  arabicSizePx: number;
  showsLatin: boolean;
  showsMeaning: boolean;
  meaningSizePx: number;
}

/** The layout of a prayer card for `prayer` on a landscape or portrait video. */
export function prayerCardLayout(
  prayer: { arabic: string; latin: string; meaning: string; arabicOnly?: boolean; withoutLatin?: boolean },
  isVertical: boolean,
): PrayerCardLayout {
  const fixedArabicSize = isVertical ? PRAYER_ARABIC_VERTICAL_PX : PRAYER_ARABIC_PX;
  const meaningSizePx = prayer.meaning.length > LONG_MEANING_CHARS ? LONG_MEANING_PX : MEANING_PX;
  if (prayer.arabicOnly) return { arabicSizePx: arabicFontSize(prayer.arabic, isVertical), showsLatin: false, showsMeaning: false, meaningSizePx };
  if (prayer.withoutLatin) {
    // a long verse with its meaning: the Arabic shrinks with its length, but never above the size beside a latin line
    return { arabicSizePx: Math.min(fixedArabicSize, arabicFontSize(prayer.arabic, isVertical)), showsLatin: false, showsMeaning: true, meaningSizePx };
  }
  return { arabicSizePx: fixedArabicSize, showsLatin: Boolean(prayer.latin), showsMeaning: true, meaningSizePx: MEANING_PX };
}
