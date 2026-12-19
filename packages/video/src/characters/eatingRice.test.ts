import { describe, expect, it } from 'vitest';
import {
  BITE_FRAMES,
  BITE_START,
  CYCLE_FRAMES,
  LIFT_START,
  LOWER_START,
  PLATE,
  REST_START,
  RICE,
  TABLE_ARM,
  bitesTaken,
  chewAmount,
  eatingLook,
  eatingMouth,
  eatingRiceArms,
  mouthPoint,
  riceLeft,
  riceOnSpoon,
  spoonAngle,
  spoonNearMouth,
  spoonReach,
  spoonTip,
} from './eatingRice';
import { rightArmGrip } from './stackingBlocks';

const MID_BITE = BITE_START + BITE_FRAMES / 4;

describe('eating rice with a spoon in the right hand', () => {
  it('dips the spoon into the rice on the plate while scooping', () => {
    const tip = spoonTip(LIFT_START - 1);
    expect(Math.abs(tip.x - RICE.x)).toBeLessThan(RICE.rx);
    expect(Math.abs(tip.y - RICE.y)).toBeLessThan(RICE.ry);
  });

  it('brings the spoon right to the lips of the bowed head at the bite', () => {
    const tip = spoonTip(MID_BITE);
    const lips = mouthPoint(1);
    expect(Math.hypot(tip.x - lips.x, tip.y - lips.y)).toBeLessThan(5);
    expect(spoonNearMouth(MID_BITE)).toBe(1);
  });

  it('holds the spoon so the arm really reaches the spoon bowl in every phase', () => {
    for (let frame = 0; frame < CYCLE_FRAMES; frame += 5) {
      const grip = rightArmGrip(eatingRiceArms(frame).kanan);
      const reach = spoonReach(spoonAngle(frame));
      const tip = spoonTip(frame);
      expect(Math.hypot(grip.x + reach.x - tip.x, grip.y + reach.y - tip.y)).toBeLessThan(1);
    }
  });

  it('keeps the left hand still on the table the whole time', () => {
    for (const frame of [0, BITE_START, REST_START, CYCLE_FRAMES * 3 + 7]) expect(eatingRiceArms(frame).kiri).toEqual(TABLE_ARM);
  });

  it('moves the spoon gently, never jumping between frames', () => {
    for (let frame = 1; frame < CYCLE_FRAMES * 2; frame++) {
      const a = spoonTip(frame - 1);
      const b = spoonTip(frame);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(6);
      expect(Math.abs(spoonAngle(frame) - spoonAngle(frame - 1))).toBeLessThan(4);
    }
  });

  it('tips the spoon up towards the mouth and back down to the plate', () => {
    expect(spoonAngle(0)).toBeLessThan(spoonAngle(MID_BITE));
    expect(spoonAngle(REST_START)).toBe(spoonAngle(0));
  });

  it('carries rice on the spoon from the scoop until the lips close round it', () => {
    expect(riceOnSpoon(0)).toBe(false);
    expect(riceOnSpoon(LIFT_START + 5)).toBe(true);
    expect(riceOnSpoon(MID_BITE)).toBe(true);
    expect(riceOnSpoon(LOWER_START + 2)).toBe(false);
  });

  it('opens the mouth round for the spoon and chews softly afterwards', () => {
    const atBite = eatingMouth(MID_BITE);
    expect(atBite.buka).toBeGreaterThan(0.5);
    expect(atBite.bulat).toBe(1);
    const chewing = Array.from({ length: REST_START + 20 - LOWER_START }, (_, i) => eatingMouth(LOWER_START + i).buka);
    expect(Math.max(...chewing)).toBeGreaterThan(0.2);
    expect(Math.max(...chewing)).toBeLessThan(0.4);
    expect(eatingMouth(5).buka).toBe(0);
  });

  it('chews slowly: at most two chews a second', () => {
    let rises = 0;
    for (let frame = LOWER_START + 1; frame < CYCLE_FRAMES; frame++) {
      if (chewAmount(frame) > 0.5 && chewAmount(frame - 1) <= 0.5) rises++;
    }
    const seconds = (CYCLE_FRAMES - LOWER_START) / 30;
    expect(rises).toBeGreaterThan(1);
    expect(rises / seconds).toBeLessThanOrEqual(2);
  });

  it('looks down at the plate while scooping and bows the head towards the spoon at the bite', () => {
    const scooping = eatingLook(5);
    const biting = eatingLook(MID_BITE);
    expect(scooping.gazeY).toBeGreaterThan(biting.gazeY);
    expect(biting.headDropPx).toBeGreaterThan(scooping.headDropPx);
    expect(biting.headTiltDeg).toBeGreaterThan(0);
  });

  it('repeats the spoonful: the same pose one whole cycle later', () => {
    expect(spoonTip(20 + CYCLE_FRAMES)).toEqual(spoonTip(20));
    expect(eatingRiceArms(50 + CYCLE_FRAMES * 2)).toEqual(eatingRiceArms(50));
  });

  it('makes the rice on the plate a little smaller with every spoonful, but never empty', () => {
    expect(bitesTaken(0)).toBe(0);
    expect(bitesTaken(LOWER_START)).toBe(1);
    expect(bitesTaken(LOWER_START + CYCLE_FRAMES)).toBe(2);
    expect(riceLeft(LOWER_START + CYCLE_FRAMES)).toBeLessThan(riceLeft(0));
    expect(riceLeft(CYCLE_FRAMES * 100)).toBeGreaterThan(0.4);
  });

  it('rests between spoonfuls when the start of the action is unknown', () => {
    expect(spoonNearMouth(Number.NaN)).toBe(0);
    expect(spoonTip(Number.NaN).y).toBeLessThan(PLATE.y);
  });
});
