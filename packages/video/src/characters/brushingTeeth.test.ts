import { describe, expect, it } from 'vitest';
import { frontPalm, type Point } from './scratchingHead';
import {
  BRUSHING_STAGES,
  CYCLE_FRAMES,
  RINSE_HEAD_LIFT_PX,
  STAGE_FRAMES,
  brushHandTarget,
  brushingMotion,
  brushingStage,
  cupAtLips,
  foamAmount,
  gargleBubble,
  rinseAmount,
  type BrushingStage,
} from './brushingTeeth';

/** Palm radius of the child's hand (rig px): the palm is on its target when it is this close. */
const PALM_RADIUS = 13;
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const startOf = (stage: BrushingStage): number => {
  const index = BRUSHING_STAGES.indexOf(stage);
  return BRUSHING_STAGES.slice(0, index).reduce((sum, s) => sum + STAGE_FRAMES[s], 0);
};
/** Late in a stage, well after the hands have settled. */
const settled = (stage: BrushingStage): number => startOf(stage) + STAGE_FRAMES[stage] * 0.7;
/** Back palm on the body, mirrored back from the front-arm solution (as in wudhu.test.ts). */
const backPalm = (frame: number): Point => {
  const palm = frontPalm(brushingMotion(frame).kiri, FRONT_SHOULDER);
  return { x: 240 - palm.x, y: palm.y };
};
const brushPalm = (frame: number): Point => frontPalm(brushingMotion(frame).kanan, FRONT_SHOULDER);

describe('brushingStage', () => {
  it('brushes the upper, lower, front and back teeth in order, then rinses and starts again', () => {
    const stages = BRUSHING_STAGES.map((s) => brushingStage(settled(s)).stage);
    expect(stages).toEqual(['upper', 'lower', 'front', 'back', 'rinse']);
    expect(brushingStage(CYCLE_FRAMES + settled('upper')).stage).toBe('upper');
  });

  it('eases into each stage instead of jumping', () => {
    const start = brushingStage(startOf('lower'));
    expect(start.blend).toBe(0);
    expect(start.previous).toBe('upper');
    expect(brushingStage(settled('lower')).blend).toBe(1);
  });

  it('treats frames before the action as its first moment', () => {
    expect(brushingStage(-20).stage).toBe('upper');
  });
});

describe('brushingMotion', () => {
  it('keeps the brushing fist on its target at the teeth in every brushing stage', () => {
    for (const stage of ['upper', 'lower', 'front', 'back'] as const) {
      const frame = settled(stage);
      expect(distance(brushPalm(frame), brushHandTarget(stage, frame))).toBeLessThan(PALM_RADIUS);
    }
  });

  it('brushes the upper teeth higher than the lower teeth', () => {
    const frame = settled('upper');
    expect(brushHandTarget('upper', frame).y).toBeLessThan(brushHandTarget('lower', frame).y);
  });

  it('pushes the brush deeper into the mouth for the back teeth', () => {
    const frame = settled('back');
    expect(brushHandTarget('back', frame).x).toBeLessThan(brushHandTarget('front', frame).x);
  });

  it('moves the brush in slow, gentle strokes once it is at the teeth', () => {
    for (let frame = startOf('lower'); frame < startOf('rinse'); frame++) {
      expect(distance(brushPalm(frame), brushPalm(frame + 1))).toBeLessThan(3);
    }
  });

  it('lifts the cup to the lips while rinsing and lowers the brush', () => {
    const frame = settled('rinse');
    expect(distance(backPalm(frame), cupAtLips())).toBeLessThan(PALM_RADIUS);
    expect(brushPalm(frame).y).toBeGreaterThan(brushPalm(settled('front')).y + 60);
  });

  it('never moves the arms with a jerk over a whole round', () => {
    for (let frame = 0; frame < CYCLE_FRAMES * 2; frame++) {
      const now = brushingMotion(frame);
      const next = brushingMotion(frame + 1);
      for (const side of ['kiri', 'kanan'] as const) {
        expect(Math.abs(next[side].bahu - now[side].bahu)).toBeLessThan(8);
        expect(Math.abs(next[side].siku - now[side].siku)).toBeLessThan(8);
      }
    }
  });

  it('tips the head up only while gargling', () => {
    expect(brushingMotion(settled('front')).headLiftPx).toBe(0);
    expect(brushingMotion(settled('rinse')).headLiftPx).toBeGreaterThan(RINSE_HEAD_LIFT_PX / 2);
  });
});

describe('foamAmount', () => {
  it('starts without foam, builds it up while brushing and rinses it away', () => {
    expect(foamAmount(0)).toBe(0);
    expect(foamAmount(settled('back'))).toBe(1);
    expect(foamAmount(startOf('rinse') + STAGE_FRAMES.rinse - 1)).toBe(0);
  });

  it('changes softly from frame to frame', () => {
    for (let frame = 0; frame < CYCLE_FRAMES * 2; frame++) {
      expect(Math.abs(foamAmount(frame + 1) - foamAmount(frame))).toBeLessThan(0.06);
    }
  });
});

describe('gargling', () => {
  it('starts the action brushing, not in the middle of a gargle', () => {
    expect(rinseAmount(0)).toBe(0);
    expect(rinseAmount(CYCLE_FRAMES)).toBe(1);
  });

  it('shows bubbles only while rinsing', () => {
    expect(rinseAmount(settled('front'))).toBe(0);
    expect(gargleBubble(settled('front'), 0).opacity).toBe(0);
    expect(rinseAmount(settled('rinse'))).toBe(1);
  });
});
