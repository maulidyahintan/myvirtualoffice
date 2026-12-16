import { describe, expect, it } from 'vitest';
import { armEnd, type Point } from './interactions';
import type { ArmPose } from './motion';
import {
  CHILD_COVER_RIG,
  COVER_RAISE_FRAMES,
  COVER_START_FRAMES,
  MOTHER_COVER_RIG,
  NOD_COUNT,
  NOD_FRAMES,
  NODS_START,
  YAWN_EYELID,
  coverAmount,
  coverMouthArms,
  nodDropPx,
  yawnEyelid,
  type CoverRig,
} from './coveringMouth';

const RIGS: [string, CoverRig][] = [
  ['Mother', MOTHER_COVER_RIG],
  ['Mamas', CHILD_COVER_RIG],
];
const COVERED_FRAME = COVER_START_FRAMES + COVER_RAISE_FRAMES + 10;
const END_FRAME = NODS_START + NOD_FRAMES * NOD_COUNT + 60;

/** Palm centre of the mirrored right arm on screen. */
function palm(pose: ArmPose, rig: CoverRig): Point {
  const end = armEnd(rig.shoulder, pose, rig.upperArm, rig.forearmToPalm);
  return { x: 2 * rig.shoulder.x - end.x, y: end.y };
}

const step = (a: ArmPose, b: ArmPose): number => Math.max(Math.abs(a.bahu - b.bahu), Math.abs(a.siku - b.siku));

describe('coveringMouth', () => {
  it.each(RIGS)('%s starts with the hand resting and ends resting again', (_, rig) => {
    expect(coverMouthArms(0, rig).kanan).toEqual(rig.rest);
    expect(coverMouthArms(END_FRAME, rig).kanan).toEqual(rig.rest);
    expect(coverAmount(END_FRAME)).toBe(0);
  });

  it.each(RIGS)('%s holds the palm right in front of the mouth', (_, rig) => {
    expect(coverAmount(COVERED_FRAME)).toBe(1);
    const hand = palm(coverMouthArms(COVERED_FRAME, rig).kanan, rig);
    expect(hand.x).toBeCloseTo(rig.mouth.x, 3);
    expect(hand.y).toBeCloseTo(rig.mouth.y, 3);
  });

  it.each(RIGS)('%s keeps the elbow below the hand while covering, the arm folded naturally', (_, rig) => {
    const pose = coverMouthArms(COVERED_FRAME, rig).kanan;
    const elbow = armEnd(rig.shoulder, pose, rig.upperArm, 0);
    expect(elbow.y).toBeGreaterThan(rig.mouth.y);
    expect(elbow.y).toBeGreaterThan(rig.shoulder.y);
  });

  it.each(RIGS)('%s keeps the other arm still', (_, rig) => {
    for (let f = 0; f < END_FRAME; f += 9) expect(coverMouthArms(f, rig).kiri).toEqual(rig.otherArm);
  });

  it.each(RIGS)('%s moves the arm gently, without jerks from frame to frame', (_, rig) => {
    for (let f = 0; f < END_FRAME; f++) expect(step(coverMouthArms(f, rig).kanan, coverMouthArms(f + 1, rig).kanan)).toBeLessThan(8);
  });

  it('half closes the eyes only while the hand covers the mouth', () => {
    expect(yawnEyelid(0)).toBe(0);
    expect(yawnEyelid(COVERED_FRAME)).toBeCloseTo(YAWN_EYELID);
    expect(yawnEyelid(NODS_START)).toBe(0);
  });

  it.each(RIGS)('%s nods twice softly only after the hand is down', (_, rig) => {
    expect(nodDropPx(COVERED_FRAME, rig)).toBe(0);
    expect(nodDropPx(NODS_START + NOD_FRAMES / 2, rig)).toBeCloseTo(rig.nodDepthPx);
    expect(nodDropPx(NODS_START + NOD_FRAMES, rig)).toBeCloseTo(0);
    expect(nodDropPx(NODS_START + NOD_FRAMES * 1.5, rig)).toBeCloseTo(rig.nodDepthPx);
    expect(nodDropPx(END_FRAME, rig)).toBe(0);
    for (let f = 0; f < END_FRAME; f++) {
      expect(nodDropPx(f, rig)).toBeGreaterThanOrEqual(0);
      expect(Math.abs(nodDropPx(f + 1, rig) - nodDropPx(f, rig))).toBeLessThan(1);
    }
  });
});
