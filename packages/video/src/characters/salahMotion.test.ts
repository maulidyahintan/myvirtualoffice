import { describe, expect, it } from 'vitest';
import { CALM_PACE, GLANCE_FRAMES, GLANCE_PERIOD_FRAMES, HASTY_PACE, RAKAAT, SALAH_SKELETONS, glanceAmount, salahPosture, salahSkeleton } from './salahMotion';

/** Floor of the rig: the feet, knees and forehead rest about here (px). */
const FLOOR_Y = 390;
/** The child's head radius (px). */
const HEAD_RADIUS = 64;
const settled = (index: number, pace = CALM_PACE) => (index + 1) * pace.postureFrames - 1;

describe('salahPosture', () => {
  it('goes through one rakaat in order: stand, bow, stand up, prostrate, sit, prostrate', () => {
    expect(RAKAAT.map((_, i) => salahPosture(settled(i), CALM_PACE).posture)).toEqual(['qiyam', 'rukuk', 'itidal', 'sujud', 'duduk', 'sujud']);
  });

  it('starts standing still and begins again after the second prostration', () => {
    expect(salahPosture(0, CALM_PACE)).toEqual({ posture: 'qiyam', previous: 'qiyam', blend: 1 });
    expect(salahPosture(settled(RAKAAT.length), CALM_PACE).posture).toBe('qiyam');
  });

  it('holds every posture a while in a calm prayer, but rushes in a hasty one', () => {
    expect(CALM_PACE.postureFrames).toBeGreaterThanOrEqual(40);
    expect(HASTY_PACE.postureFrames * 3).toBeLessThanOrEqual(CALM_PACE.postureFrames);
  });

  it('moves smoothly into the next posture instead of snapping', () => {
    const start = CALM_PACE.postureFrames;
    expect(salahPosture(start, CALM_PACE).blend).toBe(0);
    expect(salahPosture(start + CALM_PACE.blendFrames / 2, CALM_PACE).blend).toBeCloseTo(0.5);
    expect(salahPosture(start + CALM_PACE.blendFrames, CALM_PACE).blend).toBe(1);
  });
});

describe('salah skeletons', () => {
  it('bows with a level back and the hands on the knees', () => {
    const { hip, shoulder, hand, knee } = SALAH_SKELETONS.rukuk;
    expect(Math.abs(shoulder.y - hip.y)).toBeLessThan(12);
    expect(Math.hypot(hand.x - knee.x, hand.y - knee.y)).toBeLessThan(10);
  });

  it('prostrates with the forehead, the palms and the knees on the floor and the hips raised', () => {
    const { head, hand, knee, hip } = SALAH_SKELETONS.sujud;
    expect(head.y + HEAD_RADIUS).toBeGreaterThanOrEqual(FLOOR_Y - 2);
    expect(hand.y).toBeGreaterThan(FLOOR_Y - 8);
    expect(knee.y).toBeGreaterThan(FLOOR_Y - 14);
    expect(hip.y).toBeLessThan(knee.y - 50);
  });

  it('stands upright with the head over the hips', () => {
    for (const posture of ['qiyam', 'itidal'] as const) {
      const { head, hip } = SALAH_SKELETONS[posture];
      expect(Math.abs(head.x - hip.x)).toBeLessThan(15);
    }
  });

  it('faces the qibla: bowing and prostrating lean to the right', () => {
    expect(SALAH_SKELETONS.rukuk.head.x).toBeGreaterThan(SALAH_SKELETONS.rukuk.hip.x);
    expect(SALAH_SKELETONS.sujud.head.x).toBeGreaterThan(SALAH_SKELETONS.sujud.hip.x);
  });
});

describe('salahSkeleton', () => {
  it('is exactly the posture once the body has settled', () => {
    expect(salahSkeleton(settled(1), false)).toEqual(SALAH_SKELETONS.rukuk);
  });

  it('never turns the head back in a calm prayer', () => {
    for (let frame = 0; frame < GLANCE_PERIOD_FRAMES; frame += 6) expect(salahSkeleton(frame, false).headTurnDeg).toBeGreaterThanOrEqual(0);
  });

  it('turns the head back to the playground now and then in a hasty prayer', () => {
    // still standing in the first posture, in the middle of the first glance
    const standingGlance = HASTY_PACE.postureFrames - 2;
    expect(glanceAmount(standingGlance)).toBeGreaterThan(0.5);
    expect(salahSkeleton(standingGlance, true).headTurnDeg).toBeLessThan(SALAH_SKELETONS.qiyam.headTurnDeg);
  });
});

describe('glanceAmount', () => {
  it('peaks halfway through a glance and is zero between glances', () => {
    expect(glanceAmount(GLANCE_FRAMES / 2)).toBeCloseTo(1);
    expect(glanceAmount(GLANCE_FRAMES + 5)).toBe(0);
  });
});
