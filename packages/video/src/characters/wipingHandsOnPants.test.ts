import { describe, expect, it } from 'vitest';
import { RUN_DISTANCE_PX, RUN_FRAMES, runHome } from './slippingPaper';
import { rightArmGrip } from './stackingBlocks';
import {
  PALM_DOWN_PX,
  PALM_INWARD_PX,
  REACH_END,
  RELEASE_END,
  RUN_START,
  SLOUCH_PX,
  STROKE_FRAMES,
  STROKE_PX,
  TURN_END,
  WIPE_END,
  palmDirt,
  pantsStain,
  runOff,
  runningOffHome,
  stoopShare,
  strokeOffsetPx,
  wipeBodyTransform,
  wipeLook,
  wipingArms,
} from './wipingHandsOnPants';

const frames = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const SHOULDER = { x: 164, y: 216 };
const RUN_END = RUN_START + RUN_FRAMES;

describe('wiping the muddy hands on the trousers', () => {
  it('lays both palms on the thighs, a little inwards and low, once the reach is done', () => {
    const grip = rightArmGrip(wipingArms(REACH_END).kanan);
    expect(grip.x).toBeCloseTo(SHOULDER.x - PALM_INWARD_PX, 0);
    expect(grip.y).toBeCloseTo(SHOULDER.y + PALM_DOWN_PX, 0);
    expect(wipingArms(REACH_END).kiri).toEqual(wipingArms(REACH_END).kanan);
  });

  it('rubs the palms up and down in turns while wiping, then rests them again', () => {
    const quarter = REACH_END + STROKE_FRAMES / 4;
    expect(strokeOffsetPx(quarter, 1)).toBeCloseTo(STROKE_PX);
    expect(strokeOffsetPx(quarter, -1)).toBeCloseTo(-STROKE_PX);
    expect(strokeOffsetPx(WIPE_END, 1)).toBeCloseTo(0);
    expect(strokeOffsetPx(RELEASE_END, 1)).toBe(0);
    const right = rightArmGrip(wipingArms(quarter).kanan);
    const left = rightArmGrip(wipingArms(quarter).kiri);
    expect(right.y - left.y).toBeCloseTo(2 * STROKE_PX, 0);
  });

  it('moves the arms softly, never jumping between frames', () => {
    for (const f of frames(0, RUN_END)) {
      for (const side of ['kiri', 'kanan'] as const) {
        const now = wipingArms(f)[side];
        const next = wipingArms(f + 1)[side];
        expect(Math.abs(next.bahu - now.bahu)).toBeLessThan(6);
        expect(Math.abs(next.siku - now.siku)).toBeLessThan(6);
      }
    }
  });

  it('stoops over the hands while wiping and stands upright again before running', () => {
    expect(stoopShare(0)).toBe(0);
    expect(wipeLook(REACH_END).shoulderDropPx).toBeCloseTo(SLOUCH_PX);
    expect(wipeLook(WIPE_END - 1).gazeY).toBeGreaterThan(0.8);
    expect(stoopShare(RELEASE_END)).toBeCloseTo(0);
  });

  it('smudges the trousers with soil while the palms get cleaner, and the stain stays', () => {
    expect(pantsStain(0)).toBe(0);
    expect(palmDirt(0)).toBe(1);
    expect(pantsStain(WIPE_END)).toBeCloseTo(1);
    expect(palmDirt(WIPE_END)).toBeLessThan(0.5);
    expect(pantsStain(RUN_END)).toBeCloseTo(1);
    for (const f of frames(0, WIPE_END)) expect(pantsStain(f + 1)).toBeGreaterThanOrEqual(pantsStain(f));
  });

  it('turns the eyes to the way home (screen left) before running off', () => {
    expect(wipeLook(RELEASE_END).gazeX).toBeCloseTo(0);
    expect(wipeLook(TURN_END).gazeX).toBeCloseTo(-1);
  });

  it('stays in place while wiping, then runs off to the screen left and fades away', () => {
    expect(runOff(RUN_START - 1)).toEqual({ offsetPx: 0, hopPx: 0, strideDeg: 0, opacity: 1 });
    expect(wipeBodyTransform(WIPE_END)).toBe('translate(0 0)');
    expect(runOff(RUN_END).offsetPx).toBeCloseTo(-RUN_DISTANCE_PX);
    expect(runOff(RUN_END).opacity).toBeCloseTo(0);
  });

  it('gives the shadow the run home of both running-off actions and none for others', () => {
    expect(runningOffHome('wiping-hands-on-pants', RUN_END)).toEqual(runOff(RUN_END));
    expect(runningOffHome('slipping-paper-under-door', 100)).toEqual(runHome(100));
    expect(runningOffHome('waving-goodbye', 100)).toBeNull();
    expect(runningOffHome(undefined, 100)).toBeNull();
  });
});
