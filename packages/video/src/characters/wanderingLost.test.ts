import { describe, expect, it } from 'vitest';
import {
  DRIP_CYCLE_FRAMES,
  LOOK_AHEAD_FRAME,
  LOOK_LEFT_FRAME,
  LOOK_RIGHT_FRAME,
  MEOW_FRAMES,
  MEOW_START_FRAME,
  TREMBLE_DEG,
  TREMBLE_FRAMES,
  TREMBLE_PX,
  TREMBLE_START_FRAME,
  WALK_FRAMES,
  WALK_START_X_PX,
  drips,
  lookAround,
  meowCue,
  trembleStrength,
  wanderingLostPose,
} from './wanderingLost';

const frames = (count: number) => Array.from({ length: count }, (_, i) => i);
const END = MEOW_START_FRAME + MEOW_FRAMES + 30;

describe('wanderingLostPose', () => {
  it('walks slowly in from the left and then stands still on its spot', () => {
    expect(wanderingLostPose(0).x).toBeCloseTo(WALK_START_X_PX);
    expect(wanderingLostPose(0).step).not.toBeNull();
    expect(wanderingLostPose(WALK_FRAMES).step).toBeNull();
    expect(wanderingLostPose(WALK_FRAMES + 5).x).toBeCloseTo(0);
  });

  it('looks to the left first, then to the right, then ahead again while walking', () => {
    expect(lookAround(0)).toBe(0);
    expect(lookAround(LOOK_RIGHT_FRAME - 1)).toBeCloseTo(-1);
    expect(wanderingLostPose(LOOK_RIGHT_FRAME - 1).headTiltDeg).toBeLessThan(0);
    expect(lookAround(LOOK_AHEAD_FRAME - 1)).toBeCloseTo(1);
    expect(wanderingLostPose(LOOK_AHEAD_FRAME - 1).headTiltDeg).toBeGreaterThan(0);
    expect(LOOK_LEFT_FRAME).toBeLessThan(LOOK_RIGHT_FRAME);
    expect(lookAround(WALK_FRAMES)).toBeCloseTo(0);
  });

  it('turns the head smoothly, without snapping', () => {
    for (const f of frames(END)) expect(Math.abs(lookAround(f + 1) - lookAround(f))).toBeLessThan(0.2);
  });

  it('only trembles after it has stopped walking, and only softly', () => {
    expect(TREMBLE_START_FRAME).toBeGreaterThan(WALK_FRAMES);
    for (const f of frames(END)) {
      const pose = wanderingLostPose(f);
      if (f >= WALK_FRAMES) expect(Math.abs(pose.x)).toBeLessThanOrEqual(TREMBLE_PX);
      expect(Math.abs(pose.tiltDeg)).toBeLessThanOrEqual(TREMBLE_DEG);
    }
    expect(trembleStrength(TREMBLE_START_FRAME + TREMBLE_FRAMES / 2)).toBeCloseTo(1);
    expect(trembleStrength(TREMBLE_START_FRAME + TREMBLE_FRAMES)).toBe(0);
  });

  it('eases into and out of the trembling', () => {
    for (const f of frames(END)) expect(Math.abs(trembleStrength(f + 1) - trembleStrength(f))).toBeLessThan(0.2);
  });

  it('stands a little hunched, as a wet cat does', () => {
    expect(wanderingLostPose(0).scaleY).toBeLessThan(1);
  });
});

describe('meowCue', () => {
  it('shows the small meow only after the trembling, fading in and out', () => {
    expect(MEOW_START_FRAME).toBeGreaterThanOrEqual(TREMBLE_START_FRAME + TREMBLE_FRAMES);
    expect(meowCue(MEOW_START_FRAME - 1).visible).toBe(false);
    const middle = meowCue(MEOW_START_FRAME + MEOW_FRAMES / 2);
    expect(middle.visible).toBe(true);
    expect(middle.opacity).toBeCloseTo(1);
    expect(meowCue(MEOW_START_FRAME + 1).opacity).toBeLessThan(0.2);
    expect(meowCue(MEOW_START_FRAME + MEOW_FRAMES).visible).toBe(false);
  });

  it('floats gently upwards while visible', () => {
    expect(meowCue(MEOW_START_FRAME + MEOW_FRAMES - 2).rise).toBeGreaterThan(meowCue(MEOW_START_FRAME + 2).rise);
  });
});

describe('drips', () => {
  it('keeps water dripping off the fur the whole time', () => {
    for (const f of frames(END)) expect(drips(f).length).toBeGreaterThan(0);
  });

  it('lets each drop fall down to the floor and fade', () => {
    const first = drips(0)[0];
    const later = drips(10)[0];
    expect(later.y).toBeGreaterThan(first.y);
    expect(later.opacity).toBeLessThan(first.opacity);
    for (const d of drips(DRIP_CYCLE_FRAMES / 2)) expect(d.y).toBeLessThanOrEqual(392);
  });
});
