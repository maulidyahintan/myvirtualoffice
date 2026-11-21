import { describe, expect, it } from 'vitest';
import { CARDS_PER_PAGE } from '../../video/src/products/pageLayout';
import { CARDS_PER_PAGE_FOR_PDF } from './productConstants.ts';
import { contentFromDraft, drawableScene, fairyIllustrations, illustrationKey, pageSpecs, sceneFrameSeconds, storyScenes, type ProductDraft } from './productPlan.ts';

const listing = { title: 'Worksheet Doa Hujan Anak Muslim PDF', description: 'x'.repeat(120), priceIdr: 15_000, tags: ['doa'] };
const poster = { heading: 'Doa Hujan', meaning: 'Ya Allah, turunkan hujan yang bermanfaat', source: 'HR. Bukhari no. 1032', points: ['Berdoa saat hujan'], background: 'garden' as const };
const cards = Array.from({ length: 8 }, (_, i) => ({ front: `Kartu ${i + 1}`, back: 'Arti' }));
const draft: ProductDraft = {
  title: 'Doa Hujan',
  coverPoints: ['Siap cetak A4', 'Dengan sumber hadits'],
  worksheet: { pages: [{ type: 'coloring', title: 'Mewarnai', item: 'umbrella-rain', caption: 'Warnai payungnya' }, { type: 'tracing', title: 'Menebalkan', letters: ['ا'], instruction: 'Tebalkan' }] },
  poster,
  flashcards: { cards },
  storybook: { pages: [{ scene: 2, text: 'Hujan turun.' }, { scene: 5, text: 'Mamas berdoa.' }, { scene: 2, text: 'Mochi bersembunyi.' }], closing: 'Hujan itu rahmat.' },
  listings: { lynk: listing, shopee: listing },
};

describe('contentFromDraft', () => {
  it('takes the part of the asked type', () => {
    expect(contentFromDraft('poster', draft)).toEqual({ kind: 'poster', ...poster });
  });

  it('gathers worksheet, poster and flashcards into a bundle', () => {
    const bundle = contentFromDraft('bundle', draft);
    expect(bundle.kind).toBe('bundle');
  });

  it('fails clearly when the agent left the needed part out', () => {
    expect(() => contentFromDraft('poster', { ...draft, poster: undefined })).toThrow('poster');
  });
});

describe('pageSpecs', () => {
  it('prints six flashcards per page', () => {
    const pages = pageSpecs(contentFromDraft('flashcards', draft), 'Doa');
    expect(pages).toHaveLength(2);
    expect(CARDS_PER_PAGE_FOR_PDF).toBe(CARDS_PER_PAGE);
  });

  it('opens a story book with a title page and ends it with the closing', () => {
    const pages = pageSpecs(contentFromDraft('storybook', draft), 'Hujan Deras', { 2: 'data:image/jpeg;base64,AAA' });
    expect(pages[0]).toEqual({ kind: 'title', title: 'Hujan Deras', subtitle: expect.any(String) });
    expect(pages[1]).toMatchObject({ kind: 'story', image: 'data:image/jpeg;base64,AAA', pageNumber: 1 });
    expect(pages.at(-1)).toMatchObject({ kind: 'story', text: 'Hujan itu rahmat.' });
  });

  it('puts the poster first in a bundle', () => {
    const pages = pageSpecs(contentFromDraft('bundle', draft), 'Doa');
    expect(pages[0].kind).toBe('poster');
    expect(pages).toHaveLength(1 + 2 + 2);
  });
});

describe('storyScenes', () => {
  it('lists each scene a story book shows once', () => {
    expect(storyScenes(contentFromDraft('storybook', draft))).toEqual([2, 5]);
    expect(storyScenes(contentFromDraft('poster', draft))).toEqual([]);
  });
});

describe('sceneFrameSeconds', () => {
  it('picks a moment a little past the middle of the scene', () => {
    expect(sceneFrameSeconds({ start: 10, duration: 10 })).toBe(16);
  });
});

const tale = (title: string) => ({
  title,
  pages: Array.from({ length: 4 }, (_, i) => ({ text: `Halaman ${i + 1}`, scene: { background: 'garden' as const, characters: ['mamas' as const], expression: 'happy' as const } })),
  lesson: { meaning: 'Senyummu kepada saudaramu adalah sedekah', source: 'HR. Tirmidzi no. 1956' },
  moral: 'Ayo tersenyum',
});
const fairyDraft: ProductDraft = { ...draft, fairytales: { theme: 'Adab Sehari-hari', stories: [tale('Senyum Mamas'), tale('Mochi Lapar'), tale('Hujan Turun'), tale('Bantu Ibu')] } };

describe('fairy tale books', () => {
  it('numbers the volume and names the series', () => {
    const book = contentFromDraft('fairytales', fairyDraft, 3);
    expect(book).toMatchObject({ kind: 'fairytales', volume: 3, series: 'Seri Dongeng Tasnie' });
  });

  it('needs one illustration per page of every tale', () => {
    const scenes = fairyIllustrations(contentFromDraft('fairytales', fairyDraft));
    expect(Object.keys(scenes)).toHaveLength(16);
    expect(scenes[illustrationKey(3, 3)]).toBeDefined();
  });

  it('opens with the cover and contents, then title, pages and lesson for each tale', () => {
    const pages = pageSpecs(contentFromDraft('fairytales', fairyDraft), 'x', {}, { [illustrationKey(0, 0)]: 'img' });
    expect(pages.map((p) => p.kind).slice(0, 4)).toEqual(['fairyCover', 'fairyContents', 'fairyStoryTitle', 'fairyPage']);
    expect(pages[0]).toMatchObject({ image: 'img' });
    expect(pages).toHaveLength(2 + 4 * (1 + 4 + 1));
    expect(pages.filter((p) => p.kind === 'fairyLesson')).toHaveLength(4);
  });

  it('numbers the story pages across the whole book', () => {
    const numbers = pageSpecs(contentFromDraft('fairytales', fairyDraft), 'x').flatMap((p) => (p.kind === 'fairyPage' ? [p.pageNumber] : []));
    expect(numbers).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  });
});

describe('drawableScene', () => {
  it('drops actions a character cannot do or that name someone not in the picture', () => {
    const scene = drawableScene({
      background: 'garden',
      characters: ['mamas'],
      expression: 'happy',
      actions: [
        { character: 'mamas', action: 'playing' },
        { character: 'mochi', action: 'sleeping' },
        { character: 'mamas', action: 'hugging' },
      ],
    });
    expect(scene.actions).toEqual([{ character: 'mamas', action: 'playing' }]);
  });

  it('leaves no empty action list', () => {
    expect(drawableScene({ background: 'garden', characters: ['mamas'], expression: 'happy', actions: [{ character: 'mochi', action: 'sleeping' }] }).actions).toBeUndefined();
  });
});
