import { describe, expect, it } from 'vitest';
import {
  GRIP_ARM,
  HEM_GRIP_POINT,
  TUG_PERIOD_FRAMES,
  TUG_START_FRAME,
  WHINE_SWAY_DEG,
  WHINE_SWAY_PERIOD_FRAMES,
  abayaEdgePoint,
  frontPalm,
  holdsHem,
  tugArms,
  tugHand,
  tugPull,
  tugReach,
  whineLook,
  whineSway,
} from './tuggingDress';

const distance = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('tugReach', () => {
  it('waits a moment, then reaches out smoothly to the hem', () => {
    expect(tugReach(0)).toBe(0);
    expect(tugReach(TUG_START_FRAME / 2)).toBeGreaterThan(0);
    expect(tugReach(TUG_START_FRAME / 2)).toBeLessThan(1);
    expect(tugReach(TUG_START_FRAME)).toBe(1);
  });
});

describe('tugPull', () => {
  it('does not tug before the hand holds the hem', () => {
    expect(holdsHem(TUG_START_FRAME - 1)).toBe(false);
    expect(tugPull(TUG_START_FRAME - 1)).toBe(0);
  });

  it('pulls in gently and lets go again once per tug', () => {
    expect(tugPull(TUG_START_FRAME)).toBeCloseTo(0);
    expect(tugPull(TUG_START_FRAME + TUG_PERIOD_FRAMES / 2)).toBeCloseTo(1);
    expect(tugPull(TUG_START_FRAME + TUG_PERIOD_FRAMES)).toBeCloseTo(0);
  });

  it('never jumps by much from one frame to the next', () => {
    for (let f = 0; f < 200; f++) expect(Math.abs(tugPull(f + 1) - tugPull(f))).toBeLessThan(0.15);
  });
});

describe('tugArms', () => {
  it('holds the front arm out to the hem when the tug is let go', () => {
    expect(tugArms(TUG_START_FRAME).kanan.bahu).toBeCloseTo(GRIP_ARM.bahu);
    expect(tugArms(TUG_START_FRAME).kanan.siku).toBeCloseTo(GRIP_ARM.siku);
  });

  it('pulls the front arm in towards the body at the strongest tug', () => {
    expect(tugArms(TUG_START_FRAME + TUG_PERIOD_FRAMES / 2).kanan.bahu).toBeLessThan(GRIP_ARM.bahu);
  });

  it('keeps the back arm hanging low beside the body', () => {
    for (let f = 0; f < 120; f += 10) expect(Math.abs(tugArms(f).kiri.bahu)).toBeLessThan(10);
  });
});

describe('the hem in the hand', () => {
  it('has the palm right at the held spot of the hem when the hand arrives', () => {
    expect(distance(frontPalm(GRIP_ARM), HEM_GRIP_POINT)).toBeLessThan(10);
  });

  it('holds a spot that lies on the left edge of Mother’s abaya', () => {
    const closest = Math.min(...Array.from({ length: 101 }, (_, i) => distance(abayaEdgePoint(i / 100), HEM_GRIP_POINT)));
    expect(closest).toBeLessThan(4);
  });

  it('pulls the hand away from the hem towards Mamas while tugging, only a little', () => {
    const pulled = tugHand(TUG_START_FRAME + TUG_PERIOD_FRAMES / 2);
    expect(pulled.x).toBeLessThan(HEM_GRIP_POINT.x);
    expect(distance(pulled, HEM_GRIP_POINT)).toBeLessThan(30);
  });
});

describe('whineSway', () => {
  it('stands still before reaching out', () => {
    expect(whineSway(0)).toBe(0);
  });

  it('sways softly to both sides, never further than the whining sway', () => {
    const sways = Array.from({ length: WHINE_SWAY_PERIOD_FRAMES }, (_, i) => whineSway(TUG_START_FRAME + i));
    expect(Math.max(...sways)).toBeGreaterThan(WHINE_SWAY_DEG * 0.9);
    expect(Math.min(...sways)).toBeLessThan(-WHINE_SWAY_DEG * 0.9);
    for (const s of sways) expect(Math.abs(s)).toBeLessThanOrEqual(WHINE_SWAY_DEG);
  });
});

describe('whineLook', () => {
  it('tilts the head against the sway and looks up at Mother at his right', () => {
    const quarter = TUG_START_FRAME + WHINE_SWAY_PERIOD_FRAMES;
    const elapsed = quarter + WHINE_SWAY_PERIOD_FRAMES / 4;
    const look = whineLook(elapsed);
    expect(Math.sign(look.headTiltDeg)).toBe(-Math.sign(whineSway(elapsed)));
    expect(look.gazeX).toBeGreaterThan(0);
    expect(look.gazeY).toBeLessThan(0);
  });
});
