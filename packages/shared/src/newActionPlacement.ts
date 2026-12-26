// Putting approved new actions in the scenes by themselves: which episodes can still take them, which scenes asked
// for one, and how the Director's answer is merged into a scene without touching its narration. Pure.
import { ACTIONS } from './constants.ts';
import { sceneUsesAction, type ActionRequest } from './actionRequests.ts';
import { canPerform } from './channel.ts';
import type { CharacterAction, Episode, EpisodeStatus, Scene } from './types.ts';

/** Directed but not uploaded: the scenes can still change. */
const OPEN_STATUSES: readonly EpisodeStatus[] = ['needs_audio', 'needs_video_approval'];

/** One approved action a scene (1-based) asked for and does not use yet. */
export interface WantedPlacement {
  scene: number;
  request: ActionRequest;
}

/** What to do for one episode: the scenes that asked, and the actions new to it that may suit other scenes. */
export interface PlacementPlan {
  wanted: WantedPlacement[];
  offered: ActionRequest[];
}

/** How a placement is remembered on the episode, so one the owner later takes out is not put back. */
export const placementKey = ({ scene, request }: WantedPlacement) => `${request.name}@${scene}`;

/** Whether an episode's scenes can still take new actions: a directed story, not parked, not uploaded yet. */
export function canTakeNewActions(ep: Pick<Episode, 'status' | 'idea' | 'scenes' | 'draftedAt'>): boolean {
  return OPEN_STATUSES.includes(ep.status) && !ep.draftedAt && ep.idea.type !== 'memorization' && ep.idea.type !== 'compilation' && Boolean(ep.scenes?.length);
}

/**
 * The approved actions to put in an episode. The scenes that asked always get theirs. Actions approved since the
 * episode last looked are also offered for its other scenes, except when its video is already made and nothing it
 * asked for is missing: that video is not redone just to try something new.
 */
export function placementPlan(ep: Pick<Episode, 'id' | 'status' | 'idea' | 'scenes' | 'draftedAt' | 'newActions'>, requests: readonly ActionRequest[]): PlacementPlan {
  if (!canTakeNewActions(ep)) return { wanted: [], offered: [] };
  // a process started before the merge does not know the action yet
  const usable = requests.filter((r) => r.status === 'approved' && (ACTIONS as readonly string[]).includes(r.name));
  const handled = new Set(ep.newActions?.handled);
  const wanted = usable
    .flatMap((request) => request.scenes.filter((ref) => ref.episodeId === ep.id).map(({ scene }) => ({ scene, request })))
    .filter((placement) => {
      const scene = ep.scenes![placement.scene - 1];
      return scene && !sceneUsesAction(scene, placement.request.name) && !handled.has(placementKey(placement));
    })
    .sort((a, b) => a.scene - b.scene);
  const isNew = (r: ActionRequest) => !ep.newActions?.seenAt || r.updated > ep.newActions.seenAt;
  const mayOffer = ep.status === 'needs_audio' || wanted.length > 0;
  return { wanted, offered: mayOffer ? usable.filter(isNew) : [] };
}

export const hasPlacements = (plan: PlacementPlan) => plan.wanted.length > 0 || plan.offered.length > 0;

/** A scene with the Director's new list of actions, keeping only what its characters can do; the rest stays as it was. */
export function withActions(scene: Scene, actions: readonly CharacterAction[]): Scene {
  const possible = actions.filter((step) => scene.characters.includes(step.character) && canPerform(step.character, step.action));
  return possible.length ? { ...scene, actions: possible } : scene;
}

/** The scene with a wanted action put in for one of its performers when the Director left it out; undefined when nobody in it can do it. */
export function withForcedAction(scene: Scene, request: Pick<ActionRequest, 'name' | 'characters'>): Scene | undefined {
  const action = request.name as CharacterAction['action'];
  const performer = request.characters.find((character) => scene.characters.includes(character) && canPerform(character, action));
  if (!performer) return undefined;
  return { ...scene, actions: [...(scene.actions ?? []).filter((step) => step.character !== performer), { character: performer, action }] };
}
