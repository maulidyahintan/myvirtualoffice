import { describe, expect, it } from 'vitest';
import { frontPalm } from './scratchingHead';
import {
  BRUSH_HIDDEN_PALM,
  BRUSH_RELEASE_FRAME,
  GLANCE_END_FRAME,
  MATTRESS_TOP_Y,
  PAT_END_FRAME,
  PAT_LIFT_PX,
  PAT_PERIOD_FRAMES,
  PAT_START_FRAME,
  PILLOW_GAZE_DOWN,
  PILLOW_LIFT_DEG,
  backPalmTarget,
  frontPalmTarget,
  glanceX,
  hidingBrushArms,
  hidingLook,
  isBrushHidden,
  patLiftPx,
  pillowGrip,
  pillowLiftDeg,
} from './hidingToothbrush';

/** Palm radius of the child's hand (rig px): the palm touches a spot when it is this close. */
const PALM_RADIUS = 13;
const FRONT_SHOULDER = { x: 164, y: 216 };
const MIRRORED_BACK_SHOULDER = { x: 164, y: 216 };
const BODY_CENTRE_X = 120;
/** Largest change between two frames that still looks smooth (degrees, gaze units). */
const MAX_ARM_STEP_DEG = 4;
const MAX_GAZE_STEP = 0.2;
const MAX_LIFT_STEP_DEG = 1.5;
/** Frames well past the end of the action. */
const AFTER_END = PAT_END_FRAME + 60;

const distance = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('glanceX', () => {
  it('glances right first, then left, then back at the pillow', () => {
    expect(glanceX(0)).toBe(0);
    expect(glanceX(20)).toBeCloseTo(1);
    expect(glanceX(48)).toBeCloseTo(-1);
    expect(glanceX(GLANCE_END_FRAME)).toBe(0);
    expect(glanceX(AFTER_END)).toBe(0);
  });

  it('turns the eyes smoothly, never jerking', () => {
    for (let frame = 0; frame < GLANCE_END_FRAME + 10; frame++) {
      expect(Math.abs(glanceX(frame + 1) - glanceX(frame))).toBeLessThan(MAX_GAZE_STEP);
    }
  });
});

describe('pillowLiftDeg', () => {
  it('keeps the pillow down while he looks around and lifts it only after the glances', () => {
    for (let frame = 0; frame <= GLANCE_END_FRAME; frame++) expect(pillowLiftDeg(frame)).toBe(0);
    expect(Math.max(...Array.from({ length: BRUSH_RELEASE_FRAME }, (_, frame) => pillowLiftDeg(frame)))).toBeCloseTo(PILLOW_LIFT_DEG);
  });

  it('lowers the pillow flat again after the toothbrush is let go', () => {
    expect(pillowLiftDeg(BRUSH_RELEASE_FRAME)).toBeCloseTo(PILLOW_LIFT_DEG);
    expect(pillowLiftDeg(PAT_START_FRAME)).toBe(0);
    expect(pillowLiftDeg(AFTER_END)).toBe(0);
  });

  it('tips the pillow up and down slowly', () => {
    for (let frame = 0; frame < AFTER_END; frame++) {
      expect(Math.abs(pillowLiftDeg(frame + 1) - pillowLiftDeg(frame))).toBeLessThan(MAX_LIFT_STEP_DEG);
    }
  });

  it('raises the gripped near end of the pillow well above the mattress', () => {
    expect(pillowGrip(0).y).toBeGreaterThan(MATTRESS_TOP_Y - 30);
    expect(pillowGrip(BRUSH_RELEASE_FRAME).y).toBeLessThan(pillowGrip(0).y - 30);
  });
});

