// Memorization videos can take each verse from a recorded qari (EveryAyah, free static MP3 per verse) instead of
// the owner's own recording. The file goes into the same per-verse slot as an upload, so the children's voice
// effect (higher and slower) is still applied at render time.
import type { AppConfig, Episode } from './types.ts';

/** The qaris the owner can choose from, slowest first (folder on EveryAyah, note for the owner). Ids have no hyphen. */
export const QARIS = {
  muallim: { name: 'Al-Husary (Muallim)', folder: 'Husary_Muallim_128kbps', note: 'versi mengajar, paling pelan' },
  husary: { name: 'Mahmoud Khalil Al-Husary', folder: 'Husary_128kbps', note: 'pelan dan sangat jelas' },
  alafasy: { name: 'Mishary Rashid Alafasy', folder: 'Alafasy_128kbps', note: 'merdu, tempo sedang' },
  hudhaify: { name: 'Ali Al-Hudhaify', folder: 'Hudhaify_128kbps', note: 'tempo sedang' },
  minshawy: { name: 'Muhammad Siddiq Al-Minshawi', folder: 'Minshawy_Murattal_128kbps', note: 'tempo sedang' },
  abdulbasit: { name: 'Abdul Basit Abdus Samad', folder: 'Abdul_Basit_Murattal_192kbps', note: 'tempo sedang' },
  sudais: { name: 'Abdurrahman As-Sudais', folder: 'Abdurrahmaan_As-Sudais_192kbps', note: 'lebih cepat' },
  muaiqly: { name: 'Maher Al-Muaiqly', folder: 'MaherAlMuaiqly128kbps', note: 'paling cepat' },
} as const;
export type QariId = keyof typeof QARIS;
export const QARI_IDS = Object.keys(QARIS) as QariId[];
/** Slow and very clear, suited to children memorizing. */
export const DEFAULT_QARI: QariId = 'husary';

/** Whether a value from a form, the command line or the config file names a qari we offer. */
export const isQariId = (value: unknown): value is QariId => QARI_IDS.some((id) => id === value);

/** The qari chosen in the settings; the default one when none (or an unknown one) is set. */
export const configuredQari = (cfg: Pick<AppConfig, 'qari'>): QariId => (isQariId(cfg.qari) ? cfg.qari : DEFAULT_QARI);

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
export function qariVerseUrl(surah: number, verse: number, qari: QariId = DEFAULT_QARI): string {
  if (!Number.isInteger(surah) || surah < 1 || surah > SURAH_COUNT) throw new Error(`Nomor surat tidak valid: ${surah}`);
  if (!Number.isInteger(verse) || verse < 0) throw new Error(`Nomor ayat tidak valid: ${verse}`);
  const source = verse === 0 ? BASMALAH_SOURCE : { surah, verse };
  return `${EVERY_AYAH_BASE_URL}/${QARIS[qari].folder}/${padded(source.surah)}${padded(source.verse)}.mp3`;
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

/** Part of a verse's file name that says which qari read it, so the page can tell it from the owner's upload. */
export const qariFileMarker = (qari: QariId): string => `-qari-${qari}-`;

/** The qari who read a verse's recording, or undefined for the owner's own. Files made before the choice existed name none. */
export function recordedQari(file: string | null | undefined): QariId | undefined {
  const match = /-adegan-\d+-qari-(?:([a-z]+)-)?[^-]*$/.exec(file ?? '');
  if (!match) return undefined;
  return isQariId(match[1]) ? match[1] : DEFAULT_QARI;
}

/** The qari to propose for an episode: the one already heard in it (one voice per video), else the configured one. */
export function suggestedQari(ep: Pick<Episode, 'audioPerScene'>, cfg: Pick<AppConfig, 'qari'>): QariId {
  return ep.audioPerScene?.map(recordedQari).find(isQariId) ?? configuredQari(cfg);
}

/** Indices of the verses (basmalah included) that have no recording yet. */
export function versesWithoutRecording(ep: QariEpisode): number[] {
  const verses = ep.memorization?.verses ?? [];
  return verses.flatMap((_, i) => (ep.audioPerScene?.[i] ? [] : [i]));
}

/** Start of the log line written when the qari's reading of a verse could not be fetched. */
export const QARI_STOPPED_PREFIX = 'Bacaan qari berhenti';
/** Start of the log line written when a run begins filling verses. */
export const QARI_STARTED_PREFIX = 'Mengambil bacaan';

/** Why the latest run stopped before every verse was filled, or undefined when it did not stop early. */
export function lastQariProblem(log: Episode['log']): string | undefined {
  const latest = log.findLast(({ message }) => message.startsWith(QARI_STOPPED_PREFIX) || message.startsWith(QARI_STARTED_PREFIX));
  return latest?.message.startsWith(QARI_STOPPED_PREFIX) ? latest.message : undefined;
}

/** What the page shows while verses are being filled: the verse being fetched and how many are still empty. */
export function qariProgressText(ep: QariEpisode, index: number): string {
  const verse = ep.memorization?.verses[index]?.number;
  const name = verse === 0 ? 'basmalah' : `ayat ${verse ?? index + 1}`;
  return `Mengambil bacaan ${name}… (${versesWithoutRecording(ep).length} ayat lagi)`;
}
