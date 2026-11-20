import { describe, expect, it } from 'vitest';
import { CARDS_PER_PAGE } from '../../video/src/products/pageLayout';
import { CARDS_PER_PAGE_FOR_PDF } from './productConstants.ts';
import { contentFromDraft, pageSpecs, sceneFrameSeconds, storyScenes, type ProductDraft } from './productPlan.ts';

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
