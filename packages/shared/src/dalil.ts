// Checks on the sources of the evidence (dalil) in a script, for both channels: a tasnie.journey post rests on at
// least one Quran verse, and a hadith is only used when it is known to be authentic. Pure, unit-tested.

const QURAN_SOURCE = /(?:^|[\s(;,])Q\.?\s?S\.?\s/i;
const HADITH_SOURCE = /\bH\.?R\.?\s|^\s*(?:Hadi[ts]s?|Diriwayatkan|Riwayat)\b|\bMuttafaq|\bShahih (?:Bukhari|Muslim|al-Bukhari)/i;
/** Hadith in Bukhari or Muslim's Sahih are authentic by consensus, so they need no further grading. */
const SAHIHAYN = /\bBukhari\b|\bMuslim\s+(?:no\.?\s*)?\d|\bHR\.?\s+Muslim\b|\bMuttafaq/i;
/** Bukhari's other book, whose hadith are not all authentic. */
const ADAB_MUFRAD = /\bAdab\s+al-?\s?Mufrad\b/i;
/** The grade a hadith must carry elsewhere. Hasan alone is not enough: the owner wants sahih only. */
const SAHIH_GRADE = /\bs(?:h)?ahih|dis(?:h)?ahihkan/i;
/** Book titles that contain the word but grade nothing: "dihasankan Al-Albani dalam Shahih Ibnu Majah". */
const SAHIH_BOOK_TITLE = /\bsh?ahih\s+(?:sunan\s+)?(?:a[ltn]-?\s?)?(?:abi|abu|ibnu|tirmidzi|nasa|adab|jami|targhib)[^\s,;)]*/gi;

/** A grade a hadith may not be used with, even when another scholar accepts it: it is disputed at best. */
const WEAK_GRADE = /\bdh?a['’`]?if|\blemah\b|didha['’`]?ifkan|\bmunkar\b|\bmaudh?u|\bpalsu\b|\bmursal\b|(?:tidak|bukan|belum)\s+(?:s|sh)ahih|diperselisihkan/i;

export const isQuranSource = (source: string | undefined): boolean => Boolean(source && QURAN_SOURCE.test(` ${source}`));
export const isHadithSource = (source: string | undefined): boolean => Boolean(source && HADITH_SOURCE.test(source));

/** Whether a hadith source shows it is authentic: in Bukhari or Muslim, or graded sahih beside it, and called weak by nobody. */
export function isGradedHadith(source: string): boolean {
  if (WEAK_GRADE.test(source)) return false;
  const isInSahihayn = SAHIHAYN.test(source) && !ADAB_MUFRAD.test(source);
  return isInSahihayn || SAHIH_GRADE.test(source.replace(SAHIH_BOOK_TITLE, ''));
}

/** Problems with the hadith among these sources: each must be from Bukhari/Muslim or carry its sahih grade. */
export function hadithGradeProblems(sources: readonly (string | undefined)[]): string[] {
  const ungraded = [...new Set(sources.filter((s): s is string => isHadithSource(s) && !isGradedHadith(s!)))];
  return ungraded.map(
    (source) =>
      `Hadits "${source}" belum jelas sahih (hadits hasan saja tidak dipakai): ganti dengan ayat Al-Qur'an atau hadits Bukhari/Muslim, atau tulis derajat sahihnya di sumber (misalnya "HR. Tirmidzi no. 2516, hasan shahih")`,
  );
}

/**
 * Why a script may not go on: a hadith not shown to be authentic, or evidence the reviewer doubts. Empty when all of
 * it is sound. The channel rests on the Quran and authentic hadith only; what is doubtful is not made.
 */
export function evidenceBlockers(sources: readonly (string | undefined)[], review?: { doubtfulEvidence?: string[] }): string[] {
  return [...hadithGradeProblems(sources), ...(review?.doubtfulEvidence ?? []).map((doubt) => `Diragukan reviewer: ${doubt}`)];
}

/** What the writer is told about each blocker. */
export const removeDoubtful = (blocker: string) => `${blocker}. Hapus dari naskah dan ganti dengan ayat Al-Qur'an atau hadits sahih; jangan dilunakkan dengan "konon" atau "sebagian riwayat"`;

/** The note on a script held back for its evidence. */
export const evidenceHeldNote = (blockers: readonly string[]) => `Naskah ditahan, dalilnya belum pasti sahih: ${blockers.join('; ')}`;

/** A tasnie.journey post must rest on at least one Quran verse, whatever hadith it adds. */
export function quranProblems(sources: readonly (string | undefined)[]): string[] {
  return sources.some(isQuranSource) ? [] : ['Wajib berlandaskan minimal satu ayat Al-Qur\'an (dengan sumber "QS. Nama Surat: ayat"); hadits shahih boleh sebagai tambahan'];
}
