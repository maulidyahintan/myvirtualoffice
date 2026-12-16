import { describe, expect, it } from 'vitest';
import {
  GONE_FRAME,
  LANDING_FRAME,
  LEAF_CROSS_X_PX,
  RUN_UP_FRAMES,
  THROUGH_GAP_FRAME,
  fenceChasePose,
  fenceLeafPose,
} from './leafOverFence';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('fenceChasePose', () => {
  it('starts on the near side of the fence, running towards the gap', () => {
    const start = fenceChasePose(0);
    expect(start.behindFence).toBe(false);
    expect(start.x).toBeLessThan(-200);
    expect(start.opacity).toBe(1);
    expect(fenceChasePose(RUN_UP_FRAMES / 2).step).not.toBeNull();
    expect(fenceChasePose(RUN_UP_FRAMES / 2).x).toBeGreaterThan(start.x);
  });

  it('hops high through the gap and passes behind the fence at the top of the hop', () => {
    const top = fenceChasePose(THROUGH_GAP_FRAME);
    expect(top.lift).toBeGreaterThan(55);
    expect(Math.abs(top.x)).toBeLessThan(20);
    expect(top.behindFence).toBe(true);
    expect(fenceChasePose(THROUGH_GAP_FRAME - 1).behindFence).toBe(false);
  });

  it('lands softly on the far side', () => {
    const landed = fenceChasePose(LANDING_FRAME);
    expect(landed.x).toBeGreaterThan(100);
    expect(landed.lift).toBeLessThan(10);
    expect(landed.step).toBeNull();
  });

  it('keeps running away, getting smaller and fading out until it has gone', () => {
    const halfway = fenceChasePose((LANDING_FRAME + GONE_FRAME) / 2);
    const gone = fenceChasePose(GONE_FRAME);
    expect(halfway.step).not.toBeNull();
    expect(gone.x).toBeGreaterThan(halfway.x);
    expect(gone.scaleY).toBeLessThan(halfway.scaleY);
    expect(gone.scaleY).toBeLessThan(0.6);
    expect(gone.opacity).toBe(0);
    expect(fenceChasePose(GONE_FRAME + 60).opacity).toBe(0);
  });

  it('moves smoothly without jerks', () => {
    for (const f of frames(GONE_FRAME)) {
      const now = fenceChasePose(f);
      const next = fenceChasePose(f + 1);
      expect(Math.abs(next.x - now.x)).toBeLessThan(12);
      expect(Math.abs(next.lift - now.lift)).toBeLessThan(9);
      expect(Math.abs(next.scaleY - now.scaleY)).toBeLessThan(0.05);
      expect(Math.abs(next.opacity - now.opacity)).toBeLessThan(0.06);
    }
  });
});

describe('fenceLeafPose', () => {
  it('blows ahead of Mochi and floats over the fence before Mochi jumps', () => {
    for (const f of frames(GONE_FRAME)) expect(fenceLeafPose(f).x).toBeGreaterThan(fenceChasePose(f).x);
    const crossing = frames(GONE_FRAME).find((f) => fenceLeafPose(f).behindFence) ?? GONE_FRAME;
    expect(crossing).toBeLessThan(THROUGH_GAP_FRAME);
  });

  it('rises above the tops of the pickets as it crosses the fence', () => {
    const crossing = frames(GONE_FRAME).find((f) => fenceLeafPose(f).x >= LEAF_CROSS_X_PX) ?? 0;
    expect(fenceLeafPose(crossing).y).toBeLessThan(260);
  });

  it('drifts away behind the fence, shrinking and fading', () => {
    const far = fenceLeafPose(GONE_FRAME);
    expect(far.behindFence).toBe(true);
    expect(far.opacity).toBe(0);
    expect(far.scale).toBeLessThan(0.6);
  });

  it('flutters gently without jerks', () => {
    for (const f of frames(GONE_FRAME)) {
      expect(Math.abs(fenceLeafPose(f + 1).y - fenceLeafPose(f).y)).toBeLessThan(6);
      expect(Math.abs(fenceLeafPose(f + 1).rotate - fenceLeafPose(f).rotate)).toBeLessThan(6);
    }
  });
});