describe('isBrushHidden', () => {
  it('lets go of the toothbrush only once it is pushed under the pillow, and leaves it there', () => {
    expect(isBrushHidden(BRUSH_RELEASE_FRAME - 1)).toBe(false);
    expect(isBrushHidden(BRUSH_RELEASE_FRAME)).toBe(true);
    expect(distance(frontPalmTarget(BRUSH_RELEASE_FRAME), BRUSH_HIDDEN_PALM)).toBeLessThan(1);
  });

  it('hides the toothbrush on the mattress, under the lowered pillow', () => {
    expect(BRUSH_HIDDEN_PALM.y).toBeLessThan(MATTRESS_TOP_Y);
    expect(BRUSH_HIDDEN_PALM.y).toBeGreaterThan(MATTRESS_TOP_Y - 10);
  });
});

describe('patLiftPx', () => {
  it('pats softly a few times and then rests on the pillow', () => {
    expect(patLiftPx(PAT_START_FRAME, 0)).toBe(0);
    expect(patLiftPx(PAT_START_FRAME + PAT_PERIOD_FRAMES / 2, 0)).toBeCloseTo(PAT_LIFT_PX);
    expect(patLiftPx(PAT_START_FRAME + PAT_PERIOD_FRAMES, 0)).toBeCloseTo(0);
    expect(patLiftPx(AFTER_END, 0)).toBe(0);
  });

  it('pats with the two hands one after the other', () => {
    const halfPat = PAT_START_FRAME + PAT_PERIOD_FRAMES / 2;
    expect(patLiftPx(halfPat, 0)).toBeGreaterThan(patLiftPx(halfPat, PAT_PERIOD_FRAMES / 2));
  });
});

describe('hidingBrushArms', () => {
  it('puts the front palm where the toothbrush is held, all the way under the pillow', () => {
    for (let frame = 0; frame < AFTER_END; frame++) {
      const palm = frontPalm(hidingBrushArms(frame).kanan, FRONT_SHOULDER);
      expect(distance(palm, frontPalmTarget(frame))).toBeLessThan(PALM_RADIUS);
    }
  });

  it('keeps the back palm on the near end of the pillow while it is lifted', () => {
    for (let frame = 90; frame < BRUSH_RELEASE_FRAME + 20; frame++) {
      const mirroredPalm = frontPalm(hidingBrushArms(frame).kiri, MIRRORED_BACK_SHOULDER);
      const palm = { x: 2 * BODY_CENTRE_X - mirroredPalm.x, y: mirroredPalm.y };
      expect(distance(palm, pillowGrip(frame))).toBeLessThan(PALM_RADIUS);
    }
  });

  it('pats the top of the pillow with both palms at the end', () => {
    expect(frontPalmTarget(AFTER_END).y).toBeLessThan(MATTRESS_TOP_Y);
    expect(backPalmTarget(AFTER_END).y).toBeLessThan(MATTRESS_TOP_Y);
  });

  it('moves both arms softly from frame to frame', () => {
    for (let frame = 0; frame < AFTER_END; frame++) {
      const a = hidingBrushArms(frame);
      const b = hidingBrushArms(frame + 1);
      for (const side of ['kiri', 'kanan'] as const) {
        expect(Math.abs(b[side].bahu - a[side].bahu), `${side} shoulder at frame ${frame}`).toBeLessThan(MAX_ARM_STEP_DEG);
        expect(Math.abs(b[side].siku - a[side].siku), `${side} elbow at frame ${frame}`).toBeLessThan(MAX_ARM_STEP_DEG);
      }
    }
  });
});

describe('hidingLook', () => {
  it('tilts the head towards each glance and looks down at the pillow in between', () => {
    expect(hidingLook(20).headTiltDeg).toBeGreaterThan(0);
    expect(hidingLook(48).headTiltDeg).toBeLessThan(0);
    expect(hidingLook(BRUSH_RELEASE_FRAME).gazeY).toBeCloseTo(PILLOW_GAZE_DOWN);
  });

  it('looks up, satisfied, once the pillow is patted neat', () => {
    expect(hidingLook(AFTER_END).gazeY).toBeCloseTo(0);
    expect(hidingLook(AFTER_END).gazeX).toBe(0);
  });
});
