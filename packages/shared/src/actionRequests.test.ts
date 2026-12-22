import { describe, expect, it } from 'vitest';
import {
  actionsToBuild,
  directorNewActionsNote,
  hasEpisodeAired,
  pruneUnbuiltRequests,
  countActionSteps,
  episodeActionNeeds,
  episodesWithActionRequests,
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

  it('puts merged and rejected requests in "done"', () => {
    expect(actionRequestGroup(at('approved', 'ep-waiting'), waiting)).toBe('done');
    expect(actionRequestGroup(at('rejected', 'ep-waiting'), waiting)).toBe('done');
  });

  it('keeps a built action in "preview" even when its episodes aired, so the owner can still decide', () => {
    expect(actionRequestGroup(at('ready', 'ep-waiting'), waiting)).toBe('preview');
    expect(actionRequestGroup(at('ready', 'ep-aired'), waiting)).toBe('preview');
  });

  it('moves an unbuilt request from "todo" to "missed" once none of its episodes waits to air', () => {
    for (const status of ['requested', 'building', 'failed'] as const) {
      expect(actionRequestGroup(at(status, 'ep-aired', 'ep-waiting'), waiting)).toBe('todo');
      expect(actionRequestGroup(at(status, 'ep-aired'), waiting)).toBe('missed');
    }
  });
});

describe('groupActionRequests', () => {
  it('keeps the original order inside each column', () => {
    const requests = [
      { name: 'a', status: 'ready' as const, scenes: [] },
      { name: 'b', status: 'approved' as const, scenes: [] },
      { name: 'c', status: 'ready' as const, scenes: [] },
      { name: 'd', status: 'rejected' as const, scenes: [] },
    ];
    const groups = groupActionRequests(requests, () => true);
    expect(groups.preview.map((r) => r.name)).toEqual(['a', 'c']);
    expect(groups.done.map((r) => r.name)).toEqual(['b', 'd']);
    expect(groups.todo).toEqual([]);
    expect(groups.missed).toEqual([]);
  });
});

describe('episodeActionNeeds', () => {
  const request = (name: string, status: ActionRequest['status'], scenes: [string, number][], created = NOW): ActionRequest => ({
    name,
    description: `gerakan ${name}`,
    characters: ['mamas'],
    scenes: scenes.map(([episodeId, scene]) => ({ episodeId, scene })),
    status,
    created,
    updated: created,
  });
  const requests = [
    request('tearing-book', 'requested', [['ep-a', 3], ['ep-b', 1]]),
    request('waving-flag', 'ready', [['ep-a', 5]]),
    request('jumping-rope', 'approved', [['ep-a', 2], ['ep-a', 7]]),
    request('hugging-tree', 'approved', [['ep-a', 4]]),
    request('spinning', 'rejected', [['ep-a', 1]]),
    request('crawling', 'failed', [['ep-a', 6]]),
  ];
  /** Scene 4 uses hugging-tree, scene 2 uses jumping-rope; nothing else is in place yet. */
  const usesAction = (scene: number, action: string) => (scene === 4 && action === 'hugging-tree') || (scene === 2 && action === 'jumping-rope');

  it("lists the episode's actions with the step each is at, leaving out turned-down ones", () => {
    const needs = episodeActionNeeds(requests, 'ep-a', usesAction);
    expect(needs.map((n) => [n.request.name, n.step, n.scenes, n.unusedScenes])).toEqual([
      ['tearing-book', 'build', [3], [3]],
      ['waving-flag', 'review', [5], [5]],
      ['jumping-rope', 'apply', [2, 7], [7]],
      ['hugging-tree', 'done', [4], []],
      ['crawling', 'build', [6], [6]],
    ]);
  });

  it('counts the actions at each step', () => {
    expect(countActionSteps(episodeActionNeeds(requests, 'ep-a', usesAction))).toEqual({ build: 2, review: 1, apply: 1, done: 1 });
    expect(countActionSteps(episodeActionNeeds(requests, 'ep-none', usesAction))).toEqual({ build: 0, review: 0, apply: 0, done: 0 });
  });

  it('names the actions the builder can start on for an episode', () => {
    expect(actionsToBuild(requests, 'ep-a')).toEqual(['tearing-book', 'crawling']);
    expect(actionsToBuild(requests, 'ep-b')).toEqual(['tearing-book']);
  });

  it('lists the episodes in the order they first asked', () => {
    const later = request('later', 'requested', [['ep-c', 1]], '2026-11-20T00:00:00.000Z');
    const earlier = request('earlier', 'requested', [['ep-b', 2], ['ep-a', 1]], '2026-11-01T00:00:00.000Z');
    expect(episodesWithActionRequests([later, earlier])).toEqual(['ep-b', 'ep-a', 'ep-c']);
  });
});

