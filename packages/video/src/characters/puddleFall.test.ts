import { describe, expect, it } from 'vitest';
import {
  FROG_ARRIVES_FRAME,
  FROG_GONE_FRAME,
  FROG_HOP_FRAMES,
  FROG_LEAVES_FRAME,
  FROG_SIT_X_PX,
  LANDING_X_PX,
  LEAP_START_FRAME,
  SHAKE_FRAMES,
  SHAKE_START_FRAME,
  SPLASH_FRAME,
  flungDrops,
  frogPose,
  puddleFallPose,
  shakeAngle,
  splashDrops,
} from './puddleFall';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('frogPose', () => {
  it('hops in and sits still in front of Mochi', () => {
    expect(frogPose(FROG_HOP_FRAMES / 2).lift).toBeGreaterThan(20);
    const sitting = frogPose(FROG_ARRIVES_FRAME + 5);
    expect(sitting.x).toBeCloseTo(FROG_SIT_X_PX);
    expect(sitting.lift).toBe(0);
    expect(sitting.visible).toBe(true);
  });

  it('hops away to the left after Mochi lands, then disappears', () => {
    const leaving = frogPose(FROG_LEAVES_FRAME + FROG_HOP_FRAMES);
    expect(FROG_LEAVES_FRAME).toBeGreaterThan(SPLASH_FRAME);
    expect(leaving.facing).toBe(-1);
    expect(leaving.x).toBeLessThan(FROG_SIT_X_PX);
    expect(frogPose(FROG_GONE_FRAME).visible).toBe(false);
  });

  it('moves in small soft hops', () => {
    for (const f of frames(FROG_GONE_FRAME)) {
      const a = frogPose(f);
      const b = frogPose(f + 1);
      expect(Math.hypot(b.x - a.x, b.lift - a.lift)).toBeLessThan(10);
    }
  });
});

describe('puddleFallPose', () => {
  it('stands calmly and turns its eyes to the frog before the fright', () => {
    const before = puddleFallPose(LEAP_START_FRAME - 1);
    expect(before.x).toBe(0);
    expect(before.lift).toBe(0);
    expect(before.lookX).toBe(-1);
    expect(before.startled).toBe(false);
  });

  it('leaps backwards, away from the frog, puffed up with fright', () => {
    const top = puddleFallPose(Math.round((LEAP_START_FRAME + SPLASH_FRAME) / 2));
    expect(top.lift).toBeGreaterThan(45);
    expect(top.x).toBeGreaterThan(0);
    expect(top.tiltDeg).toBeGreaterThan(0);
    expect(top.startled).toBe(true);
  });

  it('lands softly in the puddle and sinks a little into the water', () => {
    const landed = puddleFallPose(SPLASH_FRAME + 6);
    expect(landed.x).toBe(LANDING_X_PX);
    expect(landed.inWater).toBe(true);
    expect(landed.lift).toBeLessThan(0);
    expect(landed.scaleY).toBeLessThan(1);
    expect(landed.scaleY).toBeGreaterThan(0.85);
  });

  it('calms down once it shakes itself and then stays still in the water', () => {
    expect(puddleFallPose(SHAKE_START_FRAME + 5).startled).toBe(false);
    const end = puddleFallPose(SHAKE_START_FRAME + SHAKE_FRAMES + 10);
    expect(end.tiltDeg).toBe(0);
    expect(puddleFallPose(900)).toEqual(end);
  });

  it('moves smoothly without jumps between frames', () => {
    for (const f of frames(SHAKE_START_FRAME + SHAKE_FRAMES + 20)) {
      const a = puddleFallPose(f);
      const b = puddleFallPose(f + 1);
      expect(Math.hypot(b.x - a.x, b.lift - a.lift)).toBeLessThan(15);
      expect(Math.abs(b.tiltDeg - a.tiltDeg)).toBeLessThan(5);
    }
  });
});

describe('shakeAngle', () => {
  it('wiggles a little to both sides only during the shake', () => {
    expect(shakeAngle(SHAKE_START_FRAME)).toBe(0);
    expect(shakeAngle(SHAKE_START_FRAME + SHAKE_FRAMES)).toBe(0);
    const angles = frames(SHAKE_FRAMES).map((i) => shakeAngle(SHAKE_START_FRAME + i));
    expect(Math.max(...angles)).toBeGreaterThan(4);
    expect(Math.min(...angles)).toBeLessThan(-4);
    expect(Math.max(...angles.map(Math.abs))).toBeLessThanOrEqual(7);
  });
});

describe('water drops', () => {
  it('splashes a few drops only right after landing', () => {
    expect(splashDrops(SPLASH_FRAME - 1)).toEqual([]);
    const drops = splashDrops(SPLASH_FRAME + 8);
    expect(drops.length).toBeGreaterThan(3);
    for (const drop of drops) expect(drop.opacity).toBeGreaterThan(0);
    expect(splashDrops(SPLASH_FRAME + 60)).toEqual([]);
  });

  it('flings drops to both sides while shaking, none before or after', () => {
    expect(flungDrops(SHAKE_START_FRAME - 1)).toEqual([]);
    const drops = flungDrops(SHAKE_START_FRAME + 7);
    expect(drops).toHaveLength(2);
    expect(drops[0].x).toBeLessThan(drops[1].x);
    expect(flungDrops(SHAKE_START_FRAME + SHAKE_FRAMES)).toEqual([]);
  });
});
