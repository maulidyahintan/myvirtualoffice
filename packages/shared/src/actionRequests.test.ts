import { describe, expect, it } from 'vitest';
import {
  actionRequestGroup,
  actionSlug,
  groupActionRequests,
  mergeActionRequest,
  sceneUsesAction,
  type ActionRequest,
} from './actionRequests.ts';

const NOW = '2026-11-14T10:00:00.000Z';

describe('actionSlug', () => {
  it('turns a requested name into a kebab-case action id', () => {
    expect(actionSlug('Tearing Book')).toBe('tearing-book');
    expect(actionSlug('  rolling_on_floor ')).toBe('rolling-on-floor');
  });

  it('refuses names that are not usable ids or already exist', () => {
    expect(actionSlug('')).toBeUndefined();
    expect(actionSlug('9lives')).toBeUndefined();
    expect(actionSlug('hugging')).toBeUndefined();
    expect(actionSlug('a-very-long-name-that-goes-on-and-on-forever')).toBeUndefined();
  });
});

describe('mergeActionRequest', () => {
  const incoming = { name: 'tearing-book', description: 'merobek buku', character: 'mamas' as const };

  it('starts a new request', () => {
    const request = mergeActionRequest(undefined, incoming, { episodeId: 'ep-1', scene: 3 }, NOW);
    expect(request).toMatchObject({ name: 'tearing-book', status: 'requested', characters: ['mamas'], scenes: [{ episodeId: 'ep-1', scene: 3 }] });
  });

  it('adds new scenes and characters without repeating them', () => {
    const first = mergeActionRequest(undefined, incoming, { episodeId: 'ep-1', scene: 3 }, NOW);
    const again = mergeActionRequest(first, incoming, { episodeId: 'ep-1', scene: 3 }, NOW);
    const friend = mergeActionRequest(again, { ...incoming, character: 'friend' }, { episodeId: 'ep-2', scene: 1 }, NOW);
    expect(again.scenes).toHaveLength(1);
    expect(friend.characters).toEqual(['mamas', 'friend']);
    expect(friend.scenes).toHaveLength(2);
  });

  it('asks again for a request that failed or was turned down, but keeps one being built', () => {
    const failed: ActionRequest = { ...mergeActionRequest(undefined, incoming, { episodeId: 'ep-1', scene: 3 }, NOW), status: 'failed' };
    expect(mergeActionRequest(failed, incoming, { episodeId: 'ep-3', scene: 2 }, NOW).status).toBe('requested');
    const building: ActionRequest = { ...failed, status: 'building' };
    expect(mergeActionRequest(building, incoming, { episodeId: 'ep-3', scene: 2 }, NOW).status).toBe('building');
  });
});

describe('sceneUsesAction', () => {
  it('is true once the scene has the action', () => {
    expect(sceneUsesAction({ actions: [{ character: 'mamas', action: 'swinging' as never }] }, 'swinging')).toBe(true);
  });

  it('is false for a scene without it, or no scene at all', () => {
    expect(sceneUsesAction({ actions: [] }, 'swinging')).toBe(false);
    expect(sceneUsesAction(undefined, 'swinging')).toBe(false);
  });
});

describe('actionRequestGroup', () => {
  const waiting = (id: string) => id === 'ep-waiting';
  const at = (status: ActionRequest['status'], ...episodeIds: string[]) => ({
    status,
    scenes: episodeIds.map((episodeId) => ({ episodeId, scene: 1 })),
  });

  it('puts approved actions in "used" and built ones in "preview"', () => {
    expect(actionRequestGroup(at('approved', 'ep-aired'), waiting)).toBe('used');
    expect(actionRequestGroup(at('ready', 'ep-aired'), waiting)).toBe('preview');
  });

  it('hides rejected requests', () => {
    expect(actionRequestGroup(at('rejected', 'ep-waiting'), waiting)).toBeUndefined();
  });

  it('splits unbuilt requests by whether any of their episodes still waits to air', () => {
    for (const status of ['requested', 'building', 'failed'] as const) {
      expect(actionRequestGroup(at(status, 'ep-aired', 'ep-waiting'), waiting)).toBe('notBuiltWaiting');
      expect(actionRequestGroup(at(status, 'ep-aired'), waiting)).toBe('notBuiltAired');
    }
  });
});

describe('groupActionRequests', () => {
  it('keeps the original order inside each section', () => {
    const requests = [
      { name: 'a', status: 'ready' as const, scenes: [] },
      { name: 'b', status: 'approved' as const, scenes: [] },
      { name: 'c', status: 'ready' as const, scenes: [] },
      { name: 'd', status: 'rejected' as const, scenes: [] },
    ];
    const groups = groupActionRequests(requests, () => true);
    expect(groups.preview.map((r) => r.name)).toEqual(['a', 'c']);
    expect(groups.used.map((r) => r.name)).toEqual(['b']);
    expect(groups.notBuiltWaiting).toEqual([]);
    expect(groups.notBuiltAired).toEqual([]);
  });
});
