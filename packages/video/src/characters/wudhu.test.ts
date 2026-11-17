import { describe, expect, it } from 'vitest';
import { frontPalm, type Point } from './scratchingHead';
import {
  FOOT_LIFT_PX,
  WATER_X,
  WUDHU_STEP_FRAMES,
  reachBackArm,
  waterWobble,
  wudhuFrontShoulder,
  wudhuHandTargets,
  wudhuMotion,
  wudhuStep,
} from './wudhu';

/** Palm radius of the child's hand (rig px): the palm is on its target when it is this close. */
const PALM_RADIUS = 13;
/** Middle of a step, well after the arms have settled. */
const settled = (stepIndex: number) => stepIndex * WUDHU_STEP_FRAMES + WUDHU_STEP_FRAMES * 0.6;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Back palm on the body, mirrored back from the front-arm solution. */
const backPalm = (frame: number): Point => {
  const palm = frontPalm(wudhuMotion(frame).kiri, { x: 164, y: 216 });
  return { x: 240 - palm.x, y: palm.y };
};
const frontPalmAt = (frame: number): Point => frontPalm(wudhuMotion(frame).kanan, wudhuFrontShoulder(wudhuMotion(frame).footLiftPx / FOOT_LIFT_PX));

describe('wudhuStep', () => {
  it('goes through hands, mouth, face and feet in order, then starts again', () => {
    expect([0, 1, 2, 3, 4].map((i) => wudhuStep(settled(i)).step)).toEqual(['hands', 'mouth', 'face', 'feet', 'hands']);
  });

  it('eases into each step instead of jumping', () => {
    const start = wudhuStep(WUDHU_STEP_FRAMES);
    expect(start.blend).toBe(0);
    expect(start.previous).toBe('hands');
    expect(wudhuStep(settled(1)).blend).toBe(1);
  });

  it('treats frames before the action as its first moment', () => {
    expect(wudhuStep(-10).step).toBe('hands');
  });
});

describe('wudhuMotion', () => {
  it('keeps both palms on their targets in every step', () => {
    for (let frame = 0; frame < WUDHU_STEP_FRAMES * 4; frame += 3) {
      const targets = wudhuHandTargets(frame);
      expect(distance(frontPalmAt(frame), targets.front)).toBeLessThan(PALM_RADIUS);
      expect(distance(backPalm(frame), targets.back)).toBeLessThan(PALM_RADIUS);
    }
  });

  it('washes both hands under the falling water', () => {
    const frame = settled(0);
    expect(Math.abs(frontPalmAt(frame).x - WATER_X)).toBeLessThan(PALM_RADIUS);
    expect(Math.abs(backPalm(frame).x - WATER_X)).toBeLessThan(PALM_RADIUS + 6);
  });

  it('brings the front hand up to the mouth while rinsing', () => {
    const palm = frontPalmAt(settled(1));
    expect(palm.y).toBeLessThan(185);
    expect(Math.abs(palm.x - 120)).toBeLessThan(15);
  });

  it('strokes the face with both palms on either side of the middle', () => {
    const frame = settled(2);
    expect(backPalm(frame).x).toBeLessThan(120);
    expect(frontPalmAt(frame).x).toBeGreaterThan(120);
    expect(Math.max(backPalm(frame).y, frontPalmAt(frame).y)).toBeLessThan(175);
  });

  it('lifts the front foot only while washing the feet', () => {
    expect(wudhuMotion(settled(3)).footLiftPx).toBeCloseTo(FOOT_LIFT_PX);
    for (const step of [0, 1, 2]) expect(wudhuMotion(settled(step)).footLiftPx).toBe(0);
  });

  it('moves the arms smoothly, without jerks between frames', () => {
    for (let frame = 1; frame < WUDHU_STEP_FRAMES * 4; frame++) {
      expect(distance(frontPalmAt(frame), frontPalmAt(frame - 1))).toBeLessThan(8);
      expect(distance(backPalm(frame), backPalm(frame - 1))).toBeLessThan(8);
    }
  });
});

describe('reachBackArm', () => {
  it('lets the back arm hang beside the body while the front hand works alone', () => {
    for (const step of [1, 3]) expect(Math.abs(wudhuMotion(settled(step)).kiri.bahu)).toBeLessThan(25);
  });

  it('bends the back elbow outwards when the hand is raised to the face', () => {
    expect(reachBackArm({ x: 94, y: 150 }).siku).toBeGreaterThan(0);
  });
});

describe('waterWobble', () => {
  it('sways the water by barely a pixel or two', () => {
    for (let frame = 0; frame < 100; frame++) expect(Math.abs(waterWobble(frame))).toBeLessThanOrEqual(1.2);
  });
});
