import { describe, expect, it } from 'vitest';
import { A4, CARDS_PER_PAGE, MAX_TRACING_ROWS, PAGE_MARGIN_PX, cardBoxes, chunk, contentBox, coverTitleSize, matchingOrder, tracingFontSize, tracingRows } from './pageLayout';

const inside = (box: { x: number; y: number; width: number; height: number }) =>
  box.x >= PAGE_MARGIN_PX && box.y >= PAGE_MARGIN_PX && box.x + box.width <= A4.width - PAGE_MARGIN_PX + 0.5 && box.y + box.height <= A4.height - PAGE_MARGIN_PX + 0.5;

describe('page layout', () => {
  it('keeps the content inside the print margins', () => {
    expect(inside(contentBox())).toBe(true);
  });

  it('places up to six flashcards inside the margins without overlapping', () => {
    const boxes = cardBoxes(10);
    expect(boxes).toHaveLength(CARDS_PER_PAGE);
    for (const box of boxes) expect(inside(box)).toBe(true);
    expect(boxes[1].x).toBeGreaterThan(boxes[0].x + boxes[0].width);
    expect(boxes[2].y).toBeGreaterThan(boxes[0].y + boxes[0].height);
  });

  it('splits items into pages', () => {
    expect(chunk([1, 2, 3, 4, 5, 6, 7], 6)).toEqual([[1, 2, 3, 4, 5, 6], [7]]);
  });

  it('stacks tracing rows down the page, at most six', () => {
    const rows = tracingRows(9);
    expect(rows).toHaveLength(MAX_TRACING_ROWS);
    expect(rows[1].y).toBeGreaterThan(rows[0].y);
    for (const row of rows) expect(inside(row)).toBe(true);
  });
});

describe('matchingOrder', () => {
  it('is a shuffle of every item', () => {
    expect([...matchingOrder(6, 7)].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('is the same for the same seed', () => {
    expect(matchingOrder(6, 42)).toEqual(matchingOrder(6, 42));
  });

  it('never leaves every item across from its own match', () => {
    for (let seed = 1; seed < 50; seed++) expect(matchingOrder(4, seed).every((value, index) => value === index)).toBe(false);
  });
});

describe('coverTitleSize', () => {
  it('shrinks the title as it gets longer', () => {
    const short = coverTitleSize('Doa Hujan');
    const long = coverTitleSize('Poster Adab Masuk Rumah: Bismillah dan Salam untuk Anak Muslim');
    expect(long).toBeLessThan(short);
    expect(coverTitleSize('x'.repeat(200))).toBeGreaterThanOrEqual(60);
  });
});

describe('tracingFontSize', () => {
  const cell = 436;
  const row = 446;

  it('draws a single letter as big as the row allows', () => {
    expect(tracingFontSize('ب', cell, row)).toBeCloseTo(row * 0.62);
  });

  it('shrinks a word so it fits its cell', () => {
    const size = tracingFontSize('سَلَام', cell, row);
    expect(size).toBeLessThan(row * 0.62);
    expect(4 * size * 0.55).toBeLessThanOrEqual(cell);
  });

  it('does not count vowel marks as width', () => {
    expect(tracingFontSize('سَلَام', cell, row)).toBe(tracingFontSize('سلام', cell, row));
  });
});
