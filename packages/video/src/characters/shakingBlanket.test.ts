import { describe, expect, it } from 'vitest';
import {
  CHILD_BLANKET_RIG,
  FLAP_COUNT,
  FLAP_LIFT_PX,
  FLAP_PERIOD_FRAMES,
  FLING_LIFT_PX,
  FLING_RISE_FRAMES,
  MOTHER_BLANKET_RIG,
  SHAKE_CYCLE_FRAMES,
  billow,
  blanketHands,
  blanketOutline,
  handLift,
  hemDrop,
  shakingBlanketArms,
  type BlanketRig,
} from './shakingBlanket';

const FLING_START = FLAP_PERIOD_FRAMES * FLAP_COUNT;
const frames = Array.from({ length: SHAKE_CYCLE_FRAMES }, (_, i) => i);

/** Where the hand of an Arm ends up (unmirrored convention), to check the arms really reach the blanket. */
function handOf(shoulder: { x: number; y: number }, pose: { bahu: number; siku: number }, rig: BlanketRig) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const elbow = { x: shoulder.x - Math.sin(rad(pose.bahu)) * rig.upperArmPx, y: shoulder.y + Math.cos(rad(pose.bahu)) * rig.upperArmPx };
  const total = rad(pose.bahu + pose.siku);
  return { x: elbow.x - Math.sin(total) * rig.forearmPx, y: elbow.y + Math.cos(total) * rig.forearmPx };
}

describe('shaking-blanket motion', () => {
  it('starts with the hands resting and the blanket hanging still', () => {
    expect(handLift(0)).toBeCloseTo(0);
    expect(billow(0)).toBeCloseTo(0);
  });

  it('flaps the hands up and down a little in each small shake', () => {
    expect(handLift(FLAP_PERIOD_FRAMES / 2)).toBeCloseTo(FLAP_LIFT_PX);
    expect(handLift(FLAP_PERIOD_FRAMES)).toBeCloseTo(0);
  });

  it('lifts the hands higher in the strong flap than in the small ones', () => {
    expect(handLift(FLING_START + FLING_RISE_FRAMES)).toBeCloseTo(FLING_LIFT_PX);
    expect(FLING_LIFT_PX).toBeGreaterThan(FLAP_LIFT_PX);
  });

  it('floats the blanket fully up only after the strong flap, then lets it fall back', () => {
    const shakingPeak = Math.max(...frames.filter((t) => t < FLING_START).map(billow));
    expect(shakingPeak).toBeLessThan(0.5);
    expect(Math.max(...frames.map(billow))).toBeCloseTo(1);
    expect(billow(SHAKE_CYCLE_FRAMES - 1)).toBeLessThan(0.01);
  });

  it('moves gently, without sudden jumps from frame to frame', () => {
    for (const t of frames) {
      expect(Math.abs(handLift(t + 1) - handLift(t))).toBeLessThan(3);
      expect(Math.abs(billow(t + 1) - billow(t))).toBeLessThan(0.06);
    }
  });

  it('repeats the same cycle again and again', () => {
    expect(handLift(SHAKE_CYCLE_FRAMES + 30)).toBeCloseTo(handLift(30));
    expect(billow(SHAKE_CYCLE_FRAMES + FLING_START + 40)).toBeCloseTo(billow(FLING_START + 40));
  });

  it('hangs the hem below the hands, and raises it above them while floating', () => {
    expect(hemDrop(0, CHILD_BLANKET_RIG)).toBe(CHILD_BLANKET_RIG.blanketLengthPx);
    expect(hemDrop(1, CHILD_BLANKET_RIG)).toBeLessThan(0);
  });

  it('keeps the hanging blanket above the floor', () => {
    for (const rig of [CHILD_BLANKET_RIG, MOTHER_BLANKET_RIG]) expect(rig.gripYPx + rig.blanketLengthPx).toBeLessThan(392);
  });

  it.each([
    ['child', CHILD_BLANKET_RIG],
    ['mother', MOTHER_BLANKET_RIG],
  ])('puts both hands of the %s on the corners of the blanket', (_, rig) => {
    for (const t of [0, FLAP_PERIOD_FRAMES / 2, FLING_START + FLING_RISE_FRAMES]) {
      const { kiri, kanan } = shakingBlanketArms(t, rig);
      const { left, right } = blanketHands(t, rig);
      const leftHand = handOf(rig.leftShoulder, kiri, rig);
      const rightMirrored = handOf(rig.rightShoulder, kanan, rig);
      expect(leftHand.x).toBeCloseTo(left.x, 0);
      expect(leftHand.y).toBeCloseTo(left.y, 0);
      expect(2 * rig.rightShoulder.x - rightMirrored.x).toBeCloseTo(right.x, 0);
      expect(rightMirrored.y).toBeCloseTo(right.y, 0);
    }
  });

  it('draws a closed blanket outline starting at the left hand', () => {
    const { left } = blanketHands(0, CHILD_BLANKET_RIG);
    const path = blanketOutline(0, CHILD_BLANKET_RIG);
    expect(path.startsWith(`M${left.x} ${left.y}`)).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(path).not.toContain('NaN');
  });
});
