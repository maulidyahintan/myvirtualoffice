import { describe, expect, it } from 'vitest';
import {
  BEAM_TILT_DEG,
  LIGHT_FADE_FRAMES,
  LIGHT_ON_FRAME,
  PRESS_FRAMES,
  PRESS_START_FRAME,
  RAISE_FRAMES,
  beamAngle,
  beamDirection,
  beamGlow,
  buttonPress,
  flashlightArm,
  flashlightArms,
  flashlightRaise,
} from './flashlightMotion';

describe('flashlightMotion', () => {
  it('raises the arm smoothly from the chest to pointing and then holds it', () => {
    expect(flashlightRaise(0)).toBe(0);
    expect(flashlightRaise(RAISE_FRAMES / 2)).toBeCloseTo(0.5);
    expect(flashlightRaise(RAISE_FRAMES)).toBe(1);
    expect(flashlightRaise(RAISE_FRAMES * 3)).toBe(1);
  });

  it('stretches the arm away from the body once raised', () => {
    expect(flashlightArm(RAISE_FRAMES).bahu).toBeGreaterThan(flashlightArm(0).bahu);
    expect(flashlightArm(RAISE_FRAMES).siku).toBeGreaterThan(flashlightArm(0).siku);
  });

  it('presses the button once, after the arm is raised, and lets it come back up', () => {
    expect(PRESS_START_FRAME).toBeGreaterThanOrEqual(RAISE_FRAMES);
    expect(buttonPress(PRESS_START_FRAME)).toBe(0);
    expect(buttonPress(PRESS_START_FRAME + PRESS_FRAMES / 2)).toBeCloseTo(1);
    expect(buttonPress(PRESS_START_FRAME + PRESS_FRAMES)).toBe(0);
    expect(buttonPress(PRESS_START_FRAME + PRESS_FRAMES * 4)).toBe(0);
  });

  it('keeps the light off until the button is pressed, then fades it in without flicker', () => {
    expect(beamGlow(0)).toBe(0);
    expect(beamGlow(LIGHT_ON_FRAME)).toBe(0);
    let previous = 0;
    for (let f = LIGHT_ON_FRAME; f <= LIGHT_ON_FRAME + LIGHT_FADE_FRAMES; f++) {
      expect(beamGlow(f)).toBeGreaterThanOrEqual(previous);
      previous = beamGlow(f);
    }
    expect(beamGlow(LIGHT_ON_FRAME + LIGHT_FADE_FRAMES * 5)).toBe(1);
  });

  it('points the beam a little downwards with only a small, slow sway', () => {
    for (let f = 0; f < 200; f += 5) {
      expect(beamAngle(f)).toBeGreaterThan(BEAM_TILT_DEG - 3);
      expect(beamAngle(f)).toBeLessThan(BEAM_TILT_DEG + 3);
      expect(Math.abs(beamAngle(f + 1) - beamAngle(f))).toBeLessThan(0.5);
    }
  });

  it('aims towards where Mother looks, to the right by default', () => {
    expect(beamDirection(1)).toBe(1);
    expect(beamDirection(0)).toBe(1);
    expect(beamDirection(-1)).toBe(-1);
  });

  it('holds the flashlight in the arm on the side of the child', () => {
    const rest = { bahu: -12, siku: -42 };
    expect(flashlightArms(RAISE_FRAMES, 1, rest).kiri).toEqual(rest);
    expect(flashlightArms(RAISE_FRAMES, 1, rest).kanan).toEqual(flashlightArm(RAISE_FRAMES));
    expect(flashlightArms(RAISE_FRAMES, -1, rest).kanan).toEqual(rest);
    expect(flashlightArms(RAISE_FRAMES, -1, rest).kiri).toEqual(flashlightArm(RAISE_FRAMES));
  });
});
