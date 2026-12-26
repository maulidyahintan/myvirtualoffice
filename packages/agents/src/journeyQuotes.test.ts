import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'journey-quotes-'));
process.env.KANTOR_ROOT = root;
const runAgent = vi.fn();
vi.mock('./run-agent.ts', () => ({ runAgent: (spec: unknown) => runAgent(spec) }));

const { completeJourneyQuotes, followsKemenag, sourcePassage } = await import('./journeyQuotes.ts');
const { narrationsOf } = await import('./hadithText.ts');
const shared = await import('@kantor/shared');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
beforeEach(() => runAgent.mockReset());

const HADITH_TEXT = 'حَدَّثَنَا مُحَمَّدٌ، قَالَ مَا عَابَ النَّبِيُّ صلى الله عليه وسلم طَعَامًا قَطُّ، إِنِ اشْتَهَاهُ أَكَلَهُ‏.‏';
const HADITH_SOURCE = 'HR. Bukhari no. 5409, dari Abu Hurairah';
const VERSE = { nomorAyat: 23, teksArab: 'يٰلَيْتَنِيْ مِتُّ قَبْلَ هٰذَا', teksLatin: '', teksIndonesia: 'Wahai, betapa baiknya aku mati sebelum ini' };
const sources = {
  surah: vi.fn(async () => ({ ayat: [VERSE] })),
  hadith: vi.fn(async () => [{ arabic: HADITH_TEXT, indonesian: 'Nabi tidak pernah mencela makanan' }]),
};

function savePost() {
  const post = shared.createJourneyIdeaPost({ theme: 'syukur', feeling: 'bosan', angle: '', evidence: '' }, 'uji');
  return shared.saveJourneyPost({
    ...post,
    script: {
      title: 't',
      beats: [
        { kind: 'hook', narration: 'n', onScreen: 'o' },
        { kind: 'verse', narration: 'n', onScreen: 'o', arabic: VERSE.teksArab, source: 'QS. Maryam: 23' },
        { kind: 'story', narration: 'Nabi tidak pernah mencela makanan', onScreen: 'o', source: HADITH_SOURCE },
      ],
      evidences: [],
      slides: [{ kind: 'cover', body: 'c' }, { kind: 'body', body: 'Nabi tidak mencela', source: 'HR. Bukhari no. 5409' }],
      caption: '',
      hashtags: [],
      shortTitle: '',
    },
  });
}

describe('sourcePassage', () => {
  it("copies the passage with the source's own letters and marks", () => {
    expect(sourcePassage(HADITH_TEXT, 'ما عاب النبي صلى الله عليه وسلم طعاما قط')).toBe('مَا عَابَ النَّبِيُّ صلى الله عليه وسلم طَعَامًا قَطُّ');
  });

  it('finds nothing for words that are not in the source', () => {
    expect(sourcePassage(HADITH_TEXT, 'ما أحب النبي طعاما')).toBeUndefined();
    expect(sourcePassage(HADITH_TEXT, '')).toBeUndefined();
  });
});

describe('followsKemenag', () => {
  it("accepts a part of Kemenag's wording and refuses another one", () => {
    expect(followsKemenag('betapa baiknya aku mati', VERSE.teksIndonesia)).toBe(true);
    expect(followsKemenag('andai saja diriku wafat dahulu', VERSE.teksIndonesia)).toBe(false);
  });
});

describe('narrationsOf', () => {
  const long = 'x'.repeat(100);

  it("follows the printed book's numbers in Muslim and skips chains without the words", () => {
    const hadiths = [
      { hadithnumber: 2734, arabicnumber: '900', text: long },
      { hadithnumber: 6932, arabicnumber: '2734.01', text: long },
      { hadithnumber: 6933, arabicnumber: '2734.02', text: 'sama' },
    ];
    expect(narrationsOf(hadiths, { book: 'muslim', number: 2734 }).map((h) => h.hadithnumber)).toEqual([6932]);
    expect(narrationsOf(hadiths, { book: 'bukhari', number: 2734 }).map((h) => h.hadithnumber)).toEqual([2734]);
  });
});

describe('completeJourneyQuotes', () => {
  const good = [
    { id: 0, arabic: VERSE.teksArab, translation: 'betapa baiknya aku mati sebelum ini' },
    { id: 1, arabic: 'ما عاب النبي صلى الله عليه وسلم طعاما قط', translation: 'Nabi ﷺ tidak pernah sekali pun mencela makanan' },
  ];

  it('adds the missing meaning and the hadith text to the beats and the carousel, once', async () => {
    const { id } = savePost();
    runAgent.mockResolvedValue({ quotes: good });

    expect(await completeJourneyQuotes(id, sources)).toBe(2);

    const script = shared.getJourneyPost(id)!.script!;
    expect(script.beats[1]).toMatchObject({ arabic: VERSE.teksArab, translation: good[0].translation });
    expect(script.beats[2].arabic).toContain('مَا عَابَ النَّبِيُّ');
    expect(script.slides[1]).toMatchObject({ kind: 'verse', body: good[1].translation, source: 'HR. Bukhari no. 5409' });
    expect(script.slides).toHaveLength(3);

    expect(await completeJourneyQuotes(id, sources)).toBe(0);
    expect(runAgent).toHaveBeenCalledTimes(1);
  });

  it('asks again for Arabic that is not in the source, and leaves the beat alone when it stays wrong', async () => {
    const { id } = savePost();
    runAgent.mockResolvedValue({ quotes: [good[0], { ...good[1], arabic: 'كلام غير موجود' }] });

    expect(await completeJourneyQuotes(id, sources)).toBe(1);

    expect(runAgent).toHaveBeenCalledTimes(2);
    expect(runAgent.mock.calls[1][0].prompt).toContain('disalin persis');
    expect(shared.getJourneyPost(id)!.script!.beats[2].arabic).toBeUndefined();
    expect(shared.getJourneyPost(id)!.log.at(-1)?.message).toContain(`Belum ada: ${HADITH_SOURCE}`);
  });
});
