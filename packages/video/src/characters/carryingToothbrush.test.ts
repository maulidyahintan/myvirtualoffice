import { describe, expect, it } from 'vitest';
import {
  HEAD_RAISE_PX,
  HEAD_SWAGGER_DEG,
  STEP_BOB_PX,
  STEP_CYCLE_FRAMES,
  TAIL_RAISE_DEG,
  TAIL_SWAY_DEG,
  WALK_FRAMES,
  WALK_START_X_PX,
  carryingToothbrushPose,
  headRaise,
  headSwagger,
  strutLift,
  strutStep,
  strutX,
  uprightTailWag,
} from './carryingToothbrush';

const SAMPLE_FRAMES = Array.from({ length: WALK_FRAMES * 2 }, (_, i) => i);

describe('carrying the toothbrush in the mouth', () => {
  it('starts on the left and walks steadily in to its spot, then stays there', () => {
    expect(strutX(0)).toBe(WALK_START_X_PX);
    expect(strutX(WALK_FRAMES / 2)).toBeGreaterThan(WALK_START_X_PX);
    expect(strutX(WALK_FRAMES)).toBe(0);
    expect(strutX(WALK_FRAMES * 2)).toBe(0);
    for (const f of SAMPLE_FRAMES.slice(1)) expect(strutX(f)).toBeGreaterThanOrEqual(strutX(f - 1));
  });

  it('steps while walking and stands still once it has arrived', () => {
    expect(strutStep(0)).not.toBeNull();
    expect(strutStep(WALK_FRAMES - 1)).not.toBeNull();
    expect(strutStep(WALK_FRAMES)).toBeNull();
    expect(carryingToothbrushPose(WALK_FRAMES + 10).step).toBeNull();
  });

  it('bobs the body up only a little with each step, and not at all when standing', () => {
    for (const f of SAMPLE_FRAMES) {
      expect(strutLift(f)).toBeGreaterThanOrEqual(0);
      expect(strutLift(f)).toBeLessThanOrEqual(STEP_BOB_PX);
    }
    expect(strutLift(STEP_CYCLE_FRAMES / 4)).toBeCloseTo(STEP_BOB_PX);
    expect(strutLift(WALK_FRAMES + 5)).toBe(0);
  });

  it('raises the head softly at the start and then keeps it held high', () => {
    expect(headRaise(0)).toBeCloseTo(0);
    expect(headRaise(5)).toBeLessThan(0);
    expect(headRaise(5)).toBeGreaterThan(-HEAD_RAISE_PX);
    expect(headRaise(WALK_FRAMES)).toBe(-HEAD_RAISE_PX);
    expect(headRaise(WALK_FRAMES * 2)).toBe(-HEAD_RAISE_PX);
  });

  it('sways the head only slightly with the steps and holds it still when standing', () => {
    for (const f of SAMPLE_FRAMES) expect(Math.abs(headSwagger(f))).toBeLessThanOrEqual(HEAD_SWAGGER_DEG);
    expect(headSwagger(WALK_FRAMES + 3)).toBe(0);
  });

  it('keeps the tail raised upright, swaying slowly within a small range', () => {
    for (const f of SAMPLE_FRAMES) {
      expect(uprightTailWag(f)).toBeLessThanOrEqual(TAIL_RAISE_DEG + TAIL_SWAY_DEG);
      expect(uprightTailWag(f)).toBeGreaterThanOrEqual(TAIL_RAISE_DEG - TAIL_SWAY_DEG);
      expect(uprightTailWag(f)).toBeLessThan(0);
    }
  });

  it('moves gently, never jumping far between two frames', () => {
    const maxPxPerFrame = 2;
    const maxDegPerFrame = 1.5;
    for (const f of SAMPLE_FRAMES.slice(1)) {
      const before = carryingToothbrushPose(f - 1);
      const now = carryingToothbrushPose(f);
      expect(Math.abs(now.x - before.x)).toBeLessThanOrEqual(maxPxPerFrame);
      expect(Math.abs(now.lift - before.lift)).toBeLessThanOrEqual(maxPxPerFrame);
      expect(Math.abs(now.headBowPx - before.headBowPx)).toBeLessThanOrEqual(maxPxPerFrame);
      expect(Math.abs(now.tailWagDeg - before.tailWagDeg)).toBeLessThanOrEqual(maxDegPerFrame);
      expect(Math.abs(now.headTiltDeg - before.headTiltDeg)).toBeLessThanOrEqual(maxDegPerFrame);
    }
  });

  it('looks ahead in its walking direction, then at the viewer once standing', () => {
    expect(carryingToothbrushPose(10).lookX).toBe(1);
    expect(carryingToothbrushPose(WALK_FRAMES + 1).lookX).toBe(0);
  });
});
