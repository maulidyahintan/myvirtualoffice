import { describe, expect, it } from 'vitest';
import {
  ROPE_GRIP_ARM,
  ROPE_X,
  SHIN_PX,
  SHIN_STRETCH_DEG,
  SHIN_TUCK_DEG,
  SWING_PERIOD_FRAMES,
  SWING_RAMP_FRAMES,
  shinAngle,
  soleShare,
  swingAmplitude,
  swingPosition,
  swingTransform,
  swingingArms,
  visibleShin,
} from './swinging';

const DEG = Math.PI / 180;
/** Left shoulder and arm lengths of the child rig (rig px). */
const SHOULDER = { x: 76, y: 216 };
/** Whole swings after the build-up, so the arc is full and its phase starts again at the bottom. */
const SWUNG_UP = SWING_PERIOD_FRAMES * Math.ceil(SWING_RAMP_FRAMES / SWING_PERIOD_FRAMES);
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;

function leftHandX(bahu: number, siku: number): number {
  const elbowX = SHOULDER.x - UPPER_ARM_PX * Math.sin(bahu * DEG);
  return elbowX - FOREARM_PX * Math.sin((bahu + siku) * DEG);
}

describe('swingAmplitude', () => {
  it('starts at rest and builds up softly to the full arc', () => {
    expect(swingAmplitude(0)).toBe(0);
    expect(swingAmplitude(SWING_RAMP_FRAMES / 2)).toBeCloseTo(0.5);
    expect(swingAmplitude(SWING_RAMP_FRAMES)).toBe(1);
    expect(swingAmplitude(1000)).toBe(1);
  });
});

describe('swingPosition', () => {
  it('hangs still at the start and then goes forward first', () => {
    expect(swingPosition(0)).toBe(0);
    expect(swingPosition(5)).toBeGreaterThan(0);
  });

  it('swings forward and back once per period, never past the full arc', () => {
    const start = SWUNG_UP;
    expect(swingPosition(start + SWING_PERIOD_FRAMES / 4)).toBeGreaterThan(0.99);
    expect(swingPosition(start + (SWING_PERIOD_FRAMES * 3) / 4)).toBeLessThan(-0.99);
    for (let f = 0; f < 400; f++) expect(Math.abs(swingPosition(f))).toBeLessThanOrEqual(1);
  });

  it('moves gently, without jerks from one frame to the next', () => {
    for (let f = 0; f < 400; f++) expect(Math.abs(swingPosition(f + 1) - swingPosition(f))).toBeLessThan(0.08);
  });
});

describe('shinAngle', () => {
  it('stretches the legs out on the way forward and tucks them on the way back', () => {
    const start = SWUNG_UP;
    const goingForward = start + SWING_PERIOD_FRAMES / 8;
    const goingBack = start + (SWING_PERIOD_FRAMES * 5) / 8;
    expect(shinAngle(goingForward)).toBeCloseTo(SHIN_STRETCH_DEG);
    expect(shinAngle(goingBack)).toBeCloseTo(-SHIN_TUCK_DEG);
  });

  it('keeps the legs hanging while the swing is at rest', () => {
    expect(shinAngle(0)).toBe(0);
  });
});

describe('visibleShin and soleShare', () => {
  it('shortens the shin and shows the sole when the leg points at the viewer', () => {
    expect(visibleShin(0)).toBe(SHIN_PX);
    expect(visibleShin(SHIN_STRETCH_DEG)).toBeLessThan(SHIN_PX / 2);
    expect(soleShare(SHIN_STRETCH_DEG)).toBe(1);
    expect(soleShare(-SHIN_TUCK_DEG)).toBe(0);
  });
});

describe('swingTransform', () => {
  it('leaves the child in place at rest', () => {
    expect(swingTransform(0)).toBe('translate(0 0) translate(120 326) scale(1) translate(-120 -326)');
  });

  it('makes the swing bigger at the front of the arc and smaller at the back', () => {
    const start = SWUNG_UP;
    const scaleOf = (t: string) => Number(/scale\(([\d.]+)\)/.exec(t)?.[1]);
    expect(scaleOf(swingTransform(start + SWING_PERIOD_FRAMES / 4))).toBeGreaterThan(1);
    expect(scaleOf(swingTransform(start + (SWING_PERIOD_FRAMES * 3) / 4))).toBeLessThan(1);
  });
});

describe('swingingArms', () => {
  it('puts both hands on the ropes beside the shoulders', () => {
    const { kiri, kanan } = swingingArms();
    expect(kanan).toEqual(kiri);
    expect(kiri).toEqual(ROPE_GRIP_ARM);
    expect(Math.abs(leftHandX(kiri.bahu, kiri.siku) - ROPE_X.left)).toBeLessThan(3);
  });
});
