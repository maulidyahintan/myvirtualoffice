// The text of a hadith in Arabic and Indonesian by its book and number, from the open hadith-api collection
// (github.com/fawazahmed0/hadith-api). A book is downloaded once and kept in data/cache. Like the Quran's verses,
// a hadith's Arabic is never written by AI: it is copied from here.
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, paths, writeJsonAtomic, type HadithBook, type HadithReference } from '@kantor/shared';

const EDITIONS = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';
/** Narrations of one number offered to choose from (Muslim numbers the same hadith's chains .01, .02 …). */
const MAX_NARRATIONS = 3;
/** Shorter texts only say "the same as before", without the hadith's words. */
const MIN_TEXT_CHARS = 90;

interface EditionHadith {
  hadithnumber: number;
  arabicnumber?: number | string;
  text: string;
}

export interface HadithText {
  arabic: string;
  indonesian: string;
}

const loaded = new Map<string, Promise<EditionHadith[]>>();

async function readEdition(name: string): Promise<EditionHadith[]> {
  const file = path.join(paths.data(), 'cache', 'hadits', `${name}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as EditionHadith[];
  const res = await fetch(`${EDITIONS}/${name}.min.json`);
  if (!res.ok) throw new Error(`Gagal mengambil teks hadits ${name} (HTTP ${res.status})`);
  const { hadiths } = (await res.json()) as { hadiths: EditionHadith[] };
  ensureDir(path.dirname(file));
  writeJsonAtomic(file, hadiths);
  return hadiths;
}

function edition(language: 'ara' | 'ind', book: HadithBook): Promise<EditionHadith[]> {
  const name = `${language}-${book}`;
  const reading = loaded.get(name) ?? readEdition(name);
  loaded.set(name, reading);
  // a failed download is tried again next time
  reading.catch(() => loaded.delete(name));
  return reading;
}

/** The narrations under a number: our sources number Muslim as the printed book does, kept here as "arabicnumber". */
export function narrationsOf(hadiths: readonly EditionHadith[], { book, number }: HadithReference): EditionHadith[] {
  const numberOf = (hadith: EditionHadith) => (book === 'muslim' ? Math.floor(Number(hadith.arabicnumber)) : hadith.hadithnumber);
  return hadiths.filter((hadith) => numberOf(hadith) === number && hadith.text.length >= MIN_TEXT_CHARS).slice(0, MAX_NARRATIONS);
}

/** The hadith's narrations with their Indonesian translation (empty when the collection lacks it). */
export async function fetchHadith(reference: HadithReference): Promise<HadithText[]> {
  const [arabic, indonesian] = await Promise.all([edition('ara', reference.book), edition('ind', reference.book)]);
  return narrationsOf(arabic, reference).map((narration) => ({
    arabic: narration.text,
    indonesian: indonesian.find((hadith) => hadith.hadithnumber === narration.hadithnumber)?.text ?? '',
  }));
}
