import { describe, expect, it } from 'vitest';
import { rightArmGrip } from './stackingBlocks';
import {
  BOX,
  CROUCH_DEPTH_PX,
  CROUCH_DOWN_END,
  LID_CLOSED,
  LID_CLOSE_START,
  NOD_END,
  STAND_END,
  TOYS,
  TOYS_DONE,
  TOY_CYCLE_FRAMES,
  crouchLegs,
  crouchPx,
  dropPoint,
  handPoint,
  heldToy,
  lidClosing,
  pickPoint,
  tidyLook,
  tidyingArms,
  toyPlace,
} from './puttingToysAway';

const DONE = Number.POSITIVE_INFINITY;
/** The middle of the moment the fingers hold the toy on the floor, and the moment it is let go in the box. */
const gripFrame = (index: number) => CROUCH_DOWN_END + index * TOY_CYCLE_FRAMES + 0.41 * TOY_CYCLE_FRAMES;
const releaseFrame = (index: number) => CROUCH_DOWN_END + index * TOY_CYCLE_FRAMES + 0.86 * TOY_CYCLE_FRAMES;

/** Where the drawn hand really ends up, the squat included. */
function drawnHand(elapsed: number) {
  const grip = rightArmGrip(tidyingArms(elapsed).kanan);
  return { x: grip.x, y: grip.y + crouchPx(elapsed) };
}

describe('crouchPx', () => {
  it('starts standing, squats down, stays low while tidying and stands up after closing the lid', () => {
    expect(crouchPx(0)).toBe(0);
    expect(crouchPx(CROUCH_DOWN_END)).toBe(CROUCH_DEPTH_PX);
    expect(crouchPx((CROUCH_DOWN_END + LID_CLOSED) / 2)).toBe(CROUCH_DEPTH_PX);
    expect(crouchPx(STAND_END)).toBe(0);
    expect(crouchPx(DONE)).toBe(0);
  });

  it('moves the body smoothly, without jumps', () => {
    for (let e = 1; e <= NOD_END; e++) expect(Math.abs(crouchPx(e) - crouchPx(e - 1))).toBeLessThan(5);
  });
});

describe('toys', () => {
  it('picks the car first, then the block, then the wooden elephant', () => {
    expect(TOYS.map((t) => t.kind)).toEqual(['toy-car', 'block', 'toy-elephant']);
    expect(heldToy(gripFrame(0) + 4)?.kind).toBe('toy-car');
    expect(heldToy(gripFrame(1) + 4)?.kind).toBe('block');
    expect(heldToy(gripFrame(2) + 4)?.kind).toBe('toy-elephant');
  });

  it('keeps every toy on the floor until it is picked up and in the box once it is let go', () => {
    TOYS.forEach((_, i) => {
      expect(toyPlace(i, 0)).toBe('floor');
      expect(toyPlace(i, releaseFrame(i) + 1)).toBe('box');
      expect(toyPlace(i, DONE)).toBe('box');
    });
    expect(heldToy(DONE)).toBeNull();
  });

  it('sets every toy down inside the box walls', () => {
    for (const toy of TOYS) {
      expect(Math.abs(dropPoint(toy).x - BOX.centerX)).toBeLessThan(BOX.width / 2);
    }
  });
});

describe('the front hand', () => {
  it('really reaches each toy on the floor and its place in the box', () => {
    TOYS.forEach((toy, i) => {
      const atToy = drawnHand(gripFrame(i));
      expect(atToy.x).toBeCloseTo(pickPoint(toy).x, 0);
      expect(atToy.y).toBeCloseTo(pickPoint(toy).y, 0);
      const atBox = drawnHand(releaseFrame(i));
      expect(atBox.x).toBeCloseTo(dropPoint(toy).x, 0);
      expect(atBox.y).toBeCloseTo(dropPoint(toy).y, 0);
    });
  });

  it('follows the lid down while closing it', () => {
    expect(lidClosing(LID_CLOSE_START)).toBe(0);
    expect(lidClosing(LID_CLOSED)).toBe(1);
    expect(drawnHand(LID_CLOSED).y - drawnHand(LID_CLOSE_START).y).toBeGreaterThan(30);
  });

  it('moves gently from frame to frame', () => {
    for (let e = 1; e <= NOD_END; e++) {
      const a = handPoint(e - 1);
      const b = handPoint(e);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(8);
    }
  });

  it('hangs relaxed again once he stands', () => {
    expect(tidyingArms(DONE)).toEqual(tidyingArms(NOD_END));
    expect(Math.abs(handPoint(DONE).x - 168)).toBeLessThan(1);
  });
});

describe('crouchLegs', () => {
  it('raises and spreads the knees in the squat and keeps the feet on the floor', () => {
    const standing = crouchLegs(0);
    const squatting = crouchLegs(TOYS_DONE);
    squatting.forEach((leg, i) => {
      expect(leg.ankle).toEqual(standing[i].ankle);
      expect(leg.knee.y).toBeLessThan(standing[i].knee.y);
    });
    expect(squatting[0].knee.x).toBeLessThan(standing[0].knee.x);
    expect(squatting[1].knee.x).toBeGreaterThan(standing[1].knee.x);
  });
});

describe('tidyLook', () => {
  it('watches the toys while tidying and smiles at the viewer, satisfied, once standing', () => {
    expect(tidyLook(gripFrame(0)).gazeY).toBeGreaterThan(0.5);
    expect(tidyLook(TOYS_DONE).satisfied).toBe(false);
    const done = tidyLook(DONE);
    expect(done.satisfied).toBe(true);
    expect(done.gazeX).toBe(0);
    expect(done.headDropPx).toBeCloseTo(0);
  });

  it('nods once softly right after standing up', () => {
    expect(tidyLook((STAND_END + NOD_END) / 2).headDropPx).toBeGreaterThan(4);
  });
});
