import { describe, expect, it } from 'vitest';
import { HOP_FRAMES, LEAF_DRIFT_FRAMES, LEAF_REST_X, LEAF_REST_Y, followX, leafHop, leafPose, swipePaw } from './chasingLeaf';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('leafHop', () => {
  it('starts on the ground and keeps making small hops', () => {
    expect(leafHop(0)).toBe(0);
    for (let hop = 0; hop < 4; hop++) {
      expect(leafHop(hop * HOP_FRAMES + HOP_FRAMES / 2)).toBeGreaterThan(10);
      expect(leafHop(hop * HOP_FRAMES)).toBeCloseTo(0);
    }
  });

  it('keeps the hops small and soft', () => {
    for (const f of frames(HOP_FRAMES * 3)) {
      expect(leafHop(f)).toBeLessThanOrEqual(16);
      expect(Math.abs(leafHop(f + 1) - leafHop(f))).toBeLessThan(2);
    }
  });
});

describe('swipePaw', () => {
  it('reaches the front paw forward and up at the top of each hop', () => {
    const top = swipePaw(HOP_FRAMES / 2);
    expect(top.lift).toBeGreaterThan(40);
    expect(top.dx).toBeLessThan(-30);
  });

  it('puts the paw back down on landing', () => {
    const landed = swipePaw(HOP_FRAMES);
    expect(landed.lift).toBeCloseTo(0);
    expect(landed.dx).toBeCloseTo(0);
  });

  it('moves the paw smoothly without jerks', () => {
    for (const f of frames(HOP_FRAMES * 2)) {
      expect(Math.abs(swipePaw(f + 1).lift - swipePaw(f).lift)).toBeLessThan(5);
      expect(Math.abs(swipePaw(f + 1).dx - swipePaw(f).dx)).toBeLessThan(5);
    }
  });
});

describe('leafPose', () => {
  it('floats in front of Mochi, just out of reach of its paw', () => {
    for (const f of frames(LEAF_DRIFT_FRAMES)) {
      const leaf = leafPose(f);
      expect(leaf.x).toBeLessThan(45);
      expect(Math.abs(leaf.y - LEAF_REST_Y)).toBeLessThanOrEqual(12);
    }
  });

  it('drifts slowly to and fro, rocking gently', () => {
    const xs = frames(LEAF_DRIFT_FRAMES).map((f) => leafPose(f).x);
    expect(Math.max(...xs) - LEAF_REST_X).toBeGreaterThan(10);
    expect(LEAF_REST_X - Math.min(...xs)).toBeGreaterThan(10);
    for (const f of frames(LEAF_DRIFT_FRAMES)) {
      expect(Math.abs(leafPose(f + 1).x - leafPose(f).x)).toBeLessThan(1);
      expect(Math.abs(leafPose(f + 1).rotate - leafPose(f).rotate)).toBeLessThan(2);
    }
  });
});

describe('followX', () => {
  it('starts in place so nothing jumps when the action begins', () => {
    expect(followX(0)).toBeCloseTo(0);
  });

  it('shuffles Mochi gently left and right after the leaf', () => {
    const xs = frames(LEAF_DRIFT_FRAMES * 2).map(followX);
    expect(Math.max(...xs)).toBeGreaterThan(5);
    expect(Math.min(...xs)).toBeLessThan(-5);
    for (const f of frames(LEAF_DRIFT_FRAMES * 2)) expect(Math.abs(followX(f + 1) - followX(f))).toBeLessThan(1);
  });
});
