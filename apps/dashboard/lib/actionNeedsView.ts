// The episode cards on the new-actions page: the newest episode on top, showing only the actions that still need
// work, so the owner sees at a glance what to make for the episodes yet to air. Pure, so it is unit-tested.
import { EPISODE_ACTION_STEP_LABEL, countActionSteps, type EpisodeActionNeed } from '@kantor/shared';

/** Newest episode first (by when it was made). */
export function orderEpisodeCards<T extends { created: string }>(cards: readonly T[]): T[] {
  return [...cards].sort((a, b) => b.created.localeCompare(a.created));
}

/** The actions of an episode that still need building, reviewing or putting in their scene. */
export function openActionNeeds<T extends Pick<EpisodeActionNeed, 'step'>>(needs: readonly T[]): T[] {
  return needs.filter((need) => need.step !== 'done');
}

/** "2 belum dibuat · 1 siap ditinjau": the steps still open, or that everything is in place. */
export function actionStepSummary(needs: readonly Pick<EpisodeActionNeed, 'step'>[]): string {
  const counts = countActionSteps(needs);
  const open = (['build', 'review', 'apply'] as const).filter((step) => counts[step]).map((step) => `${counts[step]} ${EPISODE_ACTION_STEP_LABEL[step].toLowerCase()}`);
  return open.length ? open.join(' · ') : `Semua ${needs.length} aksi baru sudah dipakai`;
}
