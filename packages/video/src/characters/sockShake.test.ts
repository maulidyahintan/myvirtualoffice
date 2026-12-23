import { describe, expect, it } from 'vitest';
import {
  BLANKET_LEFT_X,
  EMERGED_FRAME,
  HIDDEN_FRAMES,
  HIDDEN_X_PX,
  SEATED_X_PX,
  SEAT_LIFT_PX,
  SHAKE_CYCLE_FRAMES,
  SHAKE_TILT_DEG,
  SOCK_LIFT_PX,
  TOE_FOLLOW,
  TOE_LAG_FRAMES,
  blanketRightX,
  blanketShape,
  blanketTopY,
  crawlProgress,
  headShake,
  sockShakePose,
} from './sockShake';

/** Mochi's rig (rig px): floor, top of the sock over the ears, body centre and half-width. */
const FLOOR_Y = 392;
const SOCK_TOP_Y = 146;
const BODY_CENTER_X = 120;
const BODY_RADIUS_X = 72;
/** Biggest change between two frames that still looks soft (rig px or degrees). */
const MAX_STEP = 6;
const LONG_RUN_FRAMES = EMERGED_FRAME + SHAKE_CYCLE_FRAMES * 4;

describe('shaking a sock off the head', () => {
  it('starts crouched and hidden under the heaped blanket, its sock below the top of the heap', () => {
    for (let frame = 0; frame <= HIDDEN_FRAMES; frame++) {
      const pose = sockShakePose(frame);
      expect(pose.x).toBe(HIDDEN_X_PX);
      const sockTop = FLOOR_Y - (FLOOR_Y - SOCK_TOP_Y) * pose.scaleY - SEAT_LIFT_PX;
      expect(sockTop).toBeGreaterThan(blanketTopY(blanketShape(frame)));
      const shape = blanketShape(frame);
      expect(BODY_CENTER_X + pose.x - BODY_RADIUS_X * pose.scaleX).toBeGreaterThan(BLANKET_LEFT_X);
      expect(BODY_CENTER_X + pose.x + BODY_RADIUS_X * pose.scaleX).toBeLessThan(blanketRightX(shape));
    }
  });

  it('wiggles the blanket softly while Mochi is under it', () => {
    const bobs = Array.from({ length: HIDDEN_FRAMES }, (_, frame) => blanketShape(frame).wigglePx);
    expect(Math.max(...bobs)).toBeGreaterThan(0);
    for (let frame = 1; frame < HIDDEN_FRAMES; frame++) expect(Math.abs(bobs[frame] - bobs[frame - 1])).toBeLessThan(MAX_STEP);
  });

  it('crawls out to the right, sits up, and the blanket sinks flat behind it', () => {
    expect(sockShakePose(HIDDEN_FRAMES + 5).step).not.toBeNull();
    const seated = sockShakePose(EMERGED_FRAME);
    expect(crawlProgress(EMERGED_FRAME)).toBe(1);
    expect(seated.x).toBe(SEATED_X_PX);
    expect(seated.scaleY).toBe(1);
    expect(seated.step).toBeNull();
    expect(blanketShape(EMERGED_FRAME)).toEqual({ rise: 0, wigglePx: 0 });
    expect(blanketTopY(blanketShape(EMERGED_FRAME))).toBeGreaterThan(blanketTopY(blanketShape(0)));
  });

  it('keeps the head still until it has sat up', () => {
    for (let frame = 0; frame <= EMERGED_FRAME; frame++) expect(headShake(frame)).toBe(0);
  });

  it('shakes the head to both sides in bursts, with still pauses in between', () => {
    const cycle = Array.from({ length: SHAKE_CYCLE_FRAMES }, (_, i) => headShake(EMERGED_FRAME + 1 + i));
    expect(Math.max(...cycle)).toBeGreaterThan(SHAKE_TILT_DEG / 2);
    expect(Math.min(...cycle)).toBeLessThan(-SHAKE_TILT_DEG / 2);
    for (const tilt of cycle) expect(Math.abs(tilt)).toBeLessThanOrEqual(SHAKE_TILT_DEG);
    expect(cycle.slice(-10).every((tilt) => tilt === 0)).toBe(true);
  });

  it('moves softly without jumps between frames', () => {
    for (let frame = 1; frame <= LONG_RUN_FRAMES; frame++) {
      const before = sockShakePose(frame - 1);
      const now = sockShakePose(frame);
      expect(Math.abs(now.x - before.x)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.headTiltDeg - before.headTiltDeg)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.toeSwingDeg - before.toeSwingDeg)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.sockLiftPx - before.sockLiftPx)).toBeLessThan(1);
    }
  });

  it('lifts the sock a little while shaking but it always settles back on the head', () => {
    const lifts = Array.from({ length: LONG_RUN_FRAMES }, (_, frame) => sockShakePose(frame).sockLiftPx);
    expect(Math.max(...lifts)).toBeGreaterThan(SOCK_LIFT_PX / 2);
    for (const lift of lifts) expect(lift).toBeLessThanOrEqual(SOCK_LIFT_PX);
    expect(sockShakePose(EMERGED_FRAME + SHAKE_CYCLE_FRAMES).sockLiftPx).toBe(0);
  });

  it('swings the floppy toe the other way, a little after the head', () => {
    const frames = Array.from({ length: SHAKE_CYCLE_FRAMES }, (_, i) => EMERGED_FRAME + 1 + i);
    const swings = frames.map((frame) => sockShakePose(frame).toeSwingDeg);
    expect(Math.max(...swings.map(Math.abs))).toBeGreaterThan(SHAKE_TILT_DEG / 2);
    for (const frame of frames) expect(sockShakePose(frame).toeSwingDeg).toBeCloseTo(-TOE_FOLLOW * headShake(frame - TOE_LAG_FRAMES));
  });
});
