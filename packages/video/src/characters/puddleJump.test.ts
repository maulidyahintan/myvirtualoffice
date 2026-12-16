import { describe, expect, it } from 'vitest';
import { JUMP_FRAMES, LANDING_FRAME, TROT_FRAMES, puddleJumpPose, puddleTailWag } from './puddleJump';

/** Mochi's body is about this wide on each side of its centre (rig px); the puddle is about this wide too. */
const BODY_HALF_WIDTH_PX = 72;
const PUDDLE_HALF_WIDTH_PX = 50;

describe('puddleJumpPose', () => {
  it('trots on the ground towards the puddle, looking ahead', () => {
    const start = puddleJumpPose(0);
    const middle = puddleJumpPose(TROT_FRAMES / 2);
    expect(start.x).toBeLessThan(middle.x);
    expect(middle.step).not.toBeNull();
    expect(middle.lift).toBeLessThan(5);
    expect(middle.lookX).toBe(1);
  });

  it('takes off before reaching the puddle', () => {
    const takeOff = puddleJumpPose(TROT_FRAMES);
    expect(takeOff.x + BODY_HALF_WIDTH_PX).toBeLessThan(-PUDDLE_HALF_WIDTH_PX);
    expect(takeOff.lift).toBeCloseTo(0);
  });

  it('is high in the air right above the puddle halfway through the hop', () => {
    const top = puddleJumpPose(TROT_FRAMES + JUMP_FRAMES / 2);
    expect(top.x).toBeCloseTo(0);
    expect(top.lift).toBeCloseTo(70);
    expect(top.step).toBeNull();
  });

  it('lands softly on the far side, clear of the puddle', () => {
    const landed = puddleJumpPose(LANDING_FRAME);
    expect(landed.lift).toBe(0);
    expect(landed.x - BODY_HALF_WIDTH_PX).toBeGreaterThan(PUDDLE_HALF_WIDTH_PX);
    const squash = puddleJumpPose(LANDING_FRAME + 6);
    expect(squash.scaleY).toBeLessThan(1);
    expect(squash.scaleY).toBeGreaterThan(0.9);
  });

  it('then turns its head back to look at the puddle and stays there', () => {
    const later = puddleJumpPose(LANDING_FRAME + 60);
    expect(later.lookX).toBe(-1);
    expect(later.headTiltDeg).toBeLessThan(0);
    expect(puddleJumpPose(600)).toEqual(later);
  });

  it('moves smoothly without jumps between frames', () => {
    for (let f = 0; f < LANDING_FRAME + 60; f++) {
      const a = puddleJumpPose(f);
      const b = puddleJumpPose(f + 1);
      expect(Math.hypot(b.x - a.x, b.lift - a.lift)).toBeLessThan(20);
      expect(Math.abs(b.headTiltDeg - a.headTiltDeg)).toBeLessThan(2);
    }
  });
});

describe('puddleTailWag', () => {
  it('keeps the tail still until Mochi has landed', () => {
    for (let f = 0; f <= LANDING_FRAME; f++) expect(puddleTailWag(f)).toBe(0);
  });

  it('wags gently a little to each side after landing', () => {
    const angles = Array.from({ length: 200 }, (_, i) => puddleTailWag(LANDING_FRAME + 40 + i));
    expect(Math.max(...angles)).toBeGreaterThan(10);
    expect(Math.min(...angles)).toBeLessThan(-10);
    expect(Math.max(...angles.map(Math.abs))).toBeLessThanOrEqual(14);
  });

  it('changes slowly from frame to frame', () => {
    for (let f = 0; f < 300; f++) expect(Math.abs(puddleTailWag(f + 1) - puddleTailWag(f))).toBeLessThan(2.5);
  });
});
