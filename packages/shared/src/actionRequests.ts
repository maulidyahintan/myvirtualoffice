// New actions the Director asked for because no existing one fits the story (e.g. tearing a book). Each request
// is built by the action builder on its own git branch and merged once the owner approves its sample clip.
// The pure helpers are unit-tested; the store keeps one JSON file per request in data/action-requests.
import fs from 'node:fs';
import path from 'node:path';
import { ACTIONS } from './constants.ts';
import { paths } from './store.ts';
import type { Character, Episode, Scene } from './types.ts';

export const ACTION_REQUEST_STATUSES = ['requested', 'building', 'ready', 'approved', 'rejected', 'failed'] as const;
export type ActionRequestStatus = (typeof ACTION_REQUEST_STATUSES)[number];

export const ACTION_REQUEST_STATUS_LABEL: Record<ActionRequestStatus, string> = {
  requested: 'Diminta Sutradara',
  building: 'Sedang dibuat…',
  ready: 'Siap ditinjau',
  approved: 'Sudah dipakai',
  rejected: 'Ditolak',
  failed: 'Gagal dibuat',
};

export interface ActionRequestRef {
  episodeId: string;
  /** 1-based scene number */
  scene: number;
}

export interface ActionRequest {
  /** Action id in kebab-case English, e.g. "tearing-book". */
  name: string;
  /** What the movement looks like, in the owner's language. */
  description: string;
  characters: Character[];
  scenes: ActionRequestRef[];
  status: ActionRequestStatus;
  created: string;
  updated: string;
  /** Why it failed, or what the builder did. */
  note?: string;
  /** Git branch with the built action, until it is merged or dropped. */
  branch?: string;
  /** Sample clip in data/renders. */
  sample?: string;
  /** Why the last approval could not merge it (shown as a warning until it merges). */
  problem?: string;
}

const NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+){0,4}$/;
const MAX_NAME_LENGTH = 40;

/** A requested action name as an action id, or undefined when unusable or already an existing action. */
export function actionSlug(raw: string): string | undefined {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!NAME_PATTERN.test(slug) || slug.length > MAX_NAME_LENGTH) return undefined;
  return (ACTIONS as readonly string[]).includes(slug) ? undefined : slug;
}

/** Add one scene's request to an existing request (or start a new one); already built ones stay as they are. */
export function mergeActionRequest(
  existing: ActionRequest | undefined,
  incoming: { name: string; description: string; character: Character },
  ref: ActionRequestRef,
  now: string,
): ActionRequest {
  const base: ActionRequest = existing ?? {
    name: incoming.name,
    description: incoming.description,
    characters: [],
    scenes: [],
    status: 'requested',
    created: now,
    updated: now,
  };
  const knownScene = base.scenes.some((s) => s.episodeId === ref.episodeId && s.scene === ref.scene);
  return {
    ...base,
    characters: base.characters.includes(incoming.character) ? base.characters : [...base.characters, incoming.character],
    scenes: knownScene ? base.scenes : [...base.scenes, ref],
    // a request that failed or was turned down can be asked for again
    status: base.status === 'failed' || base.status === 'rejected' ? 'requested' : base.status,
    updated: now,
  };
}

/** The columns of the new-actions board, in order; "done" is folded away like the work board's drafts. */
export const ACTION_REQUEST_GROUPS = ['todo', 'preview', 'missed', 'done'] as const;
export type ActionRequestGroup = (typeof ACTION_REQUEST_GROUPS)[number];

export const ACTION_REQUEST_GROUP_LABEL: Record<ActionRequestGroup, string> = {
  todo: '📋 TODO',
  preview: '🎞️ PREVIEW',
  missed: '⏭️ Terlewatkan',
  done: '✅ DONE',
};

/**
 * Which column a request belongs to. Merged and rejected requests are done; a built one waits in "preview"
 * for the owner's decision. One not built yet is "missed" once none of its episodes still waits to air,
 * since building it can no longer help a video on its way out.
 */
export function actionRequestGroup(
  request: Pick<ActionRequest, 'status' | 'scenes'>,
  isEpisodeWaiting: (episodeId: string) => boolean,
): ActionRequestGroup {
  if (request.status === 'approved' || request.status === 'rejected') return 'done';
  if (request.status === 'ready') return 'preview';
  return request.scenes.some((ref) => isEpisodeWaiting(ref.episodeId)) ? 'todo' : 'missed';
}

