// tasnie.journey animation with Motlab: the animator agent writes one doodle scene per beat against the shared
// library (packages/agents/motlab/doodle/lib.js), every scene is drawn once to catch errors (fed back to the agent),
// and Motlab renders the silent reel the voices are laid on. The scenes are kept with the post and only written
// again when its script or voices change.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { z } from 'zod';
import {
  ANIMATION_SCENES_FILE,
  FPS,
  JOURNEY_ANIMATION_DIR,
  animationCheckTimes,
  animationCodeProblems,
  animationKey,
  animationScenePage,
  animationSceneSeconds,
  animationSlidePage,
  compilationPartAt,
  journeyScenesFile,
  JOURNEY_HANDLE,
  JOURNEY_SLIDES,
  splitCrowdedSlides,
  getJourneyPost,
  journeyFilesDir,
  motlabProject,
  paths,
  slideBeats,
  subtitlePhrases,
  journeySocialLines,
  updateJourneyPost,
  type JourneyFormat,
  type JourneyPost,
  type SubtitlePhrase,
} from '@kantor/shared';
import { ffmpeg } from './render.ts';
import { runAgent } from './run-agent.ts';
import { SILENCE_FILTER, parseSilences } from './speechPauses.ts';

const run = promisify(execFile);
const require = createRequire(import.meta.url);

/** Tries the animator gets to hand in scenes that draw without errors. */
export const MAX_ANIMATION_ATTEMPTS = 3;
const ANIMATOR_MAX_TURNS = 2;
/** Motlab prints a lot while rendering; keep the end of it for error messages. */
const MOTLAB_OUTPUT_BYTES = 20 * 1024 * 1024;
const ERROR_TAIL_CHARS = 1500;
/** Fonts of the doodle look, from the video package (OFL). */
const FONT_FILES = [
  'lora-latin-500-normal.woff2',
  'lora-latin-500-italic.woff2',
  'lora-latin-700-normal.woff2',
  'plus-jakarta-sans-latin-500-normal.woff2',
  'plus-jakarta-sans-latin-700-normal.woff2',
  'noto-naskh-arabic-arabic-500-normal.woff2',
  'cormorant-garamond-latin-600-normal.woff2',
  'LICENSE-OFL-1.1.txt',
];

/** A scene that does not draw: Motlab's message, for the animator to fix. */
export class SceneError extends Error {}

/** Chrome not opening or answering in time on a busy computer: nothing is wrong with the scene itself. */
const BROWSER_STALL = /DevTools|WebSocket|Target closed|browser (?:did not|has disconnected)/i;
/** Waits before each new try, for the computer to calm down. */
const BROWSER_RETRY_DELAYS_MS: readonly number[] = [5_000, 20_000];

/** Do the drawing again when only the browser stalled; a scene that fails for another reason is reported at once. */
export async function retryBrowserStall<T>(draw: () => Promise<T>, delaysMs: readonly number[] = BROWSER_RETRY_DELAYS_MS): Promise<T> {
  for (const delayMs of delaysMs) {
    try {
      return await draw();
    } catch (error) {
      if (!(error instanceof SceneError) || !BROWSER_STALL.test(error.message)) throw error;
      console.warn(`Browser penggambar macet, dicoba lagi: ${error.message.slice(0, 200)}`);
      await sleep(delayMs);
    }
  }
  return draw();
}

/** Run the Motlab command line, again when its browser stalls. */
export const motlab = (args: readonly string[]): Promise<string> => retryBrowserStall(() => runMotlab(args));

/** Run the Motlab command line with the bundled ffmpeg and ffprobe on PATH. */
async function runMotlab(args: readonly string[]): Promise<string> {
  const cli = path.join(path.dirname(require.resolve('@motlab/cli/package.json')), 'bin', 'motlab.js');
  const ffmpegBinary: string = require('ffmpeg-static');
  const ffprobeBinary: string = require('ffprobe-static').path;
  const env = { ...process.env, PATH: [path.dirname(ffmpegBinary), path.dirname(ffprobeBinary), process.env.PATH].join(path.delimiter) };
  let output: string;
  try {
    const { stdout, stderr } = await run(process.execPath, [cli, ...args], { env, maxBuffer: MOTLAB_OUTPUT_BYTES });
    output = `${stdout}\n${stderr}`;
  } catch (error) {
    const failed = error as { stdout?: string; stderr?: string; message: string };
    throw new SceneError(`${failed.stdout ?? ''}\n${failed.stderr ?? ''}`.trim().slice(-ERROR_TAIL_CHARS) || failed.message);
  }
  // a scene that throws is reported as FAILED while the command itself may still end well
  const failure = output.indexOf('FAILED');
  if (failure >= 0) throw new SceneError(output.slice(failure, failure + ERROR_TAIL_CHARS));
  return output;
}

