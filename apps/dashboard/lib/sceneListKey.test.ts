import { describe, expect, it } from 'vitest';
import { sceneRowKey } from './sceneListKey';

describe('sceneRowKey', () => {
  it('gives every row of one list its own key', () => {
    const keys = [0, 1, 2, 3, 4].map((i) => sceneRowKey(5, i));
    expect(new Set(keys).size).toBe(5);
  });

  it('keeps the keys while the list keeps its length', () => {
    expect(sceneRowKey(5, 3)).toBe(sceneRowKey(5, 3));
  });

  it('changes every key once a scene is deleted, so no open panel moves to the next scene', () => {
    const before = [0, 1, 2, 3, 4].map((i) => sceneRowKey(5, i));
    const after = [0, 1, 2, 3].map((i) => sceneRowKey(4, i));
    expect(after.some((key) => before.includes(key))).toBe(false);
  });
});
