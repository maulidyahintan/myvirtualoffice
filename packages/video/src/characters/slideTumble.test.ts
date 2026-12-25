import { describe, expect, it } from 'vitest';
import {
  CHUTE_BOTTOM,
  CHUTE_TOP,
  HEAD_SHAKE_FRAMES,
  HEAD_SHAKE_START_FRAME,
  ROLL_PIVOT,
  SIT_FRAME,
  SLIDE_START_FRAME,
  SLOPE_DEG,
  TUMBLE_START_FRAME,
  furRuffle,
  headShake,
  legSpread,
  sandPuff,
  shiftForBottomAt,
  slideProgress,
  slideTumblePose,
} from './slideTumble';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);
const END_FRAME = HEAD_SHAKE_START_FRAME + HEAD_SHAKE_FRAMES;
/** Mochi's bottom in the upright rig (rig px). */
const BOTTOM = { x: 120, y: 392 };

/** Where Mochi's bottom ends up on screen for a pose (rig px). */
function bottomOf(pose: { x: number; lift: number; rollDeg: number }): { x: number; y: number } {
  const rad = (pose.rollDeg * Math.PI) / 180;
  const dx = BOTTOM.x - ROLL_PIVOT.x;
  const dy = BOTTOM.y - ROLL_PIVOT.y;
  return {
    x: ROLL_PIVOT.x + dx * Math.cos(rad) - dy * Math.sin(rad) + pose.x,
    y: ROLL_PIVOT.y + dx * Math.sin(rad) + dy * Math.cos(rad) - pose.lift,
  };
}

describe('shiftForBottomAt', () => {
  it('puts the bottom of the tilted cat exactly on the given point', () => {
    const point = { x: -50, y: 300 };
    const bottom = bottomOf({ ...shiftForBottomAt(point, SLOPE_DEG), rollDeg: SLOPE_DEG });
    expect(bottom.x).toBeCloseTo(point.x);
    expect(bottom.y).toBeCloseTo(point.y);
  });
});

describe('slideTumblePose', () => {
  it('starts perched at the top of the chute, tilted with the slope', () => {
    const pose = slideTumblePose(0);
    const bottom = bottomOf(pose);
    expect(bottom.x).toBeCloseTo(CHUTE_TOP.x);
    expect(bottom.y).toBeCloseTo(CHUTE_TOP.y);
    expect(pose.rollDeg).toBeCloseTo(SLOPE_DEG);
  });

  it('keeps its bottom on the chute all the way down', () => {
    for (const f of frames(TUMBLE_START_FRAME)) {
      const bottom = bottomOf(slideTumblePose(f));
      const along = (bottom.x - CHUTE_TOP.x) / (CHUTE_BOTTOM.x - CHUTE_TOP.x);
      expect(bottom.y).toBeCloseTo(CHUTE_TOP.y + along * (CHUTE_BOTTOM.y - CHUTE_TOP.y));
    }
  });

  it('is wide-eyed while sliding and squeezes its eyes shut while tumbling', () => {
    expect(slideTumblePose(SLIDE_START_FRAME + 10).surprised).toBe(true);
    expect(slideTumblePose(TUMBLE_START_FRAME + 10).surprised).toBe(false);
    expect(slideTumblePose(TUMBLE_START_FRAME + 10).eyesShut).toBe(true);
    expect(slideTumblePose(SIT_FRAME).eyesShut).toBe(false);
  });

  it('tumbles head over heels nearly a full turn in the sand', () => {
    const angles = frames(SIT_FRAME - TUMBLE_START_FRAME).map((f) => slideTumblePose(TUMBLE_START_FRAME + f).rollDeg);
    expect(Math.max(...angles)).toBeGreaterThan(300);
  });

  it('moves and turns smoothly from frame to frame, without sudden jumps', () => {
    for (const f of frames(SIT_FRAME - 1)) {
      const now = slideTumblePose(f);
      const next = slideTumblePose(f + 1);
      expect(Math.abs(next.rollDeg - now.rollDeg)).toBeLessThan(15);
      expect(Math.hypot(next.x - now.x, next.lift - now.lift)).toBeLessThan(25);
    }
  });

  it('ends sitting upright in its own place in the sand', () => {
    const pose = slideTumblePose(SIT_FRAME);
    expect(pose.x).toBe(0);
    expect(pose.lift).toBe(0);
    expect(pose.rollDeg).toBe(0);
    expect(slideTumblePose(END_FRAME + 10).headTiltDeg).toBe(0);
  });
});

describe('slideProgress', () => {
  it('waits at the top, then speeds up down the chute', () => {
    expect(slideProgress(SLIDE_START_FRAME)).toBe(0);
    const firstStep = slideProgress(SLIDE_START_FRAME + 2) - slideProgress(SLIDE_START_FRAME + 1);
    const lastStep = slideProgress(TUMBLE_START_FRAME) - slideProgress(TUMBLE_START_FRAME - 1);
    expect(lastStep).toBeGreaterThan(firstStep);
    expect(slideProgress(TUMBLE_START_FRAME)).toBe(1);
  });
});

describe('legSpread', () => {
  it('spreads all four legs wide for the slide and tucks them in for the tumble', () => {
    expect(legSpread(0)).toBe(0);
    expect(legSpread(SLIDE_START_FRAME)).toBe(1);
    expect(legSpread(TUMBLE_START_FRAME - 1)).toBe(1);
    expect(legSpread(SIT_FRAME)).toBe(0);
  });
});

describe('furRuffle', () => {
  it('keeps the fur neat on the slide and leaves it messy after the tumble', () => {
    expect(furRuffle(TUMBLE_START_FRAME)).toBe(0);
    expect(furRuffle(SIT_FRAME)).toBe(1);
    expect(furRuffle(END_FRAME + 30)).toBe(1);
  });
});

describe('headShake', () => {
  it('shakes the head to both sides after sitting up', () => {
    const angles = frames(HEAD_SHAKE_FRAMES).map((f) => headShake(HEAD_SHAKE_START_FRAME + f));
    expect(Math.max(...angles)).toBeGreaterThan(5);
    expect(Math.min(...angles)).toBeLessThan(-5);
  });

  it('keeps the head still before the shake', () => {
    expect(headShake(SIT_FRAME)).toBe(0);
  });
});

describe('sandPuff', () => {
  it('throws up a puff of sand only on landing, spreading out as it fades', () => {
    expect(sandPuff(TUMBLE_START_FRAME - 1).visible).toBe(false);
    const early = sandPuff(TUMBLE_START_FRAME + 5);
    const later = sandPuff(TUMBLE_START_FRAME + 20);
    expect(early.visible).toBe(true);
    expect(later.spread).toBeGreaterThan(early.spread);
    expect(sandPuff(SIT_FRAME).visible).toBe(false);
  });
});