/** Subtitle lines of every beat, timed to the pauses found in its voice. */
export async function beatPhrases(post: JourneyPost, dir: string): Promise<SubtitlePhrase[][]> {
  const beats = post.script!.beats;
  const phrases: SubtitlePhrase[][] = [];
  for (const [i, beat] of beats.entries()) {
    const file = post.audio?.[i];
    const seconds = post.audioSeconds?.[i];
    if (!file || !seconds) {
      phrases.push([]);
      continue;
    }
    const log = await ffmpeg(['-hide_banner', '-i', path.join(dir, file), '-af', SILENCE_FILTER, '-f', 'null', '-']);
    phrases.push(subtitlePhrases(beat.narration, parseSilences(log), seconds));
  }
  return phrases;
}

/** What a scene knows about its beat (written to beats.js). */
export interface AnimatedBeat {
  kind: string;
  narration: string;
  /** Big on-screen words; the hook's is drawn as the title from the first frame. */
  onScreen: string;
  arabic: string | null;
  /** Meaning of the Arabic, written under it by lib.js. */
  translation: string | null;
  source: string | null;
  voice: number;
  total: number;
  phrases: SubtitlePhrase[];
  /** In a compilation: which reel (0-based, of `total`) the beat comes from; null in a single post. */
  part: { index: number; total: number; title: string } | null;
}

/** The beats as the scenes see them: kind, words, verse, voice length, scene length and timed subtitle lines. */
export function animatedBeats(post: JourneyPost, phrases: readonly SubtitlePhrase[][]): AnimatedBeat[] {
  const beats = post.script!.beats;
  const totals = animationSceneSeconds(beats, post.audioSeconds ?? [], FPS);
  return beats.map((beat, i) => ({
    kind: beat.kind,
    narration: beat.narration,
    onScreen: beat.onScreen,
    arabic: beat.arabic ?? null,
    translation: beat.translation ?? null,
    source: beat.source ?? null,
    voice: post.audioSeconds?.[i] ?? 0,
    total: totals[i],
    phrases: phrases[i] ?? [],
    part: post.compilation ? (compilationPartAt(post.compilation, i) ?? null) : null,
  }));
}

/** How a scene's canvas fits the browser window when the page is opened to look at it. */
const SCENE_CANVAS_STYLE: Record<JourneyFormat, string> = {
  reel: 'canvas { display: block; height: min(100vh, 100vw * 16 / 9); aspect-ratio: 9 / 16; }',
  long: 'canvas { display: block; width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; }',
};

/** The page of one scene: it only wires scene `index` of scenes.js to the library. */
export function scenePage(index: number, format: JourneyFormat = 'reel'): string {
  return [
    '<!doctype html>',
    `<html lang="id"><head><meta charset="utf-8"><title>Adegan ${index + 1}</title>`,
    `<style>html, body { margin: 0; height: 100%; background: #000; display: grid; place-items: center; } ${SCENE_CANVAS_STYLE[format]}</style>`,
    '</head><body><canvas id="c"></canvas>',
    '<script type="module">',
    "import { run } from './lib.js';",
    `import { SCENES } from './${ANIMATION_SCENES_FILE}';`,
    `run(${index}, SCENES[${index}]);`,
    '</script></body></html>',
    '',
  ].join('\n');
}

