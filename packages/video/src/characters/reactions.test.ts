import { describe, expect, it } from 'vitest';
import { childShoutArms, childStartleArms, shoutMouth, startleJump } from './reactions';

describe('startleJump', () => {
  it('jumps right after being startled and lands again', () => {
    expect(startleJump(-1)).toBe(0);
    expect(startleJump(8)).toBeGreaterThan(30);
    expect(startleJump(16)).toBe(0);
  });
});

describe('shoutMouth', () => {
  it('keeps the mouth wide open', () => {
    for (let frame = 0; frame < 30; frame++) expect(shoutMouth(frame).buka).toBeGreaterThanOrEqual(0.7);
  });
});

describe('childStartleArms', () => {
  it('flings both arms up at the moment of the fright', () => {
    const { kiri, kanan } = childStartleArms(0);
    expect(kiri.bahu).toBeGreaterThan(90);
    expect(kanan.bahu).toBeGreaterThan(90);
  });

  it('brings the hands down to the chest and holds them still, without shaking', () => {
    const settled = [60, 61, 62, 90].map((frame) => childStartleArms(frame).kiri);
    expect(settled[0].bahu).toBeLessThan(45);
    expect(new Set(settled.map((pose) => `${pose.bahu}:${pose.siku}`)).size).toBe(1);
  });

  it('moves smoothly from one frame to the next', () => {
    for (let frame = 0; frame < 60; frame++) {
      expect(Math.abs(childStartleArms(frame + 1).kiri.bahu - childStartleArms(frame).kiri.bahu)).toBeLessThan(10);
    }
  });
});

describe('childShoutArms', () => {
  it('raises one fist while the other hand is at the mouth', () => {
    const { kiri, kanan } = childShoutArms(0);
    expect(kiri.bahu).toBeGreaterThan(100);
    expect(kanan.bahu).toBeLessThan(0);
  });
});
