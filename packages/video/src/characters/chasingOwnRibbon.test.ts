import { describe, expect, it } from 'vitest';
import {
  CHASE_FRAMES,
  SEATED_FRAME,
  SIT_START_FRAME,
  ribbonChasePose,
  ribbonSide,
  sitProgress,
  starOpacity,
  starOrbitAngle,
  turnAngle,
} from './chasingOwnRibbon';

const FULL_TURN_RAD = Math.PI * 2;
const LAST_FRAME = SEATED_FRAME + 120;

describe('chasing its own ribbon', () => {
  it('starts facing the viewer with the ribbon end hanging down', () => {
    const pose = ribbonChasePose(0);
    expect(pose.shiftX).toBe(0);
    expect(pose.scaleX).toBe(1);
    expect(pose.ribbonSide).toBe(0);
    expect(pose.eyesShut).toBe(false);
  });

  it('turns round several whole times, always forwards, then stops', () => {
    for (let frame = 1; frame <= CHASE_FRAMES; frame++) expect(turnAngle(frame)).toBeGreaterThanOrEqual(turnAngle(frame - 1));
    expect(turnAngle(CHASE_FRAMES) / FULL_TURN_RAD).toBeCloseTo(3);
    expect(turnAngle(LAST_FRAME)).toBe(turnAngle(CHASE_FRAMES));
  });

  it('turns slowly, never more than a tenth of a turn per frame', () => {
    for (let frame = 1; frame <= CHASE_FRAMES; frame++) {
      expect(turnAngle(frame) - turnAngle(frame - 1)).toBeLessThan(FULL_TURN_RAD / 10);
    }
  });

  it('swings the ribbon end to both sides while chasing and lets it hang once stopped', () => {
    const sides = Array.from({ length: CHASE_FRAMES }, (_, frame) => ribbonSide(frame));
    expect(Math.max(...sides)).toBeGreaterThan(0.9);
    expect(Math.min(...sides)).toBeLessThan(-0.9);
    expect(ribbonSide(LAST_FRAME)).toBeCloseTo(0);
  });

  it('looks at and reaches for the ribbon end with the left paw when it is on the left', () => {
    const leftFrame = Array.from({ length: CHASE_FRAMES }, (_, frame) => frame).find((frame) => ribbonSide(frame) < -0.9) ?? 0;
    const pose = ribbonChasePose(leftFrame);
    expect(pose.lookX).toBeLessThan(0);
    expect(pose.paw.dx).toBeLessThan(0);
    expect(pose.paw.lift).toBeGreaterThan(0);
  });

  it('shuts its eyes dizzily only between the chase and sitting down', () => {
    expect(ribbonChasePose(CHASE_FRAMES - 1).eyesShut).toBe(false);
    expect(ribbonChasePose(CHASE_FRAMES + 10).eyesShut).toBe(true);
    expect(ribbonChasePose(SEATED_FRAME).eyesShut).toBe(false);
  });

  it('sways its head while dizzy and holds it still once seated', () => {
    const dizzyTilts = Array.from({ length: SIT_START_FRAME - CHASE_FRAMES }, (_, i) => ribbonChasePose(CHASE_FRAMES + i).headTiltDeg);
    expect(Math.max(...dizzyTilts)).toBeGreaterThan(5);
    expect(Math.min(...dizzyTilts)).toBeLessThan(-5);
    expect(ribbonChasePose(SEATED_FRAME).headTiltDeg).toBeCloseTo(0);
  });

  it('sits down softly after the dizzy spell and stays seated', () => {
    expect(sitProgress(SIT_START_FRAME)).toBe(0);
    expect(sitProgress(SEATED_FRAME)).toBe(1);
    const seated = ribbonChasePose(LAST_FRAME);
    expect(seated.scaleY).toBeLessThan(1);
    expect(seated.headBowPx).toBeGreaterThan(0);
  });

  it('shows the dizzy stars only around the dizzy spell, fading in and out', () => {
    expect(starOpacity(CHASE_FRAMES - 1)).toBe(0);
    expect(starOpacity(CHASE_FRAMES + 30)).toBe(1);
    expect(starOpacity(SEATED_FRAME)).toBe(0);
    for (let frame = 1; frame <= SEATED_FRAME; frame++) expect(Math.abs(starOpacity(frame) - starOpacity(frame - 1))).toBeLessThan(0.1);
  });

  it('circles the stars slowly', () => {
    expect(starOrbitAngle(1) - starOrbitAngle(0)).toBeLessThan(FULL_TURN_RAD / 30);
  });

  it('moves softly without jumps between frames', () => {
    for (let frame = 1; frame <= LAST_FRAME; frame++) {
      const before = ribbonChasePose(frame - 1);
      const now = ribbonChasePose(frame);
      expect(Math.abs(now.shiftX - before.shiftX)).toBeLessThan(3);
      expect(Math.abs(now.headTiltDeg - before.headTiltDeg)).toBeLessThan(3);
      expect(Math.abs(now.leanDeg - before.leanDeg)).toBeLessThan(2);
      expect(Math.abs(now.paw.lift - before.paw.lift)).toBeLessThan(6);
    }
  });
});
