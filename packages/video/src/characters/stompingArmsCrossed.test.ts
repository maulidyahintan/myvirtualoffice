import { describe, expect, it } from 'vitest';
import {
  ARMS_FOLD_FRAMES,
  FOLDED_BACK_ARM,
  FOLDED_FRONT_ARM,
  PUFF_FRAMES,
  STAMP_DROP_FRAMES,
  STAMP_LIFT_FRAMES,
  STAMP_LIFT_PX,
  STAMP_START_FRAMES,
  foldedArms,
  stampLiftPx,
  stampPuff,
} from './stompingArmsCrossed';

const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Where the hand ends up for an arm pose (the front arm is mirrored). */
function handAt(shoulder: { x: number; y: number }, pose: { bahu: number; siku: number }, mirrored: boolean) {
  const side = mirrored ? -1 : 1;
  const total = pose.bahu + pose.siku;
  return {
    x: shoulder.x - side * (UPPER_ARM_PX * Math.sin(rad(pose.bahu)) + FOREARM_PX * Math.sin(rad(total))),
    y: shoulder.y + UPPER_ARM_PX * Math.cos(rad(pose.bahu)) + FOREARM_PX * Math.cos(rad(total)),
  };
}

const landingFrame = (start: number) => start + STAMP_LIFT_FRAMES + STAMP_DROP_FRAMES;

describe('foldedArms', () => {
  it('starts with the arms hanging and folds them within the fold time', () => {
    expect(foldedArms(0, 0).kiri.siku).toBeGreaterThan(0);
    const folded = foldedArms(ARMS_FOLD_FRAMES, 0);
    expect(folded.kiri).toEqual(FOLDED_BACK_ARM);
    expect(folded.kanan).toEqual(FOLDED_FRONT_ARM);
  });

  it('lays both hands across the chest, each past the middle of the body towards the other arm', () => {
    const back = handAt(BACK_SHOULDER, FOLDED_BACK_ARM, false);
    const front = handAt(FRONT_SHOULDER, FOLDED_FRONT_ARM, true);
    expect(back.x).toBeGreaterThan(120);
    expect(front.x).toBeLessThan(120);
    for (const hand of [back, front]) {
      expect(hand.y).toBeGreaterThan(240);
      expect(hand.y).toBeLessThan(275);
    }
    expect(front.y).toBeLessThan(back.y);
  });

  it('only breathes softly once folded', () => {
    const a = foldedArms(100, 0).kiri.bahu;
    const b = foldedArms(100, 63).kiri.bahu;
    expect(Math.abs(a - b)).toBeLessThanOrEqual(3);
  });
});

describe('stampLiftPx', () => {
  it('keeps the foot on the ground before, between and after the two stamps', () => {
    expect(stampLiftPx(0)).toBe(0);
    expect(stampLiftPx(landingFrame(STAMP_START_FRAMES[0]) + 2)).toBe(0);
    expect(stampLiftPx(landingFrame(STAMP_START_FRAMES[1]) + 1)).toBe(0);
    expect(stampLiftPx(500)).toBe(0);
  });

  it('lifts the foot to its full height at the top of each stamp', () => {
    for (const start of STAMP_START_FRAMES) expect(stampLiftPx(start + STAMP_LIFT_FRAMES)).toBeCloseTo(STAMP_LIFT_PX);
  });

  it('stamps exactly twice', () => {
    let stamps = 0;
    for (let frame = 1; frame < 200; frame++) if (stampLiftPx(frame - 1) > 0 && stampLiftPx(frame) === 0) stamps++;
    expect(stamps).toBe(2);
  });

  it('moves the foot gently, never more than a few px per frame', () => {
    for (let frame = 1; frame < 120; frame++) expect(Math.abs(stampLiftPx(frame) - stampLiftPx(frame - 1))).toBeLessThanOrEqual(4.5);
  });
});

describe('stampPuff', () => {
  it('shows a puff only right after each landing', () => {
    expect(stampPuff(STAMP_START_FRAMES[0])).toBeNull();
    for (const start of STAMP_START_FRAMES) {
      expect(stampPuff(landingFrame(start))).toBe(0);
      expect(stampPuff(landingFrame(start) + PUFF_FRAMES / 2)).toBeCloseTo(0.5);
      expect(stampPuff(landingFrame(start) + PUFF_FRAMES)).toBeNull();
    }
  });
});
