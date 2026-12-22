// tasnie.journey compilations: several finished reels joined into one long 16:9 YouTube video, with the reels' own
// voices and doodle scenes (no new recording, no new drawing), e.g. every reel on one surah. Pure helpers, unit-tested;
// the files are put together in journeyCompilationStore.ts and agents/journeyAnimate.ts.
import { FPS } from './constants.ts';
import { isLongJourney, reelTimeline, type JourneyIdea, type JourneyPost, type JourneyScript, type JourneyStatus } from './journey.ts';

/** One reel inside a compilation, in the order it plays. */
export interface JourneyCompilationPart {
  id: string;
  /** The reel's title as shown in the video's chapters. */
  title: string;
  /** How many of the compilation's beats are this reel's, so each beat knows its part. */
  beatCount: number;
}

/** A compilation needs at least two reels; a single reel already exists as itself. */
export const COMPILATION_MIN_PARTS = 2;
/** More than this many reels would run past YouTube's comfortable length for one sitting (about 15 minutes). */
export const COMPILATION_MAX_PARTS = 12;
/** YouTube titles are cut at 100 characters. */
const YOUTUBE_TITLE_MAX_CHARS = 100;
const MAX_HASHTAGS = 15;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

/** Reels whose video is finished: watched and approved, or at least rendered and waiting to be watched. */
const COMPILABLE_STATUSES: readonly JourneyStatus[] = ['needs_review', 'ready', 'posted'];

type CompilablePost = Pick<JourneyPost, 'id' | 'status' | 'format' | 'script' | 'audio' | 'audioSeconds'>;

/** Why a post cannot go into a compilation (empty when it can); its doodle scenes are checked with the files. */
export function compilationProblems(post: CompilablePost): string[] {
  const problems: string[] = [];
  if (isLongJourney(post)) problems.push('bukan Reel');
  if (!post.script?.beats.length) problems.push('belum punya naskah');
  if (!COMPILABLE_STATUSES.includes(post.status)) problems.push('videonya belum jadi');
  const beats = post.script?.beats.length ?? 0;
  const voiced = post.audio?.filter(Boolean).length ?? 0;
  const timed = post.audioSeconds?.filter((s) => s && s > 0).length ?? 0;
  if (beats && (voiced < beats || timed < beats)) problems.push('suaranya belum lengkap');
  return problems;
}

/** The reel's title for the video's chapters: its YouTube title without "#Shorts" or other hashtags. */
export function compilationPartTitle(script: Pick<JourneyScript, 'shortTitle' | 'title'>): string {
  const title = (script.shortTitle || script.title).replaceAll(/#\S+/g, '').replaceAll(/\s+/g, ' ').trim();
  return title || script.title;
}

/** Which part (0-based, of `total`) a beat of the compilation belongs to; undefined past the last part. */
export function compilationPartAt(parts: readonly JourneyCompilationPart[], beatIndex: number): { index: number; total: number; title: string } | undefined {
  let end = 0;
  for (const [index, part] of parts.entries()) {
    end += part.beatCount;
    if (beatIndex < end) return { index, total: parts.length, title: part.title };
  }
  return undefined;
}

/** "m:ss", or "h:mm:ss" past an hour, as YouTube reads chapter times in a description. */
export function chapterTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / SECONDS_PER_HOUR);
  const minutes = Math.floor((whole % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const rest = String(whole % SECONDS_PER_MINUTE).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

type SourcePost = Pick<JourneyPost, 'id' | 'script' | 'audioSeconds'>;

/** The beats and voice lengths of the reels one after another, as the compilation plays them. */
function joined(sources: readonly SourcePost[]) {
  return {
    beats: sources.flatMap((s) => s.script?.beats ?? []),
    seconds: sources.flatMap((s) => s.script?.beats.map((_, i) => s.audioSeconds?.[i] ?? null) ?? []),
  };
}

/** Where each reel starts in the compilation (seconds), timed like the render: each voice plus a breath. */
export function journeyCompilationChapters(sources: readonly SourcePost[], fps = FPS): { start: number; title: string }[] {
  const { beats, seconds } = joined(sources);
  const { spans } = reelTimeline(beats, seconds, fps);
  let first = 0;
  return sources.map((source) => {
    const start = (spans[first]?.from ?? 0) / fps;
    first += source.script?.beats.length ?? 0;
    return { start, title: source.script ? compilationPartTitle(source.script) : source.id };
  });
}

/** The parts of a compilation from its reels, in order. */
export function compilationParts(sources: readonly SourcePost[]): JourneyCompilationPart[] {
  return sources.map((s) => ({ id: s.id, title: s.script ? compilationPartTitle(s.script) : s.id, beatCount: s.script?.beats.length ?? 0 }));
}

/**
 * The compilation's script: the reels' beats one after another (their voices are reused as they are), every
 * evidence once, and a YouTube description with a chapter per reel so viewers can jump to the one they want.
 */
export function compilationScript(sources: readonly SourcePost[], title: string, fps = FPS): JourneyScript {
  const scripts = sources.flatMap((s) => (s.script ? [s.script] : []));
  const evidences = [...new Map(scripts.flatMap((s) => s.evidences).map((e) => [e.source, e])).values()];
  const hashtags = [...new Set(scripts.flatMap((s) => s.hashtags))].slice(0, MAX_HASHTAGS);
  const chapters = journeyCompilationChapters(sources, fps).map((c) => `${chapterTime(c.start)} ${c.title}`);
  const caption = [
    title,
    `${sources.length} renungan dalam satu video. Pilih bagian yang paling kamu butuhkan hari ini:`,
    chapters.join('\n'),
    `Sumber dalil:\n${evidences.map((e) => `- ${e.source}`).join('\n')}`,
    'Semoga Allah menenangkan hati kita, dan menjadikan setiap langkah kecil ini bernilai di sisi-Nya.',
  ].join('\n\n');
  return {
    title: `[Kompilasi] ${title}`,
    shortTitle: title.slice(0, YOUTUBE_TITLE_MAX_CHARS),
    beats: joined(sources).beats,
    evidences,
    slides: [],
    caption,
    hashtags,
    voice: scripts[0]?.voice,
  };
}

/** What a compilation is about, for the lists that show a post's idea. */
export function compilationIdea(title: string, sources: readonly SourcePost[]): JourneyIdea {
  return {
    theme: title,
    feeling: `Kompilasi ${sources.length} reel`,
    angle: sources.map((s) => (s.script ? compilationPartTitle(s.script) : s.id)).join(' · '),
    evidence: [...new Set(sources.flatMap((s) => s.script?.evidences.map((e) => e.source) ?? []))].join('; '),
  };
}
