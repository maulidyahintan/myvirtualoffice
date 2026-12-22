// The surah page's filter: every surah, only those with posts, or only those without, narrowed by a search on the
// surah's name or number. Pure, unit-tested.
import { surahKey, type QuranSurah } from '@kantor/shared';

export const SURAH_FILTERS = ['semua', 'sudah', 'belum'] as const;
export type SurahFilter = (typeof SURAH_FILTERS)[number];

export const SURAH_FILTER_LABEL: Record<SurahFilter, string> = { semua: 'Semua', sudah: 'Sudah ada episode', belum: 'Belum ada episode' };

/** The filter a page address asks for; anything else shows every surah. */
export function parseSurahFilter(value: string | string[] | undefined): SurahFilter {
  return SURAH_FILTERS.find((filter) => filter === value) ?? 'semua';
}

/** The surahs to show: by whether they have posts, then by a search on name (any spelling) or number. */
export function filterSurahs<T extends { surah: QuranSurah; episodes: readonly unknown[] }>(surahs: readonly T[], filter: SurahFilter, search = ''): T[] {
  const wanted = search.trim();
  const key = surahKey(wanted);
  return surahs.filter(({ surah, episodes }) => {
    if (filter === 'sudah' && !episodes.length) return false;
    if (filter === 'belum' && episodes.length) return false;
    if (!wanted) return true;
    if (/^\d+$/.test(wanted)) return surah.number === Number(wanted);
    return [surah.name, ...(surah.aliases ?? [])].some((name) => surahKey(name).includes(key));
  });
}
