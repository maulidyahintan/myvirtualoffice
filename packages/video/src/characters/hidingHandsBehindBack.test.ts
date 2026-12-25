import { describe, expect, it } from 'vitest';
import { HIDDEN_ARM, HIDE_FRAMES, SHRUG_FRAMES, hiddenHandsArms, hideProgress, sheepishLook } from './hidingHandsBehindBack';

const DEG = 180 / Math.PI;
/** Rig geometry of the child's back arm (see Mamas.tsx): shoulder and arm lengths. */
const SHOULDER = { x: 76, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
/** The shirt's left edge runs from about x 66 at the shoulder to x 62 at the hem (rig px). */
const SHIRT_LEFT_EDGE_X = 66;
const SHIRT_HEM_Y = 322;

/** Wrist of the unmirrored back arm for a pose (forward kinematics). */
function wrist(pose: { bahu: number; siku: number }) {
  const elbow = { x: SHOULDER.x - UPPER_ARM_PX * Math.sin(pose.bahu / DEG), y: SHOULDER.y + UPPER_ARM_PX * Math.cos(pose.bahu / DEG) };
  const forearm = (pose.bahu + pose.siku) / DEG;
  return { elbow, wrist: { x: elbow.x - FOREARM_PX * Math.sin(forearm), y: elbow.y + FOREARM_PX * Math.cos(forearm) } };
}

describe('hiddenHandsArms', () => {
  it('starts with the arms hanging at the sides', () => {
    const { kiri } = hiddenHandsArms(0, 0);
    expect(kiri.siku).toBeGreaterThan(0);
  });

  it('tucks both hands behind the back quickly, within a third of a second', () => {
    const { kiri, kanan } = hiddenHandsArms(HIDE_FRAMES, 0);
    expect(kiri).toEqual(HIDDEN_ARM);
    expect(kanan).toEqual(HIDDEN_ARM);
    expect(HIDE_FRAMES).toBeLessThanOrEqual(10);
  });

  it('puts the hand well inside the shirt outline, so it is hidden behind the body', () => {
    const { wrist: hand } = wrist(HIDDEN_ARM);
    expect(hand.x).toBeGreaterThan(SHIRT_LEFT_EDGE_X + 20);
    expect(hand.y).toBeLessThan(SHIRT_HEM_Y - 20);
  });

  it('lets the elbow peek just past the side of the shirt', () => {
    const { elbow } = wrist(HIDDEN_ARM);
    expect(elbow.x).toBeLessThan(SHIRT_LEFT_EDGE_X + 4);
    expect(elbow.x).toBeGreaterThan(SHIRT_LEFT_EDGE_X - 12);
  });

  it('moves smoothly, without a jump between frames', () => {
    for (let frame = 1; frame < 60; frame++) {
      const step = Math.abs(hiddenHandsArms(frame, frame).kiri.siku - hiddenHandsArms(frame - 1, frame - 1).kiri.siku);
      expect(step).toBeLessThan(15);
    }
  });

  it('then stands stiffly, the arms barely moving', () => {
    const angles = Array.from({ length: 120 }, (_, i) => hiddenHandsArms(HIDE_FRAMES + i, HIDE_FRAMES + i).kiri.bahu);
    expect(Math.max(...angles) - Math.min(...angles)).toBeLessThan(2);
  });
});

describe('hideProgress', () => {
  it('eases from 0 to 1 and stays there', () => {
    expect(hideProgress(-5)).toBe(0);
    expect(hideProgress(HIDE_FRAMES / 2)).toBeCloseTo(0.5);
    expect(hideProgress(HIDE_FRAMES * 10)).toBe(1);
  });
});

describe('sheepishLook', () => {
  it('starts upright with no smile', () => {
    const look = sheepishLook(0);
    expect(look.shoulderLiftPx).toBe(0);
    expect(look.headDuckPx).toBe(0);
    expect(look.smiling).toBe(false);
  });

  it('ends with raised shoulders, the head bowed a little and a stiff smile', () => {
    const look = sheepishLook(SHRUG_FRAMES);
    expect(look.shoulderLiftPx).toBeGreaterThan(3);
    expect(look.headDuckPx).toBeGreaterThan(3);
    expect(look.headDuckPx).toBeLessThan(10);
    expect(look.gazeY).toBeGreaterThan(0);
    expect(look.smiling).toBe(true);
  });
});
