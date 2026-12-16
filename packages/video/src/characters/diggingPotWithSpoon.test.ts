import { describe, expect, it } from 'vitest';
import { CROUCH_DEPTH_PX, CROUCH_DOWN_END } from './puttingToysAway';
import { rightArmGrip } from './stackingBlocks';
import {
  AIM_END,
  DIG_POINT,
  POT,
  POT_RIM_Y,
  RAISE_END,
  RAISE_START,
  SOIL_Y,
  SPOON_TIP,
  TOUCH_FRAME,
  digCrouchPx,
  digLook,
  diggingArms,
  spoonTip,
} from './diggingPotWithSpoon';

const DONE = Number.POSITIVE_INFINITY;
/** Accuracy of the arm solver when the target is within reach (rig px). */
const REACH_TOLERANCE_PX = 0.5;

/** Where the drawn spoon tip really ends up, from the solved arm and the squat. */
function drawnTip(elapsed: number) {
  const grip = rightArmGrip(diggingArms(elapsed).kanan);
  return { x: grip.x + SPOON_TIP.x, y: grip.y + SPOON_TIP.y + digCrouchPx(elapsed) };
}

describe('digCrouchPx', () => {
  it('squats down at the start and stays squatting to the end', () => {
    expect(digCrouchPx(0)).toBe(0);
    expect(digCrouchPx(CROUCH_DOWN_END)).toBe(CROUCH_DEPTH_PX);
    expect(digCrouchPx(TOUCH_FRAME)).toBe(CROUCH_DEPTH_PX);
    expect(digCrouchPx(DONE)).toBe(CROUCH_DEPTH_PX);
  });
});

describe('spoonTip', () => {
  it('raises the spoon above the soil before lowering it', () => {
    expect(spoonTip(RAISE_END).y).toBeLessThan(SOIL_Y - 20);
    expect(spoonTip(AIM_END).y).toBeLessThan(SOIL_Y - 20);
    expect(spoonTip(RAISE_START).y).toBeGreaterThan(spoonTip(RAISE_END).y);
  });

  it('never goes below the soil surface, so the spoon only just touches it', () => {
    for (let e = RAISE_END; e <= TOUCH_FRAME + 60; e++) expect(spoonTip(e).y).toBeLessThanOrEqual(SOIL_Y);
  });

  it('ends with the tip resting on the soil inside the pot, also without a known start', () => {
    expect(spoonTip(TOUCH_FRAME)).toEqual(DIG_POINT);
    expect(spoonTip(DONE)).toEqual(DIG_POINT);
    expect(Math.abs(DIG_POINT.x - POT.centerX)).toBeLessThan(POT.topWidth / 2);
    expect(DIG_POINT.y).toBeGreaterThan(POT_RIM_Y);
  });

  it('moves gently, without jumps', () => {
    for (let e = 1; e <= TOUCH_FRAME + 10; e++) {
      const a = spoonTip(e - 1);
      const b = spoonTip(e);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(5);
    }
  });
});

describe('diggingArms', () => {
  it('puts the drawn spoon tip where the motion says, from raising to touching the soil', () => {
    for (const e of [RAISE_END, AIM_END, (AIM_END + TOUCH_FRAME) / 2, TOUCH_FRAME]) {
      const drawn = drawnTip(e);
      const planned = spoonTip(e);
      expect(Math.abs(drawn.x - planned.x)).toBeLessThan(REACH_TOLERANCE_PX);
      expect(Math.abs(drawn.y - planned.y)).toBeLessThan(REACH_TOLERANCE_PX);
    }
  });

  it('rests the back hand on the knee in the squat', () => {
    expect(diggingArms(DONE).kiri).toEqual({ bahu: -6, siku: -50 });
  });
});

describe('digLook', () => {
  it('looks down at the pot on his right and bows the head a little while squatting', () => {
    const look = digLook(DONE);
    expect(look.gazeX).toBeGreaterThan(0);
    expect(look.gazeY).toBeGreaterThan(0);
    expect(look.headTiltDeg).toBeGreaterThan(0);
    expect(look.headDropPx).toBeGreaterThan(0);
  });

  it('starts upright before the squat', () => {
    expect(digLook(0).headTiltDeg).toBe(0);
  });
});
