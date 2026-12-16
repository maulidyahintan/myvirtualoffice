import { describe, expect, it } from 'vitest';
import { HIDDEN_FRAME, TAIL_BASE, TROT_FRAMES, peekingTailPath, sofaHidingPose, tailReach, tailTremble } from './sofaHiding';

describe('sofaHidingPose', () => {
  it('trots towards the sofa with little bobbing steps', () => {
    const start = sofaHidingPose(0);
    const midTrot = sofaHidingPose(TROT_FRAMES / 2);
    expect(midTrot.x).toBeLessThan(start.x);
    expect(midTrot.step).not.toBeNull();
    const lifts = Array.from({ length: TROT_FRAMES }, (_, i) => sofaHidingPose(i).lift);
    expect(Math.max(...lifts)).toBeGreaterThan(0);
    expect(Math.max(...lifts)).toBeLessThanOrEqual(6);
  });

  it('crouches flat and slides under the sofa after the trot', () => {
    const crouching = sofaHidingPose(HIDDEN_FRAME - 1);
    expect(crouching.scaleY).toBeLessThan(0.5);
    expect(crouching.step).toBeNull();
    expect(crouching.hidden).toBe(false);
    expect(crouching.x).toBeLessThan(sofaHidingPose(TROT_FRAMES).x);
  });

  it('stays hidden under the sofa once it has slipped in', () => {
    expect(sofaHidingPose(HIDDEN_FRAME).hidden).toBe(true);
    expect(sofaHidingPose(HIDDEN_FRAME + 200)).toEqual(sofaHidingPose(HIDDEN_FRAME));
  });

  it('moves without sudden jumps between frames', () => {
    for (let f = 0; f < HIDDEN_FRAME + 5; f++) {
      expect(Math.abs(sofaHidingPose(f + 1).x - sofaHidingPose(f).x)).toBeLessThan(25);
    }
  });
});

describe('tailReach', () => {
  it('only slides the tail out after Mochi is hidden', () => {
    expect(tailReach(HIDDEN_FRAME - 1)).toBe(0);
    expect(tailReach(HIDDEN_FRAME + 4)).toBeGreaterThan(0);
    expect(tailReach(HIDDEN_FRAME + 60)).toBe(1);
  });
});

describe('tailTremble', () => {
  it('wobbles gently, a few degrees at most', () => {
    const wobble = Array.from({ length: 60 }, (_, i) => tailTremble(i));
    expect(Math.max(...wobble.map(Math.abs))).toBeLessThanOrEqual(8);
    expect(Math.max(...wobble) - Math.min(...wobble)).toBeGreaterThan(2);
  });
});

describe('peekingTailPath', () => {
  it('starts under the sofa edge and changes as the tail trembles', () => {
    const path = peekingTailPath(10, 1);
    expect(path.startsWith(`M${TAIL_BASE.x} ${TAIL_BASE.y}`)).toBe(true);
    expect(peekingTailPath(14, 1)).not.toBe(path);
  });

  it('curls up towards the tip', () => {
    const points = peekingTailPath(0, 1).split(' L').slice(1).map((p) => p.split(' ').map(Number));
    const tip = points[points.length - 1];
    expect(tip[0]).toBeGreaterThan(TAIL_BASE.x);
    expect(tip[1]).toBeLessThan(TAIL_BASE.y - 20);
  });
});
