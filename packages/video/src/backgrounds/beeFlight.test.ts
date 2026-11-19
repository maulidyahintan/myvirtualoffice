import { describe, expect, it } from 'vitest';
import { beePose } from './beeFlight';

const CENTER = { x: 500, y: 400 };
const RADIUS = { x: 120, y: 80 };
const at = (frame: number, seed = 1) => beePose(frame, seed, CENTER.x, CENTER.y, RADIUS.x, RADIUS.y);

describe('beePose', () => {
  it('stays close around its spot', () => {
    for (let frame = 0; frame < 400; frame += 5) {
      const { x, y } = at(frame);
      expect(Math.abs(x - CENTER.x)).toBeLessThanOrEqual(RADIUS.x + 5);
      expect(Math.abs(y - CENTER.y)).toBeLessThanOrEqual(RADIUS.y + 5);
    }
  });

  it('moves smoothly from frame to frame', () => {
    for (let frame = 0; frame < 300; frame++) {
      const a = at(frame);
      const b = at(frame + 1);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(15);
    }
  });

  it('turns around during its loop', () => {
    const facings = new Set(Array.from({ length: 220 }, (_, frame) => at(frame).facing));
    expect(facings).toEqual(new Set([1, -1]));
  });

  it('beats its wings between closed and open', () => {
    const wings = Array.from({ length: 6 }, (_, frame) => at(frame).wing);
    expect(Math.min(...wings)).toBeLessThan(0.2);
    expect(Math.max(...wings)).toBeGreaterThan(0.8);
  });

  it('gives different bees different paths', () => {
    expect(at(50, 1)).not.toEqual(at(50, 2));
  });
});