/** Requests split into board columns, keeping their order inside each column. */
export function groupActionRequests<T extends Pick<ActionRequest, 'status' | 'scenes'>>(
  requests: T[],
  isEpisodeWaiting: (episodeId: string) => boolean,
): Record<ActionRequestGroup, T[]> {
  const groups: Record<ActionRequestGroup, T[]> = { todo: [], preview: [], missed: [], done: [] };
  for (const request of requests) groups[actionRequestGroup(request, isEpisodeWaiting)].push(request);
  return groups;
}

/** What an episode still needs done for one new action it asked for, in the order the owner does them. */
export const EPISODE_ACTION_STEPS = ['build', 'review', 'apply', 'done'] as const;
export type EpisodeActionStep = (typeof EPISODE_ACTION_STEPS)[number];

export const EPISODE_ACTION_STEP_LABEL: Record<EpisodeActionStep, string> = {
  build: 'Belum dibuat',
  review: 'Siap ditinjau',
  apply: 'Belum dipasang di adegan',
  done: 'Sudah dipakai',
};

/** One new action an episode asked for: the request, the episode's scenes needing it, and the step it is at. */
export interface EpisodeActionNeed {
  request: ActionRequest;
  /** 1-based scenes of this episode that asked for it. */
  scenes: number[];
  /** Of those, the scenes not using it yet (only meaningful once it is approved). */
  unusedScenes: number[];
  step: EpisodeActionStep;
}

/** The step a request is at for an episode, from its status and whether its scenes use it yet. */
function needStep(status: ActionRequestStatus, unusedScenes: readonly number[]): EpisodeActionStep {
  if (status === 'ready') return 'review';
  if (status === 'approved') return unusedScenes.length ? 'apply' : 'done';
  return 'build';
}

/**
 * The new actions an episode asked for (turned-down ones left out), so the owner sees before rendering which are
 * still missing. `usesAction` tells whether a scene (1-based) of the episode already uses an action.
 */
export function episodeActionNeeds(
  requests: readonly ActionRequest[],
  episodeId: string,
  usesAction: (scene: number, action: string) => boolean,
): EpisodeActionNeed[] {
  return requests.flatMap((request) => {
    if (request.status === 'rejected') return [];
    const scenes = [...new Set(request.scenes.filter((ref) => ref.episodeId === episodeId).map((ref) => ref.scene))].sort((a, b) => a - b);
    if (!scenes.length) return [];
    const unusedScenes = scenes.filter((scene) => !usesAction(scene, request.name));
    return [{ request, scenes, unusedScenes, step: needStep(request.status, unusedScenes) }];
  });
}

/** How many of an episode's new actions are at each step. */
export function countActionSteps(needs: readonly Pick<EpisodeActionNeed, 'step'>[]): Record<EpisodeActionStep, number> {
  const counts: Record<EpisodeActionStep, number> = { build: 0, review: 0, apply: 0, done: 0 };
  for (const need of needs) counts[need.step]++;
  return counts;
}

/** The episodes that asked for new actions, in the order they first asked. */
export function episodesWithActionRequests(requests: readonly Pick<ActionRequest, 'scenes' | 'created'>[]): string[] {
  const refs = [...requests].sort((a, b) => a.created.localeCompare(b.created)).flatMap((r) => r.scenes.map((ref) => ref.episodeId));
  return [...new Set(refs)];
}

/** The busy marker of an episode's "build them all" queue. */
export const episodeActionQueueMarker = (episodeId: string) => `aksi-episode-${episodeId}`;

/** The requests of an episode the builder can start on: asked for or failed, and not already being built. */
export function actionsToBuild(requests: readonly ActionRequest[], episodeId: string): string[] {
  return requests
    .filter((r) => (r.status === 'requested' || r.status === 'failed') && r.scenes.some((ref) => ref.episodeId === episodeId))
    .map((r) => r.name);
}

/**
 * Whether an episode already aired: marked published, or scheduled with its air time passed. Its video can no
 * longer change, so the actions it asked for no longer help it.
 */
export function hasEpisodeAired(ep: Pick<Episode, 'status' | 'youtube'>, now: number): boolean {
  if (ep.status === 'published') return true;
  const publishTime = ep.youtube?.publishTime;
  return ep.status === 'scheduled' && Boolean(publishTime) && new Date(publishTime!).getTime() <= now;
}

/** Requests not built yet, which can be dropped without losing anything the builder made. */
const isUnbuilt = (request: Pick<ActionRequest, 'status'>) => request.status === 'requested' || request.status === 'failed';

