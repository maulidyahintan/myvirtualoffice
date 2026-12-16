import { describe, expect, it } from 'vitest';
import { glassDrops, ripple, seeded } from './rainOnGlass';

const WIDTH = 280;
const HEIGHT = 460;

describe('seeded', () => {
  it('is the same for the same seed and stays between 0 and 1', () => {
    expect(seeded(4)).toBe(seeded(4));
    for (let i = 0; i < 50; i++) {
      expect(seeded(i)).toBeGreaterThanOrEqual(0);
      expect(seeded(i)).toBeLessThan(1);
    }
  });
});

describe('glassDrops', () => {
  it('keeps every drop on the glass', () => {
    for (let frame = 0; frame < 300; frame += 7) {
      for (const drop of glassDrops(frame, 20, WIDTH, HEIGHT)) {
        expect(drop.x).toBeGreaterThanOrEqual(0);
        expect(drop.x).toBeLessThanOrEqual(WIDTH);
        expect(drop.y).toBeGreaterThanOrEqual(0);
        expect(drop.y).toBeLessThanOrEqual(HEIGHT);
      }
    }
  });

  it('runs drops downwards over time, never up, within one run', () => {
    const before = glassDrops(100, 1, WIDTH, HEIGHT)[0];
    const after = glassDrops(101, 1, WIDTH, HEIGHT)[0];
    // a drop either moves down or starts again from the top after reaching the bottom
    expect(after.y >= before.y || after.y < HEIGHT * 0.4).toBe(true);
  });

  it('fades a drop as it reaches the bottom', () => {
    const drops = Array.from({ length: 200 }, (_, frame) => glassDrops(frame, 1, WIDTH, HEIGHT)[0]);
    const lowest = drops.reduce((a, b) => (b.y > a.y ? b : a));
    expect(lowest.opacity).toBeLessThan(0.2);
  });

  it('draws the same drops for the same frame', () => {
    expect(glassDrops(42, 10, WIDTH, HEIGHT)).toEqual(glassDrops(42, 10, WIDTH, HEIGHT));
  });
});

describe('ripple', () => {
  it('grows and fades', () => {
    const sizes = Array.from({ length: 28 }, (_, frame) => ripple(frame, 0));
    const biggest = sizes.reduce((a, b) => (b.radius > a.radius ? b : a));
    const smallest = sizes.reduce((a, b) => (b.radius < a.radius ? b : a));
    expect(biggest.opacity).toBeLessThan(smallest.opacity);
  });
});
