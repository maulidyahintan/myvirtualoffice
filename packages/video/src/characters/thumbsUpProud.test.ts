import { describe, expect, it } from 'vitest';
import { frontPalm } from './scratchingHead';
import {
  HAND_ON_HIP,
  NOD_COUNT,
  NOD_DEPTH_PX,
  NOD_FRAMES,
  NOD_START_FRAME,
  RAISE_END_FRAME,
  SHOULDER_LIFT_PX,
  THUMB_ARM,
  nodDropPx,
  proudLook,
  raiseShare,
  standTallShare,
  standTallTransform,
  thumbsUpArms,
} from './thumbsUpProud';

const FRONT_SHOULDER = { x: 164, y: 216 };
/** Bottom of the child's head and its right edge (rig px): the raised fist must stay clear of the head. */
const HEAD_BOTTOM_Y = 198;
const HEAD_RIGHT_X = 200;

describe('standTallShare and raiseShare', () => {
  it('stand up tall first, then raise the arm, and hold', () => {
    expect(standTallShare(0)).toBe(0);
    expect(raiseShare(0)).toBe(0);
    expect(standTallShare(RAISE_END_FRAME)).toBe(1);
    expect(raiseShare(RAISE_END_FRAME)).toBe(1);
    expect(raiseShare(500)).toBe(1);
  });
});

describe('thumbsUpArms', () => {
  it('starts with the arms hanging and ends with the fist held up in front of the chest', () => {
    expect(thumbsUpArms(0, 0).kanan.bahu).toBeLessThan(10);
    const raised = thumbsUpArms(RAISE_END_FRAME, 0).kanan;
    expect(raised.bahu).toBeCloseTo(THUMB_ARM.bahu);
    expect(raised.bahu + raised.siku).toBeGreaterThan(130);
  });

  it('holds the fist below and beside the head, not in front of the face', () => {
    const palm = frontPalm(THUMB_ARM, FRONT_SHOULDER);
    expect(palm.y).toBeGreaterThan(HEAD_BOTTOM_Y);
    expect(palm.y).toBeLessThan(FRONT_SHOULDER.y + 20);
    expect(palm.x).toBeGreaterThan(HEAD_RIGHT_X);
  });

  it('rests the back hand on the hip once standing tall', () => {
    expect(thumbsUpArms(100, 0).kiri).toEqual(HAND_ON_HIP);
  });

  it('only sways the raised thumb very slightly', () => {
    for (let f = 0; f < 200; f += 7) expect(Math.abs(thumbsUpArms(200, f).kanan.bahu - THUMB_ARM.bahu)).toBeLessThanOrEqual(1.5);
  });
});

describe('nodDropPx', () => {
  it('stays still before and after the nods', () => {
    expect(nodDropPx(0)).toBe(0);
    expect(nodDropPx(NOD_START_FRAME)).toBe(0);
    expect(nodDropPx(NOD_START_FRAME + NOD_COUNT * NOD_FRAMES)).toBe(0);
    expect(nodDropPx(500)).toBe(0);
  });

  it('nods down exactly twice, softly', () => {
    let nods = 0;
    let previous = 0;
    let rising = false;
    for (let e = NOD_START_FRAME; e <= NOD_START_FRAME + NOD_COUNT * NOD_FRAMES; e++) {
      const drop = nodDropPx(e);
      expect(drop).toBeLessThanOrEqual(NOD_DEPTH_PX);
      expect(Math.abs(drop - previous)).toBeLessThan(2);
      if (rising && drop < previous) nods++;
      rising = drop > previous;
      previous = drop;
    }
    expect(nods).toBe(2);
  });
});

describe('proudLook', () => {
  it('lifts the shoulders and the chin when standing tall', () => {
    expect(proudLook(0)).toEqual({ headTiltDeg: 0, headDropPx: 0, gazeY: 0, shoulderLiftPx: 0 });
    const tall = proudLook(RAISE_END_FRAME);
    expect(tall.shoulderLiftPx).toBe(SHOULDER_LIFT_PX);
    expect(tall.headDropPx).toBeLessThan(0);
    expect(tall.gazeY).toBeLessThan(0);
  });
});

describe('standTallTransform', () => {
  it('keeps the feet on the floor and stretches the body only a touch', () => {
    expect(standTallTransform(0)).toBe('translate(0 392) scale(1 1) translate(0 -392)');
    expect(standTallTransform(100)).toBe('translate(0 392) scale(1 1.015) translate(0 -392)');
  });
});
