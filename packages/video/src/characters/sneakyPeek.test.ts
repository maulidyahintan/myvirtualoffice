import { describe, expect, it } from 'vitest';
import { frontPalm } from './scratchingHead';
import {
  BOX,
  BOX_GAZE_DOWN,
  LID_LIFT_START_FRAME,
  LID_OPEN_DEG,
  PEEK_CYCLE_FRAMES,
  PEEK_DUCK_PX,
  glanceX,
  lidAngle,
  lidGrip,
  lidOpen,
  peekArms,
  peekLook,
  treatGlow,
} from './sneakyPeek';

/** Palm radius of the child's hand (rig px): the palm touches a spot when it is this close. */
const PALM_RADIUS = 13;
const FRONT_SHOULDER = { x: 164, y: 216 };
const MIRRORED_BACK_SHOULDER = { x: 164, y: 216 };
const BODY_CENTRE_X = 120;
/** Largest change between two frames that still looks smooth (degrees, gaze units). */
const MAX_ARM_STEP_DEG = 4;
const MAX_GAZE_STEP = 0.2;

describe('glanceX', () => {
  it('starts with the eyes on the box, then glances right and then left', () => {
    expect(glanceX(0)).toBeCloseTo(0);
    expect(glanceX(20)).toBeCloseTo(1);
    expect(glanceX(44)).toBeCloseTo(-1);
    expect(glanceX(70)).toBeCloseTo(0);
  });

  it('repeats every round and turns smoothly, never jerking', () => {
    expect(glanceX(20 + PEEK_CYCLE_FRAMES)).toBeCloseTo(glanceX(20));
    for (let frame = 0; frame < 3 * PEEK_CYCLE_FRAMES; frame++) {
      expect(Math.abs(glanceX(frame + 1) - glanceX(frame))).toBeLessThan(MAX_GAZE_STEP);
    }
  });
});

describe('lidOpen', () => {
  it('keeps the lid shut while he first looks around', () => {
    for (let frame = 0; frame <= LID_LIFT_START_FRAME; frame++) expect(lidOpen(frame)).toBe(0);
  });

  it('opens the lid half way in the first round and fully in the second', () => {
    expect(lidOpen(PEEK_CYCLE_FRAMES)).toBeCloseTo(0.5);
    expect(lidOpen(2 * PEEK_CYCLE_FRAMES)).toBeCloseTo(1);
    expect(lidOpen(10 * PEEK_CYCLE_FRAMES)).toBe(1);
  });

  it('never closes again and only moves while he looks at the box', () => {
    for (let frame = 0; frame < 3 * PEEK_CYCLE_FRAMES; frame++) {
      const step = lidOpen(frame + 1) - lidOpen(frame);
      expect(step).toBeGreaterThanOrEqual(0);
      if (step > 0) expect(Math.abs(glanceX(frame))).toBeLessThan(0.05);
    }
  });

  it('turns the opening into a lid angle up to the fully open one', () => {
    expect(lidAngle(0)).toBe(0);
    expect(lidAngle(2 * PEEK_CYCLE_FRAMES)).toBeCloseTo(LID_OPEN_DEG);
  });
});

describe('peekArms', () => {
  it('keeps the front palm on the edge of the lid as it lifts', () => {
    for (let frame = 0; frame < 2 * PEEK_CYCLE_FRAMES; frame++) {
      const palm = frontPalm(peekArms(frame).kanan, FRONT_SHOULDER);
      const grip = lidGrip(frame);
      expect(Math.hypot(palm.x - grip.x, palm.y - grip.y)).toBeLessThan(PALM_RADIUS);
    }
  });

  it('lifts the gripped edge from the box top upwards', () => {
    expect(lidGrip(0).y).toBeGreaterThan(BOX.top - PALM_RADIUS);
    expect(lidGrip(2 * PEEK_CYCLE_FRAMES).y).toBeLessThan(lidGrip(0).y - 40);
  });

  it('rests the back palm on the left side of the box', () => {
    const mirroredPalm = frontPalm(peekArms(0).kiri, MIRRORED_BACK_SHOULDER);
    const palmX = 2 * BODY_CENTRE_X - mirroredPalm.x;
    expect(palmX).toBeGreaterThan(BOX.left - PALM_RADIUS);
    expect(palmX).toBeLessThan(BOX.left + PALM_RADIUS);
    expect(mirroredPalm.y).toBeGreaterThan(BOX.top);
    expect(mirroredPalm.y).toBeLessThan(BOX.top + BOX.height);
  });

  it('moves the lifting arm softly from frame to frame', () => {
    for (let frame = 0; frame < 2 * PEEK_CYCLE_FRAMES; frame++) {
      const a = peekArms(frame).kanan;
      const b = peekArms(frame + 1).kanan;
      expect(Math.abs(b.bahu - a.bahu)).toBeLessThan(MAX_ARM_STEP_DEG);
      expect(Math.abs(b.siku - a.siku)).toBeLessThan(MAX_ARM_STEP_DEG);
    }
  });
});

describe('peekLook', () => {
  it('looks down at the box and tilts the head towards each glance', () => {
    expect(peekLook(0).gazeY).toBeCloseTo(BOX_GAZE_DOWN);
    expect(peekLook(20).gazeY).toBeCloseTo(0);
    expect(peekLook(20).headTiltDeg).toBeGreaterThan(0);
    expect(peekLook(44).headTiltDeg).toBeLessThan(0);
  });

  it('ducks to peek in only once the lid is open and he looks at the box', () => {
    expect(peekLook(0).headDuckPx).toBe(0);
    expect(peekLook(2 * PEEK_CYCLE_FRAMES).headDuckPx).toBeCloseTo(PEEK_DUCK_PX);
    expect(peekLook(2 * PEEK_CYCLE_FRAMES + 20).headDuckPx).toBeCloseTo(0);
  });
});

describe('treatGlow', () => {
  it('fades in softly with the opening lid', () => {
    expect(treatGlow(0)).toBe(0);
    expect(treatGlow(PEEK_CYCLE_FRAMES)).toBeGreaterThan(0);
    expect(treatGlow(2 * PEEK_CYCLE_FRAMES)).toBeGreaterThan(treatGlow(PEEK_CYCLE_FRAMES));
  });
});
