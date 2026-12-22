// What the journey compilation picker shows: the finished reels that can be joined, grouped by the surah they draw
// on, and the order the owner gave them. Pure, so it is unit-tested; the page passes in the file checks.
import { COMPILATION_MIN_PARTS, findSurah, journeySurahIndex, type JourneyPost, type QuranSurah } from '@kantor/shared';

export interface CompilationChoices {
  /** The reels that can go into a compilation (of the chosen surah, when one is chosen), oldest first. */
  reels: JourneyPost[];
  /** The surahs with enough ready reels for a compilation of their own, with how many. */
  surahs: { surah: QuranSurah; count: number }[];
  /** The surah chosen, when the page was opened for one. */
  surah?: QuranSurah;
}

const playOrder = (post: JourneyPost) => post.scheduledFor ?? post.created;

/** The reels ready for a compilation and the surahs worth one, from every post and a check of its files. */
export function compilationChoices(posts: readonly JourneyPost[], isReady: (post: JourneyPost) => boolean, surahParam?: string): CompilationChoices {
  const ready = posts.filter(isReady).sort((a, b) => playOrder(a).localeCompare(playOrder(b)));
  const index = journeySurahIndex(ready);
  const surahs = index.surahs.filter((s) => s.episodes.length >= COMPILATION_MIN_PARTS).map((s) => ({ surah: s.surah, count: s.episodes.length }));
  const surah = surahParam ? findSurah(surahParam) : undefined;
  if (!surah) return { reels: ready, surahs };
  const ids = new Set(index.surahs.find((s) => s.surah.number === surah.number)?.episodes.map((e) => e.post.id));
  return { reels: ready.filter((post) => ids.has(post.id)), surahs, surah };
}

/** The title the picker suggests: the surah's, when the reels were picked by surah. */
export function defaultCompilationTitle(surah?: QuranSurah): string {
  return surah ? `Pelajaran dari surat ${surah.name}` : '';
}

/**
 * The chosen reels in the order the owner numbered them ("urutan-<id>"); unnumbered ones keep their place in the
 * list after the numbered ones.
 */
export function orderedSelection(form: Pick<FormData, 'getAll' | 'get'>): string[] {
  const ids = form.getAll('reel').map(String);
  const position = (id: string, i: number) => {
    const order = Number(form.get(`urutan-${id}`));
    return Number.isFinite(order) && order > 0 ? order : ids.length + i + 1;
  };
  return ids
    .map((id, i) => ({ id, at: position(id, i), i }))
    .sort((a, b) => a.at - b.at || a.i - b.i)
    .map((x) => x.id);
}
