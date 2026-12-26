import { describe, expect, it } from 'vitest';
import type { ActionRequest } from './actionRequests.ts';
import { canTakeNewActions, hasPlacements, placementPlan, withActions, withForcedAction } from './newActionPlacement.ts';
import type { Episode, Scene } from './types.ts';

const scene = (over: Partial<Scene> = {}): Scene => ({ type: 'story', speaker: 'narrator', narration: 'n', background: 'home', characters: ['mamas', 'mother'], expression: 'happy', ...over }) as Scene;
const episode = (over: Partial<Episode> = {}) => ({ id: 'ep', status: 'needs_audio', idea: { type: 'story' }, scenes: [scene(), scene()], ...over }) as Episode;
const request = (name: string, over: Partial<ActionRequest> = {}): ActionRequest => ({
  name,
  description: 'd',
  characters: ['mother'],
  scenes: [{ episodeId: 'ep', scene: 1 }],
  status: 'approved',
  created: '2026-12-20T00:00:00Z',
  updated: '2026-12-21T00:00:00Z',
  ...over,
});

describe('canTakeNewActions', () => {
  it('takes directed stories not uploaded yet, and leaves parked, uploaded and memorization episodes alone', () => {
    expect(canTakeNewActions(episode())).toBe(true);
    expect(canTakeNewActions(episode({ status: 'needs_video_approval' }))).toBe(true);
    expect(canTakeNewActions(episode({ status: 'scheduled' }))).toBe(false);
    expect(canTakeNewActions(episode({ draftedAt: 'x' }))).toBe(false);
    expect(canTakeNewActions(episode({ idea: { type: 'memorization' } as never }))).toBe(false);
    expect(canTakeNewActions(episode({ scenes: undefined }))).toBe(false);
  });
});

describe('placementPlan', () => {
  it('wants every approved action a scene asked for and does not use', () => {
    const used = scene({ actions: [{ character: 'mother', action: 'checking-forehead' }] });
    const requests = [
      request('stroking-child-head', { scenes: [{ episodeId: 'ep', scene: 2 }] }),
      request('checking-forehead'),
      request('waving-goodbye', { status: 'ready' }),
      request('not-in-this-process'),
      request('petting-cat', { scenes: [{ episodeId: 'ep', scene: 9 }] }),
    ];
    const plan = placementPlan(episode({ scenes: [used, scene()] }), requests);
    expect(plan.wanted.map((w) => [w.scene, w.request.name])).toEqual([[2, 'stroking-child-head']]);
    expect(plan.offered.map((r) => r.name)).toEqual(['stroking-child-head', 'checking-forehead', 'petting-cat']);
  });

  it('does not put back an action handled before, and offers each new action once', () => {
    const plan = placementPlan(episode({ newActions: { seenAt: '2026-12-22T00:00:00Z', handled: ['checking-forehead@1'] } }), [request('checking-forehead')]);
    expect(hasPlacements(plan)).toBe(false);
  });

  it('leaves a finished video alone unless something it asked for is missing', () => {
    const rendered = episode({ status: 'needs_video_approval' });
    expect(hasPlacements(placementPlan(rendered, [request('petting-cat', { scenes: [] })]))).toBe(false);
    expect(placementPlan(rendered, [request('petting-cat', { scenes: [] }), request('checking-forehead')]).offered).toHaveLength(2);
    expect(hasPlacements(placementPlan(episode({ status: 'scheduled' }), [request('checking-forehead')]))).toBe(false);
  });
});

describe('withActions', () => {
  it('replaces only the actions, with those the characters of the scene can do', () => {
    const before = scene({ subtitleShifts: [1], actions: [{ character: 'mamas', action: 'hugging-knees' }] });
    const after = withActions(before, [
      { character: 'mother', action: 'checking-forehead' },
      { character: 'mochi', action: 'circling' },
    ]);
    expect(after).toEqual({ ...before, actions: [{ character: 'mother', action: 'checking-forehead' }] });
    expect(withActions(before, [])).toBe(before);
  });
});

describe('withForcedAction', () => {
  it("replaces the performer's own actions and keeps the others'", () => {
    const before = scene({ actions: [{ character: 'mother', action: 'hugging' }, { character: 'mamas', action: 'hugging-knees' }] });
    expect(withForcedAction(before, request('checking-forehead'))?.actions).toEqual([
      { character: 'mamas', action: 'hugging-knees' },
      { character: 'mother', action: 'checking-forehead' },
    ]);
  });

  it('gives up when nobody in the scene can do it', () => {
    expect(withForcedAction(scene({ characters: ['mamas'] }), request('checking-forehead'))).toBeUndefined();
  });
});
