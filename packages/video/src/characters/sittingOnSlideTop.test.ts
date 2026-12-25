import { describe, expect, it } from 'vitest';
import {
  BREATH_PERIOD_FRAMES,
  GRIP_POINT,
  HIP_POINT,
  INHALE_LIFT_PX,
  LEG_RADIUS_PX,
  bedTopY,
  bodyLean,
  breathIn,
  slideTopSkeleton,
} from './sittingOnSlideTop';

/** Frames to check: two full breaths. */
const FRAMES = Array.from({ length: BREATH_PERIOD_FRAMES * 2 }, (_, frame) => frame);
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('sitting at the top of the slide', () => {
  it('keeps the hips seated on the platform edge the whole time', () => {
    for (const frame of FRAMES) expect(slideTopSkeleton(frame).hip).toEqual(HIP_POINT);
  });

  it('stretches both legs straight out, resting on the chute without sinking into it', () => {
    const { hip, knee, ankle } = slideTopSkeleton(0);
    const thighSlope = (knee.y - hip.y) / (knee.x - hip.x);
    const shinSlope = (ankle.y - knee.y) / (ankle.x - knee.x);
    expect(shinSlope).toBeCloseTo(thighSlope, 6);
    expect(ankle.x).toBeGreaterThan(knee.x);
    for (const joint of [hip, knee, ankle]) expect(bedTopY(joint.x) - joint.y).toBeCloseTo(LEG_RADIUS_PX, 6);
  });

  it('points the feet up, soles facing down the slide', () => {
    const { ankle, toe } = slideTopSkeleton(0);
    expect(toe.y).toBeLessThan(ankle.y - 10);
  });

  it('keeps both hands gripping the rail beside the hips through every breath', () => {
    for (const frame of FRAMES) expect(distance(slideTopSkeleton(frame).hand, GRIP_POINT)).toBeLessThan(0.01);
    expect(Math.abs(GRIP_POINT.x - HIP_POINT.x)).toBeLessThan(20);
  });

  it('starts breathed out and takes slow deep breaths in and out', () => {
    expect(breathIn(0)).toBe(0);
    expect(breathIn(BREATH_PERIOD_FRAMES / 2)).toBeCloseTo(1);
    expect(breathIn(BREATH_PERIOD_FRAMES)).toBeCloseTo(0);
  });

  it('lifts the chest and leans back breathing in, leaning forward again ready to slide breathing out', () => {
    const out = slideTopSkeleton(0);
    const full = slideTopSkeleton(BREATH_PERIOD_FRAMES / 2);
    expect(out.shoulder.y - full.shoulder.y).toBeGreaterThan(INHALE_LIFT_PX);
    expect(full.headTurnDeg).toBeLessThan(out.headTurnDeg);
    for (const frame of FRAMES) expect(bodyLean(frame)).toBeGreaterThan(0);
    expect(bodyLean(BREATH_PERIOD_FRAMES / 2)).toBeLessThan(bodyLean(0));
  });

  it('moves softly without jerks between frames', () => {
    for (const frame of FRAMES.slice(1)) {
      const now = slideTopSkeleton(frame);
      const before = slideTopSkeleton(frame - 1);
      expect(distance(now.head, before.head)).toBeLessThan(0.5);
      expect(distance(now.elbow, before.elbow)).toBeLessThan(1);
    }
  });
});
