import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-social-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const shared = await import('@kantor/shared');
const { hasPostingLeft, refreshAllPostingTexts, refreshPostingTexts, syncChecklist } = await import('./journeySocialSync.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
beforeEach(() => fs.rmSync(path.join(root, 'data'), { recursive: true, force: true }));

const DRIVE = { folderId: 'F', url: 'u', uploadedAt: 'x', files: {} };

function savePost(theme: string, extra: object = {}) {
  const post = shared.createJourneyIdeaPost({ theme, feeling: 'f', angle: '', evidence: '' } as never, 'uji');
  return shared.saveJourneyPost({ ...post, status: 'ready', script: { title: theme } as never, drive: DRIVE, ...extra }).id;
}

function fakeDeps(ticked: string[] = []) {
  const calls: string[] = [];
  return {
    calls,
    deps: {
      drive: vi.fn(async (id: string) => void calls.push(`drive ${id}`)),
      calendar: vi.fn(async (id: string) => void calls.push(`calendar ${id}`)),
      sheet: vi.fn(async () => ticked),
      wait: vi.fn(async () => undefined),
    },
  };
}

describe('syncChecklist', () => {
  it('updates the calendar of the posts ticked in the sheet, when they have events', async () => {
    const withEvents = savePost('a', { calendar: { events: { reel: 'e' }, syncedAt: 'x' } });
    const { deps, calls } = fakeDeps([withEvents, savePost('b')]);
    await syncChecklist(deps);
    expect(calls).toEqual([`calendar ${withEvents}`]);
  });
});

describe('refreshPostingTexts', () => {
  it('waits for a running Drive upload of the post, then updates Drive before the calendar', async () => {
    const id = savePost('a');
    shared.markBusy(shared.journeyDriveMarker(id));
    const { deps, calls } = fakeDeps();
    deps.wait.mockImplementation(async () => shared.markDone(shared.journeyDriveMarker(id)) as undefined);
    await refreshPostingTexts(id, deps);
    expect(deps.wait).toHaveBeenCalledTimes(1);
    expect(calls).toEqual([`drive ${id}`, `calendar ${id}`]);
    expect(shared.isBusy(shared.journeyDriveMarker(id))).toBe(false);
  });

  it('gives up with a message when the upload never ends', async () => {
    const id = savePost('a');
    shared.markBusy(shared.journeyDriveMarker(id));
    const { deps, calls } = fakeDeps();
    await expect(refreshPostingTexts(id, deps)).rejects.toThrow('belum selesai');
    expect(calls).toEqual([]);
    shared.markDone(shared.journeyDriveMarker(id));
  });
});

describe('hasPostingLeft', () => {
  const x = { at: 'x' };
  it('is a reel not posted everywhere, or a long video not shared everywhere, once in Drive', () => {
    expect(hasPostingLeft({ status: 'ready', drive: DRIVE })).toBe(true);
    expect(hasPostingLeft({ status: 'posted', drive: DRIVE })).toBe(false);
    expect(hasPostingLeft({ status: 'ready' })).toBe(false);
    expect(hasPostingLeft({ status: 'posted', format: 'long', posted: { youtube: x }, drive: DRIVE })).toBe(true);
    const shared = { status: 'posted' as const, format: 'long' as const, posted: { youtube: x, facebook: x, instagram: x, tiktok: x }, drive: DRIVE };
    expect(hasPostingLeft(shared)).toBe(true);
    expect(hasPostingLeft({ ...shared, facebookStory: x })).toBe(false);
    expect(hasPostingLeft({ status: 'needs_review', format: 'long', drive: DRIVE })).toBe(false);
  });
});

describe('refreshAllPostingTexts', () => {
  it('goes in YouTube order and ends with the checklist', async () => {
    const later = savePost('later', { scheduledFor: '2026-12-29T05:00' });
    const sooner = savePost('sooner', { scheduledFor: '2026-12-28T05:00' });
    const { deps, calls } = fakeDeps();
    expect(await refreshAllPostingTexts(deps)).toBe(2);
    expect(calls).toEqual([`drive ${sooner}`, `calendar ${sooner}`, `drive ${later}`, `calendar ${later}`]);
    expect(deps.sheet).toHaveBeenCalledTimes(1);
  });
});
