import { describe, expect, it } from 'vitest';
import {
  childScratchArms,
  frontPalm,
  headPointOnBody,
  questionMarkBob,
  reachFrontArm,
  scratchHeadTilt,
  scratchShoulder,
  scratchTarget,
} from './scratchingHead';

/** Palm radius of the child's hand (rig px): the palm touches the cap when it is this close. */
const PALM_RADIUS = 13;

describe('scratchHeadTilt', () => {
  it('keeps the head tilted towards the scratching hand, swaying only a little', () => {
    for (let frame = 0; frame < 200; frame++) {
      expect(scratchHeadTilt(frame)).toBeGreaterThan(10);
      expect(scratchHeadTilt(frame)).toBeLessThan(18);
    }
  });
});

describe('headPointOnBody', () => {
  it('leaves the head pivot in place and moves the head down by the duck', () => {
    expect(headPointOnBody({ x: 120, y: 196 }, 14, 8)).toEqual({ x: 120, y: 204 });
  });

  it('swings the top-right of the head to the right when tilted forward', () => {
    expect(headPointOnBody({ x: 174, y: 98 }, 14, 0).x).toBeGreaterThan(headPointOnBody({ x: 174, y: 98 }, 0, 0).x);
  });
});

describe('reachFrontArm', () => {
  it('puts the palm exactly on a target within reach', () => {
    const shoulder = { x: 164, y: 216 };
    const target = { x: 200, y: 150 };
    const palm = frontPalm(reachFrontArm(shoulder, target), shoulder);
    expect(palm.x).toBeCloseTo(target.x);
    expect(palm.y).toBeCloseTo(target.y);
  });

  it('bends the elbow outwards, away from the head', () => {
    const pose = reachFrontArm({ x: 164, y: 216 }, { x: 200, y: 150 });
    expect(pose.siku).toBeGreaterThan(0);
  });

  it('stretches towards a target that is too far without overshooting', () => {
    const shoulder = { x: 164, y: 216 };
    const palm = frontPalm(reachFrontArm(shoulder, { x: 164, y: 0 }), shoulder);
    expect(palm.y).toBeLessThan(shoulder.y - 95);
    expect(Number.isFinite(palm.x)).toBe(true);
  });
});

describe('childScratchArms', () => {
  it('keeps the front palm on the side of the cap the whole time', () => {
    for (let frame = 0; frame < 120; frame++) {
      const palm = frontPalm(childScratchArms(frame).kanan, scratchShoulder());
      const target = scratchTarget(frame);
      expect(Math.hypot(palm.x - target.x, palm.y - target.y)).toBeLessThan(PALM_RADIUS);
    }
  });

  it('rubs the cap gently up and down', () => {
    const heights = Array.from({ length: 30 }, (_, frame) => frontPalm(childScratchArms(frame).kanan, scratchShoulder()).y);
    const travel = Math.max(...heights) - Math.min(...heights);
    expect(travel).toBeGreaterThan(2);
    expect(travel).toBeLessThan(12);
  });

  it('lets the back arm hang down', () => {
    expect(Math.abs(childScratchArms(0).kiri.bahu)).toBeLessThan(20);
  });
});

describe('questionMarkBob', () => {
  it('floats softly by a few pixels', () => {
    for (let frame = 0; frame < 100; frame++) expect(Math.abs(questionMarkBob(frame))).toBeLessThanOrEqual(3);
  });
});
