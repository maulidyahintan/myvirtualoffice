import { describe, expect, it } from 'vitest';
/** Mother.tsx's MOTHER_KNEEL_DROP (importing Mother.tsx here would load its fonts). */
const MOTHER_KNEEL_DROP = 80;
/** Mother's hands reach this far above the spot they rest on (her rig px). */
const MOTHER_HAND_HEIGHT_PX = 30;
import type { ArmPose } from './motion';
import { frontPalm } from './scratchingHead';
import {
  CHILD_BACK_SHOULDER,
  CHILD_CROUCH_DROP_PX,
  CHILD_FRONT_SHOULDER,
  CHILD_HEAD,
  CHILD_SHOULDER_LIFT_PX,
  DESK,
  DESK_LEFT_LEG_X,
  DESK_RIGHT_LEG_X,
  DUCK_FRAMES,
  FULLY_DUCKED,
  MOTHER_BESIDE_X,
  MOCHI_TO_CHILD_SCALE,
  MOCHI_UNDER_X,
  motherTopInChildRig,
  MOTHER_LEFT_SHOULDER,
  MOTHER_RIGHT_SHOULDER,
  MOTHER_TO_CHILD_SCALE,
  capCoverTarget,
  childDuck,
  deskGripOnBody,
  duckProgress,
  duckingChildArms,
  headPointOnBody,
  motherDuckArms,
  motherHandTargets,
} from './duckingUnderDesk';

const MOTHER_UPPER_ARM = 66;
const MOTHER_FOREARM_TO_PALM = 66;
const DEG = Math.PI / 180;
const HAND_RADIUS_PX = 6;

/** Palm of an unmirrored arm (Arm convention: positive angles swing it to screen left). */
function unmirroredPalm(pose: ArmPose, shoulder: { x: number; y: number }, upper: number, lower: number) {
  const elbow = { x: shoulder.x - upper * Math.sin(pose.bahu * DEG), y: shoulder.y + upper * Math.cos(pose.bahu * DEG) };
  const forearm = (pose.bahu + pose.siku) * DEG;
  return { x: elbow.x - lower * Math.sin(forearm), y: elbow.y + lower * Math.cos(forearm) };
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('duckProgress', () => {
  it('ducks down smoothly from upright and then stays down', () => {
    expect(duckProgress(0)).toBe(0);
    expect(duckProgress(DUCK_FRAMES / 2)).toBeCloseTo(0.5);
    expect(duckProgress(DUCK_FRAMES)).toBe(1);
    expect(duckProgress(FULLY_DUCKED)).toBe(1);
  });

  it('never jumps by more than a small step per frame', () => {
    for (let f = 0; f < DUCK_FRAMES + 5; f++) expect(duckProgress(f + 1) - duckProgress(f)).toBeLessThan(0.07);
  });
});

describe('headPointOnBody', () => {
  it('leaves the pivot in place apart from the duck', () => {
    expect(headPointOnBody(CHILD_HEAD.pivot, CHILD_HEAD, 30, 10)).toEqual({ x: CHILD_HEAD.pivot.x, y: CHILD_HEAD.pivot.y + 10 });
  });
});

describe('the child ducking under the desk', () => {
  it('sinks the head and shrugs the front shoulder once ducked', () => {
    expect(childDuck(0)).toEqual({ dropPx: 0, tiltDeg: 0, shoulderLiftPx: 0 });
    expect(childDuck(FULLY_DUCKED).dropPx).toBeGreaterThan(0);
    expect(childDuck(FULLY_DUCKED).shoulderLiftPx).toBe(CHILD_SHOULDER_LIFT_PX);
  });

  it('covers the side of the cap with the front hand', () => {
    const { kanan } = duckingChildArms(FULLY_DUCKED);
    const shoulder = { x: CHILD_FRONT_SHOULDER.x, y: CHILD_FRONT_SHOULDER.y - CHILD_SHOULDER_LIFT_PX };
    expect(distance(frontPalm(kanan, shoulder), capCoverTarget(FULLY_DUCKED))).toBeLessThan(HAND_RADIUS_PX);
  });

  it('grips the left desk leg tightly with the back hand', () => {
    const { kiri } = duckingChildArms(FULLY_DUCKED);
    const palm = unmirroredPalm(kiri, CHILD_BACK_SHOULDER, 50, 51);
    expect(distance(palm, deskGripOnBody())).toBeLessThan(HAND_RADIUS_PX);
    expect(deskGripOnBody().y + CHILD_CROUCH_DROP_PX).toBeLessThan(DESK.floorY);
  });

  it('starts with both arms hanging down', () => {
    const { kiri, kanan } = duckingChildArms(0);
    expect(Math.abs(kiri.bahu)).toBeLessThan(10);
    expect(Math.abs(kanan.bahu)).toBeLessThan(10);
  });

  it('keeps the ducked head under the desk top and between its legs', () => {
    const capTop = headPointOnBody({ x: 120, y: 40 }, CHILD_HEAD, childDuck(FULLY_DUCKED).tiltDeg, childDuck(FULLY_DUCKED).dropPx);
    expect(capTop.y + CHILD_CROUCH_DROP_PX).toBeGreaterThan(DESK.topY + DESK.topThicknessPx);
    expect(DESK_LEFT_LEG_X).toBeLessThan(CHILD_BACK_SHOULDER.x);
    expect(DESK_RIGHT_LEG_X).toBeGreaterThan(CHILD_FRONT_SHOULDER.x);
  });
});

describe('Mother ducking beside the desk', () => {
  it('rests both hands on top of her head', () => {
    const { kiri, kanan } = motherDuckArms(FULLY_DUCKED);
    const { left, right } = motherHandTargets(FULLY_DUCKED);
    expect(distance(unmirroredPalm(kiri, MOTHER_LEFT_SHOULDER, MOTHER_UPPER_ARM, MOTHER_FOREARM_TO_PALM), left)).toBeLessThan(HAND_RADIUS_PX);
    const mirroredRight = { x: 2 * MOTHER_RIGHT_SHOULDER.x - right.x, y: right.y };
    expect(distance(unmirroredPalm(kanan, MOTHER_RIGHT_SHOULDER, MOTHER_UPPER_ARM, MOTHER_FOREARM_TO_PALM), mirroredRight)).toBeLessThan(HAND_RADIUS_PX);
  });

  it('kneels under the desk: between its legs, her ducked hands below its top', () => {
    const halfKneelingWidth = 102 * MOTHER_TO_CHILD_SCALE;
    expect(MOTHER_BESIDE_X + halfKneelingWidth).toBeLessThan(DESK_RIGHT_LEG_X - DESK.legWidthPx / 2);
    expect(motherTopInChildRig(MOTHER_KNEEL_DROP, MOTHER_HAND_HEIGHT_PX)).toBeGreaterThan(DESK.topY + DESK.topThicknessPx);
  });

  it('leaves room for Mochi between Mamas and Mother', () => {
    const mochiHalfWidth = 110 * MOCHI_TO_CHILD_SCALE;
    const motherLeft = MOTHER_BESIDE_X - 102 * MOTHER_TO_CHILD_SCALE;
    expect(MOCHI_UNDER_X + mochiHalfWidth).toBeLessThan(motherLeft);
    expect(MOCHI_UNDER_X - mochiHalfWidth).toBeGreaterThan(220);
  });
});
