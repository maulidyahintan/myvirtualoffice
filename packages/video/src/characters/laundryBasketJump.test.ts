import { describe, expect, it } from 'vitest';
import {
  CURLED_FRAME,
  LANDING_FRAME,
  PEAK_FRAME,
  SINK_PX,
  TROT_FRAMES,
  curlProgress,
  laundryJumpPose,
  laundryTailWag,
  type LaundryJumpPose,
} from './laundryBasketJump';

/** Mochi's rig (rig px): floor, bottom of the paws, top of the ears, bottom of the chin, left edge and radius of the body. */
const FLOOR_Y = 392;
const PAW_BOTTOM_Y = 389;
const EAR_TOP_Y = 158;
const CHIN_Y = 287;
const BODY_CENTER_X = 120;
const BODY_RADIUS_X = 72;
/** The basket rim (rig px), as drawn in LaundryBasket.tsx. */
const RIM_Y = 312;
const RIM_LEFT_X = 20;
const RIM_RIGHT_X = 220;
/** Biggest step between two frames that still looks soft (rig px). */
const MAX_STEP_PX = 15;

/** Height on screen (rig px) of a point at rig height `y` once Mochi is posed. */
function posedY(pose: LaundryJumpPose, y: number): number {
  return FLOOR_Y - (FLOOR_Y - y) * pose.scaleY - pose.lift;
}

describe('jumping into a laundry basket', () => {
  it('trots in from the left, in front of the basket', () => {
    const start = laundryJumpPose(0);
    expect(start.insideBasket).toBe(false);
    expect(start.step).not.toBeNull();
    expect(BODY_CENTER_X + BODY_RADIUS_X + start.x).toBeLessThan(RIM_LEFT_X);
  });

  it('only drops inside the basket at the top of the hop, with its paws well above the rim', () => {
    expect(laundryJumpPose(PEAK_FRAME - 1).insideBasket).toBe(false);
    const peak = laundryJumpPose(Math.ceil(PEAK_FRAME));
    expect(peak.insideBasket).toBe(true);
    expect(posedY(peak, PAW_BOTTOM_Y)).toBeLessThan(RIM_Y);
  });

  it('is already over the basket when its paws sink below the rim', () => {
    for (let frame = Math.ceil(PEAK_FRAME); frame <= LANDING_FRAME; frame++) {
      const pose = laundryJumpPose(frame);
      if (posedY(pose, PAW_BOTTOM_Y) < RIM_Y) continue;
      const left = BODY_CENTER_X - BODY_RADIUS_X * pose.scaleX + pose.x;
      const right = BODY_CENTER_X + BODY_RADIUS_X * pose.scaleX + pose.x;
      expect(left).toBeGreaterThanOrEqual(RIM_LEFT_X);
      expect(right).toBeLessThanOrEqual(RIM_RIGHT_X);
    }
  });

  it('moves softly without jumps between frames', () => {
    for (let frame = 1; frame <= CURLED_FRAME; frame++) {
      const before = laundryJumpPose(frame - 1);
      const now = laundryJumpPose(frame);
      expect(Math.abs(now.x - before.x)).toBeLessThan(MAX_STEP_PX);
      expect(Math.abs(now.lift - before.lift)).toBeLessThan(MAX_STEP_PX);
    }
  });

  it('settles low in the basket so only the head pokes out over the rim', () => {
    const curled = laundryJumpPose(CURLED_FRAME);
    expect(curled.lift).toBe(-SINK_PX);
    expect(curled.x).toBe(0);
    expect(posedY(curled, EAR_TOP_Y)).toBeLessThan(RIM_Y);
    expect(posedY(curled, CHIN_Y) + curled.headBowPx).toBeGreaterThan(RIM_Y - MAX_STEP_PX);
    expect(posedY(curled, PAW_BOTTOM_Y)).toBeGreaterThan(RIM_Y);
  });

  it('curls up rounder and lower only after landing, then stays curled', () => {
    expect(curlProgress(LANDING_FRAME)).toBe(0);
    expect(curlProgress(CURLED_FRAME)).toBe(1);
    const curled = laundryJumpPose(CURLED_FRAME);
    expect(curled.scaleY).toBeLessThan(1);
    expect(curled.scaleX).toBeGreaterThan(1);
    expect(laundryJumpPose(CURLED_FRAME + 300)).toEqual({ ...curled, eyesShut: true });
  });

  it('closes its eyes contentedly once, a while after curling up, and keeps them shut', () => {
    expect(laundryJumpPose(CURLED_FRAME).eyesShut).toBe(false);
    const shutFrom = Array.from({ length: 200 }, (_, frame) => laundryJumpPose(frame).eyesShut).indexOf(true);
    expect(shutFrom).toBeGreaterThan(CURLED_FRAME);
    for (let frame = shutFrom; frame < shutFrom + 100; frame++) expect(laundryJumpPose(frame).eyesShut).toBe(true);
  });

  it('keeps the tail still while trotting and hopping', () => {
    for (let frame = 0; frame <= LANDING_FRAME; frame++) expect(laundryTailWag(frame)).toBe(0);
    expect(laundryJumpPose(TROT_FRAMES).step).toBeNull();
  });

  it('raises the tail over the rim and sways it slowly once curled up', () => {
    const sways = Array.from({ length: 90 }, (_, i) => laundryTailWag(CURLED_FRAME + i));
    for (const sway of sways) expect(sway).toBeLessThan(0);
    expect(Math.max(...sways) - Math.min(...sways)).toBeGreaterThan(10);
    for (let frame = LANDING_FRAME + 1; frame < CURLED_FRAME + 90; frame++) {
      expect(Math.abs(laundryTailWag(frame) - laundryTailWag(frame - 1))).toBeLessThan(1);
    }
  });
});
