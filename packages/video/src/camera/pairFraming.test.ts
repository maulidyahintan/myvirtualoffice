import { describe, expect, it } from 'vitest';
import { framePairs, pairShiftToFit } from './pairFraming';

const faces = [
  { x: 500, y: 400 },
  { x: 700, y: 500 },
  { x: 900, y: 600 },
];

describe('framePairs', () => {
  it('aims at the middle of a pair for both of them', () => {
    const framed = framePairs(faces, [[0, 1]]);
    expect(framed[0]).toEqual({ x: 600, y: 450 });
    expect(framed[1]).toEqual({ x: 600, y: 450 });
    expect(framed[2]).toEqual(faces[2]);
  });

  it('leaves the faces alone without a pair, or with a missing character', () => {
    expect(framePairs(faces, [])).toEqual(faces);
    expect(framePairs(faces, [[0, -1]])).toEqual(faces);
  });

  it('does not change the faces it was given', () => {
    framePairs(faces, [[0, 2]]);
    expect(faces[0]).toEqual({ x: 500, y: 400 });
  });
});

describe('pairShiftToFit', () => {
  it('does not move a pair that fits on the stage', () => {
    expect(pairShiftToFit(700, 115, 1080)).toBe(0);
  });

  it('moves the pair left just enough to keep the child on a narrow stage', () => {
    expect(pairShiftToFit(975, 115, 1080)).toBe(975 + 115 + 40 - 1080);
  });
});
