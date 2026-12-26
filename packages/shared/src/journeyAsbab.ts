// The "asbabun nuzul" edition of tasnie.journey: per surah, why its verses came down, told in a long YouTube video and
// a reel that is its short version. Many surahs have no authentic narration of that; those get the story the surah
// itself tells, and are named so, never passed off as asbabun nuzul. Pure, unit-tested.
import { isGradedHadith, isHadithSource } from './dalil.ts';
import { isLongJourney, type JourneyPost, type JourneyScript } from './journey.ts';
import { citations } from './journeyQuotes.ts';
import { QURAN_SURAHS, surahKey, verseNumbers, type QuranSurah } from './quranSurahs.ts';

export const ASBAB_THEME = 'asbabun nuzul';

/** 'asbab': an authentic narration tells why the verses came down; 'kisah': the story told in the surah itself. */
export const ASBAB_KINDS = ['asbab', 'kisah'] as const;
export type AsbabKind = (typeof ASBAB_KINDS)[number];

export const ASBAB_KIND_LABEL: Record<AsbabKind, string> = { asbab: 'Asbabun Nuzul', kisah: 'Kisah Surat' };

/** What an episode of this edition is about; without `kind` it still has to be researched. */
export interface JourneyAsbab {
  surah: number;
  kind?: AsbabKind;
  /** The verses it tells about, e.g. "1–5". */
  verses?: string;
  /** The hadith that tells why they came down, with its number ('asbab' only). */
  hadith?: string;
  /** The verses and the hadith copied from their sources, which the script must keep to. */
  texts?: { label: string; arabic: string; indonesian: string }[];
}

/** What the research found, before it is checked against the sources. */
export interface AsbabFinding {
  kind: AsbabKind;
  verses: string;
  hadith?: string;
}

/** Why a finding cannot be used (empty when it can): verses outside the surah, or no authentic hadith to rest on. */
export function asbabFindingProblems(finding: AsbabFinding, verseCount: number): string[] {
  const problems: string[] = [];
  const verses = verseNumbers(finding.verses);
  if (!verses.length || verses.some((verse) => verse > verseCount)) problems.push(`"verses" harus nomor ayat di surat ini (1–${verseCount}), misalnya "1–5"`);
  if (finding.kind === 'kisah') return problems;
  if (!isHadithSource(finding.hadith) || !isGradedHadith(finding.hadith!)) {
    problems.push('Asbabun nuzul wajib punya hadits sahih dengan nomornya di "hadith"; kalau tidak ada, pakai kind "kisah"');
  }
  return problems;
}

/** What an episode's script misses: the edition and surah in its public title, and the surah's own verse on screen. */
export function asbabScriptProblems(asbab: JourneyAsbab | undefined, script: Pick<JourneyScript, 'shortTitle' | 'beats'>): string[] {
  if (!asbab?.kind) return [];
  const surah = QURAN_SURAHS[asbab.surah - 1];
  const title = surahKey(script.shortTitle);
  const problems: string[] = [];
  const label = ASBAB_KIND_LABEL[asbab.kind];
  const isNamed = [surah.name, ...(surah.aliases ?? [])].some((name) => title.includes(surahKey(name)));
  if (!script.shortTitle.toLowerCase().includes(label.toLowerCase()) || !isNamed) problems.push(`shortTitle harus memuat "${label}" dan nama surat "${surah.name}"`);
  const isQuoted = script.beats.some((beat) => citations(beat.source).some((c) => c.kind === 'verse' && c.surah === asbab.surah));
  if (!isQuoted) problems.push(`Ayat dari surat ${surah.name} (QS. ${surah.name}: ${asbab.verses}) wajib dikutip di salah satu beat`);
  return problems;
}

/** The edition's playlist on the journey channel; it names both kinds, so a story is never listed as asbabun nuzul. */
export const ASBAB_PLAYLIST = 'Asbabun Nuzul & Kisah Surat';
export const ASBAB_SHORTS_PLAYLIST = `${ASBAB_PLAYLIST} Shorts`;

/** The playlist an episode's video belongs in: long videos and Shorts have one each. */
export const asbabPlaylistName = (post: Pick<JourneyPost, 'format'>): string => (isLongJourney(post) ? ASBAB_PLAYLIST : ASBAB_SHORTS_PLAYLIST);

/** The episodes on YouTube that are not in their playlist yet. */
export function asbabPostsWithoutPlaylist<P extends Pick<JourneyPost, 'asbab' | 'format' | 'posted' | 'youtubePlaylist'>>(posts: readonly P[]): P[] {
  return posts.filter((post) => post.asbab && post.posted?.youtube?.url && post.youtubePlaylist?.name !== asbabPlaylistName(post));
}

type AsbabPost = Pick<JourneyPost, 'id' | 'status' | 'format' | 'sourceId' | 'asbab' | 'files' | 'created'>;

/** One episode: the reel and, once it is started, the long video that tells it in full. */
export interface AsbabEpisode<P extends AsbabPost = AsbabPost> {
  reel: P;
  video?: P;
}

export type AsbabState = 'none' | 'making' | 'done';

export interface AsbabSurah<P extends AsbabPost = AsbabPost> {
  surah: QuranSurah;
  episodes: AsbabEpisode<P>[];
  /** 'done' once an episode has both its reel and its long video rendered. */
  state: AsbabState;
}

function surahState(episodes: readonly AsbabEpisode[]): AsbabState {
  if (!episodes.length) return 'none';
  return episodes.some(({ reel, video }) => reel.files?.reel && video?.files?.reel) ? 'done' : 'making';
}

/** All 114 surahs with their episodes of this edition, oldest first; rejected posts don't count. */
export function asbabIndex<P extends AsbabPost>(posts: readonly P[]): AsbabSurah<P>[] {
  const kept = posts.filter((post) => post.asbab && post.status !== 'rejected').sort((a, b) => a.created.localeCompare(b.created));
  return QURAN_SURAHS.map((surah) => {
    const episodes = kept
      .filter((post) => post.asbab!.surah === surah.number && !isLongJourney(post))
      .map((reel) => ({ reel, video: kept.find((post) => isLongJourney(post) && post.sourceId === reel.id) }));
    return { surah, episodes, state: surahState(episodes) };
  });
}
