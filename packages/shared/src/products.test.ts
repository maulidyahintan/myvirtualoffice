import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRICE_IDR,
  PRODUCT_TYPES,
  episodeForProduct,
  formatRupiah,
  isDailyProductDue,
  listingProblems,
  nextProductType,
  productId,
  productsWaitingForOwner,
  nextFairyTaleVolume,
  statusAfterListing,
  PRODUCT_SECTIONS,
  PRODUCT_STATUSES,
  type ProductListing,
} from './products.ts';

const goodListing = (title: string): ProductListing => ({
  title,
  description: 'Worksheet doa hujan untuk anak 4–7 tahun. '.repeat(4),
  priceIdr: 15_000,
  tags: ['worksheet', 'anak muslim'],
});

describe('nextProductType', () => {
  it('starts with the first type when nothing was made yet', () => {
    expect(nextProductType([])).toBe(PRODUCT_TYPES[0]);
  });

  it('makes a type not made yet before repeating one', () => {
    expect(nextProductType(['worksheet', 'poster'])).toBe('flashcards');
  });

  it('goes back to the type made longest ago once every type was made', () => {
    expect(nextProductType(['fairytales', 'bundle', 'storybook', 'flashcards', 'poster', 'worksheet'])).toBe('worksheet');
  });

  it('makes the newest type (the fairy tale book) once the others were all made', () => {
    expect(nextProductType(['bundle', 'storybook', 'flashcards', 'poster', 'worksheet'])).toBe('fairytales');
  });
});

describe('episodeForProduct', () => {
  const episodes = [
    { id: 'old', rendered: true, isStory: true, modified: '2026-11-01' },
    { id: 'new', rendered: true, isStory: true, modified: '2026-11-10' },
    { id: 'draft', rendered: false, isStory: true, modified: '2026-11-15' },
    { id: 'hafalan', rendered: true, isStory: false, modified: '2026-11-16' },
  ];

  it('picks the newest rendered story episode', () => {
    expect(episodeForProduct('storybook', episodes, [])).toBe('new');
  });

  it('skips an episode that already has a product of that type', () => {
    expect(episodeForProduct('storybook', episodes, [{ type: 'storybook', episodeId: 'new' }])).toBe('old');
  });

  it('lets another product type use the same episode', () => {
    expect(episodeForProduct('bundle', episodes, [{ type: 'storybook', episodeId: 'new' }])).toBe('new');
  });

  it('never ties a fairy tale book to an episode', () => {
    expect(episodeForProduct('fairytales', episodes, [])).toBeUndefined();
  });

  it('is undefined when every episode already has one', () => {
    expect(episodeForProduct('storybook', episodes, [{ type: 'storybook', episodeId: 'new' }, { type: 'storybook', episodeId: 'old' }])).toBeUndefined();
  });
});

describe('listingProblems', () => {
  it('accepts a complete listing', () => {
    expect(listingProblems('shopee', goodListing('Worksheet Doa Hujan Anak Muslim PDF Siap Cetak'))).toEqual([]);
  });

  it("rejects a title too short for Shopee but fine for lynk.id", () => {
    const listing = goodListing('Doa Hujan Anak');
    expect(listingProblems('shopee', listing)[0]).toContain('Judul Shopee');
    expect(listingProblems('lynk', listing)).toEqual([]);
  });

  it('rejects a short description, a price out of range and too many tags', () => {
    const problems = listingProblems('lynk', { title: 'Poster Doa Masuk Rumah', description: 'pendek', priceIdr: 1_000, tags: Array.from({ length: 12 }, (_, i) => `t${i}`) });
    expect(problems).toHaveLength(3);
  });

  it('accepts every default price', () => {
    for (const price of Object.values(DEFAULT_PRICE_IDR)) expect(listingProblems('lynk', { ...goodListing('Poster Doa Masuk Rumah'), priceIdr: price })).toEqual([]);
  });
});

describe('formatRupiah', () => {
  it('writes rupiah with dots for thousands', () => {
    expect(formatRupiah(15_000)).toBe('Rp15.000');
  });
});

describe('productId', () => {
  it('is the type, a short slug of the title and a time suffix', () => {
    expect(productId('poster', 'Doa Masuk Rumah — Adab Anak!', 1_700_000_000_000)).toMatch(/^poster-doa-masuk-rumah-adab-anak-[a-z0-9]{4}$/);
  });

  it('still works for a title without letters', () => {
    expect(productId('worksheet', 'ﷺ', 1)).toMatch(/^worksheet-produk-/);
  });
});

describe('isDailyProductDue', () => {
  const settings = { active: true, time: '09:00' };

  it("is due after the set time when today's product was not made", () => {
    expect(isDailyProductDue(settings, '2026-11-20', '09:30', '2026-11-19')).toBe(true);
  });

  it('waits before the set time, after it was made today, or when turned off', () => {
    expect(isDailyProductDue(settings, '2026-11-20', '08:59', '2026-11-19')).toBe(false);
    expect(isDailyProductDue(settings, '2026-11-20', '10:00', '2026-11-20')).toBe(false);
    expect(isDailyProductDue({ ...settings, active: false }, '2026-11-20', '10:00', undefined)).toBe(false);
  });
});

describe('products page', () => {
  it('shows every status in exactly one section', () => {
    const shown = PRODUCT_SECTIONS.flatMap((section) => section.statuses);
    expect([...shown].sort()).toEqual([...PRODUCT_STATUSES].sort());
  });

  it('counts the products waiting for the owner', () => {
    expect(productsWaitingForOwner([{ status: 'needs_review' }, { status: 'ready' }, { status: 'listed' }, { status: 'making' }])).toBe(2);
  });

  it('stays ready to upload until both marketplaces have it', () => {
    expect(statusAfterListing({ lynk: { at: '2026-11-20' } })).toBe('ready');
    expect(statusAfterListing({ lynk: { at: '2026-11-20' }, shopee: { at: '2026-11-20', url: 'https://shopee.co.id/x' } })).toBe('listed');
  });
});

describe('nextFairyTaleVolume', () => {
  it('starts the series at volume 1', () => {
    expect(nextFairyTaleVolume([{ content: undefined }])).toBe(1);
  });

  it('continues after the highest volume made so far', () => {
    const book = (volume: number) => ({ content: { kind: 'fairytales' as const, series: 'Seri Dongeng Tasnie', volume, theme: 't', stories: [] } });
    expect(nextFairyTaleVolume([book(1), book(3), { content: undefined }])).toBe(4);
  });
});
