// The Tasnie Kids backgrounds painted with Motlab: looping clips that replace the drawn backgrounds behind the
// same characters. Which ones exist, which need painting again and what the video is given. Pure and tested; the
// painting itself is in packages/agents/src/paintBackgrounds.ts.
import { BACKGROUNDS } from './constants.ts';
import { fingerprint } from './journeyAnimation.ts';
import type { AppConfig, Background, BackgroundVideo } from './types.ts';

/** Folder of the clips inside the video package's public folder (generated, not in git). */
export const PAINTED_BACKGROUND_DIR = 'latar-motlab';
export const PAINTED_BACKGROUND_MANIFEST = 'manifest.json';
/** One seamless loop of every clip. */
export const PAINTED_BACKGROUND_LOOP_SECONDS = 12;
/** Painted at twice the stage size: Shorts zoom into the stage about 2×, and stay sharp. */
export const PAINTED_BACKGROUND_SCALE = 2;

/**
 * Storm backgrounds stay drawn: their lightning is timed to the story (a flash when Mamas startles), which a
 * looping clip cannot follow.
 */
export const DRAWN_ONLY_BACKGROUNDS: readonly Background[] = ['bedroom-storm', 'night-storm'];
export const PAINTED_BACKGROUNDS: readonly Background[] = BACKGROUNDS.filter((id) => !DRAWN_ONLY_BACKGROUNDS.includes(id));

/** What was painted: per background, the fingerprint of the code it was painted from and the loop length. */
export type PaintedBackgroundManifest = Partial<Record<Background, { key: string; frames: number }>>;

export const isPaintedBackgroundsOn = (cfg: Pick<AppConfig, 'paintedBackgrounds'>) => cfg.paintedBackgrounds !== false;

export const paintedBackgroundFile = (id: Background) => `${PAINTED_BACKGROUND_DIR}/${id}.mp4`;

/**
 * Fingerprint of a background's painting: its own module, the modules it imports and the shared kit. `sources`
 * maps file names ("garden.js") to their code.
 */
export function paintedBackgroundKey(id: Background, sources: Readonly<Record<string, string>>): string {
  const seen = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file) || sources[file] === undefined) return;
    seen.add(file);
    for (const [, imported] of sources[file].matchAll(/from\s+'\.\/([\w-]+\.js)'/g)) visit(imported);
  };
  visit(`${id}.js`);
  visit('lib.js');
  const code = [...seen].sort().map((file) => `${file}\n${sources[file]}`).join('\n');
  return fingerprint(`${code}\nscale ${PAINTED_BACKGROUND_SCALE} loop ${PAINTED_BACKGROUND_LOOP_SECONDS}`);
}

/** The used backgrounds that can be painted and whose clip is missing or was painted from other code. */
export function backgroundsToPaint(used: readonly Background[], manifest: PaintedBackgroundManifest, keys: Partial<Record<Background, string>>): Background[] {
  return [...new Set(used)].filter((id) => PAINTED_BACKGROUNDS.includes(id) && keys[id] !== undefined && manifest[id]?.key !== keys[id]);
}

/** The clips to hand the video: every used background painted from the current code. */
export function paintedBackgroundVideos(
  used: readonly Background[],
  manifest: PaintedBackgroundManifest,
  keys: Partial<Record<Background, string>>,
): Partial<Record<Background, BackgroundVideo>> {
  const videos: Partial<Record<Background, BackgroundVideo>> = {};
  for (const id of new Set(used)) {
    const painted = manifest[id];
    if (PAINTED_BACKGROUNDS.includes(id) && painted && painted.key === keys[id]) videos[id] = { src: paintedBackgroundFile(id), frames: painted.frames };
  }
  return videos;
}

/** The places of the opening card and the closing card, the same in every Tasnie Kids video. */
export const OPENING_BACKGROUND: Background = 'garden';
export const CLOSING_BACKGROUND: Background = 'night-sky';

/**
 * Every background a video shows, for painting: the opening and closing cards and the cover always, the scenes
 * only in story videos (a memorization video draws its verses on its own page).
 */
export function videoBackgrounds(sceneBackgrounds: readonly Background[], cover: Background | undefined, isMemorization: boolean): Background[] {
  const shown = [OPENING_BACKGROUND, CLOSING_BACKGROUND, ...(cover ? [cover] : []), ...(isMemorization ? [] : sceneBackgrounds)];
  return [...new Set(shown)];
}
