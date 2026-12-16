// Reading git's answers when an approved action is merged into the project. Pure, unit-tested.

/**
 * Files git cannot merge by itself, from `git merge-tree --write-tree --name-only HEAD <branch>`: the first
 * line is the merged tree, then one conflicting file per line until a blank line (then git's messages).
 */
export function mergeTreeConflicts(output: string): string[] {
  const lines = output.split('\n');
  const end = lines.indexOf('', 1);
  return lines.slice(1, end === -1 ? undefined : end).filter(Boolean);
}

/** The useful part of a failed git command: what git said, not just the command line. */
export function gitFailure(error: unknown): string {
  const failed = error as { stderr?: string; stdout?: string; message?: string };
  const said = [failed.stderr, failed.stdout].map((text) => text?.trim()).filter(Boolean).join('\n');
  return said || failed.message || String(error);
}

/**
 * A merge lock left behind by a crashed approval is ignored after this long (ms); a real merge with its
 * catch-up build and checks finishes well within it.
 */
export const MERGE_LOCK_STALE_MS = 60 * 60 * 1000;

/** Whether a merge lock taken at `takenAtMs` was left behind (now `nowMs`). */
export function isStaleMergeLock(takenAtMs: number, nowMs: number): boolean {
  return nowMs - takenAtMs > MERGE_LOCK_STALE_MS;
}
