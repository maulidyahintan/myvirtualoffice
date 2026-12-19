import { describe, expect, it } from 'vitest';
import {
  BEHIND_SCALE,
  LANDED_FRAME,
  PEAK_LIFT_PX,
  PROUD_FRAME,
  RISE_FRAMES,
  basketPose,
  basketTailSway,
  proudPose,
  seatedExpression,
} from './sittingInBasket';

/** Top of Mochi's ears in the rig (rig px); the floor is at 392. */
const EAR_TOP_Y = 158;
const FLOOR_Y = 392;
/** Top of the fence pickets (rig px). */
const FENCE_TOP_Y = 280;

describe('sitting in a basket with a ribbon', () => {
  it('starts with the basket and Mochi fully hidden below the floor behind the fence', () => {
    const pose = basketPose(0);
    expect(pose.behindFence).toBe(true);
    const earTop = FLOOR_Y - (FLOOR_Y - EAR_TOP_Y) * pose.scale - pose.lift;
    expect(earTop).toBeGreaterThan(FLOOR_Y);
  });

  it('rises steadily behind the fence', () => {
    let previous = basketPose(0).lift;
    for (let frame = 1; frame < RISE_FRAMES; frame++) {
      const { lift, behindFence } = basketPose(frame);
      expect(behindFence).toBe(true);
      expect(lift).toBeGreaterThanOrEqual(previous);
      previous = lift;
    }
  });

  it('only comes in front of the fence once the basket bottom is above the fence tips', () => {
    const pose = basketPose(RISE_FRAMES);
    expect(pose.behindFence).toBe(false);
    expect(pose.lift).toBe(PEAK_LIFT_PX);
    expect(FLOOR_Y - pose.lift).toBeLessThan(FENCE_TOP_Y);
    expect(pose.scale).toBe(BEHIND_SCALE);
  });

  it('glides down to rest on the ground at full size and stays there', () => {
    for (const frame of [LANDED_FRAME, LANDED_FRAME + 200]) {
      expect(basketPose(frame)).toEqual({ lift: 0, scale: 1, behindFence: false });
    }
  });

  it('moves softly without jumps between frames', () => {
    for (let frame = 1; frame <= LANDED_FRAME; frame++) {
      expect(Math.abs(basketPose(frame).lift - basketPose(frame - 1).lift)).toBeLessThan(15);
    }
  });

  it('puffs its chest and raises its head only after landing', () => {
    const landed = proudPose(LANDED_FRAME);
    expect(landed.stretchY).toBe(1);
    expect(landed.stretchX).toBe(1);
    expect(landed.headBowPx).toBeCloseTo(0);
    const proud = proudPose(PROUD_FRAME);
    expect(proud.stretchY).toBeGreaterThan(1);
    expect(proud.stretchX).toBeGreaterThan(1);
    expect(proud.headBowPx).toBeLessThan(0);
  });

  it('sways the tail slowly to both sides', () => {
    const sways = Array.from({ length: 90 }, (_, frame) => basketTailSway(frame));
    expect(Math.max(...sways)).toBeGreaterThan(5);
    expect(Math.min(...sways)).toBeLessThan(-5);
    for (let frame = 1; frame < sways.length; frame++) expect(Math.abs(sways[frame] - sways[frame - 1])).toBeLessThan(1);
  });

  it('keeps Mochi calm instead of hopping when the scene is happy', () => {
    expect(seatedExpression('happy')).toBe('calm');
    expect(seatedExpression('surprised')).toBe('surprised');
  });
});