/** The page of carousel slide `index`: it draws the slide with the scene of its beat. */
export function slidePage(index: number): string {
  return [
    '<!doctype html>',
    `<html lang="id"><head><meta charset="utf-8"><title>Slide ${index + 1}</title>`,
    '<style>html, body { margin: 0; height: 100%; background: #000; display: grid; place-items: center; } canvas { display: block; height: min(100vh, 100vw * 5 / 4); aspect-ratio: 4 / 5; }</style>',
    '</head><body><canvas id="c"></canvas>',
    '<script type="module">',
    "import { runSlide } from './lib.js';",
    `import { SCENES } from './${ANIMATION_SCENES_FILE}';`,
    "import { SLIDES } from '../slides.js';",
    `runSlide(SLIDES[${index}], SCENES[SLIDES[${index}].beat]);`,
    '</script></body></html>',
    '',
  ].join('\n');
}

/** Whether a post's Motlab project has its doodle scenes written. */
export const hasScenes = (projectDir: string) => fs.existsSync(path.join(projectDir, 'scenes', ANIMATION_SCENES_FILE));

const SLIDE_JPEG_QSCALE = '1';
/**
 * Slides are drawn at twice their size and shrunk to SLIDE_OUTPUT (4:5), so lines and letters stay sharp on a phone's
 * dense screen; 1440 wide is the largest Instagram keeps, and the other platforms take it as it is.
 */
const SLIDE_DRAW_SCALE = '2';
export const SLIDE_OUTPUT = { width: 1440, height: 1800 };

/**
 * Draw the carousel in the doodle look: every slide shows the drawing of its beat above its words, on the same sky
 * as the reel. Writes `fileName(position)` JPEGs into `outputDir` and returns their names.
 */
export async function renderDoodleSlides(post: JourneyPost, projectDir: string, outputDir: string, fileName: (position: number) => string): Promise<string[]> {
  // a long quote takes two slides: the Arabic, then its meaning
  const slides = splitCrowdedSlides(post.script!.slides, JOURNEY_SLIDES.max);
  const beatOf = slideBeats(slides, post.script!.beats);
  const data = slides.map((slide, i) => ({ ...slide, beat: beatOf[i], position: i + 1, total: slides.length, handle: JOURNEY_HANDLE }));
  fs.writeFileSync(path.join(projectDir, 'slides.js'), `export const SLIDES = ${JSON.stringify(data, null, 2)};\n`);
  const ffmpegBinary: string = require('ffmpeg-static');
  const files: string[] = [];
  for (const [i] of slides.entries()) {
    fs.writeFileSync(path.join(projectDir, animationSlidePage(i)), slidePage(i));
    const stills = path.join(projectDir, 'cek-slide');
    fs.rmSync(stills, { recursive: true, force: true });
    try {
      await motlab(['stills', path.join(projectDir, animationSlidePage(i)), stills, '0', '--scale', SLIDE_DRAW_SCALE]);
      const png = fs.readdirSync(stills).find((f) => f.endsWith('.png'));
      if (!png) throw new Error(`Slide ${i + 1} tidak tergambar`);
      const file = fileName(i + 1);
      await run(ffmpegBinary, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(stills, png), '-vf', `scale=${SLIDE_OUTPUT.width}:${SLIDE_OUTPUT.height}:flags=lanczos`, '-q:v', SLIDE_JPEG_QSCALE, path.join(outputDir, file)]);
      files.push(file);
    } finally {
      fs.rmSync(stills, { recursive: true, force: true });
    }
  }
  return files;
}

/** The file a compilation keeps reel `part`'s scenes in, beside the library its imports expect. */
export const compilationScenesFile = (part: number) => `bagian-${part + 1}.js`;

/**
 * A compilation's scenes: every reel's own scenes.js copied next to the library, and a scenes.js that plays them one
 * after another. The reels' scenes draw in the reel's coordinates, which the wide layout fits into its picture panel.
 */
export function writeCompilationScenes(post: JourneyPost, projectDir: string): void {
  const parts = post.compilation ?? [];
  const scenesDir = path.join(projectDir, 'scenes');
  parts.forEach((part, i) => fs.copyFileSync(journeyScenesFile(part.id), path.join(scenesDir, compilationScenesFile(i))));
  const imports = parts.map((_, i) => `import { SCENES as PART_${i + 1} } from './${compilationScenesFile(i)}';`);
  const all = parts.map((_, i) => `...PART_${i + 1}`).join(', ');
  fs.writeFileSync(path.join(scenesDir, ANIMATION_SCENES_FILE), `${imports.join('\n')}\n\nexport const SCENES = [${all}];\n`);
}

