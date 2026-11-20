// What a digital product contains, per type: shared by the product maker (agents) and the page drawings
// (video), so it holds types and constants only (no file access).
import type { Background } from './types.ts';

/** Line drawings children can colour: things and nature only (no living beings, following Ibn Abbas's advice). */
export const COLORING_ITEMS = ['mosque', 'crescent-moon', 'prayer-mat', 'quran-stand', 'tree', 'flower', 'umbrella-rain', 'honey-jar', 'house', 'sun-and-cloud'] as const;
export type ColoringItem = (typeof COLORING_ITEMS)[number];

export type WorksheetPage =
  | { type: 'tracing'; title: string; letters: string[]; instruction: string }
  | { type: 'matching'; title: string; pairs: { left: string; right: string }[]; instruction: string }
  | { type: 'coloring'; title: string; item: ColoringItem; caption: string }
  | { type: 'quiz'; title: string; questions: { question: string; options: string[]; answerIndex: number }[] };

export interface WorksheetContent {
  kind: 'worksheet';
  pages: WorksheetPage[];
}

export interface PosterContent {
  kind: 'poster';
  heading: string;
  arabic?: string;
  latin?: string;
  meaning: string;
  /** Specific source (surah:ayah, or narrator and hadith number). */
  source: string;
  /** Short practical points for children (adab). */
  points: string[];
  background: Background;
}

export interface FlashcardsContent {
  kind: 'flashcards';
  cards: { front: string; arabic?: string; back: string }[];
}

export interface StorybookContent {
  kind: 'storybook';
  /** One page per chosen scene of the episode: its picture and a short text. */
  pages: { scene: number; text: string }[];
  closing: string;
}

export interface BundleContent {
  kind: 'bundle';
  worksheet: WorksheetContent;
  poster: PosterContent;
  flashcards: FlashcardsContent;
}

export type ProductContent = WorksheetContent | PosterContent | FlashcardsContent | StorybookContent | BundleContent;

/** What one printed page of a product shows (drawn by the video package's ProductPage still). */
export type ProductPageSpec =
  | { kind: 'worksheet'; page: WorksheetPage }
  | { kind: 'poster'; poster: PosterContent }
  | { kind: 'flashcards'; cards: FlashcardsContent['cards'] }
  | { kind: 'story'; image?: string; text: string; pageNumber: number }
  | { kind: 'title'; title: string; subtitle: string };
