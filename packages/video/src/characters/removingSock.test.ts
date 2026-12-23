import { describe, expect, it } from 'vitest';
import { CROUCH_DEPTH_PX } from './puttingToysAway';
import { rightArmGrip } from './stackingBlocks';
import {
  ASIDE_END,
  CAT_DUCK_PX,
  GIGGLE_BOB_PX,
  PULL_END,
  REACH_END,
  RUB_LEAN_DEG,
  RUB_SWAY_PX,
  SHAKE_DEG,
  SHAKE_END,
  SOCK_ASIDE,
  SOCK_CAT_SCALE,
  SOCK_CAT_SPOT,
  SOCK_ON_HEAD,
  SOCK_PULLED,
  SQUAT_END,
  catShakeDeg,
  isSockOff,
  removingSockArms,
  rubStrength,
  sockBunch,
  sockCatPose,
  sockCrouchPx,
  sockGrips,
  sockHands,
  sockLook,
  sockShape,
} from './removingSock';

const CLOSE_PX = 1.5;
/** Mochi's ear tips and feet in its own rig (see Mochi.tsx). */
const MOCHI_EAR_TIP_Y = 158;
const MOCHI_FLOOR_Y = 392;
const LEFT_SHOULDER = { x: 76, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_TO_GRIP_PX = 48;
const toRadians = (deg: number) => (deg * Math.PI) / 180;

/** Where the back arm's grip lands for a pose (unmirrored arm: positive angles swing to screen left). */
function leftArmGrip(pose: { bahu: number; siku: number }) {
  const upper = toRadians(pose.bahu);
  const fore = toRadians(pose.bahu + pose.siku);
  return {
    x: LEFT_SHOULDER.x - UPPER_ARM_PX * Math.sin(upper) - FOREARM_TO_GRIP_PX * Math.sin(fore),
    y: LEFT_SHOULDER.y + UPPER_ARM_PX * Math.cos(upper) + FOREARM_TO_GRIP_PX * Math.cos(fore),
  };
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('sockCrouchPx', () => {
  it('starts standing, sinks into a full squat and stays there', () => {
    expect(sockCrouchPx(0)).toBe(0);
    expect(sockCrouchPx(SQUAT_END)).toBeCloseTo(CROUCH_DEPTH_PX);
    expect(sockCrouchPx(SHAKE_END + 300)).toBeCloseTo(CROUCH_DEPTH_PX);
  });
});

describe('sockShape', () => {
  it('sits over Mochi’s head until the hands start pulling', () => {
    expect(sockShape(0)).toEqual(SOCK_ON_HEAD);
    expect(sockShape(REACH_END)).toEqual(SOCK_ON_HEAD);
    expect(isSockOff(REACH_END)).toBe(false);
  });

  it('is drawn up and bunched once pulled off, then hangs limp at his side', () => {
    const pulled = sockShape(PULL_END);
    expect(pulled.center.y).toBeCloseTo(SOCK_PULLED.center.y);
    expect(isSockOff(PULL_END)).toBe(true);
    expect(sockBunch(pulled)).toBeGreaterThan(0.6);
    expect(sockShape(ASIDE_END)).toEqual(SOCK_ASIDE);
  });

  it('comes off above the head: its open end rises clear of the ducked ear tips', () => {
    const pulled = sockShape(PULL_END);
    const earTipY = SOCK_CAT_SPOT.y + (MOCHI_EAR_TIP_Y + CAT_DUCK_PX - MOCHI_FLOOR_Y) * SOCK_CAT_SCALE;
    expect(pulled.center.y + pulled.bottomPx).toBeLessThan(earTipY);
  });

  it('is drawn off slowly, never faster than a gentle 1.5 pixels per frame', () => {
    for (let f = REACH_END + 1; f <= PULL_END; f++) {
      const a = sockShape(f - 1);
      const b = sockShape(f);
      expect(distance(a.center, b.center)).toBeLessThan(1.5);
      expect(Math.abs(a.center.y + a.bottomPx - (b.center.y + b.bottomPx))).toBeLessThan(1.5);
    }
  });
});

describe('sockGrips and sockHands', () => {
  it('holds the sock by both sides while pulling', () => {
    const { left, right } = sockGrips(REACH_END + 40);
    const shape = sockShape(REACH_END + 40);
    expect(left.x).toBeLessThan(shape.center.x);
    expect(right.x).toBeGreaterThan(shape.center.x);
    expect(left.y).toBe(shape.center.y);
  });

  it('holds the sock by its toe in the front hand once it is lowered', () => {
    expect(sockGrips(ASIDE_END).right).toEqual(SOCK_ASIDE.center);
  });

  it('moves the holding hands without a jerk, a few pixels per frame at most', () => {
    for (let f = 1; f <= ASIDE_END; f++) {
      const a = sockHands(f - 1);
      const b = sockHands(f);
      if (f <= PULL_END) expect(distance(a.left, b.left)).toBeLessThan(6);
      expect(distance(a.right, b.right)).toBeLessThan(6);
    }
  });

  it('lowers the back arm to the knee gradually once the sock is off', () => {
    for (let f = PULL_END + 1; f <= ASIDE_END; f++) {
      const a = removingSockArms(f - 1).kiri;
      const b = removingSockArms(f).kiri;
      expect(Math.abs(b.bahu - a.bahu) + Math.abs(b.siku - a.siku)).toBeLessThan(10);
    }
  });
});

describe('removingSockArms', () => {
  it('puts both hands exactly on the sock while pulling, the squat included', () => {
    for (const f of [REACH_END, REACH_END + 50, PULL_END - 1]) {
      const crouch = sockCrouchPx(f);
      const arms = removingSockArms(f);
      const hands = sockHands(f);
      expect(distance(leftArmGrip(arms.kiri), { x: hands.left.x, y: hands.left.y - crouch })).toBeLessThan(CLOSE_PX);
      expect(distance(rightArmGrip(arms.kanan), { x: hands.right.x, y: hands.right.y - crouch })).toBeLessThan(CLOSE_PX);
    }
  });

  it('rests the back hand on the knee and keeps the sock in the front hand afterwards', () => {
    const arms = removingSockArms(ASIDE_END);
    expect(arms.kiri.siku).toBeLessThan(-40);
    const grip = rightArmGrip(arms.kanan);
    expect(distance(grip, { x: SOCK_ASIDE.center.x, y: SOCK_ASIDE.center.y - CROUCH_DEPTH_PX })).toBeLessThan(CLOSE_PX);
  });
});

describe('sockLook', () => {
  it('looks down at Mochi once squatting', () => {
    const look = sockLook(REACH_END, 0);
    expect(look.gazeY).toBeGreaterThan(0);
    expect(look.headTiltDeg).toBeGreaterThan(0);
  });

  it('only giggles once the sock is off, and softly', () => {
    const bowed = sockLook(REACH_END, 0).headDropPx;
    for (let f = 0; f < 60; f++) expect(sockLook(PULL_END - 1, f).headDropPx).toBeCloseTo(bowed);
    for (let f = 0; f < 60; f++) expect(Math.abs(sockLook(PULL_END, f).headDropPx - bowed)).toBeLessThanOrEqual(GIGGLE_BOB_PX);
  });
});

describe('Mochi', () => {
  it('ducks out of the sock while it is pulled, then lifts its head again', () => {
    expect(sockCatPose(REACH_END, 0).headBowPx).toBe(0);
    expect(sockCatPose(PULL_END - 1, 0).headBowPx).toBeCloseTo(CAT_DUCK_PX, 0);
    expect(sockCatPose(SHAKE_END, 0).headBowPx).toBe(0);
  });

  it('shakes its head only for a moment after the sock is off, within a gentle swing', () => {
    expect(catShakeDeg(PULL_END - 1)).toBe(0);
    expect(catShakeDeg(SHAKE_END + 1)).toBe(0);
    let biggest = 0;
    for (let f = PULL_END; f <= SHAKE_END; f++) biggest = Math.max(biggest, Math.abs(catShakeDeg(f)));
    expect(biggest).toBeGreaterThan(SHAKE_DEG / 2);
    expect(biggest).toBeLessThanOrEqual(SHAKE_DEG);
  });

  it('rubs against his legs after the shake, swaying slowly with its eyes shut', () => {
    expect(rubStrength(SHAKE_END)).toBe(0);
    expect(sockCatPose(SHAKE_END - 1, 0).eyesShut).toBe(false);
    let widest = 0;
    for (let f = SHAKE_END + 1; f < SHAKE_END + 200; f++) {
      const a = sockCatPose(f - 1, f - 1);
      const b = sockCatPose(f, f);
      expect(b.eyesShut).toBe(true);
      expect(Math.abs(b.shiftPx - a.shiftPx)).toBeLessThan(1);
      expect(Math.abs(b.leanDeg)).toBeLessThanOrEqual(RUB_LEAN_DEG);
      widest = Math.max(widest, Math.abs(b.shiftPx));
    }
    expect(widest).toBeGreaterThan(RUB_SWAY_PX / 2);
  });
});
