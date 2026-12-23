// tasnie.journey's own-voice recording: when the AI voice quota has run out, the owner reads the beats aloud in the
// dashboard. Each take becomes a WAV like the AI voice's (mono, 24 kHz, 16-bit), so the render and the subtitle timing
// treat both the same way.
import type { JourneyPost, JourneyStatus } from './journey.ts';

/** Statuses a post can take the owner's recordings in: its script checked or being checked, and nothing running. */
export const JOURNEY_RECORDING_STATUSES: readonly JourneyStatus[] = ['needs_script_approval', 'needs_review', 'failed'];

/** Audio the studio records (webm, mp4, ogg) or the owner uploads from a phone recorder. */
export const JOURNEY_RECORDING_EXTENSIONS: readonly string[] = ['.webm', '.m4a', '.mp4', '.ogg', '.wav', '.mp3', '.aac'];

/** A take larger than this is not a single beat read aloud. */
export const JOURNEY_RECORDING_MAX_BYTES = 25_000_000;

/** A take shorter than this after its silence is trimmed holds no words. */
export const JOURNEY_RECORDING_MIN_SECONDS = 0.5;

/** The AI voice's format, kept for recordings so voices of both kinds mix in one reel. */
const SAMPLE_RATE_HZ = 24_000;
/** Below this level is silence at the start and end of a take (same as the episode recordings), in dBFS. */
const SILENCE_THRESHOLD_DB = -50;
/** A quiet stretch shorter than this is a pause between words, not silence to trim. */
const SILENCE_MIN_SECONDS = 0.3;
/** Silence kept before the first word and after the last, so soft word ends are not cut. */
const KEPT_LEAD_SECONDS = 0.2;
const KEPT_TAIL_SECONDS = 0.4;
/** A silence starting or ending this close to the file's edge touches that edge. */
const EDGE_SECONDS = 0.05;
/** Spoken loudness the takes are evened to, so a quiet microphone sounds like the AI voice (EBU R128). */
const LOUDNESS_TARGET = 'I=-16:TP=-1.5:LRA=11';
/** The reel's voice format: mono 24 kHz 16-bit WAV without metadata. */
const WAV_OUTPUT_ARGS = ['-ac', '1', '-ar', String(SAMPLE_RATE_HZ), '-c:a', 'pcm_s16le', '-map_metadata', '-1', '-fflags', '+bitexact'];

/** The prefix that tells the owner's recordings apart from the AI voice's files. */
const RECORDING_PREFIX = 'rekaman-';

/** File name of the owner's recording of one beat (0-based), in the post's folder. */
export const journeyRecordingFile = (index: number, now: number) => `${RECORDING_PREFIX}${index + 1}-${now.toString(36)}.wav`;

/** Whether a beat's voice file is the owner's own recording rather than the AI voice. */
export const isOwnRecording = (file: string | null | undefined): boolean => Boolean(file?.startsWith(RECORDING_PREFIX));

/** Whether a file name has an extension the studio accepts. */
export function isJourneyRecordingName(name: string): boolean {
  const dot = name.lastIndexOf('.');
  return dot >= 0 && JOURNEY_RECORDING_EXTENSIONS.includes(name.slice(dot).toLowerCase());
}

/** Whether the owner may record the post's beats now (a compilation reuses its reels' voices: never). */
export function canRecordJourney(post: Pick<JourneyPost, 'status' | 'script' | 'compilation'>, busy = false): boolean {
  return !busy && Boolean(post.script?.beats.length) && !post.compilation?.length && JOURNEY_RECORDING_STATUSES.includes(post.status);
}

/** First ffmpeg pass: decode the take to the reel's voice format and log its silences (stderr). */
export function journeyRecordingDecodeArgs(input: string, output: string): string[] {
  return ['-hide_banner', '-y', '-i', input, '-af', `silencedetect=noise=${SILENCE_THRESHOLD_DB}dB:d=${SILENCE_MIN_SECONDS}`, ...WAV_OUTPUT_ARGS, output];
}

/** The spoken part of a take, in seconds. */
export interface SpeechWindow {
  start: number;
  end: number;
}

