import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionRequest, Episode } from '@kantor/shared';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-place-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const shared = await import('@kantor/shared');
const { placeActionsEverywhere, placementPrompt } = await import('./placeActions.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const scene = (over: object = {}) => ({ type: 'story', speaker: 'narrator', narration: 'Ibu memegang dahi', background: 'home', characters: ['mamas', 'mother'], expression: 'happy', ...over });

function saveEpisode(id: string, status: Episode['status']) {
  const file = path.join(root, 'data', 'episodes', `${id}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ id, created: 'x', modified: 'x', status, idea: { type: 'story', title: id }, revisionCount: 0, log: [], scenes: [scene(), scene()] }));
}

function saveRequest(over: Partial<ActionRequest> = {}) {
  shared.saveActionRequest({ name: 'checking-forehead', description: 'd', characters: ['mother'], scenes: [{ episodeId: 'asked', scene: 1 }], status: 'approved', created: 'x', updated: '2026-12-01T00:00:00Z', ...over });
}

beforeEach(() => fs.rmSync(path.join(root, 'data'), { recursive: true, force: true }));

describe('placeActionsEverywhere', () => {
  it('puts the action in the scene that asked and in another episode it suits, once', async () => {
    saveEpisode('asked', 'needs_audio');
    saveEpisode('other', 'needs_audio');
    saveRequest();
    const askDirector = vi.fn(async (ep: Episode) => [{ scene: ep.id === 'asked' ? 1 : 2, actions: [{ character: 'mother' as const, action: 'checking-forehead' as const }] }]);
    const render = vi.fn(async () => undefined);
    expect(await placeActionsEverywhere({ askDirector, render })).toEqual({ asked: [1], other: [2] });
    expect(shared.getEpisode('other').scenes![1].actions).toEqual([{ character: 'mother', action: 'checking-forehead' }]);
    expect(render).not.toHaveBeenCalled();

    expect(await placeActionsEverywhere({ askDirector, render })).toEqual({});
    expect(askDirector).toHaveBeenCalledTimes(2);
  });

  it('puts a wanted action in even when the Director forgets it, and renders a finished video again', async () => {
    saveEpisode('asked', 'needs_video_approval');
    saveRequest();
    const render = vi.fn(async () => undefined);
    await placeActionsEverywhere({ askDirector: async () => [], render });
    expect(shared.sceneUsesAction(shared.getEpisode('asked').scenes![0], 'checking-forehead')).toBe(true);
    expect(render).toHaveBeenCalledWith('asked');
  });

  it('skips a busy episode, and tries again later when the Director fails', async () => {
    saveEpisode('asked', 'needs_audio');
    saveRequest();
    const render = vi.fn(async () => undefined);
    shared.markBusy('asked');
    const askDirector = vi.fn(async () => {
      throw new Error('limit');
    });
    await placeActionsEverywhere({ askDirector, render });
    expect(askDirector).not.toHaveBeenCalled();
    shared.markDone('asked');
    expect(await placeActionsEverywhere({ askDirector, render })).toEqual({});
    expect(shared.getEpisode('asked').newActions).toBeUndefined();
    expect(shared.isBusy(shared.aiJobMarker('asked'))).toBe(false);
  });

  it('notes an action nobody in the scene can do instead of trying it forever', async () => {
    saveEpisode('asked', 'needs_audio');
    saveRequest({ name: 'covering-head-with-paws', characters: ['mochi'] });
    const deps = { askDirector: vi.fn(async () => []), render: vi.fn(async () => undefined) };
    expect(await placeActionsEverywhere(deps)).toEqual({ asked: [] });
    await placeActionsEverywhere(deps);
    expect(deps.askDirector).toHaveBeenCalledTimes(1);
    expect(shared.getEpisode('asked').log.at(-1)?.message).toContain('covering-head-with-paws@1');
  });
});

describe('placementPrompt', () => {
  it('names the scene that must get the action', () => {
    saveEpisode('asked', 'needs_audio');
    saveRequest();
    const ep = shared.getEpisode('asked');
    const prompt = placementPrompt(ep, shared.placementPlan(ep, shared.listActionRequests()));
    expect(prompt).toContain('- Adegan 1: `checking-forehead` (mother): d');
    expect(prompt).toContain('WAJIB');
  });
});
