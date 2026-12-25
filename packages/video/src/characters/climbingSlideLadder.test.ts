import { describe, expect, it } from 'vitest';
import {
  BACK_RAIL_X,
  FRONT_RAIL_X,
  REST_START_FRAME,
  RUNGS_CLIMBED,
  RUNG_GAP_PX,
  STEP_FRAMES,
  climbHeight,
  frontFootLiftPx,
  handOnRail,
  ladderArms,
  ladderLook,
  ladderTransform,
  lookDownShare,
} from './climbingSlideLadder';
import { handPosition } from './swingRopeGrip';

const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };
const END = STEP_FRAMES * (RUNGS_CLIMBED + 2);

describe('climbHeight', () => {
  it('starts on the ground and rises exactly one rung per step', () => {
    expect(climbHeight(0)).toBe(0);
    for (let step = 1; step <= RUNGS_CLIMBED; step++) expect(climbHeight(step * STEP_FRAMES)).toBeCloseTo(step * RUNG_GAP_PX);
  });

  it('only ever goes up, slowly, and stops at the top', () => {
    for (let f = 0; f < END; f++) {
      const rise = climbHeight(f + 1) - climbHeight(f);
      expect(rise).toBeGreaterThanOrEqual(0);
      expect(rise).toBeLessThan(4);
    }
    expect(climbHeight(END)).toBe(RUNGS_CLIMBED * RUNG_GAP_PX);
  });

  it('stays on the ground for frames before the action', () => {
    expect(climbHeight(-20)).toBe(0);
    expect(ladderTransform(0)).toBe('translate(0 0)');
  });
});

describe('frontFootLiftPx', () => {
  it('lifts the front foot onto the next rung before the body follows, never below the body', () => {
    const lifts = Array.from({ length: STEP_FRAMES }, (_, f) => frontFootLiftPx(f));
    expect(Math.max(...lifts)).toBeCloseTo(RUNG_GAP_PX);
    for (const lift of lifts) expect(lift).toBeGreaterThanOrEqual(-1e-9);
    expect(frontFootLiftPx(REST_START_FRAME)).toBeCloseTo(0);
  });
});

describe('ladderArms', () => {
  it('keeps both hands on their rails all the way up', () => {
    for (let f = 0; f < END; f += 5) {
      const { kiri, kanan } = ladderArms(f);
      const back = handPosition(BACK_SHOULDER, kiri, false);
      const front = handPosition(FRONT_SHOULDER, kanan, true);
      expect(back.x).toBeCloseTo(BACK_RAIL_X, 0);
      expect(front.x).toBeCloseTo(FRONT_RAIL_X, 0);
    }
  });

  it('holds the rails still while the body rises, so the grip is firm', () => {
    const before = handOnRail(50, true);
    const after = handOnRail(72, true);
    expect(after.y).toBeCloseTo(before.y);
    expect(handOnRail(50, false).y).toBeCloseTo(handOnRail(72, false).y);
  });

  it('moves the back hand up first, then the front hand', () => {
    expect(handOnRail(18, false).y).toBeCloseTo(handOnRail(0, false).y - RUNG_GAP_PX);
    expect(handOnRail(18, true).y).toBeCloseTo(handOnRail(0, true).y);
    expect(handOnRail(36, true).y).toBeCloseTo(handOnRail(0, true).y - RUNG_GAP_PX);
  });
});

describe('lookDownShare', () => {
  it('looks down only while resting after every second rung', () => {
    const middleOfRest = (REST_START_FRAME + STEP_FRAMES) / 2;
    expect(lookDownShare(middleOfRest)).toBe(0);
    expect(lookDownShare(STEP_FRAMES + middleOfRest)).toBeCloseTo(1);
    expect(lookDownShare(STEP_FRAMES + REST_START_FRAME - 1)).toBe(0);
  });

  it('eases in and out softly', () => {
    for (let f = 0; f < END; f++) expect(Math.abs(lookDownShare(f + 1) - lookDownShare(f))).toBeLessThan(0.2);
  });
});

describe('ladderLook', () => {
  it('watches the next rung while climbing and bows the head to look down', () => {
    const climbing = ladderLook(10);
    expect(climbing.gazeY).toBeLessThan(0);
    expect(climbing.headDuckPx).toBe(0);
    const down = ladderLook(STEP_FRAMES + (REST_START_FRAME + STEP_FRAMES) / 2);
    expect(down.gazeY).toBeCloseTo(1);
    expect(down.headDuckPx).toBeGreaterThan(0);
  });
});
