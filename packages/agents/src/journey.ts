// tasnie.journey: research and writing of reflections for adults. Each post is researched from a rotating theme,
// written by the journey writer, checked against the format and reviewed (sharia + share potential) with automatic
// revisions, then waits for the owner to check its sources before it is voiced and rendered.
import {
  asbabScriptProblems,
  createJourneyIdeaPost,
  createLongJourneyPost,
  JOURNEY_VOICE_LABEL,
  getJourneyPost,
  isLongJourney,
  longVideoSources,
  longVideosToStart,
  nextLongVideoSource,
  stockPhraseProblems,
  journeyScriptProblems,
  evidenceBlockers,
  evidenceHeldNote,
  removeDoubtful,
  scriptSources,
  listJourneyPosts,
  loadConfig,
  nextJourneyTheme,
  nextJourneyVoice,
  setJourneyStatus,
  updateJourneyPost,
  type JourneyIdea,
  type JourneyPost,
  type JourneyScript,
  type JourneyVoiceGender,
} from '@kantor/shared';
import { asbabGuide } from './asbabGuide.ts';
import { completeJourneyQuotes } from './journeyQuotes.ts';
import { runAgent } from './run-agent.ts';
import { JourneyLongScriptSchema, JourneyResearchSchema, JourneyReviewSchema, JourneyScriptSchema } from './schemas.ts';

const RESEARCH_MAX_TURNS = 20;
const WRITE_MAX_TURNS = 4;
/** Recent posts shown to the research so it doesn't repeat an angle or evidence. */
const RECENT_POSTS_FOR_RESEARCH = 20;
/** Other scripts shown to the writer and reviewer so a new one doesn't open or argue like them. */
const OTHER_SCRIPTS_FOR_WRITER = 15;

const progress = (id: string | undefined, role: string) => (message: string) => console.log(`[${role}${id ? ` ${id}` : ''}] ${message}`);

/** A new post waiting to be written. */
export function createJourneyPost(idea: JourneyIdea, now = Date.now()): JourneyPost {
  return createJourneyIdeaPost(idea, 'riset', now);
}

