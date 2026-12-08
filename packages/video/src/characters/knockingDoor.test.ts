import { describe, expect, it } from 'vitest';
import {
  BOW_DUCK_PX,
  BOW_TILT_DEG,
  KNOCK_COUNT,
  KNOCK_SWING_DEG,
  KNOCKS_END_FRAME,
  LOWER_END_FRAME,
  RAISE_END_FRAME,
  READY_ARM,
  REST_ARM,
  WAITING_BOW_SHARE,
  bowShare,
  knockContactFrame,
  knockIndex,
  knockLook,
  knockShare,
  knockingArms,
  raiseShare,
  tokOpacity,
} from './knockingDoor';

describe('raiseShare', () => {
  it('raises the hand smoothly, holds it up while knocking, then lowers it again', () => {
    expect(raiseShare(0)).toBe(0);
    expect(raiseShare(RAISE_END_FRAME / 2)).toBeCloseTo(0.5);
    for (let e = RAISE_END_FRAME; e <= KNOCKS_END_FRAME; e++) expect(raiseShare(e)).toBe(1);
    expect(raiseShare(LOWER_END_FRAME)).toBe(0);
    expect(raiseShare(LOWER_END_FRAME + 200)).toBe(0);
  });
});

describe('knockIndex and knockShare', () => {
  it('knocks exactly three times, only while the hand is up', () => {
    expect(KNOCK_COUNT).toBe(3);
    const touches = new Set<number>();
    for (let e = 0; e < LOWER_END_FRAME + 60; e++) {
      if (knockShare(e) > 0.99) touches.add(knockIndex(e));
      if (e < RAISE_END_FRAME || e >= KNOCKS_END_FRAME) expect(knockShare(e)).toBe(0);
    }
    expect([...touches]).toEqual([0, 1, 2]);
  });

  it('touches the door at the contact frame of each knock', () => {
    for (let i = 0; i < KNOCK_COUNT; i++) expect(knockShare(knockContactFrame(i))).toBeCloseTo(1);
  });

  it('knocks softly, changing only a little from frame to frame', () => {
    for (let e = 0; e < LOWER_END_FRAME; e++) expect(Math.abs(knockShare(e + 1) - knockShare(e))).toBeLessThan(0.25);
  });
});

describe('knockingArms', () => {
  it('starts and ends with both hands hanging beside the body', () => {
    expect(knockingArms(0)).toEqual({ kiri: REST_ARM, kanan: REST_ARM });
    expect(knockingArms(LOWER_END_FRAME + 30)).toEqual({ kiri: REST_ARM, kanan: REST_ARM });
  });

  it('holds the front hand up at the door and swings only the forearm onto it', () => {
    expect(knockingArms(RAISE_END_FRAME).kanan).toEqual(READY_ARM);
    for (let i = 0; i < KNOCK_COUNT; i++) {
      const arm = knockingArms(knockContactFrame(i)).kanan;
      expect(arm.bahu).toBe(READY_ARM.bahu);
      expect(arm.siku).toBeCloseTo(READY_ARM.siku - KNOCK_SWING_DEG);
    }
  });

  it('keeps the back arm relaxed the whole time', () => {
    for (let e = 0; e < LOWER_END_FRAME + 30; e += 5) expect(knockingArms(e).kiri).toEqual(REST_ARM);
  });
});

describe('bowShare and knockLook', () => {
  it('bows fully while knocking and keeps a small bow while waiting', () => {
    expect(bowShare(0)).toBe(0);
    expect(bowShare(KNOCKS_END_FRAME)).toBe(1);
    expect(bowShare(LOWER_END_FRAME + 50)).toBeCloseTo(WAITING_BOW_SHARE);
  });

  it('bows only a little, never beyond the polite bow', () => {
    for (let e = 0; e < LOWER_END_FRAME + 30; e++) {
      const look = knockLook(e);
      expect(look.headTiltDeg).toBeGreaterThanOrEqual(0);
      expect(look.headTiltDeg).toBeLessThanOrEqual(BOW_TILT_DEG);
      expect(look.headDuckPx).toBeLessThanOrEqual(BOW_DUCK_PX);
    }
  });
});

describe('tokOpacity', () => {
  it('shows each "tok" only shortly after its knock touches the door', () => {
    for (let i = 0; i < KNOCK_COUNT; i++) {
      const touch = knockContactFrame(i);
      expect(tokOpacity(touch - 1, i)).toBe(0);
      expect(tokOpacity(touch + 6, i)).toBeGreaterThan(0.9);
    }
    expect(tokOpacity(LOWER_END_FRAME + 10, KNOCK_COUNT - 1)).toBe(0);
  });

  it('fades in and out gently instead of blinking', () => {
    for (let e = 0; e < LOWER_END_FRAME; e++) expect(Math.abs(tokOpacity(e + 1, 0) - tokOpacity(e, 0))).toBeLessThan(0.3);
  });
});
