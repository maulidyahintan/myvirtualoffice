// Makes an asbabun nuzul episode of a surah: the research looks for the authentic narration of why its verses came
// down (or, without one, the story the surah tells), the texts are fetched from their sources and checked to really
// tell it, then the reel is written and after it the long video that tells the same story in full.
import { z } from 'zod';
import {
  ASBAB_KINDS,
  QURAN_SURAHS,
  asbabFindingProblems,
  citations,
  getJourneyPost,
  isLongJourney,
  listJourneyPosts,
  setJourneyStatus,
  updateJourneyPost,
  verseNumbers,
  type HadithReference,
  type JourneyAsbab,
  type JourneyPost,
} from '@kantor/shared';
import { fetchHadith } from './hadithText.ts';
import { writeJourney, writeLongVideo } from './journey.ts';
import type { QuoteSources } from './journeyQuotes.ts';
import { fetchSurah, type SurahApi } from './quran.ts';
import { runAgent } from './run-agent.ts';
import { JourneyIdeaSchema } from './schemas.ts';

const RESEARCH_MAX_TURNS = 20;
const CHECK_MAX_TURNS = 2;
const MAX_ATTEMPTS = 3;

export const AsbabResearchSchema = JourneyIdeaSchema.extend({
  kind: z.enum(ASBAB_KINDS).describe("'asbab' only with an authentic narration of why the verses came down, else 'kisah'"),
  verses: z.string().describe('the verse numbers in this surah, e.g. "1–5"'),
  hadith: z.string().optional().describe('for asbab: the narration with its number, e.g. "HR. Bukhari no. 4971 dan Muslim no. 208, dari Ibnu Abbas"'),
});
type AsbabResearch = z.infer<typeof AsbabResearchSchema>;

export const AsbabCheckSchema = z.object({ tellsIt: z.boolean(), reason: z.string() });

type Sources = QuoteSources;
const defaultSources: Sources = { surah: fetchSurah, hadith: fetchHadith };
type Texts = NonNullable<JourneyAsbab['texts']>;

/** The verses of this surah that earlier episodes told about, not to be told again. */
function usedVerses(post: JourneyPost): string[] {
  return listJourneyPosts().flatMap((p) => (p.id !== post.id && p.status !== 'rejected' && p.asbab?.surah === post.asbab!.surah && p.asbab.verses ? [p.asbab.verses] : []));
}

async function hadithTexts(label: string, references: readonly HadithReference[], sources: Sources): Promise<Texts> {
  const found = await Promise.all(references.map((reference) => sources.hadith(reference)));
  return found.flat().map((text) => ({ label, ...text }));
}

/** Whether the fetched hadith really tells why these verses came down: a wrong number gives another hadith. */
async function hadithProblem(finding: AsbabResearch, texts: Texts): Promise<string | undefined> {
  if (!texts.length) return `Teks "${finding.hadith}" tidak ditemukan. Pakai nomor yang benar di Bukhari, Muslim, Tirmidzi, Abu Dawud, Nasa'i, atau Ibnu Majah, atau pakai kind "kisah"`;
  const { tellsIt, reason } = await runAgent({
    peran: 'journey-asbab-cek',
    guide: 'journey',
    schema: AsbabCheckSchema,
    maxTurns: CHECK_MAX_TURNS,
    prompt: `Klaim: hadits ini menceritakan sebab turunnya ayat ${finding.verses}. ${finding.evidence}\n\nTeks hadits dari sumbernya:\n${JSON.stringify(texts, null, 1)}`,
  });
  return tellsIt ? undefined : `Teks "${finding.hadith}" tidak menceritakan sebab turunnya ayat itu: ${reason}`;
}

