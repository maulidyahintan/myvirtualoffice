import { describe, expect, it } from 'vitest';
import {
  LEAN_BASE_DEG,
  LEAN_PUSH_DEG,
  NOD_DEPTH_PX,
  SWING_AMPLITUDE_DEG,
  SWING_PERIOD_FRAMES,
  backPalm,
  childHand,
  countingNodPx,
  palmInBody,
  palmTargets,
  pushExtension,
  pushLeanDeg,
  pushingArms,
  reachArm,
  swingAngleDeg,
} from './pushingSwing';

const ONE_SWING = Array.from({ length: SWING_PERIOD_FRAMES }, (_, frame) => frame);
/** The palms may fall a few px short of Ali's back at the very end of a push (rig px). */
const PALM_SLACK_PX = 4;
/** The child's shoulders in his own rig (rig px). */
const FRONT_SHOULDER = { x: 164, y: 216 };
const BACK_SHOULDER = { x: 76, y: 216 };

describe('swingAngleDeg', () => {
  it('starts back at Mamas and sways out and back once per swing', () => {
    expect(swingAngleDeg(0)).toBeCloseTo(-SWING_AMPLITUDE_DEG);
    expect(swingAngleDeg(SWING_PERIOD_FRAMES / 2)).toBeCloseTo(SWING_AMPLITUDE_DEG);
    expect(swingAngleDeg(SWING_PERIOD_FRAMES)).toBeCloseTo(-SWING_AMPLITUDE_DEG);
  });

  it('moves softly, never jumping between frames', () => {
    for (const frame of ONE_SWING) expect(Math.abs(swingAngleDeg(frame + 1) - swingAngleDeg(frame))).toBeLessThan(1);
  });
});

describe('backPalm', () => {
  it('pushes Ali away from Mamas, then comes back to wait where the swing returns', () => {
    const waiting = backPalm(0);
    expect(backPalm(8).x).toBeGreaterThan(waiting.x);
    expect(backPalm(SWING_PERIOD_FRAMES * 0.6)).toEqual(waiting);
    expect(backPalm(SWING_PERIOD_FRAMES - 1)).toEqual(waiting);
  });

  it('glides without jumps', () => {
    for (const frame of ONE_SWING) expect(Math.abs(backPalm(frame + 1).x - backPalm(frame).x)).toBeLessThan(3);
  });
});

describe('pushLeanDeg', () => {
  it('leans a little while waiting and a little more while pushing', () => {
    expect(pushLeanDeg(0)).toBeCloseTo(LEAN_BASE_DEG);
    for (const frame of ONE_SWING) {
      expect(pushLeanDeg(frame)).toBeGreaterThanOrEqual(LEAN_BASE_DEG);
      expect(pushLeanDeg(frame)).toBeLessThanOrEqual(LEAN_BASE_DEG + LEAN_PUSH_DEG);
    }
    expect(Math.max(...ONE_SWING.map(pushExtension))).toBeCloseTo(1, 2);
  });
});

describe('countingNodPx', () => {
  it('nods once at the start of every push and keeps the head still otherwise', () => {
    expect(countingNodPx(0)).toBe(0);
    const nods = ONE_SWING.map(countingNodPx);
    expect(Math.max(...nods)).toBeLessThanOrEqual(NOD_DEPTH_PX);
    expect(Math.max(...nods)).toBeGreaterThan(NOD_DEPTH_PX * 0.9);
    expect(countingNodPx(SWING_PERIOD_FRAMES / 2)).toBe(0);
    expect(countingNodPx(SWING_PERIOD_FRAMES + 5)).toBeCloseTo(countingNodPx(5));
  });
});

describe('reachArm', () => {
  it('puts the hand on a point within reach, on either side of the body', () => {
    const hand = childHand(reachArm(40, 30), true);
    expect(hand.x).toBeCloseTo(FRONT_SHOULDER.x + 40);
    expect(hand.y).toBeCloseTo(FRONT_SHOULDER.y + 30);
    const across = childHand(reachArm(-60, 40), false);
    expect(across.x).toBeCloseTo(BACK_SHOULDER.x + 60);
    expect(across.y).toBeCloseTo(BACK_SHOULDER.y + 40);
  });

  it('keeps the elbow below the hand when reaching sideways', () => {
    const pose = reachArm(60, 10);
    expect(pose.bahu).toBeLessThan(90);
    expect(pose.siku).toBeGreaterThan(0);
  });
});

describe('pushingArms', () => {
  it('lays both palms on Ali, within a few px, all through the swing', () => {
    for (const frame of ONE_SWING) {
      const arms = pushingArms(frame);
      const targets = palmTargets(frame);
      const back = childHand(arms.kiri, false);
      const front = childHand(arms.kanan, true);
      const backTarget = palmInBody(targets.back, frame);
      const frontTarget = palmInBody(targets.front, frame);
      expect(Math.hypot(back.x - backTarget.x, back.y - backTarget.y)).toBeLessThan(PALM_SLACK_PX);
      expect(Math.hypot(front.x - frontTarget.x, front.y - frontTarget.y)).toBeLessThan(PALM_SLACK_PX);
    }
  });

  it('reaches both hands towards the swing at screen right', () => {
    const { kiri, kanan } = pushingArms(0);
    expect(kiri.bahu).toBeLessThan(0);
    expect(kanan.bahu + kanan.siku).toBeGreaterThan(45);
  });
});
