import { describe, expect, it } from 'vitest';
import { armEnd, type Point } from './interactions';
import type { ArmPose } from './motion';
import {
  ANT_COUNT,
  ANT_SPEED_PX_PER_FRAME,
  CROUCH_DROP_PX,
  GAZE_AHEAD,
  LIFT_STARTS,
  LOOK_DOWN_FRAMES,
  PLATE_FOREARM_TO_PALM,
  PLATE_GRIP_HALF_WIDTH_PX,
  PLATE_HELD_Y,
  PLATE_LEFT_SHOULDER,
  PLATE_ON_MAT_Y,
  PLATE_REST_POSE,
  PLATE_RIGHT_SHOULDER,
  PLATE_UPPER_ARM,
  REACH_STARTS,
  STAND_STARTS,
  STANDING_FRAME,
  antRow,
  antsGaze,
  crouchDropPx,
  plateArms,
  plateCentre,
} from './plateLifting';

const END_FRAME = STANDING_FRAME + LOOK_DOWN_FRAMES + 90;

/** Both palms on stage at this frame (the right arm is drawn mirrored). */
function palms(elapsed: number): { left: Point; right: Point } {
  const drop = crouchDropPx(elapsed);
  const { kiri, kanan } = plateArms(elapsed);
  const left = armEnd({ x: PLATE_LEFT_SHOULDER.x, y: PLATE_LEFT_SHOULDER.y + drop }, kiri, PLATE_UPPER_ARM, PLATE_FOREARM_TO_PALM);
  const shoulder = { x: PLATE_RIGHT_SHOULDER.x, y: PLATE_RIGHT_SHOULDER.y + drop };
  const end = armEnd(shoulder, kanan, PLATE_UPPER_ARM, PLATE_FOREARM_TO_PALM);
  return { left, right: { x: 2 * shoulder.x - end.x, y: end.y } };
}

const step = (a: ArmPose, b: ArmPose): number => Math.max(Math.abs(a.bahu - b.bahu), Math.abs(a.siku - b.siku));

describe('plateLifting', () => {
  it('starts standing with the arms hanging and the plate on the mat', () => {
    expect(crouchDropPx(0)).toBe(0);
    expect(plateArms(0)).toEqual({ kiri: PLATE_REST_POSE, kanan: PLATE_REST_POSE });
    expect(plateCentre(0).y).toBe(PLATE_ON_MAT_Y);
  });

  it('is fully crouched when the hands reach for the plate', () => {
    expect(crouchDropPx(REACH_STARTS)).toBeCloseTo(CROUCH_DROP_PX);
    expect(crouchDropPx(LIFT_STARTS)).toBeCloseTo(CROUCH_DROP_PX);
  });

  it.each([LIFT_STARTS, STAND_STARTS, STAND_STARTS + 20, STANDING_FRAME, END_FRAME])(
    'holds the plate with both hands on its rim at frame %i',
    (frame) => {
      const plate = plateCentre(frame);
      const { left, right } = palms(frame);
      expect(left.x).toBeCloseTo(plate.x - PLATE_GRIP_HALF_WIDTH_PX, 3);
      expect(right.x).toBeCloseTo(plate.x + PLATE_GRIP_HALF_WIDTH_PX, 3);
      expect(left.y).toBeCloseTo(plate.y, 3);
      expect(right.y).toBeCloseTo(plate.y, 3);
    },
  );

  it('keeps the plate on the mat until both hands hold it, then only lifts it upwards', () => {
    expect(plateCentre(LIFT_STARTS).y).toBe(PLATE_ON_MAT_Y);
    for (let f = 0; f < END_FRAME; f++) expect(plateCentre(f + 1).y).toBeLessThanOrEqual(plateCentre(f).y);
  });

  it('ends standing upright with the plate held in front of her', () => {
    expect(crouchDropPx(END_FRAME)).toBe(0);
    expect(plateCentre(END_FRAME).y).toBe(PLATE_HELD_Y);
  });

  it('moves the body, the plate and the arms slowly, without jerks from frame to frame', () => {
    for (let f = 0; f < END_FRAME; f++) {
      expect(Math.abs(crouchDropPx(f + 1) - crouchDropPx(f))).toBeLessThan(4);
      expect(Math.abs(plateCentre(f + 1).y - plateCentre(f).y)).toBeLessThan(2);
      expect(step(plateArms(f).kiri, plateArms(f + 1).kiri)).toBeLessThan(6);
      expect(step(plateArms(f).kanan, plateArms(f + 1).kanan)).toBeLessThan(6);
    }
  });

  it('looks down at the ants only once she is standing', () => {
    expect(antsGaze(STAND_STARTS)).toBe(0);
    expect(antsGaze(STANDING_FRAME)).toBe(0);
    expect(antsGaze(STANDING_FRAME + LOOK_DOWN_FRAMES)).toBe(1);
    expect(GAZE_AHEAD).toBeLessThan(1);
  });

  it('marches the ants slowly in a steady row, fading softly at the row ends', () => {
    const now = antRow(100);
    const next = antRow(101);
    expect(now).toHaveLength(ANT_COUNT);
    now.forEach((ant, i) => {
      expect(ant.opacity).toBeGreaterThanOrEqual(0);
      expect(ant.opacity).toBeLessThanOrEqual(1);
      expect(Math.abs(next[i].opacity - ant.opacity)).toBeLessThan(0.1);
      // each ant steps on by the same small distance, unless it wraps round while invisible
      if (ant.opacity > 0.1) expect(next[i].x - ant.x).toBeCloseTo(ANT_SPEED_PX_PER_FRAME);
    });
  });
});
