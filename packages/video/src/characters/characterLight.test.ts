import { describe, expect, it } from 'vitest';
import { characterLight, lightSide } from './characterLight';

describe('lightSide', () => {
  it('reads a light near the middle as coming from the front', () => {
    expect(lightSide(1000)).toBe(0);
  });

  it('tells left from right', () => {
    expect(lightSide(230)).toBe(-1);
    expect(lightSide(1700)).toBe(1);
  });
});

describe('characterLight', () => {
  it('follows the painted window of the room', () => {
    expect(characterLight('rainy-window').side).toBe(-1);
    expect(characterLight('kitchen').side).toBe(1);
  });

  it('shades deeper and in blue at night than in daylight', () => {
    const night = characterLight('bedroom-night');
    const day = characterLight('garden');
    expect(night.strength).toBeGreaterThan(day.strength);
    expect(night.shade).not.toBe(day.shade);
  });
});
