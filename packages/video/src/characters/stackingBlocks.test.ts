import { describe, expect, it } from 'vitest';
import {
  BLOCK_CYCLE_FRAMES,
  HEAP_SLOTS,
  RETURN_FRAMES,
  STARTING_BLOCKS,
  TOWER_BLOCKS,
  TOWER_X,
  heapCount,
  reachRightArm,
  rightArmGrip,
  stackingArms,
  stackingState,
  towerBlockTop,
} from './stackingBlocks';

describe('stackingState', () => {
  it('starts with only the base block standing and the hand empty', () => {
    const start = stackingState(0);
    expect(start.placed).toBe(STARTING_BLOCKS);
    expect(start.holding).toBe(false);
    expect(heapCount(start)).toBe(TOWER_BLOCKS - STARTING_BLOCKS);
  });

  it('carries a block in the middle of a cycle and sets it on the tower near the end', () => {
    expect(stackingState(BLOCK_CYCLE_FRAMES * 0.5).holding).toBe(true);
    const placed = stackingState(BLOCK_CYCLE_FRAMES * 0.95);
    expect(placed.holding).toBe(false);
    expect(placed.placed).toBe(STARTING_BLOCKS + 1);
  });

  it('never loses or duplicates a block', () => {
    for (let f = 0; f < BLOCK_CYCLE_FRAMES * TOWER_BLOCKS; f++) {
      const s = stackingState(f);
      expect(s.placed + Number(s.holding) + heapCount(s)).toBe(TOWER_BLOCKS);
      expect(heapCount(s)).toBeLessThanOrEqual(HEAP_SLOTS.length);
    }
  });

  it('grows the tower one block at a time, never shrinking', () => {
    let last = 0;
    for (let f = 0; f < BLOCK_CYCLE_FRAMES * TOWER_BLOCKS; f++) {
      const { placed } = stackingState(f);
      expect(placed - last).toBeLessThanOrEqual(1);
      expect(placed).toBeGreaterThanOrEqual(last);
      last = placed;
    }
  });

  it('ends with the full tower, also when the start is unknown', () => {
    expect(stackingState(BLOCK_CYCLE_FRAMES * TOWER_BLOCKS).placed).toBe(TOWER_BLOCKS);
    expect(stackingState(Number.POSITIVE_INFINITY)).toMatchObject({ placed: TOWER_BLOCKS, holding: false });
  });

  it('brings the hand back to the lap once the tower is done', () => {
    const done = BLOCK_CYCLE_FRAMES * (TOWER_BLOCKS - STARTING_BLOCKS);
    expect(stackingState(done + RETURN_FRAMES).grip).toEqual(stackingState(Number.POSITIVE_INFINITY).grip);
    expect(stackingState(done + RETURN_FRAMES).grip).toEqual(stackingState(0).grip);
  });

  it('moves the hand gently, without jumps between frames', () => {
    // under 2% of the 400 px rig per frame
    const maxStepPx = 7;
    for (let f = 1; f < BLOCK_CYCLE_FRAMES * TOWER_BLOCKS + RETURN_FRAMES * 2; f++) {
      const a = stackingState(f - 1).grip;
      const b = stackingState(f).grip;
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(maxStepPx);
    }
  });

  it('puts the hand on top of the tower when a block is set down', () => {
    const placing = stackingState(BLOCK_CYCLE_FRAMES * 0.95);
    expect(placing.grip.x).toBeCloseTo(TOWER_X);
    expect(placing.grip.y).toBeCloseTo(towerBlockTop(STARTING_BLOCKS));
  });
});

describe('reachRightArm', () => {
  it('reaches every heap block and every tower spot', () => {
    const targets = [
      ...HEAP_SLOTS.map((s) => ({ x: s.x, y: s.bottomY - 26 })),
      ...Array.from({ length: TOWER_BLOCKS - STARTING_BLOCKS }, (_, i) => ({ x: TOWER_X, y: towerBlockTop(i + STARTING_BLOCKS) })),
    ];
    for (const target of targets) {
      const grip = rightArmGrip(reachRightArm(target));
      expect(grip.x).toBeCloseTo(target.x, 3);
      expect(grip.y).toBeCloseTo(target.y, 3);
    }
  });

  it('bends the elbow so the forearm folds back towards the body', () => {
    expect(reachRightArm({ x: 200, y: 280 }).siku).toBeLessThan(0);
  });
});

describe('stackingArms', () => {
  it('keeps the other hand resting on the lap', () => {
    expect(Math.abs(stackingArms(0, 0).kiri.bahu)).toBeLessThan(5);
  });
});
