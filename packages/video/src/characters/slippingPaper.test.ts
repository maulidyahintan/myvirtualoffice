import { describe, expect, it } from 'vitest';
import { CROUCH_DEPTH_PX } from './puttingToysAway';
import { rightArmGrip } from './stackingBlocks';
import {
  FLAT_PAPER_SCALE,
  HAND_BACK_END,
  HOLD_GRIP,
  LAY_END,
  PAPER_ON_FLOOR,
  PAPER_UNDER_DOOR,
  PUSH_END,
  RUN_DISTANCE_PX,
  RUN_END,
  RUN_HOP_PX,
  RUN_START,
  SQUAT_END,
  STAND_UP_END,
  UMBRELLA_ARM,
  isSquatting,
  paperHand,
  paperState,
  runHome,
  slipCrouchPx,
  slipLook,
  slippingPaperArms,
} from './slippingPaper';

const frames = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** Front hand grip in floor coordinates for the pose at a frame. */
const gripOnFloor = (elapsed: number) => {
  const grip = rightArmGrip(slippingPaperArms(elapsed).kanan);
  return { x: grip.x, y: grip.y + slipCrouchPx(elapsed) };
};

describe('slipping a paper under the door', () => {
  it('starts standing, squats fully while slipping the paper, then stands up again', () => {
    expect(slipCrouchPx(0)).toBe(0);
    expect(slipCrouchPx(SQUAT_END)).toBeCloseTo(CROUCH_DEPTH_PX);
    expect(slipCrouchPx(PUSH_END)).toBeCloseTo(CROUCH_DEPTH_PX);
    expect(slipCrouchPx(STAND_UP_END)).toBeCloseTo(0);
    expect(isSquatting(STAND_UP_END - 1)).toBe(true);
    expect(isSquatting(STAND_UP_END)).toBe(false);
  });

  it('holds the paper in front of the tummy, lays it at the door, then pushes it under', () => {
    expect(paperHand(0)).toEqual(HOLD_GRIP);
    expect(paperHand(LAY_END).x).toBeCloseTo(PAPER_ON_FLOOR.x);
    expect(paperHand(LAY_END).y).toBeCloseTo(PAPER_ON_FLOOR.y);
    expect(paperHand(PUSH_END).x).toBeCloseTo(PAPER_UNDER_DOOR.x);
    expect(paperHand(PUSH_END).y).toBeCloseTo(PAPER_UNDER_DOOR.y);
  });

  it('really reaches the paper with the front hand all the way to the door', () => {
    for (const f of frames(0, PUSH_END)) {
      const grip = gripOnFloor(f);
      const hand = paperHand(f);
      expect(Math.hypot(grip.x - hand.x, grip.y - hand.y)).toBeLessThan(1.5);
    }
  });

  it('leaves the paper lying flat under the door with a corner peeking out once he is gone', () => {
    const later = paperState(RUN_END + 30);
    expect(later.atDoor).toBe(true);
    expect(later.heightScale).toBeCloseTo(FLAT_PAPER_SCALE);
    expect(later.at).toEqual(PAPER_UNDER_DOOR);
    expect(paperState(0).heightScale).toBe(1);
    expect(paperState(0).atDoor).toBe(false);
  });

  it('keeps the umbrella up over the head the whole time', () => {
    for (const f of [0, SQUAT_END, PUSH_END, RUN_START, RUN_END]) expect(slippingPaperArms(f).kiri).toEqual(UMBRELLA_ARM);
  });

  it('moves the arms softly, never jumping from one frame to the next', () => {
    for (const f of frames(0, RUN_END)) {
      const now = slippingPaperArms(f).kanan;
      const next = slippingPaperArms(f + 1).kanan;
      expect(Math.abs(next.bahu - now.bahu)).toBeLessThan(10);
      expect(Math.abs(next.siku - now.siku)).toBeLessThan(10);
    }
  });

  it('stays at the door until he is up, then runs off to the screen left and fades away gently', () => {
    expect(runHome(RUN_START - 1)).toEqual({ offsetPx: 0, hopPx: 0, strideDeg: 0, opacity: 1 });
    expect(runHome(RUN_END).offsetPx).toBeCloseTo(-RUN_DISTANCE_PX);
    expect(runHome(RUN_END).opacity).toBeCloseTo(0);
    expect(HAND_BACK_END).toBeLessThan(STAND_UP_END);
    for (const f of frames(RUN_START, RUN_END)) {
      const run = runHome(f);
      expect(run.hopPx).toBeGreaterThanOrEqual(0);
      expect(run.hopPx).toBeLessThanOrEqual(RUN_HOP_PX);
      expect(runHome(f + 1).offsetPx).toBeLessThanOrEqual(run.offsetPx);
      expect(Math.abs(runHome(f + 1).opacity - run.opacity)).toBeLessThan(0.1);
    }
  });

  it('looks at the paper while squatting and turns towards home before running', () => {
    const squatting = slipLook(PUSH_END);
    expect(squatting.gazeX).toBeGreaterThan(0);
    expect(squatting.gazeY).toBeGreaterThan(0);
    expect(squatting.headTiltDeg).toBeGreaterThan(0);
    const running = slipLook(RUN_START);
    expect(running.gazeX).toBeCloseTo(-1);
    expect(running.gazeY).toBeCloseTo(0);
  });
});
