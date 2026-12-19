import { describe, expect, it } from 'vitest';
import {
  CAR_END_X,
  CAR_START_X,
  END_FRAME,
  HEAD_SHAKE_FRAMES,
  HEAD_SHAKE_START_FRAME,
  PAT_START_FRAME,
  PAW_LANDS_FRAME,
  RUN_DISTANCE_PX,
  RUN_FRAMES,
  TUMBLE_DEG,
  TUMBLE_START_FRAME,
  carX,
  chaseExpression,
  chaseTumblePose,
  chaseX,
  eyesShutWhileTumbled,
  headShake,
  reachPaw,
  tumbleAngle,
  wheelTurn,
} from './chasingToyCar';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('carX', () => {
  it('glides to the left the whole time and stops at its end place', () => {
    expect(carX(0)).toBe(CAR_START_X);
    for (const f of frames(END_FRAME)) expect(carX(f + 1)).toBeLessThanOrEqual(carX(f));
    expect(carX(END_FRAME)).toBeCloseTo(CAR_END_X);
  });

  it('stays ahead of Mochi while it trots after it', () => {
    for (const f of frames(RUN_FRAMES)) expect(carX(f)).toBeLessThan(CAR_START_X + 1 + chaseX(f));
  });

  it('turns its wheels as it rolls', () => {
    expect(wheelTurn(0)).toBe(0);
    expect(wheelTurn(END_FRAME)).toBeGreaterThan(wheelTurn(RUN_FRAMES));
  });
});

describe('chaseX', () => {
  it('trots to the left after the car and then stays put', () => {
    expect(chaseX(0)).toBeCloseTo(0);
    expect(chaseX(RUN_FRAMES)).toBeLessThanOrEqual(-RUN_DISTANCE_PX);
    expect(chaseX(END_FRAME)).toBe(chaseX(TUMBLE_START_FRAME));
  });

  it('moves smoothly without jumps', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(chaseX(f + 1) - chaseX(f))).toBeLessThan(3);
  });
});

describe('reachPaw', () => {
  it('keeps the paw down while trotting', () => {
    expect(reachPaw(PAT_START_FRAME - 1)).toEqual({ dx: 0, lift: 0 });
  });

  it('reaches forward to the left for the car and lands low', () => {
    const landed = reachPaw(PAW_LANDS_FRAME);
    expect(landed.dx).toBeLessThan(-30);
    expect(landed.lift).toBeLessThan(15);
  });

  it('raises the paw high before swatting down', () => {
    const lifts = frames(PAW_LANDS_FRAME - PAT_START_FRAME).map((f) => reachPaw(PAT_START_FRAME + f).lift);
    expect(Math.max(...lifts)).toBeGreaterThan(25);
  });

  it('is back home once Mochi lies on its side', () => {
    expect(reachPaw(HEAD_SHAKE_START_FRAME).dx).toBeCloseTo(0);
    expect(reachPaw(HEAD_SHAKE_START_FRAME).lift).toBeCloseTo(0);
  });

  it('moves the paw softly between frames', () => {
    for (const f of frames(END_FRAME)) {
      expect(Math.abs(reachPaw(f + 1).dx - reachPaw(f).dx)).toBeLessThan(6);
      expect(Math.abs(reachPaw(f + 1).lift - reachPaw(f).lift)).toBeLessThan(8);
    }
  });
});

describe('tumbleAngle', () => {
  it('stays upright until just after the paw misses the car', () => {
    expect(tumbleAngle(PAW_LANDS_FRAME)).toBeCloseTo(0);
  });

  it('lies on its side between tumbling over and getting up', () => {
    expect(tumbleAngle(HEAD_SHAKE_START_FRAME - 35)).toBeCloseTo(TUMBLE_DEG);
  });

  it('tumbles slowly without sudden jumps', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(tumbleAngle(f + 1) - tumbleAngle(f))).toBeLessThan(4);
  });

  it('is fully upright again when the head shake starts', () => {
    expect(tumbleAngle(HEAD_SHAKE_START_FRAME)).toBeCloseTo(0);
  });
});

describe('headShake', () => {
  it('shakes the head to both sides after getting up', () => {
    const angles = frames(HEAD_SHAKE_FRAMES).map((f) => headShake(HEAD_SHAKE_START_FRAME + f));
    expect(Math.max(...angles)).toBeGreaterThan(5);
    expect(Math.min(...angles)).toBeLessThan(-5);
  });

  it('keeps the head still before and after the shake', () => {
    expect(headShake(TUMBLE_START_FRAME)).toBe(0);
    expect(headShake(END_FRAME)).toBe(0);
  });
});

describe('chaseTumblePose', () => {
  it('trots with stepping legs and eyes on the car at the start', () => {
    const pose = chaseTumblePose(10);
    expect(pose.step).not.toBeNull();
    expect(pose.lookX).toBe(-1);
    expect(pose.lift).toBeGreaterThan(0);
  });

  it('stops stepping once it reaches for the car', () => {
    expect(chaseTumblePose(PAT_START_FRAME).step).toBeNull();
    expect(chaseTumblePose(PAT_START_FRAME).lift).toBe(0);
  });

  it('looks surprised only for a moment when the car slips away', () => {
    expect(chaseTumblePose(PAW_LANDS_FRAME - 1).surprised).toBe(false);
    expect(chaseTumblePose(PAW_LANDS_FRAME).surprised).toBe(true);
    expect(chaseTumblePose(TUMBLE_START_FRAME + 20).surprised).toBe(false);
  });

  it('shuts its eyes only while lying on its side', () => {
    expect(eyesShutWhileTumbled(TUMBLE_START_FRAME)).toBe(false);
    expect(eyesShutWhileTumbled(HEAD_SHAKE_START_FRAME - 35)).toBe(true);
    expect(eyesShutWhileTumbled(HEAD_SHAKE_START_FRAME)).toBe(false);
  });

  it('ends standing normally again', () => {
    const pose = chaseTumblePose(END_FRAME + 10);
    expect(pose.rollDeg).toBeCloseTo(0);
    expect(pose.headTiltDeg).toBe(0);
    expect(pose.paw.dx).toBeCloseTo(0);
    expect(pose.paw.lift).toBeCloseTo(0);
    expect(pose.eyesShut).toBe(false);
  });
});

describe('chaseExpression', () => {
  it('shows surprise while the car slips away', () => {
    expect(chaseExpression('calm', true)).toBe('surprised');
  });

  it('turns a happy face calm so the happy hop does not bounce the tumbling cat', () => {
    expect(chaseExpression('happy', false)).toBe('calm');
  });

  it('keeps any other expression', () => {
    expect(chaseExpression('thinking', false)).toBe('thinking');
  });
});
