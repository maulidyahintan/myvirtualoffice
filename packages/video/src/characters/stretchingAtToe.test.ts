import { describe, expect, it } from 'vitest';
import {
  ASLEEP_FRAME,
  BLANKET_LEFT,
  BLANKET_RIGHT,
  CURL_START_FRAME,
  EMERGED_FRAME,
  HIDDEN_FRAMES,
  HIDDEN_X_PX,
  RUB_PERIOD_FRAMES,
  RUB_START_FRAME,
  RUB_TILT_DEG,
  STRETCH_END_FRAME,
  STRETCH_PAW_REACH_PX,
  STRETCH_X_PX,
  SWISH_DEG,
  TOE,
  TOE_BEND_DEG,
  blanketControlY,
  rubWave,
  stretchAmount,
  stretchAtToePose,
  toeBendDeg,
} from './stretchingAtToe';

/** Mochi's rig (rig px): floor, centre, the ear tips and head, and the body's half-width. */
const FLOOR_Y = 392;
const CENTER_X = 120;
const EAR_TIPS = [
  { x: 70, y: 158 },
  { x: 170, y: 158 },
];
const HEAD = { y: 232, rx: 66, ry: 55 };
const BODY_RADIUS_X = 72;
/** Biggest change between two frames that still looks soft (rig px or degrees). */
const MAX_STEP = 7;
const CURVE_SAMPLES = 400;

/** A point of Mochi's rig after the action's offset and scaling around the floor. */
function placed(point: { x: number; y: number }, frame: number): { x: number; y: number } {
  const pose = stretchAtToePose(frame);
  return { x: CENTER_X + pose.x + (point.x - CENTER_X) * pose.scaleX, y: FLOOR_Y - (FLOOR_Y - point.y) * pose.scaleY };
}

/** Height of the blanket's top curve at a given x (sampled cubic with both control points at one height). */
function blanketTopAt(x: number, frame: number): number {
  const controlY = blanketControlY(frame);
  let best = { gap: Infinity, y: 0 };
  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const t = i / CURVE_SAMPLES;
    const leftWeight = (1 - t) ** 3 + 3 * (1 - t) ** 2 * t;
    const rightWeight = 1 - leftWeight;
    const curveX = BLANKET_LEFT.x * leftWeight + BLANKET_RIGHT.x * rightWeight;
    const curveY = BLANKET_LEFT.y * (1 - t) ** 3 + controlY * 3 * (1 - t) * t + BLANKET_RIGHT.y * t ** 3;
    const gap = Math.abs(curveX - x);
    if (gap < best.gap) best = { gap, y: curveY };
  }
  return best.y;
}

describe('stretching and rubbing Mamas toe', () => {
  it('starts crouched and hidden under the heaped end of the blanket', () => {
    for (let frame = 0; frame <= HIDDEN_FRAMES; frame++) {
      expect(stretchAtToePose(frame).x).toBe(HIDDEN_X_PX);
      for (const tip of EAR_TIPS) {
        const ear = placed(tip, frame);
        expect(blanketTopAt(ear.x, frame)).toBeLessThan(ear.y);
      }
      const pose = stretchAtToePose(frame);
      expect(CENTER_X + pose.x + BODY_RADIUS_X * pose.scaleX).toBeLessThan(BLANKET_RIGHT.x);
    }
  });

  it('crawls out to the right and the blanket sinks down over the legs', () => {
    expect(stretchAtToePose(HIDDEN_FRAMES + 5).step).not.toBeNull();
    expect(stretchAtToePose(EMERGED_FRAME).x).toBe(STRETCH_X_PX);
    expect(blanketControlY(EMERGED_FRAME)).toBeGreaterThan(blanketControlY(0));
  });

  it('stretches long and low with the front paw reaching out, then stands up again', () => {
    const middle = Math.round((EMERGED_FRAME + STRETCH_END_FRAME) / 2);
    const stretched = stretchAtToePose(middle);
    expect(stretchAmount(middle)).toBe(1);
    expect(stretched.scaleX).toBeGreaterThan(1.2);
    expect(stretched.scaleY).toBeLessThan(0.9);
    expect(stretched.bodyTiltDeg).toBeLessThan(0);
    expect(stretched.frontPaw.dx).toBe(-STRETCH_PAW_REACH_PX);
    expect(stretched.step).toBeNull();
    expect(stretchAmount(STRETCH_END_FRAME)).toBe(0);
  });

  it('swishes the tail both ways while stretching', () => {
    const wags = Array.from({ length: STRETCH_END_FRAME - EMERGED_FRAME }, (_, i) => stretchAtToePose(EMERGED_FRAME + i).tailWagDeg);
    expect(Math.max(...wags)).toBeGreaterThan(SWISH_DEG / 2);
    expect(Math.min(...wags)).toBeLessThan(-SWISH_DEG / 2);
  });

  it('walks back and rubs its head against the big toe twice, the toe bending each time', () => {
    const deepest = RUB_START_FRAME + RUB_PERIOD_FRAMES / 2;
    const pose = stretchAtToePose(deepest);
    expect(pose.lookX).toBe(-1);
    expect(pose.headTiltDeg).toBeCloseTo(-RUB_TILT_DEG);
    expect(toeBendDeg(deepest)).toBeCloseTo(TOE_BEND_DEG);
    const headCenter = placed({ x: CENTER_X, y: HEAD.y + pose.headBowPx }, deepest);
    expect(headCenter.x - HEAD.rx * pose.scaleX).toBeLessThanOrEqual(TOE.x + TOE.radius);
    expect(Math.abs(headCenter.y - TOE.y)).toBeLessThan(HEAD.ry * pose.scaleY);
    const peaks = Array.from({ length: CURL_START_FRAME - RUB_START_FRAME }, (_, i) => RUB_START_FRAME + i).filter(
      (frame) => rubWave(frame) > rubWave(frame - 1) && rubWave(frame) >= rubWave(frame + 1),
    );
    expect(peaks).toHaveLength(2);
  });

  it('leaves the toe still outside the rubbing', () => {
    for (const frame of [0, EMERGED_FRAME, STRETCH_END_FRAME, CURL_START_FRAME + 1, ASLEEP_FRAME]) expect(toeBendDeg(frame)).toBe(0);
  });

  it('curls up asleep at the end and stays asleep', () => {
    expect(stretchAtToePose(CURL_START_FRAME).asleep).toBe(0);
    expect(stretchAtToePose(ASLEEP_FRAME).asleep).toBe(1);
    expect(stretchAtToePose(ASLEEP_FRAME + 300).asleep).toBe(1);
  });

  it('moves softly without jumps between frames', () => {
    for (let frame = 1; frame <= ASLEEP_FRAME + 30; frame++) {
      const before = stretchAtToePose(frame - 1);
      const now = stretchAtToePose(frame);
      expect(Math.abs(now.x - before.x)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.headBowPx - before.headBowPx)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.headTiltDeg - before.headTiltDeg)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.tailWagDeg - before.tailWagDeg)).toBeLessThan(MAX_STEP);
      expect(Math.abs(now.asleep - before.asleep)).toBeLessThan(0.1);
      expect(Math.abs(blanketControlY(frame) - blanketControlY(frame - 1))).toBeLessThan(MAX_STEP);
    }
  });
});
