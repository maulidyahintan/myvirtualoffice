import { describe, expect, it } from 'vitest';
import type { JourneyPost, JourneyScript } from './journey.ts';
import {
  canRecordJourney,
  isJourneyRecordingName,
  isOwnRecording,
  journeyRecordingDecodeArgs,
  journeyRecordingFinishArgs,
  journeyRecordingFile,
  nextBeatToRecord,
  setBeatRecording,
  speechWindow,
  wavDurationSeconds,
} from './journeyRecording.ts';

const script = (beats: number): JourneyScript => ({
  title: 't',
  beats: Array.from({ length: beats }, (_, i) => ({ kind: 'story' as const, narration: `beat ${i}`, onScreen: `b${i}` })),
  evidences: [],
  slides: [],
  caption: '',
  hashtags: [],
  shortTitle: 's',
});

const post = (over: Partial<JourneyPost> = {}): JourneyPost => ({
  id: 'journey-a',
  status: 'failed',
  created: '2026-12-23T01:00:00Z',
  updated: '2026-12-23T01:00:00Z',
  idea: { theme: 'lelah', feeling: 'capek', angle: 'Maryam', evidence: 'QS. Maryam: 23' },
  script: script(3),
  log: [],
  ...over,
});

/** A PCM WAV with an extra chunk before "data", as ffmpeg may write. */
function wav(dataBytes: number, byteRate: number, extraChunk = 0, dataSize = dataBytes): Uint8Array {
  const total = 12 + 24 + (extraChunk ? 8 + extraChunk : 0) + 8 + dataBytes;
  const bytes = new Uint8Array(total);
  const view = new DataView(bytes.buffer);
  const put = (at: number, text: string) => [...text].forEach((c, i) => (bytes[at + i] = c.charCodeAt(0)));
  put(0, 'RIFF');
  view.setUint32(4, total - 8, true);
  put(8, 'WAVE');
  put(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint32(28, byteRate, true);
  let at = 36;
  if (extraChunk) {
    put(at, 'LIST');
    view.setUint32(at + 4, extraChunk, true);
    at += 8 + extraChunk;
  }
  put(at, 'data');
  view.setUint32(at + 4, dataSize, true);
  return bytes;
}

describe('canRecordJourney', () => {
  it('lets the owner record a checked script that is waiting, failed or being reviewed', () => {
    expect(canRecordJourney(post({ status: 'needs_script_approval' }))).toBe(true);
    expect(canRecordJourney(post({ status: 'failed' }))).toBe(true);
    expect(canRecordJourney(post({ status: 'needs_review' }))).toBe(true);
  });

  it('refuses while something runs, without a script, after approval and for a compilation', () => {
    expect(canRecordJourney(post(), true)).toBe(false);
    expect(canRecordJourney(post({ status: 'voicing' }))).toBe(false);
    expect(canRecordJourney(post({ status: 'ready' }))).toBe(false);
    expect(canRecordJourney(post({ script: undefined }))).toBe(false);
    expect(canRecordJourney(post({ compilation: [{ id: 'x', title: 'x' }] as JourneyPost['compilation'] }))).toBe(false);
  });
});

describe('recording files', () => {
  it('names a beat recording so it reads as the owner own voice', () => {
    const file = journeyRecordingFile(2, 1_700_000_000_000);
    expect(file).toMatch(/^rekaman-3-[a-z0-9]+\.wav$/);
    expect(isOwnRecording(file)).toBe(true);
    expect(isOwnRecording('suara-3-abc.wav')).toBe(false);
    expect(isOwnRecording(null)).toBe(false);
  });

  it('accepts browser and phone recordings by their extension', () => {
    expect(isJourneyRecordingName('rekaman.webm')).toBe(true);
    expect(isJourneyRecordingName('Voice 001.M4A')).toBe(true);
    expect(isJourneyRecordingName('notes.txt')).toBe(false);
    expect(isJourneyRecordingName('tanpa-ekstensi')).toBe(false);
  });

  it('decodes a take to mono 24 kHz 16-bit WAV while logging its silences', () => {
    const args = journeyRecordingDecodeArgs('in.webm', 'raw.wav');
    expect(args.slice(0, 4)).toEqual(['-hide_banner', '-y', '-i', 'in.webm']);
    expect(args.at(-1)).toBe('raw.wav');
    expect(args[args.indexOf('-af') + 1]).toMatch(/^silencedetect=noise=-50dB:d=0\.3$/);
    expect(args).toEqual(expect.arrayContaining(['-ac', '1', '-ar', '24000', '-c:a', 'pcm_s16le']));
  });

  it('keeps the spoken part and evens its loudness in the second pass', () => {
    const args = journeyRecordingFinishArgs('raw.wav', 'out.wav', { start: 0.8, end: 3.25 });
    expect(args[args.indexOf('-af') + 1]).toBe('atrim=start=0.800:end=3.250,asetpts=PTS-STARTPTS,loudnorm=I=-16:TP=-1.5:LRA=11');
    expect(args).toEqual(expect.arrayContaining(['-ar', '24000']));
    expect(args.at(-1)).toBe('out.wav');
  });
});

describe('speechWindow', () => {
  const log = (...lines: string[]) => lines.join('\n');

  it('leaves out the silence at both ends, keeping a little around the words', () => {
    const window = speechWindow(log('[silencedetect] silence_start: 0', '[silencedetect] silence_end: 1 | silence_duration: 1', '[silencedetect] silence_start: 3'), 4.5);
    expect(window?.start).toBeCloseTo(0.8);
    expect(window?.end).toBeCloseTo(3.4);
  });

  it('keeps pauses between words', () => {
    const window = speechWindow(log('silence_start: 1.2', 'silence_end: 1.8 | silence_duration: 0.6'), 3);
    expect(window).toEqual({ start: 0, end: 3 });
  });

  it('keeps the whole take when it has no silence', () => {
    expect(speechWindow('', 2)).toEqual({ start: 0, end: 2 });
  });

  it('finds no words in a take silent from start to end', () => {
    expect(speechWindow(log('silence_start: 0'), 2)).toBeUndefined();
    expect(speechWindow(log('silence_start: -0.01', 'silence_end: 2 | silence_duration: 2'), 2)).toBeUndefined();
  });
});

describe('wavDurationSeconds', () => {
  it('reads the length from the data chunk and the byte rate', () => {
    expect(wavDurationSeconds(wav(48_000, 48_000))).toBe(1);
  });

  it('skips chunks before the data, as ffmpeg writes them', () => {
    expect(wavDurationSeconds(wav(24_000, 48_000, 26))).toBe(0.5);
  });

  it('runs to the end of the file when the data length is unknown', () => {
    expect(wavDurationSeconds(wav(96_000, 48_000, 0, 0xffffffff))).toBe(2);
  });

  it('answers 0 for a file that is not a WAV', () => {
    expect(wavDurationSeconds(new TextEncoder().encode('not a wav file at all'))).toBe(0);
    expect(wavDurationSeconds(new Uint8Array())).toBe(0);
  });
});

describe('setBeatRecording', () => {
  it('fills one slot per beat and keeps the voices already made', () => {
    const p = post({ audio: ['suara-1.wav'], audioSeconds: [4] });
    expect(setBeatRecording(p, 2, 'rekaman-3.wav', 5.5)).toBeUndefined();
    expect(p.audio).toEqual(['suara-1.wav', null, 'rekaman-3.wav']);
    expect(p.audioSeconds).toEqual([4, null, 5.5]);
  });

  it('returns the voice it replaces so its file can be removed', () => {
    const p = post({ audio: ['suara-1.wav', 'suara-2.wav', null], audioSeconds: [4, 3, null] });
    expect(setBeatRecording(p, 1, 'rekaman-2.wav', 6)).toBe('suara-2.wav');
    expect(p.audioSeconds).toEqual([4, 6, null]);
  });

  it('refuses a beat the script does not have', () => {
    expect(() => setBeatRecording(post(), 3, 'x.wav', 1)).toThrow(RangeError);
    expect(() => setBeatRecording(post(), -1, 'x.wav', 1)).toThrow(RangeError);
    expect(() => setBeatRecording(post(), 0.5, 'x.wav', 1)).toThrow(RangeError);
  });
});

describe('nextBeatToRecord', () => {
  it('starts at the first beat without a voice', () => {
    expect(nextBeatToRecord([true, false, false], -1)).toBe(1);
  });

  it('moves on after the current beat and wraps round', () => {
    expect(nextBeatToRecord([false, true, false], 0)).toBe(2);
    expect(nextBeatToRecord([false, true, true], 2)).toBe(0);
  });

  it('stays put when every beat has a voice', () => {
    expect(nextBeatToRecord([true, true], 1)).toBe(1);
    expect(nextBeatToRecord([true, true], -1)).toBe(0);
  });
});
