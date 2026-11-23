import { describe, expect, it } from 'vitest';
import {
  ROPE_PX,
  SWING_AMPLITUDE_DEG,
  SWING_PERIOD_FRAMES,
  SWING_PIVOT,
  TUG_CENTER_X,
  TUG_SHIFT_PX,
  TUGGER_HIP_X,
  mirrorX,
  pushContact,
  pusherSkeleton,
  riderBack,
  riderSkeleton,
  seatAt,
  solveArm,
  swingAngle,
  tugShift,
  tugRopePoint,
  tuggerSkeleton,
} from './sideSwingMotion';

const ARM_PX = 96;
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('the swing', () => {
  it('starts back at Mamas and swings out the other way half a swing later', () => {
    expect(swingAngle(0)).toBe(-SWING_AMPLITUDE_DEG);
    expect(swingAngle(SWING_PERIOD_FRAMES / 2)).toBeCloseTo(SWING_AMPLITUDE_DEG);
  });

  it('keeps the seat on its rope above the ground', () => {
    for (const angle of [-SWING_AMPLITUDE_DEG, 0, SWING_AMPLITUDE_DEG]) {
      expect(distance(seatAt(angle), SWING_PIVOT)).toBeCloseTo(ROPE_PX);
      expect(seatAt(angle).y).toBeLessThan(392);
    }
  });
});

describe('solveArm', () => {
  it('reaches a point within the arm and keeps both segments their length', () => {
    const shoulder = { x: 0, y: 0 };
    const { elbow, hand } = solveArm(shoulder, { x: 70, y: 20 });
    expect(distance(hand, { x: 70, y: 20 })).toBeLessThan(0.5);
    expect(distance(shoulder, elbow)).toBeCloseTo(50, 0);
    expect(distance(elbow, hand)).toBeCloseTo(46, 0);
  });

  it('stretches towards a point out of reach without tearing the arm', () => {
    const { hand } = solveArm({ x: 0, y: 0 }, { x: 300, y: 0 });
    expect(hand.x).toBeLessThanOrEqual(ARM_PX);
  });
});

describe('Ali on the swing', () => {
  it('holds the rope with his hands wherever the swing is', () => {
    for (const angle of [-SWING_AMPLITUDE_DEG, 0, SWING_AMPLITUDE_DEG]) {
      const { hand } = riderSkeleton(angle, 0);
      const seat = seatAt(angle);
      // the hand lies on the line from the top bar to the seat
      const cross = (seat.x - SWING_PIVOT.x) * (hand.y - SWING_PIVOT.y) - (seat.y - SWING_PIVOT.y) * (hand.x - SWING_PIVOT.x);
      expect(Math.abs(cross) / ROPE_PX).toBeLessThan(1);
    }
  });

  it('stretches his legs forward going forward and tucks them going back', () => {
    expect(riderSkeleton(0, 1).ankle.x).toBeGreaterThan(riderSkeleton(0, -1).ankle.x);
  });
});

describe('Mamas pushing', () => {
  it("puts both palms on Ali's back when the swing comes back", () => {
    const pose = pusherSkeleton(0);
    expect(pushContact(0)).toBeGreaterThan(0.9);
    expect(distance(pose.hand, riderBack(swingAngle(0)))).toBeLessThan(6);
  });

  it('waits with his hands in front of him while the swing is away', () => {
    const away = SWING_PERIOD_FRAMES / 2;
    expect(pushContact(away)).toBe(0);
    expect(pusherSkeleton(away).hand.x).toBeLessThan(riderBack(swingAngle(away)).x - 100);
  });

  it('leans into the push and stands straighter while waiting', () => {
    const pushing = pusherSkeleton(0);
    const waiting = pusherSkeleton(SWING_PERIOD_FRAMES / 2);
    expect(pushing.shoulder.x).toBeGreaterThan(waiting.shoulder.x);
  });

  it("keeps Mamas's and Ali's heads mostly apart at the push", () => {
    const ali = riderSkeleton(swingAngle(0), 0).head;
    expect(ali.x - pusherSkeleton(0).head.x).toBeGreaterThan(90);
  });
});

describe('tugging the ropes', () => {
  it('drags the seat towards one boy, then the other', () => {
    expect(tugShift(15)).toBeCloseTo(TUG_SHIFT_PX);
    expect(tugShift(45)).toBeCloseTo(-TUG_SHIFT_PX);
  });

  it('puts both hands of each boy on his own rope', () => {
    const shift = tugShift(10);
    const mamasGrip = tugRopePoint(-1, shift, 0.72);
    const aliGrip = tugRopePoint(1, shift, 0.72);
    // within a few px: the arm stops just short of fully straight so it never snaps
    expect(distance(tuggerSkeleton(TUGGER_HIP_X, mamasGrip, 0.5).hand, mamasGrip)).toBeLessThan(4);
    expect(distance(mirrorX(tuggerSkeleton(TUGGER_HIP_X, mirrorX(aliGrip), 0.5).hand), aliGrip)).toBeLessThan(4);
  });

  it('leans back further when pulling harder', () => {
    const grip = tugRopePoint(-1, 0, 0.72);
    expect(tuggerSkeleton(TUGGER_HIP_X, grip, 1).shoulder.x).toBeLessThan(tuggerSkeleton(TUGGER_HIP_X, grip, 0).shoulder.x);
  });

  it('keeps the two boys well apart, one on each side', () => {
    const mamas = tuggerSkeleton(TUGGER_HIP_X, tugRopePoint(-1, 0, 0.72), 0.5).head;
    const ali = mirrorX(tuggerSkeleton(TUGGER_HIP_X, mirrorX(tugRopePoint(1, 0, 0.72)), 0.5).head);
    expect(mamas.x).toBeLessThan(TUG_CENTER_X);
    expect(ali.x).toBeGreaterThan(TUG_CENTER_X);
    expect(ali.x - mamas.x).toBeGreaterThan(200);
  });
});
