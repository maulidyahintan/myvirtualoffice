import { describe, expect, it } from 'vitest';
import {
  BODY_SEAT,
  CHEER_BOB_PX,
  CHEER_IN_FRAMES,
  LANDED_AT,
  LIP_SEAT,
  PERCH_FRAMES,
  PUFF_FRAMES,
  RAIL_GRIP,
  RAIL_OFFSET,
  SAND_SEAT,
  SLIDE_FRAMES,
  SLIDE_LEAN_DEG,
  TOP_SCALE,
  TOP_SEAT,
  cheerBobPx,
  hasLanded,
  railLine,
  sandPuff,
  seatPlace,
  slideLean,
  slideLook,
  slideTransform,
  slidingArms,
} from './slidingDownSlide';
import { frontPalm } from './scratchingHead';

const FRONT_SHOULDER = { x: 164, y: 216 };
const SETTLED = LANDED_AT + CHEER_IN_FRAMES;

describe('sliding down the slide', () => {
  it('sits perched at the top of the chute, smaller because it is further away', () => {
    expect(seatPlace(0)).toEqual({ ...TOP_SEAT, scale: TOP_SCALE });
    expect(seatPlace(PERCH_FRAMES)).toEqual({ ...TOP_SEAT, scale: TOP_SCALE });
  });

  it('reaches the end of the chute after the slide', () => {
    const place = seatPlace(PERCH_FRAMES + SLIDE_FRAMES);
    expect(place.x).toBeCloseTo(LIP_SEAT.x);
    expect(place.y).toBeCloseTo(LIP_SEAT.y);
  });

  it('ends sitting on the sand at full size and stays there', () => {
    expect(seatPlace(LANDED_AT)).toEqual({ ...SAND_SEAT, scale: 1 });
    expect(seatPlace(LANDED_AT * 3)).toEqual({ ...SAND_SEAT, scale: 1 });
  });

  it('slides slowly and smoothly, never moving more than a few pixels per frame', () => {
    for (let f = 1; f <= LANDED_AT; f++) {
      const before = seatPlace(f - 1);
      const now = seatPlace(f);
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(7);
    }
  });

  it('only goes down and towards the viewer, never back up', () => {
    for (let f = 1; f <= LANDED_AT; f++) {
      expect(seatPlace(f).y).toBeGreaterThanOrEqual(seatPlace(f - 1).y);
      expect(seatPlace(f).x).toBeGreaterThanOrEqual(seatPlace(f - 1).x);
      expect(seatPlace(f).scale).toBeGreaterThanOrEqual(seatPlace(f - 1).scale);
    }
  });

  it('leans back a little on the slide and sits up straight on the sand', () => {
    expect(slideLean(PERCH_FRAMES + SLIDE_FRAMES / 2)).toBe(SLIDE_LEAN_DEG);
    expect(SLIDE_LEAN_DEG).toBeLessThan(0);
    expect(Math.abs(SLIDE_LEAN_DEG)).toBeLessThan(15);
    expect(slideLean(LANDED_AT)).toBeCloseTo(0);
  });

  it('holds both side rails beside the hips while sliding', () => {
    const arms = slidingArms(PERCH_FRAMES + SLIDE_FRAMES / 2, 0);
    expect(arms.kiri).toEqual(RAIL_GRIP);
    expect(arms.kanan).toEqual(RAIL_GRIP);
    const palm = frontPalm(RAIL_GRIP, FRONT_SHOULDER);
    expect(palm.x - BODY_SEAT.x).toBeCloseTo(RAIL_OFFSET.x, 0);
    expect(palm.y - BODY_SEAT.y).toBeCloseTo(RAIL_OFFSET.y, 0);
  });

  it('keeps the hands on the rails all the way down', () => {
    const right = railLine(1);
    for (const f of [PERCH_FRAMES, PERCH_FRAMES + SLIDE_FRAMES / 2, PERCH_FRAMES + SLIDE_FRAMES]) {
      const seat = seatPlace(f);
      const hand = { x: seat.x + RAIL_OFFSET.x * seat.scale, y: seat.y + RAIL_OFFSET.y * seat.scale };
      const t = (hand.y - right.from.y) / (right.to.y - right.from.y);
      expect(hand.x).toBeCloseTo(right.from.x + (right.to.x - right.from.x) * t, 0);
    }
  });

  it('raises both arms in a cheer once on the sand', () => {
    const arms = slidingArms(SETTLED, 0);
    expect(arms.kiri.bahu).toBeGreaterThan(120);
    expect(arms.kanan.bahu).toBeGreaterThan(120);
  });

  it('raises the arms gradually, without a jerk', () => {
    for (let f = LANDED_AT; f <= SETTLED; f++) {
      expect(Math.abs(slidingArms(f, 0).kanan.bahu - slidingArms(f - 1, 0).kanan.bahu)).toBeLessThan(12);
    }
  });

  it('only bobs gently on the sand, not while sliding', () => {
    expect(cheerBobPx(PERCH_FRAMES + SLIDE_FRAMES / 2, 20)).toBe(0);
    for (let f = 0; f < 100; f++) {
      const bob = cheerBobPx(SETTLED, f);
      expect(bob).toBeGreaterThanOrEqual(0);
      expect(bob).toBeLessThanOrEqual(CHEER_BOB_PX);
    }
  });

  it('looks ahead down the chute while sliding and straight out on the sand', () => {
    expect(slideLook(PERCH_FRAMES).gazeY).toBeGreaterThan(0);
    const onSand = slideLook(LANDED_AT);
    expect(onSand.gazeX).toBeCloseTo(0);
    expect(onSand.gazeY).toBeCloseTo(0);
    expect(onSand.headTiltDeg).toBeCloseTo(0);
  });

  it('counts as landed only once on the sand', () => {
    expect(hasLanded(LANDED_AT - 1)).toBe(false);
    expect(hasLanded(LANDED_AT)).toBe(true);
  });

  it('places the body on the seat, scaled and leaning', () => {
    expect(slideTransform(0, 0)).toBe(`translate(${TOP_SEAT.x} ${TOP_SEAT.y}) rotate(${SLIDE_LEAN_DEG}) scale(${TOP_SCALE}) translate(${-BODY_SEAT.x} ${-BODY_SEAT.y})`);
  });

  it('puffs a little sand only just after landing, fading away', () => {
    expect(sandPuff(LANDED_AT - 1)).toBeNull();
    expect(sandPuff(LANDED_AT)?.opacity).toBe(1);
    expect(sandPuff(LANDED_AT + PUFF_FRAMES / 2)?.opacity).toBeCloseTo(0.5);
    expect(sandPuff(LANDED_AT + PUFF_FRAMES)).toBeNull();
  });
});