/** Write the Motlab project of a post (library, fonts, beats, pages); the scenes file is left as it is. */
export function prepareProject(beats: readonly AnimatedBeat[], projectDir: string, format: JourneyFormat = 'reel'): void {
  fs.mkdirSync(path.join(projectDir, 'scenes'), { recursive: true });
  fs.mkdirSync(path.join(projectDir, 'fonts'), { recursive: true });
  fs.copyFileSync(path.join(paths.doodle(), 'lib.js'), path.join(projectDir, 'scenes', 'lib.js'));
  for (const font of FONT_FILES) fs.copyFileSync(path.join(paths.videoPkg(), 'public', 'fonts', font), path.join(projectDir, 'fonts', font));
  fs.writeFileSync(
    path.join(projectDir, 'beats.js'),
    `export const BEATS = ${JSON.stringify(beats, null, 2)};\nexport const SOCIALS = ${JSON.stringify(journeySocialLines())};\nexport const FORMAT = ${JSON.stringify(format)};\n`,
  );
  beats.forEach((_, i) => fs.writeFileSync(path.join(projectDir, animationScenePage(i)), scenePage(i, format)));
  fs.writeFileSync(path.join(projectDir, 'project.json'), `${JSON.stringify(motlabProject(beats.length, FPS), null, 2)}\n`);
}

/** Draw stills early and late in every scene; throws SceneError with Motlab's message when one fails. */
export async function checkScenes(projectDir: string, beats: readonly AnimatedBeat[]): Promise<void> {
  const stills = path.join(projectDir, 'cek');
  try {
    await motlab(['stills', projectDir, stills, ...animationCheckTimes(beats.map((b) => b.total)).map(String)]);
  } finally {
    fs.rmSync(stills, { recursive: true, force: true });
  }
}

const AnimationSchema = z.object({ code: z.string().describe('The whole scenes.js module') });

/**
 * What the animator is told for a long video: its scenes keep the reel's 1080×1920 coordinates (like the example),
 * and lib.js fits their picture area into the left half of the 16:9 screen beside a card of words, so the drawing
 * has to be big and full to hold half a wide screen.
 */
export const WIDE_LAYOUT_GUIDE = [
  'FORMAT VIDEO INI 16:9 untuk YouTube. Tetap gambar dengan koordinat Reel 1080×1920 (`W`, `H` tetap 1080, 1920) seperti contoh. `lib.js` memasang area gambar (x 0–1080, y 440–1270) ke separuh kiri layar lebar, dan menulis judul hook, ayat Arab, sumber, dan teks layar setiap beat di kartu sebelah kanan.',
  '- Untuk SEMUA beat (termasuk `hook` dan `verse`): gambar di x 60–1020, y 460–1250. Tidak perlu memanggil `verse()` dan jangan menulis teks apa pun; kartu kanan yang menulisnya.',
  '- Gambar BESAR dan PENUH: area ini mengisi setengah layar YouTube. Objek utama tingginya 450–700 px, ditambah 2–4 detail pendukung (tanah, tanaman, benda di sekitar, cahaya) supaya tidak ada ruang kosong. Tanah di sekitar y 1210 (bertemu garis bukit yang digambar `lib.js` di seluruh layar).',
  '- Videonya 3–5 menit dengan banyak beat. Supaya kodenya ringkas, buat beberapa fungsi gambar bersama (misalnya pelita, jendela, jalan) lalu pakai ulang dengan variasi di beat yang nyambung.',
].join('\n');

