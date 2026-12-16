// Reading the pauses in a scene's recording from ffmpeg's silencedetect output. Pure, unit-tested.
import type { SpeechPause } from '@kantor/shared';

/** A pause is quieter than this and at least this long: shorter gaps are between syllables, not words. */
export const SILENCE_NOISE_DB = -35;
export const MIN_PAUSE_SECONDS = 0.35;

/** The ffmpeg audio filter that reports the pauses. */
export const SILENCE_FILTER = `silencedetect=noise=${SILENCE_NOISE_DB}dB:d=${MIN_PAUSE_SECONDS}`;

/** Pauses from silencedetect's log lines ("silence_start: 2.63", "silence_end: 3.31 | ..."), in order. */
export function parseSilences(output: string): SpeechPause[] {
  const pauses: SpeechPause[] = [];
  let start: number | undefined;
  for (const line of output.split('\n')) {
    const begins = /silence_start:\s*(-?[\d.]+)/.exec(line);
    if (begins) start = Math.max(0, Number(begins[1]));
    const ends = /silence_end:\s*([\d.]+)/.exec(line);
    if (ends && start !== undefined) {
      pauses.push({ start, end: Number(ends[1]) });
      start = undefined;
    }
  }
  return pauses;
}
