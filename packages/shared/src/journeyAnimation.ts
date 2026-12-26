// tasnie.journey animation: every beat is one Motlab scene page drawn as code (hand-drawn doodle lines, no AI
// pictures). These are the pure parts: the scene lengths (the same timeline the voices are laid on), the Motlab
// project file, a key telling whether the written scenes still fit the script and voice, and the checks on the
// scene code an agent writes. Pure, no Node APIs.
import { citations, isSameCitation } from './journeyQuotes.ts';
import { reelTimeline, type JourneyBeat, type JourneyPost, type JourneySlide } from './journey.ts';

/** The Motlab project of a post, inside the post's folder. */
export const JOURNEY_ANIMATION_DIR = 'animasi';
/** The scene drawings the animator agent writes, inside the project's scenes folder. */
export const ANIMATION_SCENES_FILE = 'scenes.js';
/** Longest scene code accepted from the agent (characters): a runaway answer is refused, not rendered. */
export const MAX_ANIMATION_CODE_CHARS = 60_000;

/** Seconds of every scene: its beat's voice and breath, the last one also the end hold (frame-exact). */
export function animationSceneSeconds(beats: readonly Pick<JourneyBeat, 'narration'>[], seconds: readonly (number | null | undefined)[], fps: number): number[] {
  const { spans, totalFrames } = reelTimeline(beats, seconds, fps);
  return spans.map((span, i) => (i === spans.length - 1 ? totalFrames - span.from : span.frames) / fps);
}

/** Page of scene `index` (0-based) inside the project. */
export const animationScenePage = (index: number) => `scenes/${String(index + 1).padStart(2, '0')}.html`;

/** The Motlab project file: one scene per beat, silent (the voices are laid on afterwards). */
export function motlabProject(sceneCount: number, fps: number): { fps: number; scenes: string[]; audio: never[] } {
  return { fps, scenes: Array.from({ length: sceneCount }, (_, i) => animationScenePage(i)), audio: [] };
}

/** Moments (video seconds) to draw stills at when checking scenes: early and late in every scene. */
export function animationCheckTimes(sceneSeconds: readonly number[]): number[] {
  const times: number[] = [];
  let start = 0;
  for (const length of sceneSeconds) {
    for (const share of [0.3, 0.85]) times.push(Math.round((start + length * share) * 100) / 100);
    start += length;
  }
  return times;
}

/** FNV-1a: a short, stable fingerprint of a text. */
export function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * What the scenes were written for: the narration and voice files of every beat. A new script or new voices give a
 * new key, so the animation is written again; a plain re-render keeps it.
 */
export function animationKey(post: Pick<JourneyPost, 'script' | 'audio'>): string {
  const beats = post.script?.beats ?? [];
  return fingerprint(JSON.stringify(beats.map((beat, i) => [beat.kind, beat.narration, beat.arabic ?? '', post.audio?.[i] ?? ''])));
}

const IMPORT_FROM = /\bimport\s[^'"]*?from\s*['"]([^'"]+)['"]/g;
const FORBIDDEN: [RegExp, string][] = [
  [/\bimport\s*\(/, 'import() dinamis'],
  [/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/, 'akses jaringan'],
  [/\beval\s*\(|new\s+Function\b/, 'eval / new Function'],
  [/localStorage|sessionStorage|indexedDB|document\.cookie/, 'penyimpanan browser'],
  [/https?:\/\//, 'alamat internet'],
  [/Math\.random|Date\.now|new\s+Date\b|performance\.now/, 'waktu atau angka acak (adegan harus fungsi dari t saja)'],
];

/** Problems with scene code from the animator agent; empty when it may be rendered. */
export function animationCodeProblems(code: string): string[] {
  const problems: string[] = [];
  if (!code.trim()) return ['Kode adegan kosong'];
  if (code.length > MAX_ANIMATION_CODE_CHARS) problems.push(`Kode terlalu panjang (${code.length} karakter, maks ${MAX_ANIMATION_CODE_CHARS})`);
  if (!/export\s+const\s+SCENES\s*=/.test(code)) problems.push('Harus ada `export const SCENES = [...]`');
  for (const [, source] of code.matchAll(IMPORT_FROM)) if (source !== './lib.js') problems.push(`Hanya boleh import dari './lib.js', bukan '${source}'`);
  for (const [pattern, what] of FORBIDDEN) if (pattern.test(code)) problems.push(`Tidak boleh memakai ${what}`);
  return problems;
}

/** Page of carousel slide `index` (0-based) inside the project. */
export const animationSlidePage = (index: number) => `scenes/slide-${String(index + 1).padStart(2, '0')}.html`;

/**
 * The beat whose drawing each carousel slide shows: the cover the hook, the call to action the last beat, verse
 * slides the beat quoting the same passage, else the verse beats in order, and the other slides the beat at the same
 * place in the story.
 */
export function slideBeats(slides: readonly Pick<JourneySlide, 'kind' | 'source'>[], beats: readonly Pick<JourneyBeat, 'kind' | 'source'>[]): number[] {
  const last = Math.max(0, beats.length - 1);
  const verses = beats.flatMap((beat, i) => (beat.kind === 'verse' ? [i] : []));
  let verseSlide = 0;
  return slides.map((slide, i) => {
    if (slide.kind === 'cover') return 0;
    if (slide.kind === 'cta') return last;
    const quoted = slide.kind === 'verse' ? citations(slide.source) : [];
    const sameQuote = beats.findIndex((beat) => citations(beat.source).some((a) => quoted.some((b) => isSameCitation(a, b))));
    if (sameQuote >= 0) return sameQuote;
    if (slide.kind === 'verse' && verses.length) return verses[Math.min(verseSlide++, verses.length - 1)];
    return slides.length > 1 ? Math.round((i * last) / (slides.length - 1)) : 0;
  });
}
