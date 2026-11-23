// When each part of a scene's narration is actually spoken, from the pauses found in its recording: the voice
// pauses at commas and full stops, so every punctuation mark is matched to a detected pause (in order, allowing
// a comma spoken without a pause or an extra breath), and a phrase is placed inside its stretch by word weight.
// This keeps actions and subtitles on the voice even when it lingers on a list like "satu, dua, tiga…", where
// spreading the words evenly over the scene runs seconds ahead. Pure functions, unit-tested.
import { phraseFrame, wordWeight, type PhraseLocator } from './sceneTimeline.ts';

/** A silence found in a scene's recording (seconds from the start of that recording). */
export interface SpeechPause {
  start: number;
  end: number;
}

/** A stretch of narration between two punctuation marks (character offsets) and how long it takes to say. */
interface Chunk {
  from: number;
  to: number;
  weight: number;
  /** Whether it ends a sentence (a pause there is almost certain). */
  endsSentence: boolean;
}

const CHUNK_END = /[,.!?;:…]["'”’)]*$/;
const SENTENCE_END = /[.!?…]["'”’)]*$/;

/** The narration cut after every punctuation mark. */
export function narrationChunks(narration: string): Chunk[] {
  const chunks: Chunk[] = [];
  let current: Chunk | undefined;
  for (const match of narration.matchAll(/\S+/g)) {
    const word = match[0];
    const at = match.index ?? 0;
    current ??= { from: at, to: at, weight: 0, endsSentence: false };
    current.to = at + word.length;
    current.weight += wordWeight(word);
    if (CHUNK_END.test(word)) {
      current.endsSentence = SENTENCE_END.test(word);
      chunks.push(current);
      current = undefined;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Costs of leaving a punctuation mark or a pause unmatched (in the same units as an uneven speaking pace). */
const SKIP_COMMA_COST = 0.35;
const SKIP_STOP_COST = 0.9;
const SKIP_PAUSE_COST = 0.7;
/** Pauses this close to the end of the recording are its trailing silence, not a pause between words (s). */
const TRAILING_SILENCE_S = 0.1;
/**
 * Every stretch between two pauses takes a little time of its own besides its words: the voice says a lone
 * "dua," almost half as long as a whole sentence. Measured on AI voices: about 1 s + 0.03 s per weight unit.
 */
const CHUNK_BASE_WEIGHT = 30;
const spokenWeight = (chunk: Chunk) => CHUNK_BASE_WEIGHT + chunk.weight;

/**
 * Match the boundaries between chunks (in order) to pauses (in order) so the voice keeps an even pace: each
 * stretch between two matched pauses should take about as long as its words weigh. Comparing paces, not
 * places, keeps the match right where an even spread drifts (a slowly counted list). Returns the index of the
 * matched pause per boundary, or -1 when that boundary was said without a pause.
 */
function matchBoundaries(chunks: Chunk[], pauses: SpeechPause[], duration: number): number[] {
  const n = chunks.length - 1;
  const m = pauses.length;
  const prefix = [0];
  for (const chunk of chunks) prefix.push(prefix.at(-1)! + spokenWeight(chunk));
  const secondsPerWeight = duration / (prefix.at(-1) || 1);
  // node k: -1 = start of the recording, 0..m-1 = a pause, m = end; boundary index -1 = start, n = end
  const timeOf = (j: number) => (j < 0 ? 0 : j >= m ? duration : pauses[j].start);
  const unevenPace = (i0: number, j0: number, i1: number, j1: number) => {
    const seconds = timeOf(j1) - timeOf(j0);
    const expected = (prefix[i1 + 1] - prefix[i0 + 1]) * secondsPerWeight;
    return seconds > 0 && expected > 0 ? Math.abs(Math.log(seconds / expected)) : Number.POSITIVE_INFINITY;
  };
  const skippedBoundaries = (i0: number, i1: number) => {
    let cost = 0;
    for (let i = i0 + 1; i < i1; i++) cost += chunks[i].endsSentence ? SKIP_STOP_COST : SKIP_COMMA_COST;
    return cost;
  };
  // best[i][j]: cheapest way to have boundary i matched to pause j (start = [-1][-1])
  const key = (i: number, j: number) => `${i}:${j}`;
  const best = new Map<string, { cost: number; from?: string }>([[key(-1, -1), { cost: 0 }]]);
  const targets: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) targets.push([i, j]);
  targets.push([n, m]);
  for (const [i1, j1] of targets) {
    for (const [k, value] of best) {
      const [i0, j0] = k.split(':').map(Number);
      if (i0 >= i1 || j0 >= j1) continue;
      const cost = value.cost + unevenPace(i0, j0, i1, j1) + skippedBoundaries(i0, i1) + (j1 - j0 - 1) * SKIP_PAUSE_COST;
      const current = best.get(key(i1, j1));
      if (!current || cost < current.cost) best.set(key(i1, j1), { cost, from: k });
    }
  }
  const matched = new Array<number>(n).fill(-1);
  for (let k = best.get(key(n, m))?.from; k && k !== key(-1, -1); k = best.get(k)?.from) {
    const [i, j] = k.split(':').map(Number);
    matched[i] = j;
  }
  return matched;
}

/** Start and end (seconds) of every chunk in the recording. */
export function alignChunks(narration: string, pauses: readonly SpeechPause[], duration: number): { chunk: Chunk; start: number; end: number }[] {
  const chunks = narrationChunks(narration);
  const inner = pauses.filter((p) => p.end < duration - TRAILING_SILENCE_S && p.start > 0);
  const matched = matchBoundaries(chunks, inner, duration);
  // boundary times: the matched pause, else spread by weight between the known neighbours
  const anchors: { index: number; end: number; start: number }[] = [{ index: -1, end: 0, start: 0 }];
  matched.forEach((p, i) => p >= 0 && anchors.push({ index: i, end: inner[p].start, start: inner[p].end }));
  anchors.push({ index: chunks.length - 1, end: duration, start: duration });
  const result = chunks.map((chunk) => ({ chunk, start: 0, end: 0 }));
  for (let a = 0; a + 1 < anchors.length; a++) {
    const from = anchors[a];
    const to = anchors[a + 1];
    const span = chunks.slice(from.index + 1, to.index + 1);
    const weight = span.reduce((sum, c) => sum + spokenWeight(c), 0) || 1;
    let t = from.start;
    span.forEach((chunk, k) => {
      const length = ((to.end - from.start) * spokenWeight(chunk)) / weight;
      result[from.index + 1 + k] = { chunk, start: t, end: t + length };
      t += length;
    });
  }
  return result;
}

/**
 * When the narration character at `offset` is spoken (seconds from the start of the recording), placed by
 * word weight inside its aligned chunk.
 */
export function alignedSecondsAt(narration: string, offset: number, pauses: readonly SpeechPause[], duration: number): number {
  const aligned = alignChunks(narration, pauses, duration);
  const hit = aligned.find(({ chunk }) => offset < chunk.to) ?? aligned.at(-1);
  if (!hit) return 0;
  let before = 0;
  for (const match of narration.slice(hit.chunk.from, hit.chunk.to).matchAll(/\S+/g)) {
    if (hit.chunk.from + (match.index ?? 0) >= offset) break;
    before += wordWeight(match[0]);
  }
  return hit.start + ((hit.end - hit.start) * before) / (hit.chunk.weight || 1);
}

/** When `phrase` is spoken (seconds), or undefined when the narration does not contain it. */
export function alignedPhraseSeconds(narration: string, phrase: string, pauses: readonly SpeechPause[], duration: number): number | undefined {
  const at = narration.toLowerCase().indexOf(phrase.trim().toLowerCase());
  if (!phrase.trim() || at < 0) return undefined;
  return alignedSecondsAt(narration, at, pauses, duration);
}

/** The pauses of a scene's recording and its length, measured at render time. */
export interface SpeechAlignment {
  pauses: SpeechPause[];
  /** Length of the scene's recording (seconds). */
  seconds: number;
}

/**
 * Frame of a phrase in a scene: from the recording's pauses when they were measured, else spread by word
 * weight over the speech (scenes without a recording, previews).
 */
export function phraseLocator(narration: string, speechStart: number, speechFrames: number, fps: number, alignment?: SpeechAlignment): PhraseLocator {
  if (!alignment) return (phrase) => phraseFrame(narration, phrase, speechStart, speechFrames);
  return (phrase) => {
    const seconds = alignedPhraseSeconds(narration, phrase, alignment.pauses, alignment.seconds);
    return seconds === undefined ? undefined : Math.round(speechStart + seconds * fps);
  };
}

/** When each subtitle line starts in the recording (seconds), finding the lines in the narration in order. */
export function alignedLineStarts(narration: string, lines: readonly string[], alignment: SpeechAlignment): number[] {
  let from = 0;
  return lines.map((line) => {
    const firstWord = line.split(/\s+/)[0] ?? '';
    const at = narration.indexOf(firstWord, from);
    const offset = at < 0 ? from : at;
    from = offset + firstWord.length;
    return alignedSecondsAt(narration, offset, alignment.pauses, alignment.seconds);
  });
}
