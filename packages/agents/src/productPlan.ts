// What the product maker asks the agent for, and how its answer becomes a product: the content of the chosen
// type and the list of printed pages. Pure, unit-tested.
import { z } from 'zod';
import {
  BACKGROUNDS,
  COLORING_ITEMS,
  type ProductContent,
  type ProductPageSpec,
  type ProductType,
  type StorybookContent,
  type WorksheetContent,
} from '@kantor/shared';
import { CARDS_PER_PAGE_FOR_PDF } from './productConstants.ts';

const ListingSchema = z.object({
  title: z.string(),
  description: z.string(),
  priceIdr: z.number().int(),
  tags: z.array(z.string()).max(10),
});

const WorksheetPageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('tracing'), title: z.string(), letters: z.array(z.string()).min(1).max(6), instruction: z.string() }),
  z.object({ type: z.literal('matching'), title: z.string(), pairs: z.array(z.object({ left: z.string(), right: z.string() })).min(3).max(6), instruction: z.string() }),
  z.object({ type: z.literal('coloring'), title: z.string(), item: z.enum(COLORING_ITEMS), caption: z.string() }),
  z.object({
    type: z.literal('quiz'),
    title: z.string(),
    questions: z.array(z.object({ question: z.string(), options: z.array(z.string()).min(2).max(4), answerIndex: z.number().int().min(0) })).min(1).max(4),
  }),
]);

const WorksheetSchema = z.object({ pages: z.array(WorksheetPageSchema).min(2).max(8) });
const PosterSchema = z.object({
  heading: z.string(),
  arabic: z.string().optional(),
  latin: z.string().optional(),
  meaning: z.string(),
  source: z.string(),
  points: z.array(z.string()).max(4),
  background: z.enum(BACKGROUNDS),
});
const FlashcardsSchema = z.object({ cards: z.array(z.object({ front: z.string(), arabic: z.string().optional(), back: z.string() })).min(6).max(30) });
const StorybookSchema = z.object({ pages: z.array(z.object({ scene: z.number().int().min(1), text: z.string() })).min(3).max(12), closing: z.string() });

/** The agent's answer: the product's title, its content for the asked type, the cover points and the listings. */
export const ProductDraftSchema = z.object({
  title: z.string(),
  coverPoints: z.array(z.string()).min(2).max(4),
  worksheet: WorksheetSchema.optional(),
  poster: PosterSchema.optional(),
  flashcards: FlashcardsSchema.optional(),
  storybook: StorybookSchema.optional(),
  listings: z.object({ lynk: ListingSchema, shopee: ListingSchema }),
});
export type ProductDraft = z.infer<typeof ProductDraftSchema>;

const need = <T>(part: T | undefined, name: string): T => {
  if (!part) throw new Error(`Pembuat produk tidak mengisi bagian "${name}"`);
  return part;
};

/** The product content of `type` from the agent's draft (fails when the needed part is missing). */
export function contentFromDraft(type: ProductType, draft: ProductDraft): ProductContent {
  switch (type) {
    case 'worksheet':
      return { kind: 'worksheet', ...need(draft.worksheet, 'worksheet') };
    case 'poster':
      return { kind: 'poster', ...need(draft.poster, 'poster') };
    case 'flashcards':
      return { kind: 'flashcards', ...need(draft.flashcards, 'flashcards') };
    case 'storybook':
      return { kind: 'storybook', ...need(draft.storybook, 'storybook') };
    case 'bundle':
      return {
        kind: 'bundle',
        worksheet: { kind: 'worksheet', ...need(draft.worksheet, 'worksheet') },
        poster: { kind: 'poster', ...need(draft.poster, 'poster') },
        flashcards: { kind: 'flashcards', ...need(draft.flashcards, 'flashcards') },
      };
  }
}

const worksheetPages = (content: WorksheetContent): ProductPageSpec[] => content.pages.map((page) => ({ kind: 'worksheet', page }));

const flashcardPages = (cards: { front: string; arabic?: string; back: string }[]): ProductPageSpec[] => {
  const pages: ProductPageSpec[] = [];
  for (let i = 0; i < cards.length; i += CARDS_PER_PAGE_FOR_PDF) pages.push({ kind: 'flashcards', cards: cards.slice(i, i + CARDS_PER_PAGE_FOR_PDF) });
  return pages;
};

const storyPages = (content: StorybookContent, title: string, sceneImages: Record<number, string>): ProductPageSpec[] => [
  { kind: 'title', title, subtitle: 'Buku cerita bergambar Tasnie Channel' },
  ...content.pages.map((page, i): ProductPageSpec => ({ kind: 'story', image: sceneImages[page.scene], text: page.text, pageNumber: i + 1 })),
  { kind: 'story', text: content.closing, pageNumber: content.pages.length + 1 },
];

/**
 * The printed pages of a product, in order. Story pages show the picture of their scene (`sceneImages`, by
 * 1-based scene number) when it was taken from the episode's video.
 */
export function pageSpecs(content: ProductContent, title: string, sceneImages: Record<number, string> = {}): ProductPageSpec[] {
  switch (content.kind) {
    case 'worksheet':
      return worksheetPages(content);
    case 'poster':
      return [{ kind: 'poster', poster: content }];
    case 'flashcards':
      return flashcardPages(content.cards);
    case 'storybook':
      return storyPages(content, title, sceneImages);
    case 'bundle':
      return [{ kind: 'poster', poster: content.poster }, ...worksheetPages(content.worksheet), ...flashcardPages(content.flashcards.cards)];
  }
}

/** Scenes whose picture a story book needs (1-based, in order, no repeats). */
export function storyScenes(content: ProductContent): number[] {
  if (content.kind !== 'storybook') return [];
  return [...new Set(content.pages.map((page) => page.scene))];
}

/** The time (seconds) in the rendered video that shows a scene well: a little past its middle. */
export function sceneFrameSeconds(scene: { start: number; duration: number }): number {
  const SHOWN_AT = 0.6;
  return scene.start + scene.duration * SHOWN_AT;
}
