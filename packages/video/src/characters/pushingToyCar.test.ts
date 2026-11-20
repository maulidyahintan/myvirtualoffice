import { describe, expect, it } from 'vitest';
import { CAR_HIDDEN_X, CAR_START_X, PAT_COUNT, PAT_FRAMES, PEEK_START_FRAME, ROLL_START_FRAME, carX, patPaw, peekPose, wheelTurn } from './pushingToyCar';

describe('patPaw', () => {
  it('lifts the front paw and reaches forward in every pat', () => {
    for (let pat = 0; pat < PAT_COUNT; pat++) {
      const raised = patPaw(pat * PAT_FRAMES + PAT_FRAMES / 4);
      expect(raised.lift).toBeGreaterThan(10);
      expect(raised.dx).toBeLessThan(0);
    }
  });

  it('rests the paw on the floor once the patting is over', () => {
    expect(patPaw(PAT_COUNT * PAT_FRAMES)).toEqual({ dx: 0, lift: 0 });
    expect(patPaw(PEEK_START_FRAME + 50)).toEqual({ dx: 0, lift: 0 });
  });

  it('moves the paw smoothly without jerks', () => {
    for (let f = 0; f < PAT_COUNT * PAT_FRAMES + 2; f++) {
      expect(Math.abs(patPaw(f + 1).lift - patPaw(f).lift)).toBeLessThan(7);
      expect(Math.abs(patPaw(f + 1).dx - patPaw(f).dx)).toBeLessThan(7);
    }
  });
});

describe('carX', () => {
  it('stays still until the paw first lands on it', () => {
    expect(carX(0)).toBe(CAR_START_X);
    expect(carX(PAT_FRAMES / 2)).toBe(CAR_START_X);
  });

  it('is nudged a little by each soft pat before the roll', () => {
    const afterFirst = carX(PAT_FRAMES);
    const afterSecond = carX(2 * PAT_FRAMES);
    expect(afterFirst).toBeLessThan(CAR_START_X);
    expect(afterSecond).toBeLessThan(afterFirst);
    expect(CAR_START_X - carX(ROLL_START_FRAME)).toBeLessThan(20);
  });

  it('rolls slowly under the sofa and stops there', () => {
    for (let f = 0; f < PEEK_START_FRAME + 10; f++) {
      expect(carX(f + 1)).toBeLessThanOrEqual(carX(f));
      expect(carX(f) - carX(f + 1)).toBeLessThan(7);
    }
    expect(carX(PEEK_START_FRAME)).toBe(CAR_HIDDEN_X);
    expect(carX(PEEK_START_FRAME + 300)).toBe(CAR_HIDDEN_X);
  });
});

describe('wheelTurn', () => {
  it('turns the wheels backwards as the car rolls to the left', () => {
    expect(wheelTurn(0)).toBe(0);
    expect(wheelTurn(PEEK_START_FRAME)).toBeLessThan(-360);
  });
});

describe('peekPose', () => {
  it('keeps Mochi in place while it pats and watches the car roll', () => {
    for (const frame of [0, PEEK_START_FRAME]) {
      const pose = peekPose(frame);
      expect(Math.abs(pose.x) + Math.abs(pose.bow) + Math.abs(pose.tilt)).toBe(0);
    }
  });

  it('creeps towards the sofa and bows the head to peek under it', () => {
    const peeking = peekPose(PEEK_START_FRAME + 60);
    expect(peeking.x).toBeLessThan(-20);
    expect(peeking.bow).toBeGreaterThan(20);
    expect(peeking.tilt).toBeLessThan(-10);
  });

  it('sways the head only gently while peeking', () => {
    const tilts = Array.from({ length: 140 }, (_, i) => peekPose(PEEK_START_FRAME + 40 + i).tilt);
    expect(Math.max(...tilts) - Math.min(...tilts)).toBeLessThanOrEqual(8);
    expect(Math.max(...tilts) - Math.min(...tilts)).toBeGreaterThan(1);
  });
});
