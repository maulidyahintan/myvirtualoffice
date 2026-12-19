// Checks on the sources of the evidence (dalil) in a script, for both channels: a tasnie.journey post rests on at
// least one Quran verse, and a hadith is only used when it is known to be authentic. Pure, unit-tested.

const QURAN_SOURCE = /(?:^|[\s(;,])Q\.?\s?S\.?\s/i;
const HADITH_SOURCE = /\bH\.?R\.?\s|\bMuttafaq|\bShahih (?:Bukhari|Muslim|al-Bukhari)/i;
/** Hadith in Bukhari or Muslim are authentic by consensus, so they need no further grading. */
const SAHIHAYN = /\bBukhari\b|\bMuslim\s+(?:no\.?\s*)?\d|\bHR\.?\s+Muslim\b|\bMuttafaq/i;
/** A grade written with the source: shahih (sahih) or hasan, the grades a hadith may be used with. */
const AUTHENTIC_GRADE = /\b(?:s|sh)ahih|\bhasan\b|dishahihkan|disahihkan|dihasankan/i;

export const isQuranSource = (source: string | undefined): boolean => Boolean(source && QURAN_SOURCE.test(` ${source}`));
export const isHadithSource = (source: string | undefined): boolean => Boolean(source && HADITH_SOURCE.test(source));

/** Whether a hadith source shows it is authentic: in Bukhari or Muslim, or graded shahih / hasan beside it. */
export function isGradedHadith(source: string): boolean {
  return SAHIHAYN.test(source) || AUTHENTIC_GRADE.test(source);
}

/** Problems with the hadith among these sources: each must be from Bukhari/Muslim or carry its shahih/hasan grade. */
export function hadithGradeProblems(sources: readonly (string | undefined)[]): string[] {
  const ungraded = [...new Set(sources.filter((s): s is string => isHadithSource(s) && !isGradedHadith(s!)))];
  return ungraded.map(
    (source) =>
      `Hadits "${source}" belum jelas keshahihannya: tulis derajatnya di sumber (misalnya "HR. Abu Dawud no. 5090, dihasankan Al-Albani"), ganti dengan hadits Bukhari/Muslim, atau hapus kalau meragukan`,
  );
}

/** A tasnie.journey post must rest on at least one Quran verse, whatever hadith it adds. */
export function quranProblems(sources: readonly (string | undefined)[]): string[] {
  return sources.some(isQuranSource) ? [] : ['Wajib berlandaskan minimal satu ayat Al-Qur\'an (dengan sumber "QS. Nama Surat: ayat"); hadits shahih boleh sebagai tambahan'];
}
