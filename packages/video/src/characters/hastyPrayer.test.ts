import { describe, expect, it } from 'vitest';
import { frontPalm, type Point } from './scratchingHead';
import {
  GLANCE_FRAMES,
  GLANCE_PERIOD_FRAMES,
  GLANCE_TILT_DEG,
  HASTY_POSTURE_FRAMES,
  glanceAmount,
  hastyBodyTransform,
  hastyHandTargets,
  hastyPosture,
  hastyPrayerMotion,
} from './hastyPrayer';

/** Palm radius of the child's hand (rig px): the palm is on its target when it is this close. */
const PALM_RADIUS = 13;
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
/** End of a posture, after the body has settled. */
const settled = (index: number) => (index + 1) * HASTY_POSTURE_FRAMES - 1;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const frontPalmAt = (frame: number) => frontPalm(hastyPrayerMotion(frame).kanan, FRONT_SHOULDER);
const backPalmAt = (frame: number): Point => {
  const palm = frontPalm(hastyPrayerMotion(frame).kiri, FRONT_SHOULDER);
  return { x: 240 - palm.x, y: palm.y };
};

describe('hastyPosture', () => {
  it('stands, bows, stands and prostrates in turn, then starts again', () => {
    expect([0, 1, 2, 3, 4].map((i) => hastyPosture(settled(i)).posture)).toEqual(['standing', 'bowing', 'standing', 'prostrating', 'standing']);
  });

  it('changes posture in about half a second, much faster than a calm prayer', () => {
    expect(HASTY_POSTURE_FRAMES).toBeLessThanOrEqual(20);
  });

  it('treats frames before the action as its first moment', () => {
    expect(hastyPosture(-5).posture).toBe('standing');
  });
});

describe('hastyPrayerMotion', () => {
  it('keeps both palms on their targets', () => {
    for (let frame = 0; frame < HASTY_POSTURE_FRAMES * 4; frame += 2) {
      const targets = hastyHandTargets(frame);
      expect(distance(frontPalmAt(frame), targets.front)).toBeLessThan(PALM_RADIUS);
      expect(distance(backPalmAt(frame), targets.back)).toBeLessThan(PALM_RADIUS);
    }
  });

  it('crouches lowest and bows the head most while prostrating', () => {
    const standing = hastyPrayerMotion(settled(0));
    const bowing = hastyPrayerMotion(settled(1));
    const prostrating = hastyPrayerMotion(settled(3));
    expect(standing.bodyScaleY).toBe(1);
    expect(bowing.bodyScaleY).toBeLessThan(1);
    expect(prostrating.bodyScaleY).toBeLessThan(bowing.bodyScaleY);
    expect(prostrating.headDuckPx).toBeGreaterThan(bowing.headDuckPx);
  });

  it('folds the hands on the chest while standing and lowers them when bowing', () => {
    expect(frontPalmAt(settled(0)).y).toBeLessThan(260);
    expect(frontPalmAt(settled(1)).y).toBeGreaterThan(290);
  });

  it('moves smoothly from frame to frame, hurried but without snapping', () => {
    for (let frame = 1; frame < HASTY_POSTURE_FRAMES * 8; frame++) {
      const now = hastyPrayerMotion(frame);
      const before = hastyPrayerMotion(frame - 1);
      expect(distance(frontPalmAt(frame), frontPalmAt(frame - 1))).toBeLessThan(12);
      expect(distance(backPalmAt(frame), backPalmAt(frame - 1))).toBeLessThan(12);
      expect(Math.abs(now.bodyScaleY - before.bodyScaleY)).toBeLessThan(0.03);
      expect(Math.abs(now.headTiltDeg - before.headTiltDeg)).toBeLessThan(1.5);
    }
  });
});

describe('glanceAmount', () => {
  it('turns the head outside fully in the middle of a glance and not at all between glances', () => {
    expect(glanceAmount(GLANCE_FRAMES / 2)).toBeCloseTo(1);
    expect(glanceAmount(GLANCE_FRAMES + 10)).toBe(0);
    expect(hastyPrayerMotion(GLANCE_PERIOD_FRAMES + GLANCE_FRAMES / 2).headTiltDeg).toBeCloseTo(GLANCE_TILT_DEG);
  });

  it('looks up and to the side, not down, while glancing outside', () => {
    const motion = hastyPrayerMotion(GLANCE_FRAMES / 2);
    expect(motion.gazeX).toBeCloseTo(1);
    expect(motion.gazeDown).toBeCloseTo(0);
  });
});

describe('hastyBodyTransform', () => {
  it('squashes the body around the feet so they stay on the floor', () => {
    expect(hastyBodyTransform(0.9)).toBe('translate(120 392) scale(1 0.9) translate(-120 -392)');
  });
});
