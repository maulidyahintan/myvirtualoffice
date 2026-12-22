import { describe, expect, it } from 'vitest';
import {
  HELD_ARM,
  HELD_CHILD_OFFSET_RIG,
  HESITANT_SWAY_DEG,
  HOLD_DELAY_FRAMES,
  HOLD_REACH_FRAMES,
  LEAN_BACK_DEG,
  armHoldPair,
  gripPoints,
  heldArmPose,
  heldToHolder,
  holdLean,
  holdLook,
  holdShare,
  holdingArms,
} from './holdingFriendsArm';
import { handPosition, toLeaningBody } from './swingRopeGrip';

const HELD = HOLD_DELAY_FRAMES + HOLD_REACH_FRAMES + 10;
const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('holdShare', () => {
  it('waits a moment, then eases from 0 to 1 and stays there', () => {
    expect(holdShare(0)).toBe(0);
    expect(holdShare(HOLD_DELAY_FRAMES)).toBe(0);
    expect(holdShare(HOLD_DELAY_FRAMES + HOLD_REACH_FRAMES / 2)).toBeCloseTo(0.5);
    expect(holdShare(HELD)).toBe(1);
  });

  it('never jumps between two frames', () => {
    for (let f = 0; f < HELD; f++) expect(Math.abs(holdShare(f + 1) - holdShare(f))).toBeLessThan(0.07);
  });
});

describe('holdLean', () => {
  it('stands upright before taking hold', () => {
    expect(holdLean(0, 40)).toBeCloseTo(0);
  });

  it('leans back, away from the friend, swaying softly within a small range', () => {
    for (let f = 0; f < 300; f += 7) {
      const lean = holdLean(HELD, f);
      expect(lean).toBeLessThanOrEqual(-LEAN_BACK_DEG);
      expect(lean).toBeGreaterThanOrEqual(-(LEAN_BACK_DEG + HESITANT_SWAY_DEG));
      expect(Math.abs(holdLean(HELD, f + 1) - lean)).toBeLessThan(0.05);
    }
  });
});

describe('heldArmPose', () => {
  it("stretches the friend's arm back from hanging to the held pose", () => {
    expect(heldArmPose(0).bahu).toBeLessThan(HELD_ARM.bahu);
    expect(heldArmPose(HELD)).toEqual(HELD_ARM);
  });
});

describe('heldToHolder', () => {
  it("puts the friend's feet on the same floor, to the right of the holder", () => {
    const feet = heldToHolder({ x: 120, y: 400 });
    expect(feet).toEqual({ x: 120 + HELD_CHILD_OFFSET_RIG, y: 400 });
  });

  it('draws the friend a little smaller', () => {
    expect(heldToHolder({ x: 120, y: 0 }).y).toBeGreaterThan(0);
  });
});

describe('gripPoints', () => {
  it("puts both hands on the friend's forearm, the back hand nearer the wrist and left of the front hand", () => {
    const { back, front } = gripPoints(HELD_ARM);
    expect(back.x).toBeLessThan(front.x);
    expect(back.y).toBeGreaterThan(front.y);
    expect(distance(back, front)).toBeGreaterThan(15);
  });
});

describe('holdingArms', () => {
  it('starts with both arms hanging', () => {
    const { kiri, kanan } = holdingArms(0, 0);
    expect(kiri).toEqual({ bahu: 7, siku: 6 });
    expect(kanan).toEqual({ bahu: 7, siku: 6 });
  });

  it("keeps both hands on the friend's forearm while leaning back and swaying", () => {
    const { back, front } = gripPoints(HELD_ARM);
    for (let f = 0; f < 300; f += 11) {
      const lean = holdLean(HELD, f);
      const { kiri, kanan } = holdingArms(HELD, f);
      expect(distance(handPosition(BACK_SHOULDER, kiri, false), toLeaningBody(back, lean))).toBeLessThan(1.5);
      expect(distance(handPosition(FRONT_SHOULDER, kanan, true), toLeaningBody(front, lean))).toBeLessThan(1.5);
    }
  });

  it('moves the arms smoothly while taking hold', () => {
    for (let f = 0; f < HELD; f++) {
      const a = holdingArms(f, f);
      const b = holdingArms(f + 1, f + 1);
      expect(Math.abs(b.kiri.bahu - a.kiri.bahu)).toBeLessThan(8);
      expect(Math.abs(b.kanan.bahu - a.kanan.bahu)).toBeLessThan(8);
    }
  });
});

describe('holdLook', () => {
  it('looks at the friend and tilts the head back once holding on', () => {
    const look = holdLook(HELD, 0);
    expect(look.gazeX).toBe(1);
    expect(look.headTiltDeg).toBeLessThan(0);
    expect(holdLook(0, 0).headTiltDeg).toBeCloseTo(0);
  });
});

describe('armHoldPair', () => {
  it('puts the holder on the left and the friend at the arm-hold distance, keeping the pair centred', () => {
    const pair = armHoldPair(1200, 700, 400);
    expect(pair.heldX - pair.holderX).toBeCloseTo(HELD_CHILD_OFFSET_RIG);
    expect((pair.heldX + pair.holderX) / 2).toBe(950);
  });
});
