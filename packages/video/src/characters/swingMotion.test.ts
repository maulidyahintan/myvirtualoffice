import { describe, expect, it } from 'vitest';
import { HOP_DELAY_FRAMES, LANDING_FRAME, SEAT_LIFT_PX, SWAY_MAX_DEG, TAIL_WAG_MAX_DEG, swingHop, swingSway, tailWag } from './swingMotion';

describe('swingHop', () => {
  it('waits on the floor beside the swing before hopping', () => {
    for (const f of [0, HOP_DELAY_FRAMES]) {
      const pose = swingHop(f);
      expect(pose.x).toBeLessThan(-150);
      expect(pose.lift).toBe(0);
    }
  });

  it('arcs above the seat in the middle of the hop', () => {
    const middle = swingHop((HOP_DELAY_FRAMES + LANDING_FRAME) / 2);
    expect(middle.lift).toBeGreaterThan(SEAT_LIFT_PX);
  });

  it('lands on the middle of the seat and stays there', () => {
    for (const f of [LANDING_FRAME, LANDING_FRAME + 300]) {
      const pose = swingHop(f);
      expect(pose.x).toBeCloseTo(0);
      expect(pose.lift).toBeCloseTo(SEAT_LIFT_PX);
    }
  });

  it('hops lightly without jumps between frames', () => {
    for (let f = 0; f < LANDING_FRAME + 5; f++) {
      const a = swingHop(f);
      const b = swingHop(f + 1);
      expect(Math.abs(b.x - a.x)).toBeLessThan(15);
      expect(Math.abs(b.lift - a.lift)).toBeLessThan(10);
    }
  });
});

describe('swingSway', () => {
  it('keeps the swing still until Mochi has landed', () => {
    for (let f = 0; f <= LANDING_FRAME; f++) expect(swingSway(f)).toBe(0);
  });

  it('sways gently both ways once Mochi sits on it', () => {
    const angles = Array.from({ length: 400 }, (_, i) => swingSway(LANDING_FRAME + i));
    expect(Math.max(...angles)).toBeGreaterThan(SWAY_MAX_DEG * 0.9);
    expect(Math.min(...angles)).toBeLessThan(-SWAY_MAX_DEG * 0.9);
    for (const angle of angles) expect(Math.abs(angle)).toBeLessThanOrEqual(SWAY_MAX_DEG);
  });

  it('changes slowly from frame to frame', () => {
    for (let f = 0; f < 400; f++) expect(Math.abs(swingSway(f + 1) - swingSway(f))).toBeLessThan(0.5);
  });
});

describe('tailWag', () => {
  it('wags the tail to both sides within a gentle angle', () => {
    const angles = Array.from({ length: 90 }, (_, f) => tailWag(f));
    expect(Math.max(...angles)).toBeGreaterThan(TAIL_WAG_MAX_DEG * 0.9);
    expect(Math.min(...angles)).toBeLessThan(-TAIL_WAG_MAX_DEG * 0.9);
    for (let f = 0; f < 90; f++) expect(Math.abs(tailWag(f + 1) - tailWag(f))).toBeLessThan(3);
  });
});
