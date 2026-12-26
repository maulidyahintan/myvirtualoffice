import { describe, expect, it } from 'vitest';
import type { JourneyPost } from './journey.ts';
import { asbabFindingProblems, asbabIndex, asbabScriptProblems } from './journeyAsbab.ts';
import { longVideosInMaking } from './journeyLong.ts';

const HADITH = 'HR. Bukhari no. 4971 dan Muslim no. 208, dari Ibnu Abbas';

describe('asbabFindingProblems', () => {
  it('accepts an authentic narration about verses of the surah', () => {
    expect(asbabFindingProblems({ kind: 'asbab', verses: '1–5', hadith: HADITH }, 5)).toEqual([]);
  });

  it('refuses asbabun nuzul without an authentic numbered hadith, but not a story of the surah', () => {
    expect(asbabFindingProblems({ kind: 'asbab', verses: '1' }, 5)[0]).toContain('kisah');
    expect(asbabFindingProblems({ kind: 'asbab', verses: '1', hadith: 'HR. Ahmad no. 12' }, 5)).toHaveLength(1);
    expect(asbabFindingProblems({ kind: 'kisah', verses: '1–5' }, 5)).toEqual([]);
  });

  it('refuses verses the surah does not have', () => {
    expect(asbabFindingProblems({ kind: 'kisah', verses: '4–6' }, 5)[0]).toContain('1–5');
    expect(asbabFindingProblems({ kind: 'kisah', verses: 'awal' }, 5)).toHaveLength(1);
  });
});

describe('asbabScriptProblems', () => {
  const asbab = { surah: 111, kind: 'asbab' as const, verses: '1–5' };
  const beats = [{ kind: 'verse' as const, narration: '', onScreen: '', source: 'QS. Al-Lahab: 1' }];

  it('wants the edition and surah in the title and a verse of the surah on screen', () => {
    expect(asbabScriptProblems(asbab, { shortTitle: 'Asbabun Nuzul Surat Al-Lahab: Seruan di Bukit Shafa', beats })).toEqual([]);
    expect(asbabScriptProblems(asbab, { shortTitle: 'Seruan di Bukit Shafa', beats: [] })).toHaveLength(2);
  });

  it('does not let a story of the surah pass as asbabun nuzul', () => {
    expect(asbabScriptProblems({ ...asbab, kind: 'kisah' }, { shortTitle: 'Asbabun Nuzul Surat Al-Lahab', beats })[0]).toContain('Kisah Surat');
  });

  it('leaves other posts alone', () => {
    expect(asbabScriptProblems(undefined, { shortTitle: '', beats: [] })).toEqual([]);
  });
});

const post = (id: string, over: Partial<JourneyPost> = {}): JourneyPost => ({
  id, status: 'needs_review', created: id, updated: id, idea: { theme: 'asbabun nuzul', feeling: '', angle: '', evidence: '' }, asbab: { surah: 111 }, log: [], ...over,
});

describe('asbabIndex', () => {
  const stateOf = (posts: JourneyPost[]) => asbabIndex(posts)[110];

  it('lists all surahs, with the reel and its long video together', () => {
    const reel = post('a', { files: { reel: 'reel.mp4' } });
    const video = post('b', { format: 'long', sourceId: 'a' });
    expect(asbabIndex([])).toHaveLength(114);
    expect(stateOf([video, reel])).toMatchObject({ state: 'making', episodes: [{ reel: { id: 'a' }, video: { id: 'b' } }] });
    expect(stateOf([reel, { ...video, files: { reel: 'video-panjang.mp4' } }]).state).toBe('done');
  });

  it('does not count rejected posts or posts of other editions', () => {
    expect(stateOf([post('a', { status: 'rejected' }), post('b', { asbab: undefined })])).toMatchObject({ state: 'none', episodes: [] });
  });
});

describe('longVideosInMaking', () => {
  it('leaves the daily long-video places free for other reels', () => {
    expect(longVideosInMaking([post('b', { format: 'long' })])).toBe(0);
  });
});
