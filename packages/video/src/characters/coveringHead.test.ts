import { describe, expect, it } from 'vitest';
import {
  COVER_START_FRAME,
  COVERED_FRAME,
  FIRST_PEEK_FRAME,
  PEEK_FRAMES,
  PEEK_PERIOD_FRAMES,
  coverProgress,
  coveringHeadPose,
  foreleg,
  peekProgress,
} from './coveringHead';

const MID_PEEK = FIRST_PEEK_FRAME + PEEK_FRAMES / 2;

describe('covering head with paws', () => {
  it('starts curled with the paws on the floor and lifts them over the head slowly', () => {
    expect(coverProgress(0)).toBe(0);
    expect(coverProgress(COVER_START_FRAME)).toBe(0);
    const halfway = coverProgress((COVER_START_FRAME + COVERED_FRAME) / 2);
    expect(halfway).toBeGreaterThan(0.3);
    expect(halfway).toBeLessThan(0.7);
    expect(coverProgress(COVERED_FRAME)).toBe(1);
    expect(coverProgress(COVERED_FRAME + 500)).toBe(1);
  });

  it('never moves the paws by a jerk from one frame to the next', () => {
    for (let frame = 0; frame < FIRST_PEEK_FRAME + PEEK_PERIOD_FRAMES * 2; frame++) {
      const now = foreleg('right', coveringHeadPose(frame)).paw;
      const next = foreleg('right', coveringHeadPose(frame + 1)).paw;
      expect(Math.hypot(next.x - now.x, next.y - now.y)).toBeLessThan(8);
    }
  });

  it('stays hidden after covering and only then peeks, again and again', () => {
    expect(peekProgress(COVERED_FRAME)).toBe(0);
    expect(peekProgress(MID_PEEK)).toBeCloseTo(1);
    expect(peekProgress(FIRST_PEEK_FRAME + PEEK_FRAMES + 1)).toBe(0);
    expect(peekProgress(MID_PEEK + PEEK_PERIOD_FRAMES)).toBeCloseTo(1);
  });

  it('opens one eye and raises the head only in the middle of a peek', () => {
    const hidden = coveringHeadPose(COVERED_FRAME + 5);
    const peeking = coveringHeadPose(MID_PEEK);
    expect(hidden.peekEyeOpen).toBe(false);
    expect(peeking.peekEyeOpen).toBe(true);
    expect(peeking.headDropPx).toBeLessThan(hidden.headDropPx);
    expect(peeking.headTiltDeg).toBeGreaterThan(0);
  });

  it('puts both paws over the head once covered, the legs bending round its sides', () => {
    const pose = coveringHeadPose(COVERED_FRAME + 5);
    const left = foreleg('left', pose);
    const right = foreleg('right', pose);
    expect(left.paw.y).toBeLessThan(320);
    expect(right.paw.y).toBeLessThan(320);
    expect(left.bend.x).toBeLessThan(left.paw.x);
    expect(right.bend.x).toBeGreaterThan(right.paw.x);
  });

  it('lifts only the right paw up and out while peeking', () => {
    const hidden = coveringHeadPose(COVERED_FRAME + 5);
    const peeking = coveringHeadPose(MID_PEEK);
    expect(foreleg('right', peeking).paw.y).toBeLessThan(foreleg('right', hidden).paw.y);
    expect(foreleg('right', peeking).paw.x).toBeGreaterThan(foreleg('right', hidden).paw.x);
    expect(foreleg('left', peeking).paw.x).toBe(foreleg('left', hidden).paw.x);
  });
});