/** Research `count` ideas for the next theme in the rotation and save them as posts. */
export async function researchJourney(count: number): Promise<JourneyPost[]> {
  const posts = listJourneyPosts();
  const theme = nextJourneyTheme(posts.map((p) => p.idea.theme));
  const recent = posts
    .slice(0, RECENT_POSTS_FOR_RESEARCH)
    .map((p) => `- [${p.idea.theme}] ${p.idea.feeling} — ${p.idea.evidence}`)
    .join('\n');
  const result = await runAgent({
    peran: 'journey-riset',
    guide: 'journey',
    schema: JourneyResearchSchema,
    tools: ['WebSearch', 'WebFetch'],
    maxTurns: RESEARCH_MAX_TURNS,
    onProgress: progress(undefined, 'journey-riset'),
    prompt: [
      `Tanggal hari ini: ${new Date().toISOString().slice(0, 10)}.`,
      `Tema: ${theme}`,
      recent ? `Postingan yang sudah pernah dibuat (jangan diulang):\n${recent}` : '',
      `Usulkan ${count} ide renungan untuk tema ini, masing-masing dengan dalil yang berbeda.`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  });
  return result.ideas.slice(0, count).map((idea, i) => createJourneyPost({ theme, ...idea }, Date.now() + i));
}

/** How the writer reads an idea the owner wrote in their own words. */
export const OWNER_NOTES_GUIDE =
  'Ide ini ditulis pemilik dengan kata-katanya sendiri di "ownerNotes" (masalah atau garis besar). Pakai isinya sebagai bahan utama, tapi tentukan sendiri perasaan penonton dan sudut pandangnya, lalu tulis dari sudut pandang penonton. Kalau dalilnya kosong, pilih dalil yang sahih dengan sumber yang jelas.';

/** What the reviewer is told about a long video, whose rules differ from a reel's. */
export const LONG_VIDEO_REVIEW_NOTE =
  'Ini naskah VIDEO YOUTUBE PANJANG 16:9 (3–5 menit, 12–24 beat, 360–600 kata), bukan Reel. Abaikan aturan panjang Reel dan carousel (video ini tidak punya carousel). Nilai juga apakah kisah dan dalilnya dijelaskan lengkap, alurnya mengalir dari beat ke beat, dan 30 detik pertamanya membuat orang bertahan.';

/** The other posts that have a script, newest first (a long video's own source reel is meant to match it: left out). */
function otherScriptedPosts(posts: readonly JourneyPost[], post: Pick<JourneyPost, 'id' | 'sourceId'>): (JourneyPost & { script: JourneyScript })[] {
  return posts
    .filter((p): p is JourneyPost & { script: JourneyScript } => p.id !== post.id && p.id !== post.sourceId && Boolean(p.script?.beats.length))
    .sort((a, b) => b.created.localeCompare(a.created));
}

/**
 * The hooks, problems and surahs of the latest other scripts, newest first, so the writer and reviewer can keep a
 * new script from sounding like them (a long video's own source reel is left out: it is meant to match it).
 */
export function otherScriptsNote(posts: readonly JourneyPost[], post: Pick<JourneyPost, 'id' | 'sourceId'>, limit = OTHER_SCRIPTS_FOR_WRITER): string {
  const lines = otherScriptedPosts(posts, post)
    .slice(0, limit)
    .map(({ idea, script }) => `- Hook: "${script.beats[0].narration}" | masalah: ${idea.feeling} | dalil: ${script.evidences.map((e) => e.source).join('; ')}`);
  if (!lines.length) return '';
  return `Naskah lain yang sudah ada (masalah, hook, dan kalimatnya JANGAN mirip; buka dengan bentuk yang berbeda):\n${lines.join('\n')}`;
}

/** The beats of the latest other scripts, newest first, to keep a new one from leaning on the same phrases. */
export function otherScriptBeats(posts: readonly JourneyPost[], post: Pick<JourneyPost, 'id' | 'sourceId'>): JourneyScript['beats'][] {
  return otherScriptedPosts(posts, post).map((p) => p.script.beats);
}

/** The reel a long video tells in full, for the writer. */
function sourceReel(post: JourneyPost): string {
  const source = post.sourceId ? getJourneyPost(post.sourceId) : undefined;
  if (!source?.script) return '';
  const { title, beats, evidences, caption } = source.script;
  const about = post.asbab ? 'versi singkat dari video ini; ceritakan kisah yang sama lebih lengkap' : 'sudah disetujui pemilik; ceritakan temanya lebih lengkap';
  return `Naskah Reel sumber (${about}):\n${JSON.stringify({ title, beats, evidences, caption }, null, 2)}`;
}

/** The writer's prompt for one round: the idea, the last script and the notes to follow. */
function writerPrompt(post: JourneyPost, feedback: string, voice: JourneyVoiceGender, others: string): string {
  return [
    `Ide renungan:\n${JSON.stringify(post.idea, null, 2)}`,
    asbabGuide(post),
    isLongJourney(post) ? sourceReel(post) : '',
    others,
    `Suara pembaca naskah ini: ${JOURNEY_VOICE_LABEL[voice]} (isi "voice": "${voice}"). Tulis narasi yang wajar diucapkan suara ini.`,
    post.idea.ownerNotes ? OWNER_NOTES_GUIDE : '',
    post.script ? `Naskah sebelumnya:\n${JSON.stringify(post.script, null, 2)}` : '',
    feedback,
    'Tulis naskah lengkapnya.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** One round of the writer: the reel writer, or the long-video writer (whose script has no carousel). */
async function writeScriptRound(post: JourneyPost, feedback: string, voice: JourneyVoiceGender, others: string): Promise<JourneyScript> {
  const prompt = writerPrompt(post, feedback, voice, others);
  if (!isLongJourney(post)) {
    return runAgent({ peran: 'journey-penulis', guide: 'journey', schema: JourneyScriptSchema, maxTurns: WRITE_MAX_TURNS, onProgress: progress(post.id, 'journey-penulis'), prompt });
  }
  const script = await runAgent({
    peran: 'journey-penulis-panjang',
    guide: 'journey',
    schema: JourneyLongScriptSchema,
    maxTurns: WRITE_MAX_TURNS,
    onProgress: progress(post.id, 'journey-penulis-panjang'),
    prompt,
  });
  return { ...script, slides: [] };
}

/**
 * Write a post: writer → format check → reviewer, revised automatically up to the configured number of rounds.
 * The owner's feedback, when given, comes first. Ends waiting for the owner's check of the script.
 */
export async function writeJourney(id: string): Promise<JourneyPost> {
  const maxRounds = loadConfig().maxAutoRevisions;
  let post = getJourneyPost(id);
  if (!post) throw new Error(`Postingan journey ${id} tidak ditemukan`);
  let feedback = post.feedback ? `Catatan dari pemilik (WAJIB diikuti):\n${post.feedback}` : '';
  // a rewrite keeps its narrator; a new script takes turns with the one before (women and men alike)
  const voice = post.script?.voice ?? nextJourneyVoice(listJourneyPosts(), id);

  const format = post.format ?? 'reel';
  const others = otherScriptsNote(listJourneyPosts(), post);
  const otherBeats = otherScriptBeats(listJourneyPosts(), post);
  for (let round = 0; round <= maxRounds; round++) {
    setJourneyStatus(id, 'writing', 'penulis', round === 0 ? 'Mulai menulis naskah' : `Revisi otomatis ke-${round}`);
    const script = await writeScriptRound(post, feedback, voice, others);
    post = updateJourneyPost(id, (p) => {
      p.script = { ...script, voice };
    });

    // a script that breaks the format goes back to the writer before spending a review on it
    const problems = [...journeyScriptProblems(script, format), ...stockPhraseProblems(script.beats, otherBeats), ...asbabScriptProblems(post.asbab, script)];
    if (problems.length && round < maxRounds) {
      feedback = `Naskah belum sesuai format (perbaiki semua):\n- ${problems.join('\n- ')}`;
      continue;
    }

    const review = await runAgent({
      peran: 'journey-reviewer',
      guide: 'journey',
      schema: JourneyReviewSchema,
      maxTurns: WRITE_MAX_TURNS,
      onProgress: progress(id, 'journey-reviewer'),
      prompt: [format === 'long' ? LONG_VIDEO_REVIEW_NOTE : '', asbabGuide(post), `Ide:\n${JSON.stringify(post.idea, null, 2)}`, `Naskah:\n${JSON.stringify(script, null, 2)}`, others, problems.length ? `Masalah format yang masih ada:\n- ${problems.join('\n- ')}` : '', 'Periksa naskah ini.']
        .filter(Boolean)
        .join('\n\n'),
    });
    post = updateJourneyPost(id, (p) => {
      p.review = review;
    });
    const blockers = evidenceBlockers(scriptSources(script), review);
    if (review.decision === 'approved' && !blockers.length) break;
    feedback = `Catatan reviewer (perbaiki semua):\n- ${[...review.notes, ...blockers.map(removeDoubtful)].join('\n- ')}`;
  }

  updateJourneyPost(id, (p) => {
    p.feedback = undefined;
  });
  // the texts come from the sources; without them (offline) the script page still tells the owner what is missing
  await completeJourneyQuotes(id).catch((error: unknown) => console.warn(`Kutipan dalil ${id} belum lengkap:`, error instanceof Error ? error.message : error));
  // nothing doubtful reaches the owner as a script to approve: it is held back until rewritten with sound evidence
  const held = post.script ? evidenceBlockers(scriptSources(post.script), post.review) : [];
  if (held.length) return setJourneyStatus(id, 'failed', 'reviewer', evidenceHeldNote(held));
  const approved = post.review?.decision === 'approved';
  return setJourneyStatus(id, 'needs_script_approval', 'orchestrator', approved ? 'Naskah siap diperiksa' : 'Batas revisi otomatis tercapai — periksa catatan reviewer');
}

/** Research and write `count` posts now (the daily job and the dashboard's "make now" button). */
export async function makeJourneyPosts(count: number): Promise<JourneyPost[]> {
  const posts = await researchJourney(count);
  const written: JourneyPost[] = [];
  for (const post of posts) {
    try {
      written.push(await writeJourney(post.id));
    } catch (error) {
      // one failed post must not stop the others; the reason stays on the post for the owner
      const message = error instanceof Error ? error.message : String(error);
      setJourneyStatus(post.id, 'failed', 'penulis', `Gagal menulis: ${message.slice(0, 300)}`);
      console.error(`Journey ${post.id} gagal ditulis: ${message}`);
    }
  }
  return written;
}

/** Write a long video from `source`'s theme; a failure marks it failed (it keeps its place in the queue) and is thrown. */
export async function writeLongVideo(source: JourneyPost, now: number): Promise<JourneyPost> {
  const post = createLongJourneyPost(source, 'orchestrator', now);
  try {
    return await writeJourney(post.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setJourneyStatus(post.id, 'failed', 'penulis', `Gagal menulis: ${message.slice(0, 300)}`);
    throw error;
  }
}

/**
 * One long YouTube video now, from the most viewed approved reel without one, written by the long-video writer and
 * reviewed, waiting for the owner's check like a reel. Undefined when no approved reel is left to tell in full.
 */
export async function makeLongJourneyVideo(now = Date.now()): Promise<JourneyPost | undefined> {
  const source = nextLongVideoSource(listJourneyPosts());
  return source ? writeLongVideo(source, now) : undefined;
}

/**
 * Start the long videos missing from the queue (LONG_VIDEO_QUEUE_SIZE in the making), from the most viewed reels.
 * One that fails to be written does not stop the next.
 */
export async function makeLongJourneyVideos(now = Date.now()): Promise<JourneyPost[]> {
  const posts = listJourneyPosts();
  const sources = longVideoSources(posts, longVideosToStart(posts));
  const written: JourneyPost[] = [];
  for (const [i, source] of sources.entries()) {
    try {
      // a different moment for each, so two reels of the same theme get different ids
      written.push(await writeLongVideo(source, now + i));
    } catch (error) {
      console.error(`Video panjang dari ${source.id} gagal ditulis: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return written;
}
