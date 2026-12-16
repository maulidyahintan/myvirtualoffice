// What a digital product contains, per type: shared by the product maker (agents) and the page drawings
// (video), so it holds types and constants only (no file access).
import type { Background, Character, CharacterAction, Expression, SceneProp } from './types.ts';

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

export type ProductContent = WorksheetContent | PosterContent | FlashcardsContent | StorybookContent | BundleContent | FairyTalesContent;

/** One illustration of a fairy tale page, drawn with the same scene engine as the videos (faceless characters). */
export interface IllustrationScene {
  background: Background;
  characters: Character[];
  expression: Expression;
  actions?: CharacterAction[];
  props?: SceneProp[];
}

/** A short fairy tale of the full-colour series: a few illustrated pages and its lesson with a sound source. */
export interface FairyTale {
  title: string;
  pages: { text: string; scene: IllustrationScene }[];
  /** The verse or authentic hadith the tale teaches, with its exact source. */
  lesson: { arabic?: string; latin?: string; meaning: string; source: string };
  moral: string;
}

/** One volume of the full-colour fairy tale series ("Seri Dongeng Tasnie"). */
export interface FairyTalesContent {
  kind: 'fairytales';
  series: string;
  volume: number;
  theme: string;
  stories: FairyTale[];
}

/** Name of the full-colour fairy tale series. */
export const FAIRY_TALE_SERIES = 'Seri Dongeng Tasnie';

/** What one printed page of a product shows (drawn by the video package's ProductPage still). */
export type ProductPageSpec =
  | { kind: 'worksheet'; page: WorksheetPage }
  | { kind: 'poster'; poster: PosterContent }
  | { kind: 'flashcards'; cards: FlashcardsContent['cards'] }
  | { kind: 'story'; image?: string; text: string; pageNumber: number }
  | { kind: 'title'; title: string; subtitle: string }
  // full-colour fairy tale book (A4 landscape): every page carries an illustration
  | { kind: 'fairyCover'; series: string; volume: number; theme: string; image?: string }
  | { kind: 'fairyContents'; titles: string[] }
  | { kind: 'fairyStoryTitle'; number: number; title: string; image?: string }
  | { kind: 'fairyPage'; image?: string; text: string; pageNumber: number }
  | { kind: 'fairyLesson'; title: string; lesson: FairyTale['lesson']; moral: string };

/** Fairy tale book pages are drawn on landscape A4 (the StoryBookPage still); the rest on portrait A4. */
export function isFairyPage(spec: ProductPageSpec): boolean {
  return spec.kind.startsWith('fairy');
}
