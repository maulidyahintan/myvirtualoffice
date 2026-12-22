// Making a tasnie.journey compilation on disk: the chosen reels are checked (finished, voiced, with doodle scenes), their
// voice files copied into the new post's folder, and the post saved waiting to be rendered. The scenes themselves are
// joined when the video is drawn (agents/journeyAnimate.ts).
import fs from 'node:fs';
import path from 'node:path';
import { ANIMATION_SCENES_FILE, JOURNEY_ANIMATION_DIR } from './journeyAnimation.ts';
import { journeyId, type JourneyPost } from './journey.ts';
import { getJourneyPost, journeyFilesDir, saveJourneyPost } from './journeyStore.ts';
import {
  COMPILATION_MAX_PARTS,
  COMPILATION_MIN_PARTS,
  compilationIdea,
  compilationParts,
  compilationProblems,
  compilationScript,
} from './journeyCompilation.ts';

/** Where a reel's doodle scenes are kept; a compilation draws its parts with them. */
export const journeyScenesFile = (id: string) => path.join(journeyFilesDir(id), JOURNEY_ANIMATION_DIR, 'scenes', ANIMATION_SCENES_FILE);

/** Why a reel cannot go into a compilation, its files included (empty when it can). */
export function compilationReadiness(post: JourneyPost): string[] {
  const problems = compilationProblems(post);
  if (problems.length) return problems;
  if (!fs.existsSync(journeyScenesFile(post.id))) problems.push('belum punya animasi doodle');
  const dir = journeyFilesDir(post.id);
  if (post.audio?.some((file) => !file || !fs.existsSync(path.join(dir, file)))) problems.push('file suaranya hilang');
  return problems;
}

/** The voice file name a reel's beat gets in the compilation's folder ("bagian-2-suara-3-….wav"). */
export const compilationVoiceFile = (part: number, file: string) => `bagian-${part + 1}-${path.basename(file)}`;

/**
 * Make a compilation of the reels `ids` (in that order) titled `title`: checks every reel, copies their voices and
 * saves the long post, which then only needs rendering. Throws with every reason when it cannot be made.
 */
export function createJourneyCompilation(ids: readonly string[], title: string, now = Date.now()): JourneyPost {
  const name = title.trim();
  if (!name) throw new Error('Isi judul kompilasi');
  const unique = [...new Set(ids)];
  if (unique.length < COMPILATION_MIN_PARTS || unique.length > COMPILATION_MAX_PARTS) {
    throw new Error(`Pilih ${COMPILATION_MIN_PARTS}–${COMPILATION_MAX_PARTS} reel (sekarang ${unique.length})`);
  }
  const sources = unique.map((id) => {
    const post = getJourneyPost(id);
    if (!post) throw new Error(`Reel ${id} tidak ditemukan`);
    return post;
  });
  const problems = sources.flatMap((post) => compilationReadiness(post).map((p) => `"${post.script?.title ?? post.id}": ${p}`));
  if (problems.length) throw new Error(`Reel belum bisa dikompilasi:\n- ${problems.join('\n- ')}`);

  const id = journeyId(`kompilasi ${name}`, now);
  const dir = journeyFilesDir(id);
  const audio = sources.flatMap((source, part) =>
    // every file is there: compilationReadiness checked it
    (source.audio ?? []).flatMap((file) => {
      if (!file) return [];
      const copy = compilationVoiceFile(part, file);
      fs.copyFileSync(path.join(journeyFilesDir(source.id), file), path.join(dir, copy));
      return [copy];
    }),
  );
  const time = new Date(now).toISOString();
  return saveJourneyPost({
    id,
    status: 'rendering',
    format: 'long',
    created: time,
    updated: time,
    idea: compilationIdea(name, sources),
    script: compilationScript(sources, name),
    compilation: compilationParts(sources),
    audio,
    audioSeconds: sources.flatMap((s) => (s.script?.beats ?? []).map((_, i) => s.audioSeconds?.[i] ?? null)),
    voiceModel: sources[0].voiceModel,
    log: [{ time, by: 'pemilik', message: `Kompilasi ${sources.length} reel dibuat (suara & animasi dari reel aslinya); merender` }],
  });
}
