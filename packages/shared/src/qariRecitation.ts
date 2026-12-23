// Memorization videos can take each verse from a recorded qari (EveryAyah, free static MP3 per verse) instead of
// the owner's own recording. The file goes into the same per-verse slot as an upload, so the children's voice
// effect (higher and slower) is still applied at render time.
import type { Episode } from './types.ts';

/** Mahmoud Khalil Al-Husary, murattal: slow and very clear, suited to children memorizing. */
export const QARI_NAME = 'Mahmoud Khalil Al-Husary';
const QARI_FOLDER = 'Husary_128kbps';
const EVERY_AYAH_BASE_URL = 'https://everyayah.com/data';
/** EveryAyah has no separate basmalah file: Al-Fatihah verse 1 is the basmalah, read the same way. */
const BASMALAH_SOURCE = { surah: 1, verse: 1 } as const;
const SURAH_COUNT = 114;
const NUMBER_DIGITS = 3;
/** Silence after each reading of a repeated verse, so the render finds where the next reading starts. */
export const QARI_REPEAT_GAP_SECONDS = 1.2;

const padded = (n: number) => String(n).padStart(NUMBER_DIGITS, '0');

/**
 * URL of the qari's recording of one verse; verse 0 is the basmalah read before the surah.
 * Throws on a surah or verse number that cannot exist.
 */
export function qariVerseUrl(surah: number, verse: number): string {
  if (!Number.isInteger(surah) || surah < 1 || surah > SURAH_COUNT) throw new Error(`Nomor surat tidak valid: ${surah}`);
  if (!Number.isInteger(verse) || verse < 0) throw new Error(`Nomor ayat tidak valid: ${verse}`);
  const source = verse === 0 ? BASMALAH_SOURCE : { surah, verse };
  return `${EVERY_AYAH_BASE_URL}/${QARI_FOLDER}/${padded(source.surah)}${padded(source.verse)}.mp3`;
}

/**
 * FFmpeg filter that joins `times` inputs of the same reading, each followed by a short silence (output labelled
 * [out]); undefined when the verse is read once and the file can be kept as it is. The same file is given as
 * input `times` times because the ffmpeg bundled with Remotion has no asplit filter.
 */
export function qariRepeatFilter(times: number): string | undefined {
  if (!Number.isInteger(times) || times <= 1) return undefined;
  const indices = Array.from({ length: times }, (_, i) => i);
  const padded = indices.map((i) => `[${i}:a]apad=pad_dur=${QARI_REPEAT_GAP_SECONDS}[r${i}]`);
  const labels = indices.map((i) => `[r${i}]`).join('');
  return [...padded, `${labels}concat=n=${times}:v=0:a=1[out]`].join(';');
}

type QariEpisode = Pick<Episode, 'idea' | 'memorization' | 'audioPerScene' | 'audioFile' | 'audioParts' | 'recordingMode'>;

/** Why the qari cannot fill this episode's verses, or undefined when it can. */
export function qariUnavailableReason(ep: QariEpisode): string | undefined {
  if (ep.idea.type !== 'memorization' || !ep.idea.memorization) return 'Bacaan qari hanya untuk video hafalan';
  if (!ep.memorization?.verses.length) return 'Teks surat belum diambil';
  if (ep.recordingMode !== 'per-scene' && (ep.audioFile || ep.audioParts?.length)) {
    return 'Episode ini sudah punya rekaman utuh; pilih mode rekam per ayat dulu supaya bacaan qari bisa mengisi ayat yang kosong';
  }
  return undefined;
}

/** Marker in the file name of a verse filled by the qari, so the page can tell it from the owner's upload. */
export const QARI_FILE_MARKER = '-qari-';

/** Whether a verse's recording came from the qari rather than the owner. */
export const isQariRecording = (file: string | null | undefined): boolean => Boolean(file?.includes(QARI_FILE_MARKER));

/** Indices of the verses (basmalah included) that have no recording yet. */
export function versesWithoutRecording(ep: QariEpisode): number[] {
  const verses = ep.memorization?.verses ?? [];
  return verses.flatMap((_, i) => (ep.audioPerScene?.[i] ? [] : [i]));
}
