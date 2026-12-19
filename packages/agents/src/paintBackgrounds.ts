// Paint the Tasnie Kids backgrounds with Motlab: every background is a canvas page (packages/video/motlab/
// backgrounds) rendered once into a seamless 12 s loop at twice the stage size, then reused by every episode. A
// background is painted again only when its code changed. A background that fails keeps its drawn version.
import fs from 'node:fs';
import path from 'node:path';
import {
  PAINTED_BACKGROUND_DIR,
  PAINTED_BACKGROUND_LOOP_SECONDS,
  PAINTED_BACKGROUND_MANIFEST,
  PAINTED_BACKGROUND_SCALE,
  FPS,
  PAINTED_BACKGROUNDS,
  backgroundsToPaint,
  paintedBackgroundKey,
  paintedBackgroundVideos,
  paths,
  writeJsonAtomic,
  type Background,
  type BackgroundVideo,
  type PaintedBackgroundManifest,
} from '@kantor/shared';
import { motlab } from './journeyAnimate.ts';

const sourceDir = () => path.join(paths.videoPkg(), 'motlab', 'backgrounds');
const clipDir = () => path.join(paths.videoPkg(), 'public', PAINTED_BACKGROUND_DIR);
const manifestFile = () => path.join(clipDir(), PAINTED_BACKGROUND_MANIFEST);

/** The painting code, file name → source. */
export function readPaintingSources(): Record<string, string> {
  const dir = sourceDir();
  return Object.fromEntries(
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.js'))
      .map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]),
  );
}

export function readManifest(): PaintedBackgroundManifest {
  try {
    return JSON.parse(fs.readFileSync(manifestFile(), 'utf8')) as PaintedBackgroundManifest;
  } catch {
    // nothing painted yet
    return {};
  }
}

/** Fingerprint of every paintable background that has a module. */
export function currentKeys(sources: Record<string, string> = readPaintingSources()): Partial<Record<Background, string>> {
  return Object.fromEntries(PAINTED_BACKGROUNDS.filter((id) => sources[`${id}.js`]).map((id) => [id, paintedBackgroundKey(id, sources)]));
}

/** The Motlab page of one background. */
export function backgroundPage(id: Background): string {
  return [
    '<!doctype html>',
    `<html lang="id"><head><meta charset="utf-8"><title>${id}</title>`,
    '<style>html, body { margin: 0; height: 100%; background: #000; display: grid; place-items: center; } canvas { display: block; width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; }</style>',
    '</head><body><canvas id="c"></canvas>',
    '<script type="module">',
    "import { runBackground } from './lib.js';",
    `import { layers } from './${id}.js';`,
    'runBackground(layers);',
    '</script></body></html>',
    '',
  ].join('\n');
}

/** Paint one background into public/latar-motlab/<id>.mp4. */
export async function paintBackground(id: Background, sources: Record<string, string> = readPaintingSources()): Promise<void> {
  const project = path.join(paths.renders(), 'latar-motlab-proyek', id);
  fs.rmSync(project, { recursive: true, force: true });
  fs.mkdirSync(path.join(project, 'scenes'), { recursive: true });
  for (const [file, code] of Object.entries(sources)) fs.writeFileSync(path.join(project, 'scenes', file), code);
  fs.writeFileSync(path.join(project, 'scenes', `${id}.html`), backgroundPage(id));
  fs.writeFileSync(path.join(project, 'project.json'), `${JSON.stringify({ fps: FPS, scenes: [`scenes/${id}.html`], audio: [] }, null, 2)}\n`);
  try {
    await motlab(['render', project, '--scale', String(PAINTED_BACKGROUND_SCALE)]);
    const output = path.join(project, 'out', `${id}.mp4`);
    if (!fs.existsSync(output)) throw new Error(`Motlab tidak menghasilkan video latar ${id}`);
    fs.mkdirSync(clipDir(), { recursive: true });
    fs.copyFileSync(output, path.join(clipDir(), `${id}.mp4`));
  } finally {
    fs.rmSync(project, { recursive: true, force: true });
  }
  const manifest = readManifest();
  manifest[id] = { key: paintedBackgroundKey(id, sources), frames: PAINTED_BACKGROUND_LOOP_SECONDS * FPS };
  writeJsonAtomic(manifestFile(), manifest);
}

/**
 * Make sure the used backgrounds are painted from the current code (painting the missing ones now) and return the
 * clips for the video. A background that fails is left out, so the episode keeps its drawn version.
 */
export async function preparePaintedBackgrounds(used: readonly Background[], onLine?: (line: string) => void): Promise<Partial<Record<Background, BackgroundVideo>>> {
  const sources = readPaintingSources();
  const keys = currentKeys(sources);
  for (const id of backgroundsToPaint(used, readManifest(), keys)) {
    onLine?.(`Melukis latar ${id} dengan Motlab…`);
    try {
      await paintBackground(id, sources);
    } catch (error) {
      onLine?.(`Latar ${id} gagal dilukis, memakai latar gambar biasa: ${(error instanceof Error ? error.message : String(error)).slice(0, 300)}`);
    }
  }
  return paintedBackgroundVideos(used, readManifest(), keys);
}
