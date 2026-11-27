import { describe, expect, it } from 'vitest';
import {
  DROWSY_EYELID,
  DROWSY_SHOULDER_DROP_PX,
  KNEE_REST_ARM,
  STRETCH_ARM,
  YAWN_END_FRAME,
  YAWN_HEAD_LIFT_PX,
  YAWN_MOUTH_OPEN,
  YAWN_SHOULDER_LIFT_PX,
  YAWN_START_FRAMES,
  drowsiness,
  yawnAmount,
  yawnArms,
  yawnHead,
  yawnMouth,
  yawnShoulderLiftPx,
} from './yawningWide';

/** A frame in the middle of the held yawn. */
const MID_YAWN = 75;
const CLOSED = { buka: 0, bulat: 0 };

describe('yawnAmount', () => {
  it('starts at rest, peaks in the middle and is over once the arms are down', () => {
    expect(yawnAmount(0)).toBe(0);
    expect(yawnAmount(MID_YAWN)).toBe(1);
    expect(yawnAmount(YAWN_END_FRAME)).toBe(0);
    expect(yawnAmount(YAWN_END_FRAME + 300)).toBe(0);
  });

  it('changes softly from frame to frame, never jerking', () => {
    for (let frame = 0; frame < YAWN_END_FRAME + 30; frame++) {
      expect(Math.abs(yawnAmount(frame + 1) - yawnAmount(frame))).toBeLessThan(0.05);
    }
  });
});

describe('drowsiness', () => {
  it('only sets in when the arms come down and then stays', () => {
    expect(drowsiness(MID_YAWN)).toBe(0);
    expect(drowsiness(YAWN_END_FRAME)).toBe(1);
    expect(drowsiness(YAWN_END_FRAME + 500)).toBe(1);
  });
});

describe('yawnArms', () => {
  it('rests both hands on the knees before the yawn', () => {
    expect(yawnArms(0, 0)).toEqual({ kiri: KNEE_REST_ARM, kanan: KNEE_REST_ARM });
  });

  it('stretches both arms high up in a V in the middle of the yawn', () => {
    const { kiri, kanan } = yawnArms(MID_YAWN, MID_YAWN);
    expect(kiri).toEqual(kanan);
    expect(Math.abs(kiri.bahu - STRETCH_ARM.bahu)).toBeLessThanOrEqual(2);
    expect(kiri.bahu + kiri.siku).toBeGreaterThan(135);
  });

  it('brings the arms back down onto the knees afterwards', () => {
    expect(yawnArms(YAWN_END_FRAME + 10, 0).kanan).toEqual(KNEE_REST_ARM);
  });
});

describe('yawnShoulderLiftPx', () => {
  it('lifts the shoulders during the yawn and lets them sink lower afterwards', () => {
    expect(yawnShoulderLiftPx(0)).toBe(0);
    expect(yawnShoulderLiftPx(MID_YAWN)).toBe(YAWN_SHOULDER_LIFT_PX);
    expect(yawnShoulderLiftPx(YAWN_END_FRAME)).toBe(-DROWSY_SHOULDER_DROP_PX);
  });
});

describe('yawnHead', () => {
  it('tips the head back and up with the eyes shut while yawning', () => {
    const head = yawnHead(MID_YAWN, MID_YAWN);
    expect(head.dropPx).toBe(-YAWN_HEAD_LIFT_PX);
    expect(head.gazeY).toBeLessThan(0);
    expect(head.tiltDeg).toBeLessThan(0);
    expect(head.eyelid).toBeGreaterThan(0.9);
  });

  it('keeps the eyes half closed and the head hanging a little once drowsy', () => {
    const head = yawnHead(YAWN_END_FRAME + 40, YAWN_END_FRAME + 40);
    expect(head.eyelid).toBe(DROWSY_EYELID);
    expect(head.dropPx).toBeGreaterThan(0);
    expect(Math.abs(head.tiltDeg)).toBeLessThanOrEqual(2.5);
  });

  it('looks normal before the yawn begins', () => {
    for (const value of Object.values(yawnHead(YAWN_START_FRAMES, 0))) expect(value).toBeCloseTo(0);
  });
});

describe('yawnMouth', () => {
  it('opens the mouth wide and uncovered in the middle of the yawn', () => {
    expect(yawnMouth(CLOSED, MID_YAWN)).toEqual({ buka: YAWN_MOUTH_OPEN, bulat: 0 });
  });

  it('leaves the speaking mouth alone before and after the yawn', () => {
    const talking = { buka: 0.4, bulat: 0.5 };
    expect(yawnMouth(talking, 0)).toBe(talking);
    expect(yawnMouth(talking, YAWN_END_FRAME + 10)).toBe(talking);
  });
});
