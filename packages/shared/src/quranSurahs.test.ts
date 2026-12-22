import { describe, expect, it } from 'vitest';
import { findSurah, journeySurahIndex, QURAN_SURAH_COUNT, QURAN_SURAHS, surahKey, surahReferences, verseNumbers, verseRangeLabel } from './quranSurahs.ts';

type Post = Parameters<typeof journeySurahIndex>[0][number];

const post = (id: string, sources: string[], extra: Partial<Post> = {}): Post => ({
  id,
  status: 'needs_script_approval',
  idea: { theme: 't', feeling: 'f', angle: '', evidence: '' },
  script: {
    title: id,
    beats: [{ kind: 'hook', narration: 'n', onScreen: 'o' }, ...sources.slice(1).map((source) => ({ kind: 'verse' as const, narration: 'n', onScreen: 'o', source }))],
    evidences: sources.slice(0, 1).map((source) => ({ text: 'x', source })),
    slides: [],
    caption: '',
    hashtags: [],
    shortTitle: '',
  },
  ...extra,
});

describe('QURAN_SURAHS', () => {
  it('lists all 114 surahs in order', () => {
    expect(QURAN_SURAHS).toHaveLength(QURAN_SURAH_COUNT);
    expect(QURAN_SURAHS.every((surah, i) => surah.number === i + 1)).toBe(true);
  });

  it('gives every name and spelling its own key, so no two surahs are confused', () => {
    const owners = new Map<string, number>();
    for (const surah of QURAN_SURAHS) {
      for (const name of [surah.name, ...(surah.aliases ?? [])]) {
        const owner = owners.get(surahKey(name));
        expect(owner === undefined || owner === surah.number, `${name} collides with surah ${owner}`).toBe(true);
        owners.set(surahKey(name), surah.number);
      }
    }
  });
});

describe('findSurah', () => {
  it.each([
    ['At-Talaq', 65],
    ['Ath-Thalaq', 65],
    ['Ath Thalaq', 65],
    ['al insiqaq', 84],
    ['Al-Inshiqaq', 84],
    ['Al-Kafiruun', 109],
    ["Al-'Asr", 103],
    ['Al-Asr', 103],
    ['surat Al-Fajr', 89],
    ['Ali Imran', 3],
    ['Al-Muddatstsir', 74],
    ['Al-Kahfi', 18],
    ['Adz-Dzariyat', 51],
    ['Yaasiin', 36],
    ['84', 84],
  ])('reads %s as surah %i', (name, number) => {
    expect(findSurah(name)?.number).toBe(number);
  });

  it('finds nothing for an unknown name or a number out of range', () => {
    expect(findSurah('Al-Bukhari')).toBeUndefined();
    expect(findSurah('115')).toBeUndefined();
  });
});

describe('surahReferences', () => {
  it('reads the surah and verses of the usual source styles', () => {
    expect(surahReferences('QS. Maryam: 23–26')).toEqual([{ written: 'Maryam', surah: QURAN_SURAHS[18], verses: '23–26' }]);
    expect(surahReferences('QS. 84: 6–9')[0]).toMatchObject({ surah: { number: 84 }, verses: '6–9' });
    expect(surahReferences('QS. Al-Baqarah ayat 186 + HR. Ahmad 11133')[0]).toMatchObject({ surah: { number: 2 }, verses: '186' });
    expect(surahReferences('Tafsir Ibnu Katsir, QS. Al-Kafirun')[0]).toMatchObject({ surah: { number: 109 }, verses: undefined });
  });

  it('reads every reference in one source, stopping at remarks and hadith', () => {
    const references = surahReferences("QS. Al-'Asr: 1-3 & HR. Bukhari 6412; QS. Maryam ayat 2–9, terutama ayat 3–4 (doa)");
    expect(references.map((r) => [r.surah?.number, r.verses])).toEqual([
      [103, '1-3'],
      [19, '2–9'],
    ]);
  });

  it('keeps a name no surah matches, and ignores text without "QS."', () => {
    expect(surahReferences('QS. Al-Bukhari: 3')).toEqual([{ written: 'Al-Bukhari', verses: '3' }]);
    expect(surahReferences('HR. Muslim no. 2735')).toEqual([]);
    expect(surahReferences(undefined)).toEqual([]);
  });
});

describe('verseNumbers', () => {
  it('expands single verses, ranges and lists', () => {
    expect(verseNumbers('86–87, 96')).toEqual([86, 87, 96]);
    expect(verseNumbers('1-3')).toEqual([1, 2, 3]);
  });

  it('skips a range that runs backwards or past the longest surah', () => {
    expect(verseNumbers('9–3, 5')).toEqual([5]);
    expect(verseNumbers('1–999')).toEqual([]);
    expect(verseNumbers(undefined)).toEqual([]);
  });
});

describe('verseRangeLabel', () => {
  it('joins neighbouring verses into ranges, sorted and without repeats', () => {
    expect(verseRangeLabel([9, 3, 4, 5, 7, 10, 4])).toBe('3–5, 7, 9–10');
    expect(verseRangeLabel([])).toBe('');
  });
});

describe('journeySurahIndex', () => {
  it('lists each surah with the posts drawing on it and their verses, once per post', () => {
    const posts = [post('a', ['QS. Al-Fajr: 27–30', 'QS. Al-Fajr: 15']), post('b', ['QS. Ath-Thalaq: 2–3', 'QS. Al-Fajr: 27–30'])];
    const index = journeySurahIndex(posts);
    const fajr = index.surahs[88];
    expect(fajr.surah.name).toBe('Al-Fajr');
    expect(fajr.episodes.map((e) => [e.post.id, e.verses])).toEqual([
      ['a', [15, 27, 28, 29, 30]],
      ['b', [27, 28, 29, 30]],
    ]);
    expect(index.surahs[64].episodes.map((e) => e.post.id)).toEqual(['b']);
    expect(index.surahs.filter((s) => s.episodes.length)).toHaveLength(2);
  });

  it("reads an idea's evidence before it has a script, and leaves rejected posts out", () => {
    const idea = post('idea', [], { script: undefined, idea: { theme: 't', feeling: 'f', angle: '', evidence: 'QS. Yusuf ayat 83–87' } });
    const rejected = post('no', ['QS. Yusuf: 4'], { status: 'rejected' });
    expect(journeySurahIndex([idea, rejected]).surahs[11].episodes.map((e) => [e.post.id, e.verses])).toEqual([['idea', [83, 84, 85, 86, 87]]]);
  });

  it('reports a source whose surah is not recognised, once per post', () => {
    const index = journeySurahIndex([post('a', ['QS. Al-Xyz: 1', 'QS. Al-Xyz: 2'])]);
    expect(index.unknown.map((u) => [u.post.id, u.written])).toEqual([['a', 'Al-Xyz']]);
  });
});
