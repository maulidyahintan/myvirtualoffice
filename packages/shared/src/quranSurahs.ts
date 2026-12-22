// The 114 surahs of the Quran and which tasnie.journey posts draw on each, read from the "QS. …" sources of their
// scripts, so the owner can see what each surah already has and which surahs no post has used yet. Pure, unit-tested.
import type { JourneyPost } from './journey.ts';

export interface QuranSurah {
  number: number;
  /** The usual Indonesian spelling, e.g. "Al-Insyiqaq". */
  name: string;
  /** Other spellings writers use for it ("Ath-Thalaq" for At-Talaq). */
  aliases?: readonly string[];
}

export const QURAN_SURAH_COUNT = 114;

export const QURAN_SURAHS: readonly QuranSurah[] = [
  { number: 1, name: 'Al-Fatihah' },
  { number: 2, name: 'Al-Baqarah' },
  { number: 3, name: "Ali 'Imran", aliases: ['Al-Imran', 'Ali Imron'] },
  { number: 4, name: "An-Nisa'" },
  { number: 5, name: "Al-Ma'idah" },
  { number: 6, name: "Al-An'am" },
  { number: 7, name: "Al-A'raf" },
  { number: 8, name: 'Al-Anfal' },
  { number: 9, name: 'At-Taubah', aliases: ['At-Tawbah'] },
  { number: 10, name: 'Yunus' },
  { number: 11, name: 'Hud' },
  { number: 12, name: 'Yusuf' },
  { number: 13, name: "Ar-Ra'd" },
  { number: 14, name: 'Ibrahim' },
  { number: 15, name: 'Al-Hijr' },
  { number: 16, name: 'An-Nahl' },
  { number: 17, name: "Al-Isra'", aliases: ['Bani Israil'] },
  { number: 18, name: 'Al-Kahf', aliases: ['Al-Kahfi'] },
  { number: 19, name: 'Maryam' },
  { number: 20, name: 'Taha', aliases: ['Thaha'] },
  { number: 21, name: "Al-Anbiya'" },
  { number: 22, name: 'Al-Hajj' },
  { number: 23, name: "Al-Mu'minun" },
  { number: 24, name: 'An-Nur' },
  { number: 25, name: 'Al-Furqan' },
  { number: 26, name: "Asy-Syu'ara'" },
  { number: 27, name: 'An-Naml' },
  { number: 28, name: 'Al-Qasas' },
  { number: 29, name: "Al-'Ankabut" },
  { number: 30, name: 'Ar-Rum' },
  { number: 31, name: 'Luqman' },
  { number: 32, name: 'As-Sajdah' },
  { number: 33, name: 'Al-Ahzab' },
  { number: 34, name: "Saba'" },
  { number: 35, name: 'Fatir' },
  { number: 36, name: 'Yasin' },
  { number: 37, name: 'As-Saffat' },
  { number: 38, name: 'Sad' },
  { number: 39, name: 'Az-Zumar' },
  { number: 40, name: 'Gafir', aliases: ["Al-Mu'min"] },
  { number: 41, name: 'Fussilat' },
  { number: 42, name: 'Asy-Syura' },
  { number: 43, name: 'Az-Zukhruf' },
  { number: 44, name: 'Ad-Dukhan' },
  { number: 45, name: 'Al-Jasiyah', aliases: ['Al-Jatsiyah'] },
  { number: 46, name: 'Al-Ahqaf' },
  { number: 47, name: 'Muhammad' },
  { number: 48, name: 'Al-Fath' },
  { number: 49, name: 'Al-Hujurat' },
  { number: 50, name: 'Qaf' },
  { number: 51, name: 'Az-Zariyat', aliases: ['Adz-Dzariyat'] },
  { number: 52, name: 'At-Tur' },
  { number: 53, name: 'An-Najm' },
  { number: 54, name: 'Al-Qamar' },
  { number: 55, name: 'Ar-Rahman' },
  { number: 56, name: "Al-Waqi'ah" },
  { number: 57, name: 'Al-Hadid' },
  { number: 58, name: 'Al-Mujadilah' },
  { number: 59, name: 'Al-Hasyr' },
  { number: 60, name: 'Al-Mumtahanah', aliases: ['Al-Mumtahinah'] },
  { number: 61, name: 'As-Saff' },
  { number: 62, name: "Al-Jumu'ah" },
  { number: 63, name: 'Al-Munafiqun' },
  { number: 64, name: 'At-Tagabun' },
  { number: 65, name: 'At-Talaq' },
  { number: 66, name: 'At-Tahrim' },
  { number: 67, name: 'Al-Mulk' },
  { number: 68, name: 'Al-Qalam' },
  { number: 69, name: 'Al-Haqqah' },
  { number: 70, name: "Al-Ma'arij" },
  { number: 71, name: 'Nuh' },
  { number: 72, name: 'Al-Jinn' },
  { number: 73, name: 'Al-Muzzammil' },
  { number: 74, name: 'Al-Muddassir', aliases: ['Al-Muddatstsir', 'Al-Mudatsir'] },
  { number: 75, name: 'Al-Qiyamah' },
  { number: 76, name: 'Al-Insan', aliases: ['Ad-Dahr'] },
  { number: 77, name: 'Al-Mursalat' },
  { number: 78, name: "An-Naba'" },
  { number: 79, name: "An-Nazi'at" },
  { number: 80, name: "'Abasa" },
  { number: 81, name: 'At-Takwir' },
  { number: 82, name: 'Al-Infitar' },
  { number: 83, name: 'Al-Mutaffifin' },
  { number: 84, name: 'Al-Insyiqaq' },
  { number: 85, name: 'Al-Buruj' },
  { number: 86, name: 'At-Tariq' },
  { number: 87, name: "Al-A'la" },
  { number: 88, name: 'Al-Gasyiyah' },
  { number: 89, name: 'Al-Fajr' },
  { number: 90, name: 'Al-Balad' },
  { number: 91, name: 'Asy-Syams' },
  { number: 92, name: 'Al-Lail', aliases: ['Al-Layl'] },
  { number: 93, name: 'Ad-Duha' },
  { number: 94, name: 'Asy-Syarh', aliases: ['Al-Insyirah', 'Alam Nasyrah'] },
  { number: 95, name: 'At-Tin' },
  { number: 96, name: "Al-'Alaq" },
  { number: 97, name: 'Al-Qadr' },
  { number: 98, name: 'Al-Bayyinah' },
  { number: 99, name: 'Az-Zalzalah' },
  { number: 100, name: "Al-'Adiyat" },
  { number: 101, name: "Al-Qari'ah" },
  { number: 102, name: 'At-Takasur' },
  { number: 103, name: "Al-'Asr" },
  { number: 104, name: 'Al-Humazah' },
  { number: 105, name: 'Al-Fil' },
  { number: 106, name: 'Quraisy' },
  { number: 107, name: "Al-Ma'un" },
  { number: 108, name: 'Al-Kausar' },
  { number: 109, name: 'Al-Kafirun' },
  { number: 110, name: 'An-Nasr' },
  { number: 111, name: 'Al-Lahab', aliases: ['Al-Masad'] },
  { number: 112, name: 'Al-Ikhlas' },
  { number: 113, name: 'Al-Falaq' },
  { number: 114, name: 'An-Nas' },
];

