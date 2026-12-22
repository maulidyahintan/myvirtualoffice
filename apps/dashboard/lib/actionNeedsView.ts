// Order of the episode cards on the new-actions page: the ones with work left first, the nearest to air on top,
// so the owner works on the actions of the next video first. Pure, so it is unit-tested.
import { EPISODE_ACTION_STEP_LABEL, countActionSteps, type EpisodeActionNeed } from '@kantor/shared';

export interface EpisodeCardOrder {
  id: string;
  /** When the episode airs or is planned to (ISO), if known. */
  airTime?: string;
  /** How many of its new actions still need the owner or the builder. */
  open: number;
}

/** Cards with open actions first (nearest air time first, unknown last), then the finished ones in the same order. */
export function orderEpisodeCards<T extends EpisodeCardOrder>(cards: readonly T[]): T[] {
  const byAirTime = (a: T, b: T) => (a.airTime ?? '￿').localeCompare(b.airTime ?? '￿');
  return [...cards].sort((a, b) => Number(b.open > 0) - Number(a.open > 0) || byAirTime(a, b));
}

/** "2 belum dibuat · 1 siap ditinjau": the steps still open, or that everything is in place. */
export function actionStepSummary(needs: readonly Pick<EpisodeActionNeed, 'step'>[]): string {
  const counts = countActionSteps(needs);
  const open = (['build', 'review', 'apply'] as const).filter((step) => counts[step]).map((step) => `${counts[step]} ${EPISODE_ACTION_STEP_LABEL[step].toLowerCase()}`);
  return open.length ? open.join(' · ') : `Semua ${needs.length} aksi baru sudah dipakai`;
}

