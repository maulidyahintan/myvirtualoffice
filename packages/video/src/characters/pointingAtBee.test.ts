import { describe, expect, it } from 'vitest';
import {
  BEE_LAP_FRAMES,
  BEE_ORBIT_X_PX,
  BEE_PERCH_FRAMES,
  FLOWER_HEAD,
  HEAD_DUCK_PX,
  HEAD_TILT_DEG,
  LEAN_DEG,
  beeFlight,
  beeState,
  curiousHead,
  leanAngle,
  pointingArms,
  pointingFinger,
  toLeanedBody,
} from './pointingAtBee';

const CIRCLING = Number.POSITIVE_INFINITY;

describe('leanAngle', () => {
  it('starts upright, then leans a little towards the flower and stays gentle', () => {
    expect(leanAngle(0, 0)).toBe(0);
    expect(leanAngle(CIRCLING, 0)).toBeCloseTo(LEAN_DEG);
    for (let f = 0; f < 200; f++) {
      expect(leanAngle(CIRCLING, f)).toBeGreaterThan(LEAN_DEG - 1.01);
      expect(leanAngle(CIRCLING, f)).toBeLessThan(LEAN_DEG + 1.01);
    }
  });

  it('leans in smoothly, without a jump between frames', () => {
    for (let e = 1; e < 40; e++) expect(Math.abs(leanAngle(e, e) - leanAngle(e - 1, e - 1))).toBeLessThan(0.6);
  });
});

describe('toLeanedBody', () => {
  it('leaves points unchanged without a lean and moves them back against the lean', () => {
    expect(toLeanedBody(FLOWER_HEAD, 0).x).toBeCloseTo(FLOWER_HEAD.x);
    expect(toLeanedBody(FLOWER_HEAD, 0).y).toBeCloseTo(FLOWER_HEAD.y);
    expect(toLeanedBody({ x: 120, y: 200 }, LEAN_DEG).x).toBeLessThan(120);
  });
});

describe('beeState', () => {
  it('rests on top of the flower before taking off', () => {
    const bee = beeState(0, 17);
    expect(beeFlight(BEE_PERCH_FRAMES)).toBe(0);
    expect(bee.x).toBeCloseTo(FLOWER_HEAD.x);
    expect(bee.y).toBeLessThan(FLOWER_HEAD.y);
    expect(bee.behindFlower).toBe(false);
  });

  it('then circles the flower, passing in front of and behind it', () => {
    const xs: number[] = [];
    const sides = new Set<boolean>();
    for (let f = 0; f < BEE_LAP_FRAMES; f++) {
      const bee = beeState(CIRCLING, f);
      xs.push(bee.x);
      sides.add(bee.behindFlower);
    }
    expect(Math.max(...xs)).toBeCloseTo(FLOWER_HEAD.x + BEE_ORBIT_X_PX, 0);
    expect(Math.min(...xs)).toBeCloseTo(FLOWER_HEAD.x - BEE_ORBIT_X_PX, 0);
    expect(sides).toEqual(new Set([true, false]));
  });

  it('flies slowly: only a few pixels per frame', () => {
    for (let f = 1; f < 2 * BEE_LAP_FRAMES; f++) {
      const a = beeState(f - 1, f - 1);
      const b = beeState(f, f);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(3);
    }
  });

  it('faces its flying direction', () => {
    const quarterLap = BEE_LAP_FRAMES / 4;
    expect(beeState(CIRCLING, quarterLap).facing).toBeCloseTo(-1);
    expect(beeState(CIRCLING, 3 * quarterLap).facing).toBeCloseTo(1);
  });
});

describe('pointingArms', () => {
  it('starts with the arm hanging down, then raises it forward towards the flower', () => {
    expect(pointingArms(0, 0).kanan.bahu).toBeLessThan(10);
    const raised = pointingArms(CIRCLING, 0).kanan;
    expect(raised.bahu).toBeGreaterThan(30);
    expect(raised.bahu).toBeLessThan(90);
  });

  it('points with a nearly straight arm', () => {
    for (let f = 0; f < BEE_LAP_FRAMES; f += 10) expect(Math.abs(pointingArms(CIRCLING, f).kanan.siku)).toBeLessThan(25);
  });

  it('follows the circling bee calmly, a little each frame', () => {
    for (let f = 1; f < BEE_LAP_FRAMES; f++) {
      expect(Math.abs(pointingArms(CIRCLING, f).kanan.bahu - pointingArms(CIRCLING, f - 1).kanan.bahu)).toBeLessThan(1);
    }
  });
});

describe('pointingFinger', () => {
  it('sticks out of the fist towards the flower and stays short of it', () => {
    const lean = leanAngle(CIRCLING, 0);
    const { from, to } = pointingFinger(pointingArms(CIRCLING, 0).kanan);
    const flower = toLeanedBody(FLOWER_HEAD, lean);
    expect(Math.hypot(flower.x - to.x, flower.y - to.y)).toBeLessThan(Math.hypot(flower.x - from.x, flower.y - from.y));
    expect(Math.hypot(flower.x - to.x, flower.y - to.y)).toBeGreaterThan(20);
  });
});

describe('curiousHead', () => {
  it('tilts and ducks the head towards the flower once leaning in', () => {
    expect(curiousHead(0)).toEqual({ tiltDeg: 0, duckPx: 0, gazeY: 0 });
    const head = curiousHead(CIRCLING);
    expect(head.tiltDeg).toBe(HEAD_TILT_DEG);
    expect(head.duckPx).toBe(HEAD_DUCK_PX);
    expect(head.gazeY).toBeGreaterThan(0);
  });
});