/** Letter pairs Indonesian writers spell an Arabic letter with, folded to one letter so spellings meet. */
const DIGRAPHS: readonly [RegExp, string][] = [
  [/sy|sh|ts/g, 's'],
  [/dz|dh/g, 'z'],
  [/th/g, 't'],
  [/kh/g, 'h'],
  [/gh/g, 'g'],
  [/q/g, 'k'],
];

/**
 * A spelling-proof key for a surah name: no article ("Al-", "Asy-", "An "…), no apostrophes or marks, Arabic
 * letter pairs folded, doubled letters collapsed and a final "h" dropped, so "Ath-Thalaq" and "At-Talaq" meet.
 */
export function surahKey(name: string): string {
  let key = name
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[̀-ͯ'’‘`ʿʾ]/g, '')
    .trim()
    .replace(/^(?:surat|surah)\s+/, '')
    .replace(/^a[a-z]{1,3}[\s-]+(?=[a-z])/, '')
    .replaceAll(/[^a-z]/g, '');
  for (const [pattern, letter] of DIGRAPHS) key = key.replaceAll(pattern, letter);
  return key.replaceAll(/(.)\1+/g, '$1').replace(/h$/, '');
}

const SURAH_BY_KEY = new Map<string, QuranSurah>(
  QURAN_SURAHS.flatMap((surah) => [surah.name, ...(surah.aliases ?? [])].map((name) => [surahKey(name), surah] as const)),
);

/** The surah a name or number (1–114) means, whatever the spelling; undefined when it is none. */
export function findSurah(nameOrNumber: string): QuranSurah | undefined {
  const text = nameOrNumber.trim();
  if (/^\d+$/.test(text)) return QURAN_SURAHS[Number(text) - 1];
  return SURAH_BY_KEY.get(surahKey(text));
}

/** One "QS. …" reference: the surah as written, the surah it means (if known) and its verses ("6–9"). */
export interface SurahReference {
  written: string;
  surah?: QuranSurah;
  verses?: string;
}

const QS_MARK = /\bQ\.?\s?S\.?(?=[\s\d])\s*/gi;
/** Where a reference ends: another source, a remark in brackets, a hadith after "+", "&" or "dan". */
const REFERENCE_END = /[;()[\]+&]|\s(?:dan|serta)\s|,(?!\s*\d)|\bQ\.?\s?S\b|\bHR\b/i;
const VERSES = /^\d+(?:\s*[–—-]\s*\d+)?(?:\s*,\s*\d+(?:\s*[–—-]\s*\d+)?)*/;

/** The longest surah names have two words ("Ali 'Imran", "Bani Israil"). */
const MAX_SURAH_NAME_WORDS = 2;

/** The surah a name written in a source means: its first two words, else its first word. */
function surahOfWritten(name: string): { written: string; surah?: QuranSurah } {
  const words = name.split(/\s+/).filter(Boolean).slice(0, MAX_SURAH_NAME_WORDS);
  for (let count = words.length; count > 0; count--) {
    const written = words.slice(0, count).join(' ');
    const surah = findSurah(written);
    if (surah) return { written, surah };
  }
  return { written: words.join(' ') };
}

/** Read one reference written after "QS.": "Maryam: 23–26", "Al-Baqarah ayat 186", "84: 6–9", "Al-Kafirun". */
function readReference(text: string): SurahReference | undefined {
  const part = text.split(REFERENCE_END)[0].trim();
  const numbered = /^(\d{1,3})\s*:\s*(.*)$/.exec(part);
  if (numbered) return { written: numbered[1], surah: findSurah(numbered[1]), verses: VERSES.exec(numbered[2])?.[0] };
  const name = (/^[^\d:]*/.exec(part)?.[0] ?? '').replace(/[\s,]*(?:ayat)?\s*$/i, '').trim();
  if (!name) return undefined;
  const rest = part.slice(part.search(/[\d:]|$/)).replace(/^[:\s]*/, '');
  return { ...surahOfWritten(name), verses: VERSES.exec(rest)?.[0] };
}

/** Every "QS. …" reference in a source text, in order. */
export function surahReferences(text: string | undefined): SurahReference[] {
  if (!text) return [];
  const references: SurahReference[] = [];
  for (const mark of text.matchAll(QS_MARK)) {
    const reference = readReference(text.slice((mark.index ?? 0) + mark[0].length));
    if (reference) references.push(reference);
  }
  return references;
}

type IndexedPost = Pick<JourneyPost, 'id' | 'status' | 'idea' | 'script'>;

/** A post under a surah, with the verse numbers it uses, sorted and without repeats. */
export interface SurahEpisode<P extends IndexedPost = IndexedPost> {
  post: P;
  verses: number[];
}

/** The longest surah (Al-Baqarah) has 286 verses: a range past it is a typo, not 286 verses to list. */
const MAX_VERSE = 286;

/** The verse numbers a written list means: "86–87, 96" → [86, 87, 96]. */
export function verseNumbers(written: string | undefined): number[] {
  if (!written) return [];
  return written.split(',').flatMap((part) => {
    const [from, to = from] = part.split(/[–—-]/).map((n) => Number(n.trim()));
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > MAX_VERSE) return [];
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });
}

