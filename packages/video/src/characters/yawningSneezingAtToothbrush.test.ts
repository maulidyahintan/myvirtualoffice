import { describe, expect, it } from 'vitest';
import {
  BRUSH_WOBBLE_FRAMES,
  SNEEZE_FRAME,
  SNEEZE_JERK_PX,
  SNIFF_BOW_PX,
  SNIFF_START_FRAME,
  SNIFF_X_PX,
  STRETCH_END_FRAME,
  STRETCH_PAW_REACH_PX,
  WHISKER_WIGGLE_FRAMES,
  YAWN_END_FRAME,
  YAWN_START_FRAME,
  brushWobble,
  headBow,
  sneezeWord,
  yawnAmount,
  yawnSneezePose,
  yawnWord,
} from './yawningSneezingAtToothbrush';

const STRETCH_MIDDLE = STRETCH_END_FRAME / 2;
const YAWN_MIDDLE = (YAWN_START_FRAME + YAWN_END_FRAME) / 2;

describe('yawning and sneezing at the toothbrush', () => {
  it('starts standing still in its place with open eyes', () => {
    const pose = yawnSneezePose(0);
    expect(pose.x).toBeCloseTo(0);
    expect(pose.scaleX).toBeCloseTo(1);
    expect(pose.eyesShut).toBe(false);
    expect(pose.yawnOpen).toBe(0);
  });

  it('stretches long and low with the front paw reaching out and the eyes shut', () => {
    const pose = yawnSneezePose(STRETCH_MIDDLE);
    expect(pose.scaleX).toBeGreaterThan(1);
    expect(pose.scaleY).toBeLessThan(1);
    expect(pose.frontPaw.dx).toBeCloseTo(-STRETCH_PAW_REACH_PX);
    expect(pose.eyesShut).toBe(true);
  });

  it('is back to normal size once the stretch is over', () => {
    const pose = yawnSneezePose(STRETCH_END_FRAME);
    expect(pose.scaleX).toBeCloseTo(1);
    expect(pose.scaleY).toBeCloseTo(1);
  });

  it('yawns wide with the head lifted and the eyes shut, then shuts the mouth again', () => {
    const pose = yawnSneezePose(YAWN_MIDDLE);
    expect(pose.yawnOpen).toBeCloseTo(1);
    expect(pose.headBowPx).toBeLessThan(0);
    expect(pose.eyesShut).toBe(true);
    expect(yawnAmount(YAWN_END_FRAME)).toBeCloseTo(0);
  });

  it('shows the Hoaaam word during the yawn only', () => {
    expect(yawnWord(YAWN_MIDDLE).visible).toBe(true);
    expect(yawnWord(YAWN_START_FRAME - 1).visible).toBe(false);
    expect(yawnWord(SNEEZE_FRAME).visible).toBe(false);
  });

  it('walks left up to the brush and stays there, looking at it', () => {
    expect(yawnSneezePose((YAWN_END_FRAME + SNIFF_START_FRAME) / 2).step).not.toBeNull();
    const pose = yawnSneezePose(SNIFF_START_FRAME);
    expect(pose.x).toBeCloseTo(SNIFF_X_PX);
    expect(pose.lookX).toBe(-1);
    expect(yawnSneezePose(SNEEZE_FRAME + 100).x).toBeCloseTo(SNIFF_X_PX);
  });

  it('bows the nose down to the brush and sniffs with small bobs before the sneeze', () => {
    const bows = [SNEEZE_FRAME - 12, SNEEZE_FRAME - 8, SNEEZE_FRAME - 4].map(headBow);
    for (const bow of bows) expect(bow).toBeGreaterThan(SNIFF_BOW_PX - 4);
    expect(new Set(bows.map((b) => b.toFixed(2))).size).toBeGreaterThan(1);
  });

  it('jerks the head back up on the sneeze, then settles to normal', () => {
    const jerk = Math.min(...Array.from({ length: 12 }, (_, i) => headBow(SNEEZE_FRAME + i)));
    expect(jerk).toBeCloseTo(SNEEZE_JERK_PX);
    expect(headBow(SNEEZE_FRAME + 60)).toBeCloseTo(0);
  });

  it('squeezes the eyes shut and looks surprised around the sneeze', () => {
    expect(yawnSneezePose(SNEEZE_FRAME).eyesShut).toBe(true);
    expect(yawnSneezePose(SNEEZE_FRAME).surprised).toBe(true);
    expect(yawnSneezePose(SNEEZE_FRAME + 60).eyesShut).toBe(false);
    expect(yawnSneezePose(SNEEZE_FRAME + 60).surprised).toBe(false);
  });

  it('wiggles the whiskers after the sneeze and lets them rest afterwards', () => {
    const swings = Array.from({ length: 20 }, (_, i) => Math.abs(yawnSneezePose(SNEEZE_FRAME + i).whiskerDeg));
    expect(Math.max(...swings)).toBeGreaterThan(5);
    expect(yawnSneezePose(SNEEZE_FRAME + WHISKER_WIGGLE_FRAMES).whiskerDeg).toBe(0);
  });

  it('pops up the Hatchi word on the sneeze', () => {
    expect(sneezeWord(SNEEZE_FRAME - 1).visible).toBe(false);
    expect(sneezeWord(SNEEZE_FRAME + 10).visible).toBe(true);
  });

  it('wobbles the toothbrush only briefly after the sneeze', () => {
    expect(brushWobble(SNEEZE_FRAME - 1)).toBe(0);
    expect(Math.abs(brushWobble(SNEEZE_FRAME + 3))).toBeGreaterThan(0);
    expect(brushWobble(SNEEZE_FRAME + BRUSH_WOBBLE_FRAMES)).toBe(0);
  });
});