/**
 * Unbuilt requests cleaned of episodes that no longer wait to air (aired or deleted): the ones still needed by
 * another episode keep only those, the rest are removed. Built, approved or running requests stay as they are.
 */
export function pruneUnbuiltRequests(
  requests: readonly ActionRequest[],
  isEpisodeWaiting: (episodeId: string) => boolean,
): { changed: ActionRequest[]; removed: string[] } {
  const changed: ActionRequest[] = [];
  const removed: string[] = [];
  for (const request of requests) {
    if (!isUnbuilt(request)) continue;
    const scenes = request.scenes.filter((ref) => isEpisodeWaiting(ref.episodeId));
    if (!scenes.length) removed.push(request.name);
    else if (scenes.length < request.scenes.length) changed.push({ ...request, scenes });
  }
  return { changed, removed };
}

/** How many of the channel's own actions the Director is reminded of (newest first), to keep its prompt short. */
export const DIRECTOR_NEW_ACTIONS_LIMIT = 40;
const DIRECTOR_ACTION_DESCRIPTION_CHARS = 160;

/**
 * A note for the Director listing the actions made for this channel (approved, newest first) with who does them
 * and what they look like, so it uses them in any episode where they fit, not only where they were asked for.
 * Empty when there are none.
 */
export function directorNewActionsNote(
  requests: readonly Pick<ActionRequest, 'name' | 'description' | 'characters' | 'status' | 'updated'>[],
  limit = DIRECTOR_NEW_ACTIONS_LIMIT,
): string {
  const approved = requests.filter((r) => r.status === 'approved').sort((a, b) => b.updated.localeCompare(a.updated));
  if (!approved.length) return '';
  const lines = approved.slice(0, limit).map((r) => {
    const description = r.description.length > DIRECTOR_ACTION_DESCRIPTION_CHARS ? `${r.description.slice(0, DIRECTOR_ACTION_DESCRIPTION_CHARS)}…` : r.description;
    return `- \`${r.name}\` (${r.characters.join('/')}): ${description}`;
  });
  return [
    `Aksi baru yang sudah dibuat khusus untuk channel ini (${approved.length} aksi, terbaru di atas). Aksi ini dibuat supaya animasi lebih hidup: PAKAI di adegan mana pun yang cocok dengan narasinya, bukan hanya di episode yang dulu memintanya. Tokohnya boleh lain kalau gerakannya masuk akal untuk tokoh itu dan ada di daftar aksi tokoh tersebut.`,
    ...lines,
  ].join('\n');
}

// ---- store: data/action-requests/<name>.json

const dir = () => {
  const d = path.join(paths.data(), 'action-requests');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

/** Whether a scene already uses the action (the Director put it in after "Pakai di adegan"). */
export function sceneUsesAction(scene: Pick<Scene, 'actions'> | undefined, action: string): boolean {
  return Boolean(scene?.actions?.some((step) => step.action === action));
}

export function listActionRequests(): ActionRequest[] {
  return fs
    .readdirSync(dir())
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir(), f), 'utf8')) as ActionRequest)
    .sort((a, b) => b.updated.localeCompare(a.updated));
}

export function getActionRequest(name: string): ActionRequest | undefined {
  const file = path.join(dir(), `${path.basename(name)}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as ActionRequest) : undefined;
}

export function saveActionRequest(request: ActionRequest) {
  fs.writeFileSync(path.join(dir(), `${path.basename(request.name)}.json`), `${JSON.stringify(request, null, 2)}\n`);
}

/** Change a request's status (and note), keeping the rest. */
export function updateActionRequest(name: string, change: Partial<Omit<ActionRequest, 'name'>>): ActionRequest | undefined {
  const current = getActionRequest(name);
  if (!current) return undefined;
  const next = { ...current, ...change, updated: new Date().toISOString() };
  saveActionRequest(next);
  return next;
}

/** Delete a request's file (an unbuilt request no episode needs any more). */
export function deleteActionRequest(name: string) {
  fs.rmSync(path.join(dir(), `${path.basename(name)}.json`), { force: true });
}

/** Drop the unbuilt requests of episodes that aired or were deleted, so only work still needed is listed. */
export function pruneActionRequestsOfAiredEpisodes(isEpisodeWaiting: (episodeId: string) => boolean): { changed: string[]; removed: string[] } {
  const { changed, removed } = pruneUnbuiltRequests(listActionRequests(), isEpisodeWaiting);
  for (const request of changed) saveActionRequest(request);
  for (const name of removed) deleteActionRequest(name);
  return { changed: changed.map((r) => r.name), removed };
}