/** The finding's texts when it holds up against the sources, else why not. */
async function checkedTexts(finding: AsbabResearch, surah: Pick<SurahApi, 'ayat'>, surahName: string, sources: Sources): Promise<Texts | string[]> {
  const problems = asbabFindingProblems(finding, surah.ayat.length);
  if (problems.length) return problems;
  const numbers = verseNumbers(finding.verses);
  const verses = surah.ayat.filter((verse) => numbers.includes(verse.nomorAyat)).map((verse) => ({ label: `QS. ${surahName}: ${verse.nomorAyat}`, arabic: verse.teksArab, indonesian: verse.teksIndonesia }));
  if (finding.kind === 'kisah') return verses;
  const references = citations(finding.hadith).flatMap((citation) => (citation.kind === 'hadith' ? citation.references : []));
  const hadith = await hadithTexts(finding.hadith!, references, sources);
  const problem = await hadithProblem(finding, hadith);
  return problem ? [problem] : [...verses, ...hadith];
}

const isProblems = (result: Texts | string[]): result is string[] => typeof result[0] === 'string';

function researchPrompt(surahName: string, verseCount: number, used: readonly string[], problems: readonly string[]): string {
  return [
    `Surat: ${surahName} (${verseCount} ayat).`,
    used.length ? `Ayat yang sudah dibuatkan episode (pilih yang lain): ${used.join('; ')}` : '',
    problems.length ? `Hasil sebelumnya belum bisa dipakai:\n- ${problems.join('\n- ')}` : '',
    'Temukan satu kisah untuk episode surat ini.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Research an episode that has not been yet, and keep what was found with its source texts on the post. */
export async function researchAsbab(id: string, sources: Sources = defaultSources): Promise<void> {
  const post = getJourneyPost(id);
  if (!post?.asbab || post.asbab.kind) return;
  const { name } = QURAN_SURAHS[post.asbab.surah - 1];
  setJourneyStatus(id, 'writing', 'riset', `Mencari riwayat asbabun nuzul surat ${name}`);
  const surah = await sources.surah(post.asbab.surah);
  const used = usedVerses(post);
  let problems: string[] = [];
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const finding = await runAgent({
      peran: 'journey-asbab',
      guide: 'journey',
      schema: AsbabResearchSchema,
      tools: ['WebSearch', 'WebFetch'],
      maxTurns: RESEARCH_MAX_TURNS,
      prompt: researchPrompt(name, surah.ayat.length, used, problems),
    });
    const result = await checkedTexts(finding, surah, name, sources);
    if (isProblems(result)) {
      problems = [...problems, ...result];
      continue;
    }
    const { kind, verses, hadith, feeling, angle, evidence } = finding;
    updateJourneyPost(id, (p) => {
      p.idea = { ...p.idea, feeling, angle, evidence };
      p.asbab = { surah: p.asbab!.surah, kind, verses, ...(kind === 'asbab' ? { hadith } : {}), texts: result };
      p.log.push({ time: new Date().toISOString(), by: 'riset', message: kind === 'asbab' ? `Asbabun nuzul ayat ${verses}: ${hadith}` : `Tidak ada riwayat shahih yang bisa dipakai; memakai kisah di ayat ${verses}` });
    });
    return;
  }
  throw new Error(`Riset asbabun nuzul surat ${name} belum menemukan sumber yang cocok: ${problems.at(-1)}`);
}

/**
 * Write a post, whatever its edition. An asbabun nuzul episode is researched first, and its reel is followed by the
 * long video of the same story (once: rewriting the reel later leaves the video as it is).
 */
export async function writePost(id: string, sources: Sources = defaultSources): Promise<JourneyPost> {
  await researchAsbab(id, sources);
  const post = await writeJourney(id);
  const hasVideo = listJourneyPosts().some((p) => isLongJourney(p) && p.sourceId === id);
  if (!post.asbab || isLongJourney(post) || hasVideo) return post;
  // a video that fails is marked failed with its reason and can be retried there; the reel is done either way
  await writeLongVideo(post, Date.now()).catch((error: unknown) => console.error(`Video panjang dari ${id} gagal ditulis:`, error instanceof Error ? error.message : error));
  return post;
}
