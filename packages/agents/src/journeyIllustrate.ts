// tasnie.journey illustrations: an art-director agent describes one picture per beat (objects, places, light —
// never living beings), and the free Cloudflare FLUX model draws them vertically in the journey's own painterly
// look. Pictures already drawn are kept, so a run stopped by the daily allocation continues later.
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { getJourneyPost, journeyFilesDir, updateJourneyPost, type JourneyPost } from '@kantor/shared';
import { IllustrationUnavailable, drawPicture, type PictureStyle } from './illustrate.ts';
import { runAgent } from './run-agent.ts';

/** Vertical 9:16 at a size the free model draws quickly (a multiple of 16); the reel scales it up. */
export const JOURNEY_PICTURE: PictureStyle = {
  width: 720,
  height: 1280,
  style:
    'Soft painterly digital illustration, cinematic gentle light, muted dusk palette of navy, dusty plum, peach and warm gold, ' +
    'subtle film grain, calm contemplative mood, vertical 9:16 composition with a quiet lower third. Completely empty of living beings: ' +
    'no humans, no figures, no silhouettes, no faces, no hands, no animals, no birds. No text, no letters, no calligraphy.',
};

const VISUALS_MAX_TURNS = 3;

const VisualsSchema = z.object({
  visuals: z.array(z.string().describe('English picture description for one beat, 15–35 words, no living beings')),
});

/** File name of one beat's picture (1-based). */
export const pictureFile = (position: number) => `ilustrasi-${String(position).padStart(2, '0')}.jpg`;

/** The picture descriptions of a post: kept when already written for every beat, else asked of the art director. */
async function visualsFor(post: JourneyPost): Promise<string[]> {
  const beats = post.script!.beats;
  if (post.visuals?.length === beats.length) return post.visuals;
  const result = await runAgent({
    peran: 'journey-ilustrator',
    guide: 'journey',
    schema: VisualsSchema,
    maxTurns: VISUALS_MAX_TURNS,
    prompt: [
      `Tema: ${post.idea.theme}`,
      `Beat naskah:\n${beats.map((b, i) => `${i + 1}. [${b.kind}] ${b.narration}`).join('\n')}`,
      `Tulis tepat ${beats.length} deskripsi gambar, satu per beat, berurutan.`,
    ].join('\n\n'),
  });
  if (result.visuals.length !== beats.length) throw new Error(`Ilustrator memberi ${result.visuals.length} gambar untuk ${beats.length} beat`);
  updateJourneyPost(post.id, (p) => {
    p.visuals = result.visuals;
  });
  return result.visuals;
}

/**
 * Draw a picture for every beat that has none yet. Returns how many beats have a picture; stops quietly when the
 * free allocation runs out (the reel then shows the sky for the rest).
 */
export async function illustrateJourney(id: string): Promise<number> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Postingan journey ${id} belum punya naskah`);
  const beats = post.script.beats;
  const visuals = await visualsFor(post);
  const dir = journeyFilesDir(id);
  for (const [i, visual] of visuals.entries()) {
    if (getJourneyPost(id)?.illustrations?.[i]) continue;
    let picture: Buffer;
    try {
      picture = await drawPicture(visual, JOURNEY_PICTURE);
    } catch (error) {
      if (error instanceof IllustrationUnavailable) {
        console.log(`Ilustrasi berhenti di beat ${i + 1}: ${error.message}`);
        break;
      }
      throw error;
    }
    const file = pictureFile(i + 1);
    fs.writeFileSync(path.join(dir, file), picture);
    updateJourneyPost(id, (p) => {
      p.illustrations = beats.map((_, k) => p.illustrations?.[k] ?? null);
      p.illustrations[i] = file;
    });
  }
  return getJourneyPost(id)?.illustrations?.filter(Boolean).length ?? 0;
}
