// Layout of the printable product pages (A4 portrait at 300 dpi): where flashcards, tracing rows and matching
// items go. Pure functions, unit-tested.

/** A4 portrait at 300 dpi (px). */
export const A4 = { width: 2480, height: 3508 } as const;
/** White margin kept around the printable area (px, about 1.3 cm). */
export const PAGE_MARGIN_PX = 150;
/** Space for the page header (title) and footer (channel line). */
export const HEADER_PX = 420;
export const FOOTER_PX = 200;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The area between header and footer inside the margins. */
export function contentBox(): Box {
  return {
    x: PAGE_MARGIN_PX,
    y: PAGE_MARGIN_PX + HEADER_PX,
    width: A4.width - 2 * PAGE_MARGIN_PX,
    height: A4.height - 2 * PAGE_MARGIN_PX - HEADER_PX - FOOTER_PX,
  };
}

/** Flashcards per printed page: 2 columns × 3 rows of fold-over cards (front | back). */
export const CARDS_PER_PAGE = 6;
const CARD_COLUMNS = 2;
const CARD_GAP_PX = 60;

/** Boxes for `count` cards (at most CARDS_PER_PAGE) on one page, row by row. */
export function cardBoxes(count: number): Box[] {
  const area = contentBox();
  const rows = Math.ceil(CARDS_PER_PAGE / CARD_COLUMNS);
  const width = (area.width - CARD_GAP_PX * (CARD_COLUMNS - 1)) / CARD_COLUMNS;
  const height = (area.height - CARD_GAP_PX * (rows - 1)) / rows;
  return Array.from({ length: Math.min(count, CARDS_PER_PAGE) }, (_, i) => ({
    x: area.x + (i % CARD_COLUMNS) * (width + CARD_GAP_PX),
    y: area.y + Math.floor(i / CARD_COLUMNS) * (height + CARD_GAP_PX),
    width,
    height,
  }));
}

/** Split items into pages of `perPage`. */
export function chunk<T>(items: readonly T[], perPage: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage));
  return pages;
}

/** Tracing practice: one row per letter, the letter shown solid once and then dotted to trace this many times. */
export const TRACES_PER_ROW = 4;
/** At most this many letters fit on one tracing page. */
export const MAX_TRACING_ROWS = 6;

/** Row boxes for `count` tracing rows (at most MAX_TRACING_ROWS), evenly down the content area. */
export function tracingRows(count: number): Box[] {
  const area = contentBox();
  const rows = Math.min(count, MAX_TRACING_ROWS);
  const height = area.height / MAX_TRACING_ROWS;
  return Array.from({ length: rows }, (_, i) => ({ x: area.x, y: area.y + i * height, width: area.width, height }));
}

/**
 * The order of the right-hand column in a matching exercise: shuffled the same way every render (from a
 * seed), and never leaving every item next to its own match.
 */
export function matchingOrder(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let state = seed || 1;
  const random = () => {
    // xorshift: small, deterministic
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 10_000) / 10_000;
  };
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // a matching exercise where everything is already across from its match teaches nothing: rotate instead
  if (count > 1 && order.every((value, index) => value === index)) return order.map((_, i) => (i + 1) % count);
  return order;
}

/** Cover title sizes (px) by title length, so a long title still leaves room for the selling points. */
const COVER_TITLE_STEPS: readonly (readonly [maxChars: number, sizePx: number])[] = [
  [24, 120],
  [40, 100],
  [60, 84],
];
const COVER_TITLE_LONGEST_PX = 72;

/** Font size (px) of the cover title. */
export function coverTitleSize(title: string): number {
  return COVER_TITLE_STEPS.find(([maxChars]) => title.length <= maxChars)?.[1] ?? COVER_TITLE_LONGEST_PX;
}

/** Arabic vowel marks and the small alif: drawn above or below a letter, so they add no width. */
const ARABIC_MARKS = /[ً-ٰٟۖ-ۭ]/g;
/** Rough width of one letter as a share of the font size (Arabic letters join, so they are a little narrower). */
const LETTER_WIDTH_SHARE = 0.55;
/** A letter or word fills at most this share of its cell, leaving room between the traces. */
const CELL_FILL_SHARE = 0.85;
/** A single letter is drawn this high in its row. */
const LETTER_HEIGHT_SHARE = 0.62;

/** Font size (px) that fits a letter or a short word in a tracing cell: words get smaller so they never overlap. */
export function tracingFontSize(text: string, cellWidth: number, rowHeight: number): number {
  const letters = Math.max(1, text.replace(ARABIC_MARKS, '').replace(/\s/g, '').length);
  const fitsWidth = (cellWidth * CELL_FILL_SHARE) / (letters * LETTER_WIDTH_SHARE);
  return Math.min(rowHeight * LETTER_HEIGHT_SHARE, fitsWidth);
}
