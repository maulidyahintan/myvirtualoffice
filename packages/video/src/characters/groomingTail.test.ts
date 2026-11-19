import { describe, expect, it } from 'vitest';
import {
  GLANCE_FRAMES,
  LICKING_FRAMES,
  LICK_STROKE_FRAMES,
  ROUND_FRAMES,
  TAIL_PULL_FRAMES,
  eyesOpen,
  glance,
  groomingHead,
  lickStroke,
  pawPosition,
  tailJoints,
  tailPath,
  tailPull,
} from './groomingTail';

const licking = TAIL_PULL_FRAMES + LICK_STROKE_FRAMES / 2;
const glancing = TAIL_PULL_FRAMES + LICKING_FRAMES + GLANCE_FRAMES / 2;

describe('tailPull', () => {
  it('pulls the tail from behind to the front, then keeps it there', () => {
    expect(tailPull(0)).toBe(0);
    expect(tailPull(TAIL_PULL_FRAMES / 2)).toBeCloseTo(0.5);
    expect(tailPull(TAIL_PULL_FRAMES)).toBe(1);
    expect(tailPull(TAIL_PULL_FRAMES * 10)).toBe(1);
  });
});

describe('lickStroke', () => {
  it('does not lick while the tail is still being pulled', () => {
    for (let f = 0; f < TAIL_PULL_FRAMES; f++) expect(lickStroke(f)).toBe(0);
  });

  it('licks slowly in and out, fully out halfway through a stroke', () => {
    expect(lickStroke(TAIL_PULL_FRAMES)).toBeCloseTo(0);
    expect(lickStroke(licking)).toBeCloseTo(1);
    expect(lickStroke(TAIL_PULL_FRAMES + LICK_STROKE_FRAMES)).toBeCloseTo(0);
  });

  it('pauses licking during the glance and starts again next round', () => {
    expect(lickStroke(glancing)).toBe(0);
    expect(lickStroke(licking + ROUND_FRAMES)).toBeCloseTo(1);
  });

  it('moves gently: the tongue never jumps much between frames', () => {
    for (let f = 0; f < ROUND_FRAMES * 2; f++) expect(Math.abs(lickStroke(f + 1) - lickStroke(f))).toBeLessThan(0.1);
  });
});

describe('glance', () => {
  it('looks at Mamas only after the licks of each round', () => {
    expect(glance(0)).toBe(0);
    expect(glance(licking)).toBe(0);
    expect(glance(glancing)).toBe(1);
    expect(glance(glancing + ROUND_FRAMES)).toBe(1);
  });

  it('is back to the tail when the next round starts', () => {
    expect(glance(TAIL_PULL_FRAMES + ROUND_FRAMES)).toBe(0);
  });
});

describe('eyesOpen', () => {
  it('keeps the eyes open while pulling and glancing, half-shut while licking', () => {
    expect(eyesOpen(0)).toBe(true);
    expect(eyesOpen(licking)).toBe(false);
    expect(eyesOpen(glancing)).toBe(true);
  });
});

describe('groomingHead', () => {
  it('starts upright', () => {
    const head = groomingHead(0);
    expect(head.bow).toBeCloseTo(0);
    expect(head.tilt).toBeCloseTo(0);
  });

  it('bows and tilts towards the tail while licking', () => {
    const head = groomingHead(licking);
    expect(head.bow).toBeGreaterThan(0);
    expect(head.tilt).toBeLessThan(0);
  });

  it('lifts the head again to glance at Mamas', () => {
    const head = groomingHead(glancing);
    expect(head.bow).toBeCloseTo(0);
    expect(head.tilt).toBeCloseTo(0);
  });
});

describe('tailJoints and pawPosition', () => {
  it('keeps the tail base fixed at the body', () => {
    expect(tailJoints(0)[0]).toEqual([184, 352]);
    expect(tailJoints(licking)[0]).toEqual([184, 352]);
  });

  it('brings the tail tip round to the front, below the chin', () => {
    const [behindX] = tailJoints(0)[4];
    const [frontX, frontY] = tailJoints(TAIL_PULL_FRAMES)[4];
    expect(behindX).toBeGreaterThan(200);
    expect(frontX).toBeLessThan(120);
    expect(frontY).toBeGreaterThan(290);
  });

  it('raises the front paw to hold the tail', () => {
    expect(pawPosition(0)).toEqual([88, 378]);
    expect(pawPosition(TAIL_PULL_FRAMES)[1]).toBeLessThan(378);
  });
});

describe('tailPath', () => {
  it('draws a smooth path through all joints', () => {
    const d = tailPath([
      [0, 0],
      [10, 0],
      [20, 10],
    ]);
    expect(d).toBe('M0 0 Q10.0 0.0 15.0 5.0 L20.0 10.0');
  });
});
