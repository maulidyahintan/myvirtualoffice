import { describe, expect, it } from 'vitest';
import {
  GRIP_ARM,
  HANDSHAKE_DELAY_FRAMES,
  HANDSHAKE_LEAN_DEG,
  SHAKE_ELBOW_DEG,
  SHAKE_END_FRAME,
  SHAKE_PERIOD_FRAMES,
  SHAKE_START_FRAME,
  handReachRig,
  handshakeArm,
  handshakeArms,
  handshakeLean,
  handshakePair,
  reachShare,
  shakeBob,
} from './shakingHands';

describe('reachShare', () => {
  it('waits a moment, then brings the hand forward smoothly and holds it there', () => {
    expect(reachShare(0)).toBe(0);
    expect(reachShare(HANDSHAKE_DELAY_FRAMES)).toBe(0);
    expect(reachShare(SHAKE_START_FRAME)).toBe(1);
    expect(reachShare(SHAKE_END_FRAME + 100)).toBe(1);
    for (let f = 1; f <= SHAKE_START_FRAME; f++) expect(reachShare(f)).toBeGreaterThanOrEqual(reachShare(f - 1));
  });
});

describe('shakeBob', () => {
  it('pumps the hands up and down exactly twice, then rests', () => {
    expect(shakeBob(SHAKE_START_FRAME - 1)).toBe(0);
    expect(shakeBob(SHAKE_START_FRAME + SHAKE_PERIOD_FRAMES / 4)).toBeCloseTo(1);
    expect(shakeBob(SHAKE_START_FRAME + (SHAKE_PERIOD_FRAMES * 3) / 4)).toBeCloseTo(-1);
    expect(shakeBob(SHAKE_START_FRAME + (SHAKE_PERIOD_FRAMES * 5) / 4)).toBeCloseTo(1);
    expect(shakeBob(SHAKE_END_FRAME)).toBe(0);
    expect(shakeBob(SHAKE_END_FRAME + 60)).toBe(0);
  });

  it('moves gently, without sudden jumps between frames', () => {
    for (let f = 1; f < SHAKE_END_FRAME + 10; f++) expect(Math.abs(shakeBob(f) - shakeBob(f - 1))).toBeLessThan(0.35);
  });
});

describe('handshakeArm', () => {
  it('ends held out in the grip and swings the forearm only a little while shaking', () => {
    expect(handshakeArm(SHAKE_END_FRAME + 30)).toEqual(GRIP_ARM);
    for (let f = SHAKE_START_FRAME; f < SHAKE_END_FRAME; f++) {
      expect(handshakeArm(f).bahu).toBe(GRIP_ARM.bahu);
      expect(Math.abs(handshakeArm(f).siku - GRIP_ARM.siku)).toBeLessThanOrEqual(SHAKE_ELBOW_DEG);
    }
  });
});

describe('handshakeArms', () => {
  it('reaches with the arm on the friend side and rests the other one', () => {
    const toRight = handshakeArms(SHAKE_END_FRAME, 1);
    expect(toRight.kanan).toEqual(GRIP_ARM);
    expect(toRight.kiri).not.toEqual(GRIP_ARM);
    const toLeft = handshakeArms(SHAKE_END_FRAME, -1);
    expect(toLeft.kiri).toEqual(GRIP_ARM);
    expect(toLeft.kanan).not.toEqual(GRIP_ARM);
  });
});

describe('handshakeLean', () => {
  it('leans a little towards the friend once the hand is out', () => {
    expect(handshakeLean(0, 1)).toBe(0);
    expect(handshakeLean(SHAKE_START_FRAME, 1)).toBe(HANDSHAKE_LEAN_DEG);
    expect(handshakeLean(SHAKE_START_FRAME, -1)).toBe(-HANDSHAKE_LEAN_DEG);
  });
});

describe('handshakePair', () => {
  const heights = { giver: 459, partner: 482 };
  const palm = (x: number, height: number, side: number) => x + (side * handReachRig() * height) / 400;

  it('places both children so their palms meet between them', () => {
    const pair = handshakePair(700, 1200, heights);
    expect(pair.side).toBe(1);
    expect(palm(pair.giverX, heights.giver, 1)).toBeCloseTo(palm(pair.partnerX, heights.partner, -1));
  });

  it('keeps the pair centred where they stood', () => {
    const pair = handshakePair(700, 1200, heights);
    expect((pair.giverX + pair.partnerX) / 2).toBeCloseTo(950);
  });

  it('reaches to the left when the friend stands on the left', () => {
    const pair = handshakePair(1200, 700, heights);
    expect(pair.side).toBe(-1);
    expect(pair.partnerSide).toBe(1);
    expect(pair.partnerX).toBeLessThan(pair.giverX);
    expect(palm(pair.giverX, heights.giver, -1)).toBeCloseTo(palm(pair.partnerX, heights.partner, 1));
  });
});