/**
 * Where the words are in a take of `duration` seconds, from silencedetect's log: the silence at the start and at
 * the end left out, a little of it kept around the words. Undefined when the take is silent from start to end.
 */
export function speechWindow(silenceLog: string, duration: number): SpeechWindow | undefined {
  const silences: { from: number; to: number }[] = [];
  for (const match of silenceLog.matchAll(/silence_start:\s*(-?[\d.]+)|silence_end:\s*([\d.]+)/g)) {
    if (match[1] !== undefined) silences.push({ from: Math.max(0, Number(match[1])), to: duration });
    else if (silences.length) silences[silences.length - 1].to = Number(match[2]);
  }
  const first = silences[0];
  const last = silences.at(-1);
  const wordsFrom = first && first.from < EDGE_SECONDS ? first.to : 0;
  if (wordsFrom >= duration - EDGE_SECONDS) return undefined;
  const wordsTo = last && last.to > duration - EDGE_SECONDS && last.from > wordsFrom ? last.from : duration;
  return { start: Math.max(0, wordsFrom - KEPT_LEAD_SECONDS), end: Math.min(duration, wordsTo + KEPT_TAIL_SECONDS) };
}

/** Second ffmpeg pass: keep only the spoken part and even its loudness to the AI voice's. */
export function journeyRecordingFinishArgs(input: string, output: string, words: SpeechWindow): string[] {
  const trim = `atrim=start=${words.start.toFixed(3)}:end=${words.end.toFixed(3)},asetpts=PTS-STARTPTS`;
  return ['-hide_banner', '-y', '-i', input, '-af', `${trim},loudnorm=${LOUDNESS_TARGET}`, ...WAV_OUTPUT_ARGS, output];
}

const RIFF_HEADER_BYTES = 12;
const CHUNK_HEADER_BYTES = 8;
/** Offset of the byte rate inside the "fmt " chunk's body. */
const BYTE_RATE_OFFSET = 8;

/** Length in seconds of any PCM WAV, read from its "fmt " and "data" chunks; 0 when it is not one. */
export function wavDurationSeconds(file: Uint8Array): number {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const tag = (at: number) => String.fromCharCode(...file.subarray(at, at + 4));
  if (file.length < RIFF_HEADER_BYTES || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return 0;
  let byteRate = 0;
  for (let at = RIFF_HEADER_BYTES; at + CHUNK_HEADER_BYTES <= file.length; ) {
    const size = view.getUint32(at + 4, true);
    const body = at + CHUNK_HEADER_BYTES;
    if (tag(at) === 'fmt ' && body + BYTE_RATE_OFFSET + 4 <= file.length) byteRate = view.getUint32(body + BYTE_RATE_OFFSET, true);
    // ffmpeg writes an unknown length (0xFFFFFFFF) when it cannot seek back: the data then runs to the end
    if (tag(at) === 'data') return byteRate ? Math.min(size, file.length - body) / byteRate : 0;
    at = body + size + (size % 2);
  }
  return 0;
}

/**
 * Put the owner's recording on one beat. Returns the file it replaces (to delete), if any. The voice lists keep one
 * slot per beat, as the AI voicing leaves them.
 */
export function setBeatRecording(post: JourneyPost, index: number, file: string, seconds: number): string | undefined {
  const beats = post.script?.beats.length ?? 0;
  if (!Number.isInteger(index) || index < 0 || index >= beats) throw new RangeError(`Beat ${index + 1} tidak ada di naskah`);
  const audio = Array.from({ length: beats }, (_, k) => post.audio?.[k] ?? null);
  const audioSeconds = Array.from({ length: beats }, (_, k) => post.audioSeconds?.[k] ?? null);
  const replaced = audio[index] ?? undefined;
  audio[index] = file;
  audioSeconds[index] = seconds;
  post.audio = audio;
  post.audioSeconds = audioSeconds;
  return replaced;
}

/** The next beat without a voice after `from` (wrapping round), else `from` itself when every beat has one. */
export function nextBeatToRecord(voiced: readonly boolean[], from: number): number {
  for (let step = 1; step <= voiced.length; step++) {
    const index = (from + step) % voiced.length;
    if (!voiced[index]) return index;
  }
  return Math.max(0, Math.min(from, voiced.length - 1));
}
