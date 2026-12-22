import { describe, expect, it } from 'vitest';
import type { JourneyPost } from '@kantor/shared';
import { compilationChoices, defaultCompilationTitle, orderedSelection } from './compilationView';

const reel = (id: string, source: string, scheduledFor: string): JourneyPost => ({
  id,
  status: 'ready',
  created: '2026-12-01T00:00:00Z',
  updated: '2026-12-01T00:00:00Z',
  scheduledFor,
  idea: { theme: 't', feeling: 'f', angle: '', evidence: source },
  script: { title: id, shortTitle: id, beats: [], evidences: [{ text: 'x', source }], slides: [], caption: '', hashtags: [] },
  log: [],
});
const posts = [
  reel('asr-2', "QS. Al-'Asr: 3", '2026-12-10T05:00'),
  reel('asr-1', "QS. Al-'Asr: 1-2", '2026-12-05T05:00'),
  reel('fajr', 'QS. Al-Fajr: 27-30', '2026-12-07T05:00'),
  reel('not-ready', "QS. Al-'Asr: 1", '2026-12-01T05:00'),
];
const isReady = (post: JourneyPost) => post.id !== 'not-ready';

describe('compilationChoices', () => {
  it('lists the ready reels oldest first and the surahs with at least two', () => {
    const choices = compilationChoices(posts, isReady);
    expect(choices.reels.map((p) => p.id)).toEqual(['asr-1', 'fajr', 'asr-2']);
    expect(choices.surahs.map((s) => [s.surah.name, s.count])).toEqual([["Al-'Asr", 2]]);
    expect(choices.surah).toBeUndefined();
  });

  it("keeps only the chosen surah's reels", () => {
    const choices = compilationChoices(posts, isReady, '103');
    expect(choices.surah?.number).toBe(103);
    expect(choices.reels.map((p) => p.id)).toEqual(['asr-1', 'asr-2']);
  });
});

describe('defaultCompilationTitle', () => {
  it("suggests the surah's title, or nothing", () => {
    expect(defaultCompilationTitle(compilationChoices(posts, isReady, '103').surah)).toBe("Pelajaran dari surat Al-'Asr");
    expect(defaultCompilationTitle()).toBe('');
  });
});

describe('orderedSelection', () => {
  const form = (entries: [string, string][]) => {
    const data = new FormData();
    for (const [key, value] of entries) data.append(key, value);
    return data;
  };

  it('follows the numbers the owner typed, then the list order for the rest', () => {
    const data = form([
      ['reel', 'a'],
      ['reel', 'b'],
      ['reel', 'c'],
      ['urutan-c', '1'],
      ['urutan-a', ''],
    ]);
    expect(orderedSelection(data)).toEqual(['c', 'a', 'b']);
  });

  it('keeps the list order when nothing is numbered', () => {
    expect(orderedSelection(form([['reel', 'x'], ['reel', 'y']]))).toEqual(['x', 'y']);
  });
});
