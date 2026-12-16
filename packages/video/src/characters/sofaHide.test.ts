import { describe, expect, it } from 'vitest';
import { SOFA_HOP_FRAMES, sofaHop, tailRise, tailSway } from './sofaHide';

describe('sofaHop', () => {
  it('starts on the floor beside the sofa', () => {
    const start = sofaHop(0);
    expect(start.x).toBeLessThan(-200);
    expect(start.lift).toBe(0);
    expect(start.hidden).toBe(false);
  });

  it('arcs up over the arm of the sofa halfway through', () => {
    const middle = sofaHop(SOFA_HOP_FRAMES / 2);
    expect(middle.lift).toBeCloseTo(200);
    expect(middle.x).toBeCloseTo(-150);
  });

  it('lands behind the middle of the sofa and stays hidden', () => {
    const landed = sofaHop(SOFA_HOP_FRAMES);
    expect(landed.x).toBeCloseTo(0);
    expect(landed.lift).toBeCloseTo(0);
    expect(landed.hidden).toBe(true);
    expect(sofaHop(300).hidden).toBe(true);
  });

  it('moves smoothly without jumps between frames', () => {
    for (let f = 0; f < SOFA_HOP_FRAMES; f++) {
      const step = Math.hypot(sofaHop(f + 1).x - sofaHop(f).x, sofaHop(f + 1).lift - sofaHop(f).lift);
      expect(step).toBeLessThan(30);
    }
  });
});

describe('tailRise', () => {
  it('keeps the tail down until Mochi has landed', () => {
    expect(tailRise(0)).toBe(0);
    expect(tailRise(SOFA_HOP_FRAMES)).toBe(0);
  });

  it('raises the tail fully above the backrest shortly after landing', () => {
    expect(tailRise(SOFA_HOP_FRAMES + 10)).toBeCloseTo(0.5);
    expect(tailRise(SOFA_HOP_FRAMES + 60)).toBe(1);
  });
});

describe('tailSway', () => {
  it('sways gently a little to each side', () => {
    const angles = Array.from({ length: 90 }, (_, f) => tailSway(f));
    expect(Math.max(...angles)).toBeCloseTo(10, 1);
    expect(Math.min(...angles)).toBeCloseTo(-10, 1);
  });

  it('changes slowly from frame to frame', () => {
    for (let f = 0; f < 90; f++) expect(Math.abs(tailSway(f + 1) - tailSway(f))).toBeLessThan(1);
  });
});
