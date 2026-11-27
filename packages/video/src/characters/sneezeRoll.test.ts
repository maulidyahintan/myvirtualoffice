import { describe, expect, it } from 'vitest';
import {
  HEAD_SHAKE_FRAMES,
  HEAD_SHAKE_START_FRAME,
  NOSE_DOWN_BOW_PX,
  NOSE_DOWN_FRAME,
  ROLL_DEG,
  ROLL_START_FRAME,
  SNEEZE_FRAME,
  eyesShutForSneeze,
  headBow,
  headShake,
  rollAngle,
  sneezeRollPose,
  sneezeWord,
} from './sneezeRoll';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);
const END_FRAME = HEAD_SHAKE_START_FRAME + HEAD_SHAKE_FRAMES;

describe('sneezeRollPose', () => {
  it('starts standing normally', () => {
    const pose = sneezeRollPose(0);
    expect(pose.lift).toBe(0);
    expect(pose.headBowPx).toBe(0);
    expect(pose.rollDeg).toBe(0);
    expect(pose.eyesShut).toBe(false);
  });

  it('hops up during the pounce and is back on the ground when the nose touches down', () => {
    expect(sneezeRollPose(NOSE_DOWN_FRAME - 9).lift).toBeGreaterThan(20);
    expect(sneezeRollPose(NOSE_DOWN_FRAME).lift).toBeCloseTo(0);
  });

  it('ends standing normally again', () => {
    const pose = sneezeRollPose(END_FRAME + 10);
    expect(pose.headBowPx).toBe(0);
    expect(pose.rollDeg).toBe(0);
    expect(pose.headTiltDeg).toBe(0);
    expect(pose.scaleY).toBe(1);
  });
});

describe('headBow', () => {
  it('bows the head all the way down so the nose reaches the ground', () => {
    expect(headBow(NOSE_DOWN_FRAME)).toBeCloseTo(NOSE_DOWN_BOW_PX);
  });

  it('jerks the head back above its normal place right after the sneeze', () => {
    expect(headBow(SNEEZE_FRAME + 8)).toBeLessThan(0);
  });

  it('never jumps more than a soft step between frames', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(headBow(f + 1) - headBow(f))).toBeLessThan(25);
  });
});

describe('eyesShutForSneeze', () => {
  it('squeezes the eyes shut only around the sneeze', () => {
    expect(eyesShutForSneeze(NOSE_DOWN_FRAME)).toBe(false);
    expect(eyesShutForSneeze(SNEEZE_FRAME)).toBe(true);
    expect(eyesShutForSneeze(ROLL_START_FRAME)).toBe(false);
  });
});

describe('rollAngle', () => {
  it('rolls only after the sneeze', () => {
    expect(rollAngle(SNEEZE_FRAME)).toBe(0);
  });

  it('lies on its side between rolling over and getting up', () => {
    expect(rollAngle(HEAD_SHAKE_START_FRAME - 35)).toBeCloseTo(ROLL_DEG);
  });

  it('rolls slowly without sudden jumps', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(rollAngle(f + 1) - rollAngle(f))).toBeLessThan(5);
  });

  it('is fully upright again when the head shake starts', () => {
    expect(rollAngle(HEAD_SHAKE_START_FRAME)).toBeCloseTo(0);
  });
});

describe('headShake', () => {
  it('shakes the head to both sides after getting up', () => {
    const angles = frames(HEAD_SHAKE_FRAMES).map((f) => headShake(HEAD_SHAKE_START_FRAME + f));
    expect(Math.max(...angles)).toBeGreaterThan(5);
    expect(Math.min(...angles)).toBeLessThan(-5);
  });

  it('keeps the head still before and after the shake', () => {
    expect(headShake(ROLL_START_FRAME)).toBe(0);
    expect(headShake(HEAD_SHAKE_START_FRAME + HEAD_SHAKE_FRAMES)).toBe(0);
  });
});

describe('sneezeWord', () => {
  it('shows the "Hacih!" word only after the sneeze, floating up as it fades', () => {
    expect(sneezeWord(SNEEZE_FRAME - 1).visible).toBe(false);
    const early = sneezeWord(SNEEZE_FRAME + 5);
    const later = sneezeWord(SNEEZE_FRAME + 25);
    expect(early.visible).toBe(true);
    expect(later.rise).toBeGreaterThan(early.rise);
    expect(sneezeWord(ROLL_START_FRAME + 30).visible).toBe(false);
  });
});
