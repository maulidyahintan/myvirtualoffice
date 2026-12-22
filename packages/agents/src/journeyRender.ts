// tasnie.journey rendering: the 9:16 reel (Motlab doodle animation, or the plain Remotion reel when the animation
// cannot be made), silent, with every beat's voice laid at its start and
// loudness-normalized for social apps, the 4:5 carousel slides, and a ZIP of the slides to post by hand.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import {
  FPS,
  JOURNEY_ANIMATION_DIR,
  JOURNEY_HANDLE,
  getJourneyPost,
  isLongJourney,
  journeyFilesDir,
  paths,
  reelTimeline,
  setJourneyStatus,
  statusAfterRender,
  updateJourneyPost,
  isUsageLimit,
  type JourneyPost,
} from '@kantor/shared';
import { ffmpeg } from './render.ts';
import { animateJourney, beatPhrases, hasScenes, renderAnimation, renderDoodleSlides } from './journeyAnimate.ts';

const run = promisify(execFile);

/** Loudness social apps play at, so the calm voice is not quieter than the next post. */
const LOUDNESS_FILTER = 'loudnorm=I=-16:TP=-1.5:LRA=11';
const AUDIO_BITRATE = '192k';
/** loudnorm works at 192 kHz; social apps expect 48 kHz. */
const AUDIO_SAMPLE_RATE = '48000';
const MS_PER_SECOND = 1000;
const SLIDE_JPEG_QUALITY = 92;

export const REEL_FILE = 'reel.mp4';
/** The long YouTube video's file (16:9). */
export const LONG_VIDEO_FILE = 'video-panjang.mp4';
export const CAROUSEL_ZIP = 'carousel.zip';
const SILENT_REEL = 'reel-tanpa-suara.mp4';

let serveUrl: Promise<string> | undefined;
/** The video package bundled once per process. */
const videoBundle = () =>
  (serveUrl ??= bundle({ entryPoint: path.join(paths.videoPkg(), 'src', 'index.ts'), publicDir: path.join(paths.videoPkg(), 'public') }));

/** A beat's voice file and when it starts in the reel (milliseconds). */
export interface PlacedVoice {
  file: string;
  startMs: number;
}

/**
 * ffmpeg arguments that lay every voice at its start over the silent reel, normalize the loudness and keep the
 * video stream as it is.
 */
export function voiceMixArgs(silentVideo: string, voices: readonly PlacedVoice[], output: string): string[] {
  const inputs = voices.flatMap((v) => ['-i', v.file]);
  const delayed = voices.map((v, i) => `[${i + 1}:a]adelay=${v.startMs}|${v.startMs}[v${i}]`);
  const mixed = `${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length}:normalize=0,${LOUDNESS_FILTER}[voice]`;
  return [
    '-hide_banner',
    '-y',
    '-i',
    silentVideo,
    ...inputs,
    '-filter_complex',
    [...delayed, mixed].join(';'),
    '-map',
    '0:v',
    '-map',
    '[voice]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    AUDIO_BITRATE,
    '-ar',
    AUDIO_SAMPLE_RATE,
    output,
  ];
}

/** Each voiced beat with the moment it starts, from the reel's timeline. */
export function placedVoices(post: JourneyPost, dir: string): PlacedVoice[] {
  const beats = post.script?.beats ?? [];
  const { spans } = reelTimeline(beats, post.audioSeconds ?? [], FPS);
  return spans.flatMap((span, i) => {
    const file = post.audio?.[i];
    return file ? [{ file: path.join(dir, file), startMs: Math.round((span.from / FPS) * MS_PER_SECOND) }] : [];
  });
}

/** File name of one carousel slide (1-based). */
export const slideFile = (position: number) => `slide-${String(position).padStart(2, '0')}.jpg`;

/** Each beat's picture as a data URL for the reel (the renderer can't read the post's folder), null when none. */
export function illustrationUrls(post: JourneyPost, dir: string): (string | null)[] {
  return (post.illustrations ?? []).map((file) => {
    const location = file ? path.join(dir, file) : undefined;
    return location && fs.existsSync(location) ? `data:image/jpeg;base64,${fs.readFileSync(location).toString('base64')}` : null;
  });
}

/** The plain reel: sky, illustrations and subtitles drawn by Remotion. */
async function renderPlainReel(post: JourneyPost, dir: string): Promise<string> {
  const url = await videoBundle();
  const inputProps = {
    beats: post.script!.beats,
    seconds: post.audioSeconds ?? [],
    phrases: await beatPhrases(post, dir),
    illustrations: illustrationUrls(post, dir),
    handle: JOURNEY_HANDLE,
  };
  const composition = await selectComposition({ serveUrl: url, id: 'JourneyReel', inputProps });
  const silent = path.join(dir, SILENT_REEL);
  await renderMedia({ composition, serveUrl: url, codec: 'h264', outputLocation: silent, inputProps, muted: true, overwrite: true });
  return silent;
}

/**
 * The doodle reel; when it cannot be made the plain one, and the reason goes in the post's log. A used-up Claude
 * limit is no reason to settle for the plain reel: the render stops and is tried again once the limit refills.
 */
async function renderSilentReel(post: JourneyPost, dir: string): Promise<string> {
  try {
    return await renderAnimation(await animateJourney(post.id));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (isUsageLimit(message)) throw new Error(`Animasi tertunda, dicoba lagi otomatis setelah batas Claude terisi: ${message}`);
    updateJourneyPost(post.id, (p) => {
      p.log.push({ time: new Date().toISOString(), by: 'animator', message: `Animasi doodle gagal, memakai reel sederhana: ${message.slice(0, 300)}` });
    });
    return renderPlainReel(post, dir);
  }
}

