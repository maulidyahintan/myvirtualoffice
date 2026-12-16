import { describe, expect, it } from 'vitest';
import { CREEP_FRAMES, pillowCreepPose, pillowTailRise, pillowTailSway } from './pillowHide';

describe('pillowCreepPose', () => {
  it('starts upright beside the pillow', () => {
    const start = pillowCreepPose(0);
    expect(start.x).toBeLessThan(-200);
    expect(start.scaleY).toBe(1);
    expect(start.hidden).toBe(false);
  });

  it('crouches low while sneaking towards the pillow', () => {
    const middle = pillowCreepPose(CREEP_FRAMES / 2);
    expect(middle.scaleY).toBeCloseTo(0.75);
    expect(middle.step).not.toBeNull();
    expect(middle.x).toBeCloseTo(-130);
  });

  it('ends behind the middle of the pillow and stays hidden', () => {
    const hidden = pillowCreepPose(CREEP_FRAMES);
    expect(hidden.x).toBeCloseTo(0);
    expect(hidden.lift).toBe(0);
    expect(hidden.step).toBeNull();
    expect(hidden.hidden).toBe(true);
    expect(pillowCreepPose(400).hidden).toBe(true);
  });

  it('creeps slowly without jumps between frames', () => {
    for (let f = 0; f < CREEP_FRAMES; f++) {
      const a = pillowCreepPose(f);
      const b = pillowCreepPose(f + 1);
      expect(Math.hypot(b.x - a.x, b.lift - a.lift)).toBeLessThan(10);
      expect(Math.abs(b.scaleY - a.scaleY)).toBeLessThan(0.05);
    }
  });
});

describe('pillowTailRise', () => {
  it('keeps the tail hidden until Mochi is behind the pillow', () => {
    expect(pillowTailRise(0)).toBe(0);
    expect(pillowTailRise(CREEP_FRAMES)).toBe(0);
  });

  it('raises the tail fully above the pillow shortly after', () => {
    expect(pillowTailRise(CREEP_FRAMES + 12)).toBeCloseTo(0.5);
    expect(pillowTailRise(CREEP_FRAMES + 60)).toBe(1);
  });
});

describe('pillowTailSway', () => {
  it('sways gently a little to each side', () => {
    const angles = Array.from({ length: 100 }, (_, f) => pillowTailSway(f));
    expect(Math.max(...angles)).toBeCloseTo(8, 1);
    expect(Math.min(...angles)).toBeCloseTo(-8, 1);
  });

  it('changes slowly from frame to frame', () => {
    for (let f = 0; f < 100; f++) expect(Math.abs(pillowTailSway(f + 1) - pillowTailSway(f))).toBeLessThan(1);
  });
});
