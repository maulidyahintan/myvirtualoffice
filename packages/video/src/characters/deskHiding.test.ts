import { describe, expect, it } from 'vitest';
import {
  CROUCH_START_FRAME,
  CURLED_FRAME,
  CURLED_HEAD_BOW_PX,
  CURLED_SCALE_Y,
  DESK_EDGE_OFFSET_PX,
  HIDDEN_OFFSET_PX,
  PEEK_LEAN_PX,
  PEEK_TILT_DEG,
  START_OFFSET_PX,
  STARTLE_HEIGHT_PX,
  deskHidingPose,
  peekAmount,
} from './deskHiding';

/** Floor line and the bottom of the desk's drawer in the desk drawing (rig px). */
const FLOOR_Y = 392;
const DRAWER_BOTTOM_Y = 196;
/** Mochi's ears reach this high when standing (rig px). */
const EARS_TOP_Y = 158;

describe('deskHidingPose', () => {
  it('starts beside the desk with a startled jump straight up', () => {
    expect(deskHidingPose(0).x).toBe(START_OFFSET_PX);
    expect(deskHidingPose(0).lift).toBeCloseTo(0);
    expect(deskHidingPose(9).lift).toBeCloseTo(STARTLE_HEIGHT_PX);
    expect(deskHidingPose(9).startled).toBe(true);
  });

  it('dashes to the edge of the desk with running legs, looking where it goes', () => {
    const running = deskHidingPose(30);
    expect(running.step).not.toBeNull();
    expect(running.lookX).toBe(-1);
    expect(running.startled).toBe(false);
    expect(deskHidingPose(CROUCH_START_FRAME).x).toBeCloseTo(DESK_EDGE_OFFSET_PX);
  });

  it('is already crouched low enough to fit under the drawer before it slides past the desk leg', () => {
    const slideStart = deskHidingPose(CROUCH_START_FRAME + 10);
    expect(slideStart.x).toBeCloseTo(DESK_EDGE_OFFSET_PX);
    const earsTop = FLOOR_Y - (FLOOR_Y - EARS_TOP_Y) * slideStart.scaleY;
    expect(earsTop).toBeGreaterThan(DRAWER_BOTTOM_Y);
  });

  it('ends curled up under the desk', () => {
    const curled = deskHidingPose(CURLED_FRAME);
    expect(curled.x).toBeCloseTo(HIDDEN_OFFSET_PX);
    expect(curled.scaleY).toBe(CURLED_SCALE_Y);
    expect(curled.headBowPx).toBe(CURLED_HEAD_BOW_PX);
    expect(curled.step).toBeNull();
  });

  it('leans out a little and tilts its head while peeking', () => {
    const peeking = deskHidingPose(CURLED_FRAME + 30);
    expect(peeking.x).toBeCloseTo(HIDDEN_OFFSET_PX + PEEK_LEAN_PX);
    expect(peeking.headTiltDeg).toBeCloseTo(PEEK_TILT_DEG);
    expect(peeking.lookX).toBeCloseTo(1);
  });

  it('moves softly without big jumps between frames', () => {
    for (let f = 0; f < CURLED_FRAME + 240; f++) {
      const a = deskHidingPose(f);
      const b = deskHidingPose(f + 1);
      expect(Math.hypot(b.x - a.x, b.lift - a.lift)).toBeLessThan(20);
      expect(Math.abs(b.scaleY - a.scaleY)).toBeLessThan(0.1);
      expect(Math.abs(b.headTiltDeg - a.headTiltDeg)).toBeLessThan(1);
    }
  });
});

describe('peekAmount', () => {
  it('stays curled up until Mochi is under the desk', () => {
    expect(peekAmount(0)).toBe(0);
    expect(peekAmount(CURLED_FRAME)).toBe(0);
  });

  it('peeks out now and then and tucks back in between', () => {
    expect(peekAmount(CURLED_FRAME + 30)).toBeCloseTo(1);
    expect(peekAmount(CURLED_FRAME + 90)).toBe(0);
    expect(peekAmount(CURLED_FRAME + 150)).toBeCloseTo(1);
  });
});
