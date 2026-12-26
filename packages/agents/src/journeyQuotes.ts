// Completes a tasnie.journey script's quotes: every verse and hadith it names gets its Arabic text and meaning. The
// texts come from equran.id (Kemenag) and the hadith collection; the agent only chooses the passage that fits the
// narration, and the Arabic is copied from the source text letter by letter.
import { z } from 'zod';
import {
  JOURNEY_SLIDES,
  citations,
  getJourneyPost,
  isLongJourney,
  isSameCitation,
  missingQuotes,
  updateJourneyPost,
  withQuoteSlides,
  type Citation,
  type JourneyQuote,
  type JourneyScript,
} from '@kantor/shared';
import { fetchHadith, type HadithText } from './hadithText.ts';
import { fetchSurah, type SurahApi } from './quran.ts';
import { runAgent } from './run-agent.ts';

const MAX_TURNS = 3;
const MAX_ATTEMPTS = 2;
/** Share of a verse meaning's words that must be Kemenag's own. */
const MIN_KEMENAG_WORDS = 0.7;

export const JourneyQuotesSchema = z.object({
  quotes: z.array(
    z.object({
      id: z.number().int(),
      arabic: z.string().describe('one unbroken passage copied exactly from the given Arabic text'),
      translation: z.string().describe('Indonesian meaning of exactly that passage'),
    }),
  ),
});

/** Where the texts come from, so tests can hand in fakes. */
export interface QuoteSources {
  surah: (number: number) => Promise<Pick<SurahApi, 'ayat'>>;
  hadith: typeof fetchHadith;
}
const defaultSources: QuoteSources = { surah: fetchSurah, hadith: fetchHadith };

/** A quote to complete: the passage, what is said with it, and the Arabic already chosen (then only the meaning is asked). */
interface QuoteTask {
  id: number;
  citation: Citation;
  context: string;
  arabic?: string;
  texts: HadithText[];
}

/** Letters that are written in several ways, folded so a copied passage is found whatever its marks. */
const FOLDED: Record<string, string> = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ئ: 'ي', ؤ: 'و', ة: 'ه' };
const ARABIC_LETTER = /[\u0621-\u063A\u0641-\u064A\u0671]/;
const ARABIC_MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

/** The bare letters of a text and where each stands in it. */
function letters(text: string): { bare: string; at: number[] } {
  let bare = '';
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (!ARABIC_LETTER.test(text[i])) continue;
    bare += FOLDED[text[i]] ?? text[i];
    at.push(i);
  }
  return { bare, at };
}

/** The passage as the source writes it, found by its bare letters; undefined when it is not in the source. */
export function sourcePassage(text: string, wanted: string): string | undefined {
  const source = letters(text);
  const { bare } = letters(wanted);
  const start = bare ? source.bare.indexOf(bare) : -1;
  if (start < 0) return undefined;
  let end = source.at[start + bare.length - 1] + 1;
  while (end < text.length && ARABIC_MARK.test(text[end])) end++;
  return text.slice(source.at[start], end).replace(/[\u200E\u200F]/g, '').replace(/\s+/g, ' ').trim();
}

