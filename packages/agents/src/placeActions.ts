// Puts approved new actions in the episodes by themselves: first the scenes that asked for them, then any other
// scene of an episode in production they suit. One Director call per episode; the narration never changes.
import {
  addLog,
  aiJobMarker,
  getEpisode,
  hasPlacements,
  isBusy,
  listActionRequests,
  listEpisodes,
  markBusy,
  markDone,
  placementKey,
  placementPlan,
  sceneRevisionInProgress,
  sceneUsesAction,
  directorNewActionsNote,
  updateEpisode,
  withActions,
  withForcedAction,
  type CharacterAction,
  type Episode,
  type PlacementPlan,
  type Scene,
} from '@kantor/shared';
import { runAgent } from './run-agent.ts';
import { ScenePlacementSchema } from './schemas.ts';

/** Marker of the job that goes through all episodes (one at a time). */
export const PLACE_ACTIONS_MARKER = 'aksi-pasang';

/** The scenes (1-based) the Director changed, each with its complete new list of actions. */
export type PlacedScenes = { scene: number; actions: CharacterAction[] }[];

/** What it needs from outside, so tests can hand in fakes. */
export interface PlaceActionsDeps {
  askDirector: (ep: Episode, plan: PlacementPlan) => Promise<PlacedScenes>;
  /** Render the episode again in a process of its own. */
  render: (id: string) => Promise<void>;
}

/** What the Director is asked: the scenes that must get an action, and the new ones it may use elsewhere. */
export function placementPrompt(ep: Episode, plan: PlacementPlan): string {
  const wanted = plan.wanted.map(({ scene, request }) => `- Adegan ${scene}: \`${request.name}\` (${request.characters.join('/')}): ${request.description}`);
  return [
    `Judul: ${ep.script?.title ?? ep.idea.title}`,
    `Semua adegan saat ini:\n${JSON.stringify(ep.scenes!.map(({ type, narration, characters, background, actions }, i) => ({ scene: i + 1, type, narration, characters, background, actions })), null, 1)}`,
    wanted.length ? `Aksi baru ini dibuat khusus untuk adegan berikut dan WAJIB dipasang di situ:\n${wanted.join('\n')}` : '',
    directorNewActionsNote(plan.offered),
    [
      'Tugasmu hanya memasang aksi. Narasi, tokoh, latar, dan bagian lain TIDAK berubah.',
      plan.offered.length
        ? 'Selain yang wajib, pakai aksi baru di adegan lain HANYA kalau gerakannya benar-benar cocok dengan narasi, tokoh, dan latarnya, dan lebih baik daripada aksi yang sekarang. Kalau tidak ada yang cocok, biarkan.'
        : 'Jangan ubah adegan lain.',
      'Kembalikan hanya adegan yang berubah: nomor adegannya dan daftar aksinya yang LENGKAP (aksi lama yang masih cocok ditulis lagi, urut sesuai narasi). `at` harus berupa kata-kata yang persis ada di narasi adegan itu.',
    ].join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');
}

const defaultAskDirector: PlaceActionsDeps['askDirector'] = async (ep, plan) => {
  const { scenes } = await runAgent({
    peran: 'sutradara',
    schema: ScenePlacementSchema,
    maxTurns: 4,
    onProgress: (message) => addLog(ep.id, 'sutradara', message),
    prompt: placementPrompt(ep, plan),
  });
  return scenes;
};

/** The scenes with the Director's changes, and the wanted actions it left out put in all the same. */
function placedScenes(scenes: readonly Scene[], plan: PlacementPlan, placed: PlacedScenes): { scenes: Scene[]; impossible: string[] } {
  const next = scenes.map((scene, i) => {
    const change = placed.find((p) => p.scene === i + 1);
    return change ? withActions(scene, change.actions) : scene;
  });
  const impossible: string[] = [];
  for (const wanted of plan.wanted) {
    const index = wanted.scene - 1;
    if (sceneUsesAction(next[index], wanted.request.name)) continue;
    const forced = withForcedAction(next[index], wanted.request);
    if (forced) next[index] = forced;
    else impossible.push(placementKey(wanted));
  }
  return { scenes: next, impossible };
}

const isEpisodeBusy = (id: string) => isBusy(id) || isBusy(aiJobMarker(id)) || sceneRevisionInProgress(id) !== undefined;

/** Put the approved actions in one episode; answers the changed scenes (1-based), none when there was nothing to do. */
export async function placeActionsIn(id: string, askDirector: PlaceActionsDeps['askDirector'] = defaultAskDirector): Promise<number[]> {
  const ep = getEpisode(id);
  const plan = placementPlan(ep, listActionRequests());
  if (!hasPlacements(plan)) return [];
  const startedAt = new Date().toISOString();
  const placed = await askDirector(ep, plan);
  const changed: number[] = [];
  let impossible: string[] = [];
  updateEpisode(id, (e) => {
    const result = placedScenes(e.scenes!, plan, placed);
    impossible = result.impossible;
    result.scenes.forEach((scene, i) => {
      if (JSON.stringify(scene.actions) !== JSON.stringify(e.scenes![i].actions)) changed.push(i + 1);
    });
    e.scenes = result.scenes;
    e.newActions = { seenAt: startedAt, handled: [...new Set([...(e.newActions?.handled ?? []), ...plan.wanted.map(placementKey)])] };
  });
  if (changed.length) addLog(id, 'sutradara', `Aksi baru dipasang otomatis di adegan ${changed.join(', ')}`);
  if (impossible.length) addLog(id, 'sutradara', `Belum bisa dipasang otomatis (tokohnya tidak ada di adegan): ${impossible.join(', ')}`);
  return changed;
}

/**
 * Go through every episode in production. One whose video was already made is rendered again, so the video to
 * approve has the new movements. An episode busy with something else is left for the next round.
 */
export async function placeActionsEverywhere(deps: Partial<PlaceActionsDeps> & Pick<PlaceActionsDeps, 'render'>): Promise<Record<string, number[]>> {
  const result: Record<string, number[]> = {};
  for (const { id } of listEpisodes()) {
    if (isEpisodeBusy(id) || !hasPlacements(placementPlan(getEpisode(id), listActionRequests()))) continue;
    const marker = aiJobMarker(id);
    markBusy(marker);
    try {
      result[id] = await placeActionsIn(id, deps.askDirector);
    } catch (error) {
      // e.g. the usage limit: the half-hourly job tries this episode again
      console.error(`Aksi baru belum bisa dipasang di ${id}: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    } finally {
      markDone(marker);
    }
    if (result[id].length && getEpisode(id).status === 'needs_video_approval') await deps.render(id);
  }
  return result;
}
