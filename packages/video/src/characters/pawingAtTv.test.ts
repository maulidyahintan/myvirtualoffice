import { describe, expect, it } from 'vitest';
import {
  HOP_FRAMES,
  HOP_START_X_PX,
  PAT_COUNT,
  PAT_FRAMES,
  PAT_START_FRAME,
  PAW_RAISE_PX,
  PUZZLED_START_FRAME,
  PUZZLED_TILT_DEG,
  SIT_START_FRAME,
  STAND_LIFT_PX,
  pawOffset,
  pawingAtTvPose,
  puzzledTilt,
  questionOpacity,
  screenBallOffset,
  standAmount,
} from './pawingAtTv';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);
const END_FRAME = PUZZLED_START_FRAME + 60;

describe('pawingAtTvPose', () => {
  it('starts to the right of the TV, on the floor, with the paw down', () => {
    const pose = pawingAtTvPose(0);
    expect(pose.x).toBe(HOP_START_X_PX);
    expect(pose.lift).toBe(0);
    expect(pose.paw).toEqual({ dx: 0, lift: 0 });
  });

  it('hops up on the way and lands in front of the TV', () => {
    expect(pawingAtTvPose(HOP_FRAMES / 2).lift).toBeGreaterThan(20);
    expect(pawingAtTvPose(HOP_FRAMES).x).toBe(0);
    expect(pawingAtTvPose(HOP_FRAMES).lift).toBeCloseTo(0);
  });

  it('stands up on its hind legs leaning towards the TV while patting', () => {
    const pose = pawingAtTvPose(PAT_START_FRAME);
    expect(pose.lift).toBeCloseTo(STAND_LIFT_PX);
    expect(pose.leanDeg).toBeLessThan(0);
    expect(pose.scaleY).toBeGreaterThan(1);
  });

  it('ends sitting on the floor again with the head tilted', () => {
    const pose = pawingAtTvPose(END_FRAME);
    expect(pose.lift).toBeCloseTo(0);
    expect(pose.leanDeg).toBeCloseTo(0);
    expect(pose.paw.lift).toBeCloseTo(0);
    expect(pose.headTiltDeg).toBeCloseTo(PUZZLED_TILT_DEG);
  });

  it('moves softly without sudden jumps', () => {
    for (const f of frames(END_FRAME)) {
      const now = pawingAtTvPose(f);
      const next = pawingAtTvPose(f + 1);
      expect(Math.abs(next.lift - now.lift)).toBeLessThan(8);
      expect(Math.abs(next.paw.lift - now.paw.lift)).toBeLessThan(8);
      expect(Math.abs(next.headTiltDeg - now.headTiltDeg)).toBeLessThan(2);
    }
  });
});

describe('standAmount', () => {
  it('is upright for the whole patting and back down once sitting puzzled', () => {
    expect(standAmount(HOP_FRAMES)).toBe(0);
    for (const f of frames(SIT_START_FRAME - PAT_START_FRAME)) expect(standAmount(PAT_START_FRAME + f)).toBe(1);
    expect(standAmount(PUZZLED_START_FRAME)).toBe(0);
  });
});

describe('pawOffset', () => {
  it('raises the front paw forward onto the screen while standing', () => {
    const paw = pawOffset(PAT_START_FRAME);
    expect(paw.lift).toBeCloseTo(PAW_RAISE_PX);
    expect(paw.dx).toBeLessThan(-50);
  });

  it('pulls back and taps down again once per pat', () => {
    const lifts = frames(PAT_COUNT * PAT_FRAMES).map((f) => pawOffset(PAT_START_FRAME + f).lift);
    const taps = lifts.filter((lift, i) => i > 0 && lift <= PAW_RAISE_PX + 0.001 && lifts[i - 1] > lift);
    expect(taps).toHaveLength(PAT_COUNT - 1);
    expect(Math.max(...lifts)).toBeGreaterThan(PAW_RAISE_PX + 10);
  });
});

describe('puzzledTilt and questionOpacity', () => {
  it('keeps the head straight and the "?" hidden until Mochi sits back down', () => {
    expect(puzzledTilt(SIT_START_FRAME)).toBe(0);
    expect(questionOpacity(SIT_START_FRAME)).toBe(0);
  });

  it('tilts the head and shows the "?" once Mochi is puzzled', () => {
    expect(puzzledTilt(END_FRAME)).toBeCloseTo(PUZZLED_TILT_DEG);
    expect(questionOpacity(END_FRAME)).toBe(1);
  });
});

describe('screenBallOffset', () => {
  it('sways the ball on the screen gently to both sides and never below its resting line', () => {
    const offsets = frames(120).map(screenBallOffset);
    expect(Math.max(...offsets.map((o) => o.dx))).toBeGreaterThan(10);
    expect(Math.min(...offsets.map((o) => o.dx))).toBeLessThan(-10);
    for (const o of offsets) expect(o.dy).toBeLessThanOrEqual(0);
  });
});
