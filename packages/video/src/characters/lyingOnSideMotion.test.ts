import { describe, expect, it } from 'vitest';
import type { ArmPose } from './motion';
import {
  HAND_UNDER_CHEEK,
  LEG_BEND_DEG,
  PRONE_HOLD_FRAMES,
  PRONE_THICKNESS,
  ROLL_FRAMES,
  bodyThickness,
  legBend,
  lyingOnSideArms,
  lyingOnSideTransform,
  rollProgress,
} from './lyingOnSideMotion';

const ROLLED = PRONE_HOLD_FRAMES + ROLL_FRAMES;
/** Child's back shoulder and arm lengths in the 240×400 rig (rig px). */
const SHOULDER = { x: 76, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;

/** Where the wrist of the unmirrored (screen-left) arm ends up for a pose (rig px). */
function wrist(pose: ArmPose): { x: number; y: number } {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const upper = rad(pose.bahu);
  const whole = rad(pose.bahu + pose.siku);
  return {
    x: SHOULDER.x - Math.sin(upper) * UPPER_ARM_PX - Math.sin(whole) * FOREARM_PX,
    y: SHOULDER.y + Math.cos(upper) * UPPER_ARM_PX + Math.cos(whole) * FOREARM_PX,
  };
}

describe('rollProgress', () => {
  it('lies still on the tummy first, then has fully rolled onto the side', () => {
    expect(rollProgress(0)).toBe(0);
    expect(rollProgress(PRONE_HOLD_FRAMES)).toBe(0);
    expect(rollProgress(ROLLED)).toBeCloseTo(1);
    expect(rollProgress(Number.POSITIVE_INFINITY)).toBe(1);
  });

  it('rolls slowly, never jerking from one frame to the next', () => {
    for (let f = 0; f < ROLLED + 10; f++) {
      expect(rollProgress(f + 1)).toBeGreaterThanOrEqual(rollProgress(f));
      expect(rollProgress(f + 1) - rollProgress(f)).toBeLessThan(0.04);
    }
  });

  it('takes a couple of calm seconds to roll over', () => {
    expect(ROLL_FRAMES).toBeGreaterThanOrEqual(60);
  });
});

describe('bodyThickness', () => {
  it('is flatter on the tummy and full on the side', () => {
    expect(bodyThickness(0)).toBe(PRONE_THICKNESS);
    expect(bodyThickness(ROLLED)).toBeCloseTo(1);
  });
});

describe('lyingOnSideTransform', () => {
  it('lays the child down a quarter turn, the head on the left', () => {
    expect(lyingOnSideTransform(0, ROLLED)).toContain('rotate(-90)');
  });

  it('flattens the body while it still lies on the tummy', () => {
    expect(lyingOnSideTransform(0, 0)).toContain(`scale(${PRONE_THICKNESS} 1)`);
  });
});

describe('legBend', () => {
  it('keeps the legs straight on the tummy and slightly bent on the side', () => {
    expect(legBend(0)).toBeCloseTo(0);
    expect(legBend(ROLLED)).toBeCloseTo(LEG_BEND_DEG);
    expect(Math.abs(LEG_BEND_DEG)).toBeLessThan(30);
  });
});

describe('lyingOnSideArms', () => {
  it('tucks the right hand beside the lower cheek once on the side', () => {
    const { kiri } = lyingOnSideArms(0, ROLLED);
    expect(kiri.bahu).toBeCloseTo(HAND_UNDER_CHEEK.bahu);
    const hand = wrist(kiri);
    expect(hand.x).toBeGreaterThan(30);
    expect(hand.x).toBeLessThan(48);
    expect(hand.y).toBeGreaterThan(160);
    expect(hand.y).toBeLessThan(185);
  });

  it('keeps the right hand by the head while rolling, and the other arm resting on the hip', () => {
    for (let f = 0; f <= ROLLED; f += 5) {
      const { kiri, kanan } = lyingOnSideArms(f, f);
      expect(wrist(kiri).y).toBeLessThan(SHOULDER.y);
      expect(kanan.bahu).toBeLessThan(10);
      expect(kanan.siku).toBeLessThan(0);
    }
  });
});
