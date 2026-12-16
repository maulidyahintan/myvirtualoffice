import { describe, expect, it } from 'vitest';
import {
  BACKSWING_DEG,
  BALL_FLIGHT_FRAMES,
  BALL_REST,
  CONTACT_FRAME,
  CONTACT_LEG_DEG,
  IMPACT_GLOW_FRAMES,
  KICK_DEG,
  LEG_DOWN_FRAME,
  STRIKE_END_FRAME,
  WINDUP_END_FRAME,
  impactGlow,
  kickArms,
  kickGazeY,
  kickHeadTilt,
  kickLegAngle,
  kickedBall,
} from './kickingBall';

/** Largest change of the leg angle allowed between two frames (degrees): a hard kick, but not a jolt. */
const MAX_LEG_STEP_DEG = 16;

describe('kickLegAngle', () => {
  it('starts standing, swings the leg back to wind up, then kicks it forward', () => {
    expect(kickLegAngle(0)).toBe(0);
    expect(kickLegAngle(WINDUP_END_FRAME)).toBeCloseTo(BACKSWING_DEG);
    expect(kickLegAngle(STRIKE_END_FRAME)).toBeCloseTo(KICK_DEG);
  });

  it('reaches the ball exactly when the ball takes off', () => {
    expect(kickLegAngle(CONTACT_FRAME - 1)).toBeGreaterThan(CONTACT_LEG_DEG);
    expect(kickLegAngle(CONTACT_FRAME)).toBeLessThanOrEqual(CONTACT_LEG_DEG);
  });

  it('puts the foot back down after the follow-through and stays standing', () => {
    expect(kickLegAngle(LEG_DOWN_FRAME)).toBeCloseTo(0);
    expect(kickLegAngle(LEG_DOWN_FRAME + 100)).toBeCloseTo(0);
  });

  it('moves smoothly from frame to frame', () => {
    for (let frame = 0; frame < LEG_DOWN_FRAME + 5; frame++) {
      expect(Math.abs(kickLegAngle(frame + 1) - kickLegAngle(frame))).toBeLessThan(MAX_LEG_STEP_DEG);
    }
  });
});

describe('kickedBall', () => {
  it('rests on the floor until the foot hits it', () => {
    const ball = kickedBall(CONTACT_FRAME - 5);
    expect(ball.x).toBe(BALL_REST.x);
    expect(ball.y).toBe(BALL_REST.y);
    expect(ball.opacity).toBe(1);
  });

  it('flies up and away to the side, then has gone', () => {
    const mid = kickedBall(CONTACT_FRAME + BALL_FLIGHT_FRAMES / 2);
    expect(mid.x).toBeGreaterThan(BALL_REST.x);
    expect(mid.y).toBeLessThan(BALL_REST.y);
    expect(kickedBall(CONTACT_FRAME + BALL_FLIGHT_FRAMES).opacity).toBe(0);
  });
});

describe('impactGlow', () => {
  it('glows softly only just after the kick', () => {
    expect(impactGlow(CONTACT_FRAME - 1)).toBe(0);
    expect(impactGlow(CONTACT_FRAME + IMPACT_GLOW_FRAMES / 2)).toBeCloseTo(1);
    expect(impactGlow(CONTACT_FRAME + IMPACT_GLOW_FRAMES + 1)).toBe(0);
  });
});

describe('watching the ball', () => {
  it('looks down at the ball before the kick and up after it once it flies', () => {
    expect(kickGazeY(0)).toBeGreaterThan(0);
    expect(kickGazeY(CONTACT_FRAME + BALL_FLIGHT_FRAMES)).toBeLessThan(0);
    expect(kickHeadTilt(0)).toBe(0);
    expect(kickHeadTilt(CONTACT_FRAME + BALL_FLIGHT_FRAMES)).toBeGreaterThan(0);
  });

  it('raises the front arm to point after the ball', () => {
    expect(kickArms(0, 0).kanan.bahu).toBeLessThan(10);
    expect(kickArms(LEG_DOWN_FRAME, LEG_DOWN_FRAME).kanan.bahu).toBeGreaterThan(110);
  });

  it('holds both arms out for balance during the kick', () => {
    const { kiri, kanan } = kickArms(STRIKE_END_FRAME - 1, 0);
    expect(kiri.bahu).toBeGreaterThan(45);
    expect(kanan.bahu).toBeGreaterThan(25);
  });
});
