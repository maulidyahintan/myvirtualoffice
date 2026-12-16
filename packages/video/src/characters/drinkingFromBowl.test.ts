import { describe, expect, it } from 'vitest';
import {
  BOW_PX,
  BOW_START_FRAME,
  LAP_FRAMES,
  LAP_START_FRAME,
  TAIL_WAG_DEG,
  WALK_FRAMES,
  WALK_START_X_PX,
  drinkingBow,
  drinkingTailWag,
  eyesShutWhileDrinking,
  tongueOut,
  walkStep,
  walkX,
} from './drinkingFromBowl';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);
const LONG = LAP_START_FRAME + LAP_FRAMES * 6;

describe('walkX', () => {
  it('starts on the right and comes to rest in front of the bowl', () => {
    expect(walkX(0)).toBeCloseTo(WALK_START_X_PX);
    expect(walkX(WALK_FRAMES)).toBeCloseTo(0);
    expect(walkX(LONG)).toBeCloseTo(0);
  });

  it('walks slowly and steadily towards the bowl', () => {
    for (const f of frames(WALK_FRAMES)) {
      expect(walkX(f + 1)).toBeLessThanOrEqual(walkX(f));
      expect(walkX(f) - walkX(f + 1)).toBeLessThan(3);
    }
  });
});

describe('walkStep', () => {
  it('steps only while walking and ends with the paws flat on the floor', () => {
    expect(walkStep(0)).toBe(0);
    expect(walkStep(WALK_FRAMES / 2)).not.toBeNull();
    expect(walkStep(WALK_FRAMES)).toBeNull();
    expect(Math.sin(walkStep(WALK_FRAMES - 1) ?? 0)).toBeGreaterThan(-0.4);
  });
});

describe('drinkingBow', () => {
  it('keeps the head up while walking and bows it down to the water afterwards', () => {
    expect(drinkingBow(0)).toBe(0);
    expect(drinkingBow(BOW_START_FRAME)).toBe(0);
    expect(drinkingBow(LAP_START_FRAME)).toBeCloseTo(BOW_PX);
  });

  it('bows down smoothly without jerks', () => {
    for (const f of frames(LONG)) expect(Math.abs(drinkingBow(f + 1) - drinkingBow(f))).toBeLessThan(5);
  });
});

describe('tongueOut', () => {
  it('keeps the tongue in until the head is down at the water', () => {
    for (const f of frames(LAP_START_FRAME)) expect(tongueOut(f)).toBe(0);
  });

  it('laps the water slowly, again and again', () => {
    for (let lap = 0; lap < 4; lap++) {
      const start = LAP_START_FRAME + lap * LAP_FRAMES;
      expect(tongueOut(start + LAP_FRAMES / 2)).toBeCloseTo(1);
      expect(tongueOut(start)).toBeCloseTo(0);
    }
    for (const f of frames(LONG)) expect(Math.abs(tongueOut(f + 1) - tongueOut(f))).toBeLessThan(0.2);
  });
});

describe('eyesShutWhileDrinking', () => {
  it('keeps the eyes open on the way and shuts them contentedly while drinking', () => {
    expect(eyesShutWhileDrinking(0)).toBe(false);
    expect(eyesShutWhileDrinking(LAP_START_FRAME - 1)).toBe(false);
    expect(eyesShutWhileDrinking(LAP_START_FRAME)).toBe(true);
  });
});

describe('drinkingTailWag', () => {
  it('keeps the tail still until Mochi starts drinking', () => {
    for (const f of frames(LAP_START_FRAME + 1)) expect(drinkingTailWag(f)).toBeCloseTo(0);
  });

  it('wags the tail gently to both sides while drinking', () => {
    const wags = frames(LONG).map(drinkingTailWag);
    expect(Math.max(...wags)).toBeGreaterThan(TAIL_WAG_DEG * 0.8);
    expect(Math.min(...wags)).toBeLessThan(-TAIL_WAG_DEG * 0.8);
    for (const f of frames(LONG)) expect(Math.abs(drinkingTailWag(f + 1) - drinkingTailWag(f))).toBeLessThan(2);
  });
});
