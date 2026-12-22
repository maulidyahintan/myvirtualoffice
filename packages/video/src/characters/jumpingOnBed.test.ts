import { describe, expect, it } from 'vitest';
import {
  BED_STAND_LIFT_PX,
  COUNT_BEAT_FRAMES,
  COUNT_START_FRAME,
  COUNT_TO,
  HOP_ARM,
  JUMP_FRAMES,
  JUMP_HEIGHT_PX,
  JUMP_START_FRAME,
  LANDING_FRAME,
  LANDING_SINK_PX,
  SETTLE_FRAMES,
  SPREAD_ARM,
  SPREAD_END_FRAME,
  WINDUP_SQUASH,
  bedJumpArms,
  bedJumpLook,
  countedNumber,
  feetLift,
  hopHeight,
  kneeSquash,
  landingSink,
  mattressSink,
} from './jumpingOnBed';

const beatMiddle = (index: number) => COUNT_START_FRAME + index * COUNT_BEAT_FRAMES + COUNT_BEAT_FRAMES / 2;
const frames = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

describe('jumping on the bed', () => {
  it('starts standing still on the mattress with the arms hanging', () => {
    expect(feetLift(0)).toBe(BED_STAND_LIFT_PX);
    expect(bedJumpArms(0, 0).kanan.bahu).toBeLessThan(20);
  });

  it('spreads both arms wide and up towards the window, then looks up at it', () => {
    const { kiri, kanan } = bedJumpArms(SPREAD_END_FRAME, 0);
    expect(kiri.bahu).toBeCloseTo(SPREAD_ARM.bahu);
    expect(kanan.bahu).toBeCloseTo(SPREAD_ARM.bahu);
    expect(bedJumpLook(SPREAD_END_FRAME).gazeY).toBeLessThan(0);
  });

  it('bends the knees once for every number counted, showing 1, 2 and 3 in turn', () => {
    const counted = Array.from({ length: COUNT_TO }, (_, i) => countedNumber(beatMiddle(i))?.value);
    expect(counted).toEqual([1, 2, 3]);
    for (let i = 0; i < COUNT_TO; i++) expect(kneeSquash(beatMiddle(i))).toBeGreaterThan(0);
  });

  it('shows no number before the counting starts or once he hops', () => {
    expect(countedNumber(0)).toBeNull();
    expect(countedNumber(JUMP_START_FRAME)).toBeNull();
  });

  it('fades each number in and out instead of flashing', () => {
    expect(countedNumber(COUNT_START_FRAME)?.opacity).toBe(0);
    expect(countedNumber(beatMiddle(0))?.opacity).toBe(1);
  });

  it('winds up into the deepest crouch right before the hop, then springs open', () => {
    expect(kneeSquash(JUMP_START_FRAME - 1)).toBeCloseTo(WINDUP_SQUASH, 2);
    expect(kneeSquash(JUMP_START_FRAME + JUMP_FRAMES / 2)).toBe(0);
  });

  it('hops up only a little, highest in the middle of the hop, with the arms lifted high', () => {
    const top = JUMP_START_FRAME + JUMP_FRAMES / 2;
    expect(hopHeight(top)).toBeCloseTo(JUMP_HEIGHT_PX);
    expect(hopHeight(JUMP_START_FRAME - 1)).toBe(0);
    expect(hopHeight(LANDING_FRAME)).toBe(0);
    expect(bedJumpArms(top, 0).kanan.bahu).toBeGreaterThan(SPREAD_ARM.bahu);
    expect(bedJumpArms(top, 0).kanan.bahu).toBeLessThanOrEqual(HOP_ARM.bahu + 3);
  });

  it('lands softly: the mattress sinks a little, bounces gently and then lies still', () => {
    const sinks = frames(LANDING_FRAME, LANDING_FRAME + SETTLE_FRAMES).map(landingSink);
    expect(Math.max(...sinks)).toBeLessThanOrEqual(LANDING_SINK_PX);
    expect(Math.max(...sinks)).toBeGreaterThan(LANDING_SINK_PX / 2);
    expect(Math.min(...sinks)).toBeLessThan(0);
    expect(landingSink(LANDING_FRAME + SETTLE_FRAMES)).toBe(0);
    expect(feetLift(LANDING_FRAME + SETTLE_FRAMES + 30)).toBe(BED_STAND_LIFT_PX);
  });

  it('moves smoothly from frame to frame, without any jerk', () => {
    const lifts = frames(0, LANDING_FRAME + SETTLE_FRAMES).map(feetLift);
    const steps = lifts.slice(1).map((lift, i) => Math.abs(lift - lifts[i]));
    expect(Math.max(...steps)).toBeLessThan(JUMP_HEIGHT_PX / 5);
  });

  it('keeps the feet on the mattress, pressing it down while crouching', () => {
    expect(mattressSink(JUMP_START_FRAME - 1)).toBeGreaterThan(0);
    expect(mattressSink(0)).toBe(0);
  });
});
