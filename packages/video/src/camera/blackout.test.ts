import { describe, expect, it } from 'vitest';
import { BLACKOUT_DARKNESS, blackoutDarkness, lightPool } from './blackout';

describe('blackoutDarkness', () => {
  it('keeps the whole scene dark when the power is already out', () => {
    expect(blackoutDarkness(0, 0)).toBe(BLACKOUT_DARKNESS);
  });

  it('is light until the lights die, then flickers and stays dark', () => {
    expect(blackoutDarkness(99, 100)).toBe(0);
    expect(blackoutDarkness(100, 100)).toBeGreaterThan(0.5);
    expect(blackoutDarkness(103, 100)).toBeLessThan(0.3);
    expect(blackoutDarkness(120, 100)).toBe(BLACKOUT_DARKNESS);
  });

  it('never goes fully black, so children still see the characters', () => {
    expect(BLACKOUT_DARKNESS).toBeLessThan(0.8);
  });
});

describe('lightPool', () => {
  it('has no light without a flashlight', () => {
    expect(lightPool(50, undefined)).toBe(0);
  });

  it('grows the light from the moment it is switched on', () => {
    expect(lightPool(99, 100)).toBe(0);
    expect(lightPool(106, 100)).toBeCloseTo(0.5);
    expect(lightPool(130, 100)).toBe(1);
  });

  it('is on from the start when the flashlight already burns', () => {
    expect(lightPool(0, 0)).toBe(1);
  });
});
