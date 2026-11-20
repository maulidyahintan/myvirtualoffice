import { describe, expect, it } from 'vitest';
import {
  PARTNER_FRAME_OFFSET,
  SEAT_CENTER,
  SWING_CENTER_X,
  gripInScene,
  gripPoint,
  seatEnds,
  seatTilt,
  solveArm,
  tugLean,
  tuggingArms,
  wristOf,
  yank,
} from './swingTugMotion';

const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };
const ONE_SECOND = 30;

describe('solveArm', () => {
  it('puts the wrist of either arm on a reachable target', () => {
    const target = { x: 150, y: 258 };
    const back = wristOf(BACK_SHOULDER, solveArm(BACK_SHOULDER, target, false), false);
    const front = wristOf(FRONT_SHOULDER, solveArm(FRONT_SHOULDER, target, true), true);
    expect(back.x).toBeCloseTo(target.x, 3);
    expect(back.y).toBeCloseTo(target.y, 3);
    expect(front.x).toBeCloseTo(target.x, 3);
    expect(front.y).toBeCloseTo(target.y, 3);
  });

  it('gives a straight arm hanging down for a target right below the shoulder at full reach', () => {
    const pose = solveArm(BACK_SHOULDER, { x: 76, y: 216 + 94 }, false);
    expect(Math.abs(pose.bahu)).toBeLessThan(10);
    expect(Math.abs(pose.siku)).toBeLessThan(15);
  });

  it('stretches as far as it can towards a target out of reach', () => {
    const pose = solveArm(BACK_SHOULDER, { x: 400, y: 216 }, false);
    const wrist = wristOf(BACK_SHOULDER, pose, false);
    expect(wrist.x).toBeGreaterThan(BACK_SHOULDER.x + 90);
  });
});

describe('tugging arms', () => {
  it('keeps both fists together on the rope through the whole yank', () => {
    for (let f = 0; f < 120; f += 7) {
      const { kiri, kanan } = tuggingArms(f);
      const back = wristOf(BACK_SHOULDER, kiri, false);
      const front = wristOf(FRONT_SHOULDER, kanan, true);
      expect(Math.hypot(back.x - front.x, back.y - front.y)).toBeLessThan(0.01);
    }
  });

  it('draws the fists towards the body on a yank', () => {
    expect(gripPoint(ONE_SECOND).x).toBeLessThan(gripPoint(0).x);
  });

  it('changes the arm angles only a little from frame to frame (no jerking)', () => {
    for (let f = 0; f < 120; f++) {
      const now = tuggingArms(f);
      const next = tuggingArms(f + 1);
      expect(Math.abs(next.kiri.bahu - now.kiri.bahu)).toBeLessThan(2);
      expect(Math.abs(next.kanan.siku - now.kanan.siku)).toBeLessThan(2);
    }
  });
});

describe('lean and yank', () => {
  it('yanks softly between 0 and 1, easing off at the start', () => {
    expect(yank(0)).toBeCloseTo(0);
    expect(yank(ONE_SECOND)).toBeCloseTo(1);
    for (let f = 0; f < 120; f++) {
      expect(yank(f)).toBeGreaterThanOrEqual(0);
      expect(yank(f)).toBeLessThanOrEqual(1);
    }
  });

  it('always leans back, more while yanking hardest', () => {
    expect(tugLean(0)).toBeGreaterThan(0);
    expect(tugLean(ONE_SECOND)).toBeGreaterThan(tugLean(0));
  });
});

describe('the swing between the two children', () => {
  it('places the two grips on opposite sides of the swing, mirrored for the same frame', () => {
    const left = gripInScene(10, 'left');
    const right = gripInScene(10, 'right');
    expect(left.x).toBeLessThan(SWING_CENTER_X);
    expect(right.x).toBeGreaterThan(SWING_CENTER_X);
    expect(left.x + right.x).toBeCloseTo(2 * SWING_CENTER_X);
    expect(left.y).toBeCloseTo(right.y);
  });

  it('keeps each grip outside the seat, so the ropes are pulled outwards', () => {
    const { left, right } = seatEnds(seatTilt(0, PARTNER_FRAME_OFFSET));
    expect(gripInScene(0, 'left').x).toBeLessThan(left.x);
    expect(gripInScene(PARTNER_FRAME_OFFSET, 'right').x).toBeGreaterThan(right.x);
  });

  it('tilts the seat up on Mamas side, more when he pulls harder than Ali', () => {
    const even = seatTilt(0, 0);
    expect(even).toBeGreaterThan(0);
    expect(seatTilt(ONE_SECOND, 0)).toBeGreaterThan(even);
    expect(seatTilt(0, ONE_SECOND)).toBeLessThan(even);
    const { left, right } = seatEnds(even);
    expect(left.y).toBeLessThan(right.y);
  });

  it('keeps the seat still in the middle however it tilts', () => {
    const { left, right } = seatEnds(seatTilt(ONE_SECOND, 0));
    expect((left.x + right.x) / 2).toBeCloseTo(SEAT_CENTER.x);
    expect((left.y + right.y) / 2).toBeCloseTo(SEAT_CENTER.y);
  });
});
