import { describe, expect, it } from 'vitest';
import {
  CRAYON_TIP,
  CYCLE_FRAMES,
  DRAW_FRAMES,
  DRAWING_SPELLS,
  PAPER,
  crayonArms,
  crayonHead,
  crayonTip,
  drawingProgress,
  lookUp,
  visibleStrokes,
} from './drawingWithCrayon';
import { rightArmGrip } from './stackingBlocks';

const WHOLE_ACTION = CYCLE_FRAMES * (DRAWING_SPELLS + 1);

describe('lookUp', () => {
  it('keeps the head bowed while drawing and lifts it in the pause after each drawing spell', () => {
    expect(lookUp(DRAW_FRAMES / 2)).toBe(0);
    expect(lookUp(DRAW_FRAMES + (CYCLE_FRAMES - DRAW_FRAMES) / 2)).toBe(1);
    expect(lookUp(CYCLE_FRAMES + DRAW_FRAMES / 2)).toBe(0);
  });

  it('lifts and lowers the head softly, without jumps between frames', () => {
    for (let f = 1; f < WHOLE_ACTION; f++) expect(Math.abs(lookUp(f) - lookUp(f - 1))).toBeLessThan(0.15);
  });
});

describe('drawingProgress', () => {
  it('starts with an empty paper and finishes the picture after the drawing spells', () => {
    expect(drawingProgress(0)).toBe(0);
    expect(visibleStrokes(0).flat().length).toBeLessThanOrEqual(1);
    expect(drawingProgress(CYCLE_FRAMES * DRAWING_SPELLS)).toBe(1);
    expect(drawingProgress(Number.POSITIVE_INFINITY)).toBe(1);
  });

  it('does not draw while he is looking up', () => {
    expect(drawingProgress(DRAW_FRAMES + 5)).toBe(drawingProgress(CYCLE_FRAMES - 1));
  });

  it('only ever adds lines to the picture', () => {
    for (let f = 1; f < WHOLE_ACTION; f++) expect(drawingProgress(f)).toBeGreaterThanOrEqual(drawingProgress(f - 1));
    const lines = (f: number) => visibleStrokes(f).reduce((sum, s) => sum + s.length, 0);
    expect(lines(WHOLE_ACTION)).toBeGreaterThan(lines(DRAW_FRAMES));
  });
});

describe('crayonTip', () => {
  it('stays on the paper the whole time', () => {
    for (let f = 0; f < WHOLE_ACTION; f++) {
      const tip = crayonTip(f, f);
      expect(tip.y).toBeGreaterThanOrEqual(PAPER.topY);
      expect(tip.y).toBeLessThanOrEqual(PAPER.bottomY);
      expect(tip.x).toBeGreaterThan(PAPER.bottomLeftX);
      expect(tip.x).toBeLessThan(PAPER.topRightX);
    }
  });

  it('moves the crayon gently, without jumps between frames', () => {
    // well under 2% of the 400 px rig per frame
    const maxStepPx = 4;
    for (let f = 1; f < WHOLE_ACTION; f++) {
      const a = crayonTip(f - 1, f - 1);
      const b = crayonTip(f, f);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(maxStepPx);
    }
  });

  it('holds the crayon still while he looks up', () => {
    const looking = DRAW_FRAMES + (CYCLE_FRAMES - DRAW_FRAMES) / 2;
    expect(crayonTip(looking, looking)).toEqual(crayonTip(looking, looking + 3));
  });
});

describe('crayonArms', () => {
  it('puts the crayon tip in the front hand exactly where the picture is drawn', () => {
    for (let f = 0; f < WHOLE_ACTION; f += 7) {
      const grip = rightArmGrip(crayonArms(f, f).kanan);
      const tip = crayonTip(f, f);
      expect(grip.x + CRAYON_TIP.x).toBeCloseTo(tip.x, 3);
      expect(grip.y + CRAYON_TIP.y).toBeCloseTo(tip.y, 3);
    }
  });

  it('keeps the other hand resting on the lap', () => {
    expect(Math.abs(crayonArms(0, 0).kiri.bahu)).toBeLessThan(10);
  });
});

describe('crayonHead', () => {
  it('looks down at the paper while drawing and up while looking at the thing he draws', () => {
    const drawing = crayonHead(DRAW_FRAMES / 2);
    const looking = crayonHead(DRAW_FRAMES + (CYCLE_FRAMES - DRAW_FRAMES) / 2);
    expect(drawing.gazeY).toBeGreaterThan(0);
    expect(looking.gazeY).toBeLessThan(0);
    expect(looking.dropPx).toBeLessThan(drawing.dropPx);
  });
});
