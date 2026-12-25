import { describe, expect, it } from 'vitest';
import {
  BALL_END_X,
  BALL_START_X,
  BALL_STOP_FRAME,
  CREEP_PER_NUDGE_PX,
  END_FRAME,
  NUDGE_COUNT,
  NUDGE_FRAMES,
  NUDGES_END_FRAME,
  ROLL_START_FRAME,
  SIT_UP_END_FRAME,
  TUMBLE_DEG,
  TUMBLE_START_FRAME,
  ballPushPose,
  ballTurn,
  ballX,
  creepX,
  eyesShutWhileLying,
  headTilt,
  nudgePaw,
  tumbleAngle,
} from './pushingBallToFriend';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('ballX', () => {
  it('only ever moves to the left and stops at the friend', () => {
    expect(ballX(0)).toBe(BALL_START_X);
    for (const f of frames(END_FRAME)) expect(ballX(f + 1)).toBeLessThanOrEqual(ballX(f));
    expect(ballX(BALL_STOP_FRAME)).toBeCloseTo(BALL_END_X);
    expect(ballX(END_FRAME)).toBeCloseTo(BALL_END_X);
  });

  it('moves only a little with the first nudges, then rolls far after the last one', () => {
    const beforeRoll = ballX(ROLL_START_FRAME);
    expect(BALL_START_X - beforeRoll).toBeLessThan(60);
    expect(beforeRoll - ballX(BALL_STOP_FRAME)).toBeGreaterThan(120);
  });

  it('rolls smoothly without jumps', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(ballX(f + 1) - ballX(f))).toBeLessThan(5);
  });

  it('turns the ball the way it rolls', () => {
    expect(ballTurn(0)).toBeCloseTo(0);
    expect(ballTurn(BALL_STOP_FRAME)).toBeLessThan(ballTurn(ROLL_START_FRAME));
  });
});

describe('creepX', () => {
  it('creeps a little after the ball with every nudge and then stays put', () => {
    expect(creepX(0)).toBeCloseTo(0);
    expect(creepX(NUDGE_FRAMES)).toBeCloseTo(-CREEP_PER_NUDGE_PX);
    expect(creepX(NUDGES_END_FRAME)).toBeCloseTo(-CREEP_PER_NUDGE_PX * NUDGE_COUNT);
    expect(creepX(END_FRAME)).toBe(creepX(NUDGES_END_FRAME));
  });
});

describe('nudgePaw', () => {
  it('reaches forward to the left once in every nudge and is home in between', () => {
    for (let nudge = 0; nudge < NUDGE_COUNT; nudge++) {
      expect(nudgePaw(nudge * NUDGE_FRAMES).dx).toBeCloseTo(0);
      expect(nudgePaw(nudge * NUDGE_FRAMES + NUDGE_FRAMES / 2).dx).toBeLessThan(-15);
    }
    expect(nudgePaw(NUDGES_END_FRAME).dx).toBeCloseTo(0);
    expect(nudgePaw(NUDGES_END_FRAME).lift).toBeCloseTo(0);
  });

  it('moves the paw softly between frames', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(nudgePaw(f + 1).dx - nudgePaw(f).dx)).toBeLessThan(3);
  });
});

describe('ballPushPose', () => {
  it('bows the head down to the ball while nudging and lifts it again after', () => {
    expect(ballPushPose(NUDGE_FRAMES / 2).headBowPx).toBeGreaterThan(20);
    expect(ballPushPose(TUMBLE_START_FRAME).headBowPx).toBe(0);
  });

  it('watches the ball until it tumbles, then looks ahead', () => {
    expect(ballPushPose(BALL_STOP_FRAME).lookX).toBe(-1);
    expect(ballPushPose(END_FRAME).lookX).toBe(0);
  });

  it('ends sitting upright with eyes open', () => {
    const pose = ballPushPose(END_FRAME);
    expect(pose.rollDeg).toBeCloseTo(0);
    expect(pose.headTiltDeg).toBeCloseTo(0);
    expect(pose.eyesShut).toBe(false);
  });
});

describe('tumbleAngle', () => {
  it('stays upright until the ball has stopped at the friend', () => {
    for (const f of frames(TUMBLE_START_FRAME)) expect(tumbleAngle(f)).toBe(0);
  });

  it('rolls over onto its side, away from the ball, and back up', () => {
    const angles = frames(END_FRAME).map(tumbleAngle);
    expect(Math.max(...angles)).toBeCloseTo(TUMBLE_DEG);
    expect(tumbleAngle(SIT_UP_END_FRAME)).toBeCloseTo(0);
  });

  it('rolls slowly, never more than a few degrees per frame', () => {
    for (const f of frames(END_FRAME)) expect(Math.abs(tumbleAngle(f + 1) - tumbleAngle(f))).toBeLessThan(5);
  });
});

describe('eyesShutWhileLying', () => {
  it('shuts the eyes only while lying on its side', () => {
    const shut = frames(END_FRAME).filter(eyesShutWhileLying);
    expect(shut.length).toBeGreaterThan(0);
    for (const f of shut) expect(tumbleAngle(f)).toBeCloseTo(TUMBLE_DEG);
  });
});

describe('headTilt', () => {
  it('tilts the head playfully after sitting up and settles again', () => {
    expect(headTilt(SIT_UP_END_FRAME + 15)).toBeGreaterThan(5);
    expect(headTilt(END_FRAME)).toBeCloseTo(0);
  });
});