/** Verse numbers as short ranges: [3, 4, 5, 7, 9, 10] → "3–5, 7, 9–10". */
export function verseRangeLabel(verses: readonly number[]): string {
  const sorted = [...new Set(verses)].sort((a, b) => a - b);
  const ranges: [number, number][] = [];
  for (const verse of sorted) {
    const last = ranges.at(-1);
    if (last && verse === last[1] + 1) last[1] = verse;
    else ranges.push([verse, verse]);
  }
  return ranges.map(([from, to]) => (from === to ? String(from) : `${from}–${to}`)).join(', ');
}

export interface SurahIndex<P extends IndexedPost = IndexedPost> {
  /** All 114 surahs in order, each with the posts drawing on it (empty for a surah not used yet). */
  surahs: { surah: QuranSurah; episodes: SurahEpisode<P>[] }[];
  /** "QS. …" names no surah matched, so the owner can see a source that was not counted. */
  unknown: { post: P; written: string }[];
}

/** The sources a post rests on: its script's evidence and beat sources, or the idea's evidence before a script. */
function postSources(post: IndexedPost): string[] {
  if (!post.script) return [post.idea.evidence];
  return [...post.script.evidences.map((e) => e.source), ...post.script.beats.flatMap((b) => (b.source ? [b.source] : []))];
}

/** Which posts draw on each surah. Rejected posts are left out: they will never be published. */
export function journeySurahIndex<P extends IndexedPost>(posts: readonly P[]): SurahIndex<P> {
  const episodes = new Map<number, Map<string, SurahEpisode<P>>>();
  const unknown: SurahIndex<P>['unknown'] = [];
  for (const post of posts) {
    if (post.status === 'rejected') continue;
    for (const reference of postSources(post).flatMap(surahReferences)) {
      if (!reference.surah) {
        if (!unknown.some((u) => u.post.id === post.id && u.written === reference.written)) unknown.push({ post, written: reference.written });
        continue;
      }
      const bySurah = episodes.get(reference.surah.number) ?? new Map<string, SurahEpisode<P>>();
      episodes.set(reference.surah.number, bySurah);
      const episode = bySurah.get(post.id) ?? { post, verses: [] };
      bySurah.set(post.id, episode);
      episode.verses = [...new Set([...episode.verses, ...verseNumbers(reference.verses)])].sort((a, b) => a - b);
    }
  }
  return {
    surahs: QURAN_SURAHS.map((surah) => ({ surah, episodes: [...(episodes.get(surah.number)?.values() ?? [])] })),
    unknown,
  };
}