/** The silent picture of a long video: only the doodle animation, which alone is drawn 16:9. */
async function renderSilentLongVideo(post: JourneyPost): Promise<string> {
  try {
    return await renderAnimation(await animateJourney(post.id));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (isUsageLimit(message)) throw new Error(`Animasi tertunda, dicoba lagi otomatis setelah batas Claude terisi: ${message}`);
    throw error;
  }
}

/** The voiced video: the silent picture with every beat's voice laid on; a reel or, for a long video, the 16:9 one. */
async function renderReel(post: JourneyPost, dir: string): Promise<void> {
  const silent = isLongJourney(post) ? await renderSilentLongVideo(post) : await renderSilentReel(post, dir);
  const voices = placedVoices(post, dir);
  if (!voices.length) throw new Error('Belum ada suara untuk direkatkan ke reel');
  const output = path.join(dir, isLongJourney(post) ? LONG_VIDEO_FILE : REEL_FILE);
  fs.rmSync(output, { force: true });
  const log = await ffmpeg(voiceMixArgs(silent, voices, output));
  // Remotion's ffmpeg wrapper does not fail on errors, so the output file is the proof
  if (!fs.existsSync(output)) throw new Error(`Suara gagal digabung ke reel: ${log.slice(-300)}`);
  fs.rmSync(silent, { force: true });
}

/** The carousel in the reel's doodle look when its scenes exist, else the plain Remotion slides. */
async function renderSlides(post: JourneyPost, dir: string): Promise<string[]> {
  const projectDir = path.join(dir, JOURNEY_ANIMATION_DIR);
  if (hasScenes(projectDir)) {
    try {
      return await renderDoodleSlides(post, projectDir, dir, slideFile);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      updateJourneyPost(post.id, (p) => {
        p.log.push({ time: new Date().toISOString(), by: 'animator', message: `Carousel doodle gagal, memakai slide sederhana: ${message.slice(0, 300)}` });
      });
    }
  }
  return renderPlainSlides(post, dir);
}

async function renderPlainSlides(post: JourneyPost, dir: string): Promise<string[]> {
  const url = await videoBundle();
  const slides = post.script!.slides;
  const files: string[] = [];
  for (const [i, slide] of slides.entries()) {
    const inputProps = { slide, position: i + 1, total: slides.length, handle: JOURNEY_HANDLE };
    const composition = await selectComposition({ serveUrl: url, id: 'JourneySlide', inputProps });
    const file = slideFile(i + 1);
    await renderStill({ composition, serveUrl: url, output: path.join(dir, file), inputProps, imageFormat: 'jpeg', jpegQuality: SLIDE_JPEG_QUALITY, overwrite: true });
    files.push(file);
  }
  return files;
}

/** Render the reel and carousel of a voiced post; ends waiting for the owner to watch and approve it. */
/** Draw the carousel slides, zip them and note them on the post (the reel file stays as it is). */
async function renderCarousel(post: JourneyPost, dir: string): Promise<void> {
  const slides = await renderSlides(post, dir);
  fs.rmSync(path.join(dir, CAROUSEL_ZIP), { force: true });
  await run('zip', ['-j', '-q', path.join(dir, CAROUSEL_ZIP), ...slides.map((f) => path.join(dir, f))]);
  updateJourneyPost(post.id, (p) => {
    p.files = { reel: REEL_FILE, slides, carouselZip: CAROUSEL_ZIP };
  });
}

/**
 * Draw only the carousel again, from the saved animation (no AI unless the script changed since), keeping the
 * post's status and its reel: for a new slide look on posts whose reel is already out.
 */
export async function renderJourneyCarousel(id: string): Promise<JourneyPost> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Postingan journey ${id} belum punya naskah`);
  if (!post.files?.reel) throw new Error(`Postingan journey ${id} belum dirender`);
  // refreshes the drawing library in the project; reuses the scenes while the script and voices are unchanged
  if (hasScenes(path.join(journeyFilesDir(id), JOURNEY_ANIMATION_DIR))) await animateJourney(id);
  await renderCarousel(getJourneyPost(id)!, journeyFilesDir(id));
  updateJourneyPost(id, (p) => {
    p.log.push({ time: new Date().toISOString(), by: 'video-creator', message: 'Carousel dirender ulang' });
  });
  return getJourneyPost(id)!;
}

export async function renderJourney(id: string, { keepStatus = false }: { keepStatus?: boolean } = {}): Promise<JourneyPost> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Postingan journey ${id} belum punya naskah`);
  const previous = post.status;
  if (!post.audio?.length || post.audio.some((file) => !file)) throw new Error(`Postingan journey ${id} belum bersuara lengkap`);
  const dir = journeyFilesDir(id);
  const isLong = isLongJourney(post);
  setJourneyStatus(id, 'rendering', 'video-creator', isLong ? 'Merender video YouTube panjang (16:9)' : 'Merender reel & carousel');
  try {
    await renderReel(post, dir);
    // a long video has no carousel; its reel has one
    if (isLong) {
      updateJourneyPost(id, (p) => {
        p.files = { reel: LONG_VIDEO_FILE };
      });
    } else await renderCarousel(post, dir);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setJourneyStatus(id, statusAfterRender(previous, keepStatus, false), 'video-creator', `Render gagal: ${message.slice(0, 300)}`);
    throw error;
  }
  const what = isLong ? 'Video panjang' : 'Reel & carousel';
  const done = keepStatus ? `${what} dirender ulang; status tetap` : `${what} siap ditonton`;
  return setJourneyStatus(id, statusAfterRender(previous, keepStatus, true), 'video-creator', done);
}