describe('hasEpisodeAired', () => {
  const now = Date.parse('2026-12-23T10:00:00Z');
  const youtube = (publishTime: string) => ({ videoId: 'v', url: 'u', publishTime });

  it('counts a published episode and a scheduled one whose air time passed', () => {
    expect(hasEpisodeAired({ status: 'published' }, now)).toBe(true);
    expect(hasEpisodeAired({ status: 'scheduled', youtube: youtube('2026-12-23T09:00:00Z') }, now)).toBe(true);
  });

  it('does not count one still waiting to air or being edited', () => {
    expect(hasEpisodeAired({ status: 'scheduled', youtube: youtube('2026-12-24T09:00:00Z') }, now)).toBe(false);
    expect(hasEpisodeAired({ status: 'needs_video_approval' }, now)).toBe(false);
  });
});

describe('pruneUnbuiltRequests', () => {
  const request = (name: string, status: ActionRequest['status'], episodes: string[]): ActionRequest => ({
    name,
    description: name,
    characters: ['mamas'],
    scenes: episodes.map((episodeId) => ({ episodeId, scene: 1 })),
    status,
    created: NOW,
    updated: NOW,
  });
  const isWaiting = (id: string) => id.startsWith('waiting');

  it('removes unbuilt requests only aired episodes asked for and trims shared ones', () => {
    const result = pruneUnbuiltRequests(
      [
        request('only-aired', 'requested', ['aired-1']),
        request('failed-aired', 'failed', ['aired-1', 'aired-2']),
        request('shared', 'requested', ['aired-1', 'waiting-1']),
        request('still-needed', 'requested', ['waiting-1']),
      ],
      isWaiting,
    );
    expect(result.removed).toEqual(['only-aired', 'failed-aired']);
    expect(result.changed.map((r) => [r.name, r.scenes.map((s) => s.episodeId)])).toEqual([['shared', ['waiting-1']]]);
  });

  it('keeps requests that are built, being built or decided, whatever their episodes', () => {
    const kept = (['building', 'ready', 'approved', 'rejected'] as const).map((status) => request(status, status, ['aired-1']));
    expect(pruneUnbuiltRequests(kept, isWaiting)).toEqual({ changed: [], removed: [] });
  });
});

describe('directorNewActionsNote', () => {
  const made = (name: string, status: ActionRequest['status'], updated: string, description = `gerakan ${name}`) => ({
    name,
    description,
    characters: ['mamas', 'friend'] as ActionRequest['characters'],
    status,
    updated,
  });

  it('lists the approved actions newest first, with who does them and how they look', () => {
    const note = directorNewActionsNote([
      made('older', 'approved', '2026-12-01T00:00:00Z'),
      made('not-yet', 'ready', '2026-12-20T00:00:00Z'),
      made('newest', 'approved', '2026-12-22T00:00:00Z'),
    ]);
    expect(note).toContain('(2 aksi, terbaru di atas)');
    expect(note.split('\n').slice(1)).toEqual(['- `newest` (mamas/friend): gerakan newest', '- `older` (mamas/friend): gerakan older']);
    expect(note).not.toContain('not-yet');
  });

  it('keeps the note short: a limited number of actions and shortened descriptions', () => {
    const many = Array.from({ length: 5 }, (_, i) => made(`a${i}`, 'approved', `2026-12-0${i + 1}T00:00:00Z`, 'x'.repeat(300)));
    const lines = directorNewActionsNote(many, 2).split('\n').slice(1);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(`- \`a4\` (mamas/friend): ${'x'.repeat(160)}…`);
  });

  it('is empty when no action was made yet', () => {
    expect(directorNewActionsNote([made('x', 'requested', NOW)])).toBe('');
  });
});