const words = (text: string) => text.toLowerCase().match(/[\p{L}'-]+/gu) ?? [];

/** Whether a verse's meaning keeps to Kemenag's wording. */
export function followsKemenag(translation: string, kemenag: string): boolean {
  const known = new Set(words(kemenag));
  const used = words(translation);
  return used.length > 0 && used.filter((word) => known.has(word)).length / used.length >= MIN_KEMENAG_WORDS;
}

async function textsOf(citation: Citation, sources: QuoteSources): Promise<HadithText[]> {
  if (citation.kind === 'hadith') return (await Promise.all(citation.references.map((reference) => sources.hadith(reference)))).flat();
  const { ayat } = await sources.surah(citation.surah);
  const verses = ayat.filter((verse) => citation.verses.includes(verse.nomorAyat));
  return verses.length ? [{ arabic: verses.map((v) => v.teksArab).join(' ۝ '), indonesian: verses.map((v) => v.teksIndonesia).join(' ') }] : [];
}

/** Everything the script still has to quote; a passage named on both a beat and a slide is one task. */
async function quoteTasks(script: JourneyScript, sources: QuoteSources): Promise<QuoteTask[]> {
  const tasks: Omit<QuoteTask, 'id' | 'texts'>[] = [];
  for (const beat of script.beats) {
    if (beat.arabic && !beat.translation?.trim()) tasks.push({ citation: citations(beat.source)[0] ?? { kind: 'hadith', label: beat.source ?? '', references: [] }, context: beat.narration, arabic: beat.arabic });
  }
  for (const { index, citation } of missingQuotes(script.beats)) tasks.push({ citation, context: script.beats[index].narration });
  for (const { index, citation } of missingQuotes(script.slides)) {
    const isAsked = [...tasks].some((task) => isSameCitation(task.citation, citation)) || quoteOnBeat(script, citation);
    if (!isAsked) tasks.push({ citation, context: script.slides[index].body });
  }
  return Promise.all(tasks.map(async (task, id) => ({ ...task, id, texts: await textsOf(task.citation, sources) })));
}

/** The passage's quote when a beat already shows it, for the carousel. */
function quoteOnBeat(script: JourneyScript, citation: Citation): JourneyQuote | undefined {
  const beat = script.beats.find((b) => b.arabic && b.translation && citations(b.source).some((other) => isSameCitation(other, citation)));
  return beat ? { arabic: beat.arabic!, translation: beat.translation! } : undefined;
}

/** The answer when it holds up against the source, else why not. */
function checkedQuote(task: QuoteTask, answer: JourneyQuote | undefined): JourneyQuote | string {
  if (!answer?.translation.trim()) return 'arti belum diisi';
  if (task.citation.kind === 'verse' && task.texts.length && !followsKemenag(answer.translation, task.texts[0].indonesian)) return 'arti ayat harus memakai kata-kata terjemahan Kemenag yang diberikan';
  const translation = answer.translation.trim();
  if (task.arabic) return { arabic: task.arabic, translation };
  const arabic = task.texts.map((text) => sourcePassage(text.arabic, answer.arabic)).find(Boolean);
  return arabic ? { arabic, translation } : 'teks Arab harus satu potongan utuh yang disalin persis dari teks sumber';
}

function taskPrompt(tasks: readonly QuoteTask[], problems: readonly string[]): string {
  const items = tasks.map((task) => ({
    id: task.id,
    sumber: task.citation.label,
    ucapanDiVideo: task.context,
    ...(task.arabic ? { teksArabSudahDipilih: task.arabic } : {}),
    teksSumber: task.texts.map((text) => ({ arab: text.arabic, terjemahan: text.indonesian })),
  }));
  return [`Lengkapi kutipan berikut:\n${JSON.stringify(items, null, 1)}`, problems.length ? `Percobaan sebelumnya belum benar:\n- ${problems.join('\n- ')}` : ''].filter(Boolean).join('\n\n');
}

/** Have the agent choose the passages, and keep the answers that hold up; the others are asked once more. */
async function chooseQuotes(tasks: readonly QuoteTask[]): Promise<Map<number, JourneyQuote>> {
  const chosen = new Map<number, JourneyQuote>();
  let open = [...tasks];
  let problems: string[] = [];
  for (let attempt = 0; attempt < MAX_ATTEMPTS && open.length; attempt++) {
    const { quotes } = await runAgent({ peran: 'journey-dalil', guide: 'journey', schema: JourneyQuotesSchema, maxTurns: MAX_TURNS, prompt: taskPrompt(open, problems) });
    problems = [];
    for (const task of open) {
      const result = checkedQuote(task, quotes.find((quote) => quote.id === task.id));
      if (typeof result === 'string') problems.push(`id ${task.id} (${task.citation.label}): ${result}`);
      else chosen.set(task.id, result);
    }
    open = open.filter((task) => !chosen.has(task.id));
  }
  return chosen;
}

/** The script with the chosen quotes on its beats and, for a reel, on its carousel. */
function withQuotes(script: JourneyScript, quotes: readonly { citation: Citation; arabic?: string; quote: JourneyQuote }[]): JourneyScript {
  const quoteFor = (citation: Citation) => quotes.find((q) => isSameCitation(q.citation, citation))?.quote;
  const missing = new Map(missingQuotes(script.beats).map((m) => [m.index, m.citation]));
  const beats = script.beats.map((beat, index) => {
    if (beat.arabic) return beat.translation?.trim() ? beat : { ...beat, translation: quotes.find((q) => q.arabic === beat.arabic)?.quote.translation ?? beat.translation };
    const citation = missing.get(index);
    return { ...beat, ...(citation ? quoteFor(citation) : undefined) };
  });
  const completed = { ...script, beats };
  const slideQuotes = missingQuotes(script.slides).flatMap((m) => {
    const quote = quoteOnBeat(completed, m.citation) ?? quoteFor(m.citation);
    return quote ? [{ ...m, ...quote }] : [];
  });
  return { ...completed, slides: withQuoteSlides(script.slides, slideQuotes, JOURNEY_SLIDES.max) };
}

/** Whether a script names a passage without its text, or shows an Arabic text without its meaning. */
export function lacksQuotes(script: JourneyScript): boolean {
  return missingQuotes(script.beats).length > 0 || missingQuotes(script.slides).length > 0 || script.beats.some((beat) => beat.arabic && !beat.translation?.trim());
}

/**
 * Complete the quotes of a post's script from the source texts. A passage whose text is not in the sources is left as
 * it is (the script page shows it to the owner). Returns how many quotes were added; 0 without asking the agent when
 * nothing is missing.
 */
export async function completeJourneyQuotes(id: string, sources: QuoteSources = defaultSources): Promise<number> {
  const post = getJourneyPost(id);
  if (!post?.script || !lacksQuotes(post.script)) return 0;
  const script = isLongJourney(post) ? { ...post.script, slides: [] } : post.script;
  const all = await quoteTasks(script, sources);
  const tasks = all.filter((task) => task.texts.length || task.arabic);
  const chosen = await chooseQuotes(tasks);
  const quotes = tasks.flatMap((task) => (chosen.has(task.id) ? [{ citation: task.citation, arabic: task.arabic, quote: chosen.get(task.id)! }] : []));
  const left = all.filter((task) => !chosen.has(task.id)).map((task) => task.citation.label);
  updateJourneyPost(id, (p) => {
    p.script = withQuotes(script, quotes);
    p.log.push({
      time: new Date().toISOString(),
      by: 'journey-dalil',
      message: `Teks Arab & arti dilengkapi: ${quotes.map((q) => q.citation.label).join('; ') || '-'}${left.length ? `. Belum ada: ${left.join('; ')}` : ''}`,
    });
  });
  return quotes.length;
}
