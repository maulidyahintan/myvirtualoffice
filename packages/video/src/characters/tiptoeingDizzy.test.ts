import { describe, expect, it } from 'vitest';
import {
  CREEP_END,
  CREEP_PX,
  HAND_ON_HEAD,
  SEATED,
  SINK_START,
  SIT_DROP_PX,
  STEP_BOB_PX,
  STEP_SWING_DEG,
  TIPTOE_LIFT_PX,
  WOBBLE_DEG,
  creepPx,
  dizzyArms,
  dizzyLook,
  dizzyShare,
  isSinking,
  sinkPx,
  sinkingLegs,
  starAngle,
  stepSwingDeg,
  swayDeg,
  tiptoeLiftPx,
} from './tiptoeingDizzy';
import { frontPalm } from './scratchingHead';

const FRONT_SHOULDER = { x: 164, y: 216 };
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

describe('creeping on tiptoe towards the door', () => {
  it('starts flat on the floor, then stays up on tiptoe with only a small bob', () => {
    expect(tiptoeLiftPx(0)).toBe(0);
    for (const f of range(12, CREEP_END)) {
      expect(tiptoeLiftPx(f)).toBeGreaterThanOrEqual(TIPTOE_LIFT_PX - 0.01);
      expect(tiptoeLiftPx(f)).toBeLessThanOrEqual(TIPTOE_LIFT_PX + STEP_BOB_PX);
    }
  });

  it('creeps steadily towards the door and stops there', () => {
    expect(creepPx(0)).toBe(0);
    for (const f of range(1, CREEP_END)) expect(creepPx(f)).toBeGreaterThanOrEqual(creepPx(f - 1));
    expect(creepPx(CREEP_END)).toBeCloseTo(CREEP_PX);
    expect(creepPx(SEATED + 100)).toBeCloseTo(CREEP_PX);
  });

  it('swings the legs a little with each step, never more than a small angle', () => {
    for (const f of range(0, CREEP_END)) expect(Math.abs(stepSwingDeg(f))).toBeLessThanOrEqual(STEP_SWING_DEG);
    expect(stepSwingDeg(HAND_ON_HEAD)).toBeCloseTo(0);
  });

  it('looks at the door while creeping', () => {
    expect(dizzyLook(40).gazeX).toBe(1);
    expect(dizzyShare(40)).toBe(0);
  });
});

describe('getting dizzy', () => {
  it('comes down off tiptoe once dizzy', () => {
    expect(tiptoeLiftPx(HAND_ON_HEAD)).toBeCloseTo(0);
    expect(tiptoeLiftPx(SEATED)).toBeCloseTo(0);
  });

  it('sways gently, never past a small angle, and is upright again before sinking', () => {
    expect(swayDeg(CREEP_END)).toBeCloseTo(0);
    for (const f of range(CREEP_END, SINK_START)) expect(Math.abs(swayDeg(f))).toBeLessThanOrEqual(WOBBLE_DEG);
    const peak = Math.max(...range(CREEP_END, SINK_START).map((f) => Math.abs(swayDeg(f))));
    expect(peak).toBeGreaterThan(WOBBLE_DEG / 2);
    for (const f of range(SINK_START, SEATED + 30)) expect(swayDeg(f)).toBeCloseTo(0);
  });

  it('sways slowly: the angle changes only a little from frame to frame', () => {
    for (const f of range(CREEP_END + 1, SINK_START)) expect(Math.abs(swayDeg(f) - swayDeg(f - 1))).toBeLessThan(1);
  });

  it('puts the front hand on the side of the head', () => {
    const look = dizzyLook(HAND_ON_HEAD + 20);
    const shoulder = { x: FRONT_SHOULDER.x, y: FRONT_SHOULDER.y - look.shoulderLiftPx };
    const palm = frontPalm(dizzyArms(HAND_ON_HEAD + 20).kanan, shoulder);
    expect(palm.x).toBeGreaterThan(170);
    expect(palm.y).toBeLessThan(150);
  });

  it('half closes the eyes and tilts the head while dizzy', () => {
    const look = dizzyLook(HAND_ON_HEAD + 10);
    expect(look.eyelid).toBeGreaterThan(0.3);
    expect(look.eyelid).toBeLessThan(1);
    expect(look.headTiltDeg).toBeGreaterThan(0);
    expect(dizzyLook(0).eyelid).toBe(0);
  });
});

describe('sinking to the floor', () => {
  it('stays standing until the sway is over, then sinks slowly and stays seated', () => {
    expect(isSinking(SINK_START - 1)).toBe(false);
    expect(isSinking(SINK_START)).toBe(true);
    expect(sinkPx(SINK_START)).toBe(0);
    for (const f of range(SINK_START + 1, SEATED)) {
      expect(sinkPx(f)).toBeGreaterThanOrEqual(sinkPx(f - 1));
      expect(sinkPx(f) - sinkPx(f - 1)).toBeLessThan(2);
    }
    expect(sinkPx(SEATED)).toBe(SIT_DROP_PX);
    expect(sinkPx(SEATED + 200)).toBe(SIT_DROP_PX);
  });

  it('bends the legs: the hips come down and the knees rise and spread', () => {
    const standing = sinkingLegs(SINK_START);
    const seated = sinkingLegs(SEATED);
    for (const i of [0, 1]) {
      expect(seated[i].hip.y).toBeGreaterThan(standing[i].hip.y);
      expect(seated[i].knee.y).toBeLessThan(seated[i].hip.y);
      expect(seated[i].ankle).toEqual(standing[i].ankle);
    }
    expect(seated[0].knee.x).toBeLessThan(standing[0].knee.x);
    expect(seated[1].knee.x).toBeGreaterThan(standing[1].knee.x);
  });

  it('keeps the hand on the head while seated', () => {
    expect(dizzyShare(SEATED + 60)).toBe(1);
  });

  it('without a known start shows him already seated on the floor', () => {
    expect(sinkPx(Number.NaN)).toBe(SIT_DROP_PX);
  });
});

describe('starAngle', () => {
  it('spreads the stars evenly and turns them slowly', () => {
    expect(starAngle(0, 1) - starAngle(0, 0)).toBeCloseTo((2 * Math.PI) / 3);
    expect(starAngle(1, 0) - starAngle(0, 0)).toBeLessThan(0.1);
  });
});