function animatorPrompt(post: JourneyPost, beats: readonly AnimatedBeat[], feedback?: { code: string; problem: string }): string {
  const parts = [
    ...(post.format === 'long' ? [WIDE_LAYOUT_GUIDE] : []),
    `Tema: ${post.idea.theme}. Perasaan penonton: ${post.idea.feeling}.`,
    `Data ${beats.length} beat (satu adegan per beat, berurutan). Waktu dalam detik sejak awal adegan:\n${JSON.stringify(
      beats.map((b, i) => ({ beat: i + 1, kind: b.kind, narasi: b.narration, adaAyat: Boolean(b.arabic), sumber: b.source, lamaAdegan: b.total, subtitle: b.phrases })),
      null,
      1,
    )}`,
    `Contoh scenes.js yang sudah disetujui pemilik (episode lain; tiru mutu dan gayanya, jangan menyalin metaforanya kalau tidak cocok):\n\`\`\`js\n${fs.readFileSync(path.join(paths.doodle(), 'example-scenes.js'), 'utf8')}\n\`\`\``,
  ];
  if (feedback) parts.push(`Percobaan sebelumnya gagal:\n${feedback.problem}\n\nKode sebelumnya:\n\`\`\`js\n${feedback.code}\n\`\`\`\nPerbaiki dan kirim ulang seluruh kode.`);
  return parts.join('\n\n');
}

/**
 * Ask the animator for scenes until they pass the checks and draw without errors (`check` draws them). Returns the
 * attempt that succeeded.
 */
export async function writeScenes(post: JourneyPost, beats: readonly AnimatedBeat[], projectDir: string, check = checkScenes): Promise<number> {
  const file = path.join(projectDir, 'scenes', ANIMATION_SCENES_FILE);
  let feedback: { code: string; problem: string } | undefined;
  for (let attempt = 1; attempt <= MAX_ANIMATION_ATTEMPTS; attempt++) {
    const { code } = await runAgent({ peran: 'journey-animator', guide: 'journey', schema: AnimationSchema, maxTurns: ANIMATOR_MAX_TURNS, prompt: animatorPrompt(post, beats, feedback) });
    const problems = animationCodeProblems(code);
    if (problems.length) {
      feedback = { code, problem: problems.join('\n') };
      continue;
    }
    fs.writeFileSync(file, code);
    try {
      await check(projectDir, beats);
      return attempt;
    } catch (error) {
      if (!(error instanceof SceneError)) throw error;
      feedback = { code, problem: error.message };
    }
  }
  fs.rmSync(file, { force: true });
  throw new Error(`Animasi gagal setelah ${MAX_ANIMATION_ATTEMPTS} percobaan: ${feedback?.problem.slice(0, 300)}`);
}

/**
 * Make sure a voiced post has doodle scenes that fit its script and voices: kept when they do, written by the
 * animator when not (or when `fresh`). Returns the Motlab project folder.
 */
export async function animateJourney(id: string, { fresh = false }: { fresh?: boolean } = {}): Promise<string> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Postingan journey ${id} belum punya naskah`);
  if (!post.audio?.length || post.audio.some((file) => !file)) throw new Error(`Postingan journey ${id} belum bersuara lengkap`);
  const dir = journeyFilesDir(id);
  const projectDir = path.join(dir, JOURNEY_ANIMATION_DIR);
  const beats = animatedBeats(post, await beatPhrases(post, dir));
  prepareProject(beats, projectDir, post.format ?? 'reel');
  const key = animationKey(post);
  // a compilation draws with its reels' own scenes: nothing for the animator to write
  if (post.compilation?.length) {
    writeCompilationScenes(post, projectDir);
    updateJourneyPost(id, (p) => {
      p.animationKey = key;
    });
    return projectDir;
  }
  const scenes = path.join(projectDir, 'scenes', ANIMATION_SCENES_FILE);
  if (!fresh && post.animationKey === key && fs.existsSync(scenes)) return projectDir;
  const attempt = await writeScenes(post, beats, projectDir);
  updateJourneyPost(id, (p) => {
    p.animationKey = key;
    p.log.push({ time: new Date().toISOString(), by: 'animator', message: `Animasi doodle ${beats.length} adegan ditulis (percobaan ke-${attempt})` });
  });
  return projectDir;
}

/** Render the silent doodle reel of a post with Motlab; returns the video file. */
export async function renderAnimation(projectDir: string): Promise<string> {
  fs.rmSync(path.join(projectDir, 'out'), { recursive: true, force: true });
  await motlab(['render', projectDir, '--scale', '1']);
  const output = path.join(projectDir, 'out', `${path.basename(projectDir)}.mp4`);
  if (!fs.existsSync(output)) throw new Error('Motlab tidak menghasilkan video');
  return output;
}
