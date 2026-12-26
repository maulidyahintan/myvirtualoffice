// Store of tasnie.journey posts: one JSON file per post in data/journey and its files (voices, reel, slides)
// in data/journey/<id>/.
import fs from 'node:fs';
import path from 'node:path';
import { ASBAB_THEME } from './journeyAsbab.ts';
import { QURAN_SURAHS } from './quranSurahs.ts';
import { paths, writeJsonAtomic } from './store.ts';
import { journeyId, type JourneyIdea, type JourneyPost, type JourneyStatus } from './journey.ts';


const journeyDir = () => {
  const d = path.join(paths.data(), 'journey');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

/** Folder with a post's files (voices, reel, slides). */
export function journeyFilesDir(id: string): string {
  const d = path.join(journeyDir(), path.basename(id));
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function listJourneyPosts(): JourneyPost[] {
  return fs
    .readdirSync(journeyDir())
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(journeyDir(), f), 'utf8')) as JourneyPost)
    .sort((a, b) => b.created.localeCompare(a.created));
}

export function getJourneyPost(id: string): JourneyPost | undefined {
  const file = path.join(journeyDir(), `${path.basename(id)}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as JourneyPost) : undefined;
}

export function saveJourneyPost(post: JourneyPost): JourneyPost {
  writeJsonAtomic(path.join(journeyDir(), `${path.basename(post.id)}.json`), post);
  return post;
}

/** Change a post by a function on its latest saved state; throws when it no longer exists. */
export function updateJourneyPost(id: string, change: (post: JourneyPost) => void): JourneyPost {
  const current = getJourneyPost(id);
  if (!current) throw new Error(`Postingan journey ${id} tidak ditemukan`);
  change(current);
  current.updated = new Date().toISOString();
  return saveJourneyPost(current);
}

/** Set a post's status with a log line saying who did it and why. */
export function setJourneyStatus(id: string, status: JourneyStatus, by: string, message: string): JourneyPost {
  return updateJourneyPost(id, (post) => {
    post.status = status;
    post.note = message;
    post.log.push({ time: new Date().toISOString(), by, message });
  });
}

/** Delete a post and its files. */
export function deleteJourneyPost(id: string): void {
  fs.rmSync(path.join(journeyDir(), path.basename(id)), { recursive: true, force: true });
  fs.rmSync(path.join(journeyDir(), `${path.basename(id)}.json`), { force: true });
}

/** Save a new idea as a post waiting in the Ide column; `by` is who proposed it (research or the owner). */
export function createJourneyIdeaPost(idea: JourneyIdea, by: string, now = Date.now()): JourneyPost {
  const time = new Date(now).toISOString();
  return saveJourneyPost({ id: journeyId(idea.theme, now), status: 'idea', created: time, updated: time, idea, log: [{ time, by, message: `Ide: ${idea.feeling}` }] });
}

/** Save a new asbabun nuzul episode of a surah (its reel; the long video follows it), waiting to be researched. */
export function createAsbabPost(surahNumber: number, by: string, now = Date.now()): JourneyPost {
  const surah = QURAN_SURAHS[surahNumber - 1];
  if (!surah) throw new Error(`Nomor surat tidak valid: ${surahNumber}`);
  const idea = { theme: ASBAB_THEME, feeling: `Asbabun nuzul surat ${surah.name}`, angle: '', evidence: `QS. ${surah.name}` };
  return saveJourneyPost({ ...createJourneyIdeaPost(idea, by, now), asbab: { surah: surah.number } });
}

/** Save a long YouTube video post that tells a reel's theme in full, waiting to be written; `by` is who asked for it. */
export function createLongJourneyPost(source: JourneyPost, by: string, now = Date.now()): JourneyPost {
  const time = new Date(now).toISOString();
  return saveJourneyPost({
    id: journeyId(`panjang ${source.idea.theme}`, now),
    status: 'idea',
    format: 'long',
    sourceId: source.id,
    created: time,
    updated: time,
    idea: source.idea,
    ...(source.asbab ? { asbab: source.asbab } : {}),
    log: [{ time, by, message: `Video YouTube panjang dari reel "${source.script?.title ?? source.id}"` }],
  });
}
