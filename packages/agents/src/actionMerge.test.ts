import { describe, expect, it } from 'vitest';
import { gitFailure, mergeTreeConflicts } from './actionMerge.ts';

describe('mergeTreeConflicts', () => {
  it('lists the conflicting files after the merged tree', () => {
    const output = 'b7ca336\npackages/shared/src/constants.ts\npackages/video/src/characters/Mamas.tsx\n\nAuto-merging x\nCONFLICT (content): ...\n';
    expect(mergeTreeConflicts(output)).toEqual(['packages/shared/src/constants.ts', 'packages/video/src/characters/Mamas.tsx']);
  });

  it('is empty when the branch merges cleanly', () => {
    expect(mergeTreeConflicts('b7ca336\n')).toEqual([]);
  });
});

describe('gitFailure', () => {
  it("tells what git said rather than the command line", () => {
    const error = Object.assign(new Error('Command failed: git merge'), { stderr: 'error: Your local changes would be overwritten by merge:\n\tpackages/a.ts\n' });
    expect(gitFailure(error)).toContain('Your local changes would be overwritten');
  });

  it('falls back to the error message', () => {
    expect(gitFailure(new Error('boom'))).toBe('boom');
  });
});
