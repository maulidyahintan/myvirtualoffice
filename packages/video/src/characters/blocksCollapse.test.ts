import { describe, expect, it } from 'vitest';
import { BLOCK_SIZE_PX, TOWER_BASE, TOWER_BLOCK_COUNT, blockFallProgress, blockFallStart, blockPlacement, towerSway } from './blocksCollapse';

const SETTLED = 400;
const blocks = Array.from({ length: TOWER_BLOCK_COUNT }, (_, i) => i);

describe('towerSway', () => {
  it('stands upright before the wobble and once it gives way', () => {
    expect(towerSway(0)).toBe(0);
    expect(towerSway(36)).toBe(0);
    expect(towerSway(SETTLED)).toBe(0);
  });

  it('wobbles gently, the swings growing wider', () => {
    const early = Math.max(...Array.from({ length: 12 }, (_, f) => Math.abs(towerSway(f))));
    const late = Math.max(...Array.from({ length: 12 }, (_, f) => Math.abs(towerSway(f + 24))));
    expect(late).toBeGreaterThan(early);
    expect(late).toBeLessThanOrEqual(6);
  });
});

describe('blockFallStart', () => {
  it('lets the top block fall first and the bottom one last', () => {
    for (let i = 1; i < TOWER_BLOCK_COUNT; i++) expect(blockFallStart(i)).toBeLessThan(blockFallStart(i - 1));
  });
});

describe('blockFallProgress', () => {
  it('goes from 0 in the tower to 1 on the carpet', () => {
    expect(blockFallProgress(0, 0)).toBe(0);
    expect(blockFallProgress(SETTLED, 0)).toBe(1);
  });
});

describe('blockPlacement', () => {
  it('stacks the blocks into a tower at the start', () => {
    for (const i of blocks) {
      const b = blockPlacement(0, i);
      expect(b.x).toBe(TOWER_BASE.x);
      expect(b.y).toBe(TOWER_BASE.y - BLOCK_SIZE_PX / 2 - i * BLOCK_SIZE_PX);
      expect(b.angle).toBe(0);
    }
  });

  it('leaves every block lying flat on the carpet, scattered apart without overlapping', () => {
    const rest = blocks.map((i) => blockPlacement(SETTLED, i));
    for (const b of rest) {
      expect(b.y).toBe(TOWER_BASE.y - BLOCK_SIZE_PX / 2);
      expect(Math.abs(b.angle) % 90).toBe(0);
    }
    const xs = rest.map((b) => b.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(BLOCK_SIZE_PX);
  });

  it('drops each block smoothly without jumping between frames', () => {
    for (const i of blocks) {
      for (let f = 1; f < SETTLED; f++) {
        const a = blockPlacement(f - 1, i);
        const b = blockPlacement(f, i);
        expect(Math.abs(b.y - a.y)).toBeLessThan(BLOCK_SIZE_PX);
        expect(Math.abs(b.angle - a.angle)).toBeLessThan(20);
      }
    }
  });

  it('never sinks a block below the carpet', () => {
    for (const i of blocks) {
      for (let f = 0; f < SETTLED; f++) expect(blockPlacement(f, i).y).toBeLessThanOrEqual(TOWER_BASE.y - BLOCK_SIZE_PX / 2);
    }
  });
});
