import { describe, expect, it } from 'vitest';
import {
  GLOW_BASE_OPACITY,
  GLOW_PULSE_OPACITY,
  LEAN_DEG,
  LEAN_HEAD_DUCK_PX,
  LEAN_IN_FRAMES,
  PILLOW_HUG_ARM,
  PILLOW_SQUASH,
  SCREEN_HUE_CYCLE_FRAMES,
  SOFA_SIT_DROP_PX,
  WIGGLE_CYCLE_FRAMES,
  WIGGLE_DEG,
  WIGGLE_DELAY_FRAMES,
  WIGGLE_FRAMES,
  WIGGLE_HOP_PX,
  leanIn,
  pillowHugArms,
  pillowSquash,
  screenGlow,
  screenHue,
  tvBodyMotion,
  tvBodyTransform,
  tvHeadDuckPx,
  wiggleEnvelope,
  wiggleProgress,
} from './watchingTv';

/** A frame in the middle of the first happy wiggle. */
const MID_WIGGLE = WIGGLE_DELAY_FRAMES + WIGGLE_FRAMES / 2;
/** A frame after the lean-in, between two wiggles. */
const CALM_FRAME = WIGGLE_DELAY_FRAMES + WIGGLE_FRAMES + 10;

describe('leanIn', () => {
  it('starts upright and settles fully leaned in towards the screen', () => {
    expect(leanIn(0)).toBe(0);
    expect(leanIn(LEAN_IN_FRAMES)).toBe(1);
    expect(leanIn(LEAN_IN_FRAMES * 10)).toBe(1);
  });
});

describe('wiggleProgress', () => {
  it('waits a little before the first wiggle', () => {
    expect(wiggleProgress(0)).toBeNull();
    expect(wiggleProgress(WIGGLE_DELAY_FRAMES - 1)).toBeNull();
    expect(wiggleProgress(WIGGLE_DELAY_FRAMES)).toBe(0);
  });

  it('wiggles only now and then, repeating every cycle', () => {
    expect(wiggleProgress(CALM_FRAME)).toBeNull();
    expect(wiggleProgress(MID_WIGGLE + WIGGLE_CYCLE_FRAMES)).toBeCloseTo(0.5);
  });
});

describe('tvBodyMotion', () => {
  it('sits upright without hopping at the start', () => {
    expect(tvBodyMotion(0)).toEqual({ leanDeg: 0, hopPx: 0 });
  });

  it('stays leaned in towards the TV between wiggles', () => {
    expect(tvBodyMotion(CALM_FRAME)).toEqual({ leanDeg: LEAN_DEG, hopPx: 0 });
  });

  it('rocks and hops only a little during a wiggle', () => {
    for (let frame = WIGGLE_DELAY_FRAMES; frame < WIGGLE_DELAY_FRAMES + WIGGLE_FRAMES; frame++) {
      const { leanDeg, hopPx } = tvBodyMotion(frame);
      expect(Math.abs(leanDeg - LEAN_DEG)).toBeLessThanOrEqual(WIGGLE_DEG);
      expect(hopPx).toBeGreaterThanOrEqual(0);
      expect(hopPx).toBeLessThanOrEqual(WIGGLE_HOP_PX);
    }
    expect(tvBodyMotion(MID_WIGGLE).hopPx).toBeCloseTo(WIGGLE_HOP_PX);
  });

  it('moves softly from frame to frame, never jerking', () => {
    for (let frame = 0; frame < WIGGLE_CYCLE_FRAMES * 3; frame++) {
      const now = tvBodyMotion(frame);
      const next = tvBodyMotion(frame + 1);
      expect(Math.abs(next.leanDeg - now.leanDeg)).toBeLessThan(1);
      expect(Math.abs(next.hopPx - now.hopPx)).toBeLessThan(0.5);
    }
  });
});

describe('tvBodyTransform', () => {
  it('seats the child on the sofa, lowered and leaning', () => {
    expect(tvBodyTransform(CALM_FRAME)).toBe(`translate(0 ${SOFA_SIT_DROP_PX}) rotate(${LEAN_DEG} 120 330)`);
  });
});

describe('pillowHugArms', () => {
  it('wraps both arms round the pillow in front of the chest', () => {
    const { kiri, kanan } = pillowHugArms(CALM_FRAME, 0);
    expect(kiri).toEqual(kanan);
    expect(kiri).toEqual(PILLOW_HUG_ARM);
    expect(kiri.siku).toBeLessThan(-90);
  });

  it('squeezes the pillow tighter during a happy wiggle', () => {
    expect(pillowHugArms(MID_WIGGLE, 0).kanan.siku).toBeLessThan(PILLOW_HUG_ARM.siku);
    expect(pillowSquash(MID_WIGGLE)).toBeCloseTo(PILLOW_SQUASH);
    expect(pillowSquash(CALM_FRAME)).toBe(0);
  });
});

describe('tvHeadDuckPx', () => {
  it('lowers the head forward as he leans in', () => {
    expect(tvHeadDuckPx(0)).toBe(0);
    expect(tvHeadDuckPx(LEAN_IN_FRAMES)).toBe(LEAN_HEAD_DUCK_PX);
  });
});

describe('wiggleEnvelope', () => {
  it('is calm between wiggles and strongest in the middle of one', () => {
    expect(wiggleEnvelope(CALM_FRAME)).toBe(0);
    expect(wiggleEnvelope(MID_WIGGLE)).toBeCloseTo(1);
  });
});

describe('screenHue', () => {
  it('turns slowly round the colour wheel, a small step each frame', () => {
    expect(screenHue(0)).toBe(0);
    expect(screenHue(SCREEN_HUE_CYCLE_FRAMES / 2)).toBe(180);
    expect(screenHue(SCREEN_HUE_CYCLE_FRAMES)).toBe(0);
    expect(screenHue(1) - screenHue(0)).toBeLessThanOrEqual(1);
  });
});

describe('screenGlow', () => {
  it('glows softly without flickering', () => {
    for (let frame = 0; frame < 200; frame++) {
      const glow = screenGlow(frame);
      expect(glow).toBeGreaterThanOrEqual(GLOW_BASE_OPACITY - GLOW_PULSE_OPACITY);
      expect(glow).toBeLessThanOrEqual(GLOW_BASE_OPACITY + GLOW_PULSE_OPACITY);
      expect(Math.abs(screenGlow(frame + 1) - glow)).toBeLessThan(0.01);
    }
  });
});
