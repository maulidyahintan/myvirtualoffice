import { describe, expect, it } from 'vitest';
import { chapterStartsWithBridges, compilationBridges } from './compilationBridge.ts';

describe('chapterStartsWithBridges', () => {
  it('starts each later chapter at the card that announces it', () => {
    // video 0 (60 s) · card (3 s) · video 1 (40 s) · card (3 s) · video 2
    expect(chapterStartsWithBridges([60, 40, 50], 3)).toEqual([0, 60, 103]);
  });

  it('starts a single video at zero', () => {
    expect(chapterStartsWithBridges([42], 3)).toEqual([0]);
  });
});

describe('compilationBridges', () => {
  it('makes one card before every video after the first, numbered in the whole list', () => {
    expect(compilationBridges(['A', 'B', 'C'])).toEqual([
      { nextTitle: 'B', position: 2, total: 3 },
      { nextTitle: 'C', position: 3, total: 3 },
    ]);
  });
});
