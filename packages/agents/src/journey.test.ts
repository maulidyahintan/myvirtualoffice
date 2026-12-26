import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-agents-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ maxAutoRevisions: 2 }));

import type { JourneyPost } from '@kantor/shared';

const runAgent = vi.fn();
vi.mock('./run-agent.ts', () => ({ runAgent: (spec: unknown) => runAgent(spec) }));

const { createJourneyPost, LONG_VIDEO_REVIEW_NOTE, makeJourneyPosts, makeLongJourneyVideo, makeLongJourneyVideos, otherScriptsNote, OWNER_NOTES_GUIDE, writeJourney } = await import('./journey.ts');
const { getJourneyPost, listJourneyPosts, JOURNEY_THEMES } = await import('@kantor/shared');
const { JourneyLongScriptSchema, JourneyScriptSchema } = await import('./schemas.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const words = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`).join(' ');

/** A script that follows the format (about a minute of narration). */
const goodScript = () => ({
  title: 'Saat kamu lelah',
  beats: [
    { kind: 'hook', narration: 'Senyum di depan anak, nangis di kamar mandi? Maryam pernah begitu.', onScreen: 'Pura-pura kuat di depan anak?' },
    { kind: 'verse', narration: words(50), onScreen: 'Maryam pun pernah begitu', arabic: 'يَا لَيْتَنِي', translation: 'Aduhai, andai aku', source: 'QS. Maryam: 23' },
    { kind: 'step', narration: words(30), onScreen: 'Satu langkah kecil' },
    { kind: 'cta', narration: words(25), onScreen: 'Serahkan semuanya kepada Allah' },
  ],
  evidences: [{ text: 'Kisah Maryam', source: 'QS. Maryam: 23–26' }],
  slides: [
    { kind: 'cover', body: 'Kalau kamu lelah…' },
    { kind: 'body', body: 'Menangis bukan berarti lemah iman' },
    { kind: 'verse', body: 'Aduhai, andai aku', arabic: 'يَا لَيْتَنِي', source: 'QS. Maryam: 23' },
    { kind: 'cta', body: 'Mari bertawakal' },
  ],
  caption: 'Untuk kamu yang sedang lelah.',
  hashtags: ['renungan', 'pengingatdiri', 'kisahmaryam', 'ujianhidup', 'muslimah'],
  shortTitle: 'Saat kamu lelah pura-pura kuat',
  voice: 'female' as const,
});

const approved = { decision: 'approved', shariaScore: 9, shareScore: 8, notes: [] };
const revise = { decision: 'revise', shariaScore: 9, shareScore: 5, notes: ['Hook kurang menyentuh'] };

/** Answers each agent call by its role, in turn. */
function agentAnswers(byRole: Record<string, unknown[]>) {
  runAgent.mockImplementation(async (spec: { peran: string }) => {
    const next = byRole[spec.peran]?.shift();
    if (next === undefined) throw new Error(`no answer left for ${spec.peran}`);
    return next;
  });
}

const idea = { theme: JOURNEY_THEMES[0], feeling: 'capek pura-pura kuat', angle: 'Maryam', evidence: 'QS. Maryam: 23–26' };

beforeEach(() => {
  runAgent.mockReset();
  for (const post of listJourneyPosts()) fs.rmSync(path.join(root, 'data', 'journey', `${post.id}.json`));
});

describe('JourneyScriptSchema', () => {
  it('accepts a script in the expected shape', () => {
    expect(JourneyScriptSchema.safeParse(goodScript()).success).toBe(true);
  });

  it('rejects a script without evidence', () => {
    expect(JourneyScriptSchema.safeParse({ ...goodScript(), evidences: [] }).success).toBe(false);
  });
});

describe('writeJourney', () => {
  it('writes under the journey guidelines and waits for the owner once the reviewer approves', async () => {
    const post = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });

    const done = await writeJourney(post.id);

    expect(done.status).toBe('needs_script_approval');
    expect(done.script?.title).toBe('Saat kamu lelah');
    expect(runAgent.mock.calls.every(([spec]) => spec.guide === 'journey')).toBe(true);
  });

  it('sends doubted evidence back to the writer, and holds the script back when the doubt stays', async () => {
    const doubted = { ...approved, doubtfulEvidence: ['kisah ini tanpa sanad'] };
    const fixed = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript(), goodScript()], 'journey-reviewer': [doubted, approved] });
    expect((await writeJourney(fixed.id)).status).toBe('needs_script_approval');
    expect(runAgent.mock.calls.filter(([spec]) => spec.peran === 'journey-penulis')[1][0].prompt).toContain('kisah ini tanpa sanad');

    const stuck = createJourneyPost({ ...idea, feeling: 'masih ragu' });
    agentAnswers({ 'journey-penulis': Array(9).fill(goodScript()), 'journey-reviewer': Array(9).fill(doubted) });
    const held = await writeJourney(stuck.id);
    expect(held.status).toBe('failed');
    expect(held.note).toContain('belum pasti sahih');
  });

  it('gives the next script the other voice than the one before, whatever the writer filled in', async () => {
    const first = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });
    expect((await writeJourney(first.id)).script?.voice).toBe('female');

    const second = createJourneyPost({ ...idea, feeling: 'takut masa depan' });
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });
    const done = await writeJourney(second.id);

    expect(done.script?.voice).toBe('male');
    expect(runAgent.mock.calls.filter(([spec]) => spec.peran === 'journey-penulis').at(-1)?.[0].prompt).toContain('Laki-laki');
  });

  it('sends a script that breaks the format back to the writer before any review', async () => {
    const post = createJourneyPost(idea);
    const tooShort = { ...goodScript(), beats: goodScript().beats.map((b) => ({ ...b, narration: 'pendek' })) };
    agentAnswers({ 'journey-penulis': [tooShort, goodScript()], 'journey-reviewer': [approved] });

    await writeJourney(post.id);

    const roles = runAgent.mock.calls.map(([spec]) => spec.peran);
    expect(roles).toEqual(['journey-penulis', 'journey-penulis', 'journey-reviewer']);
    expect(runAgent.mock.calls[1][0].prompt).toContain('Naskah belum sesuai format');
  });

  it("passes the reviewer's notes to the next round", async () => {
    const post = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript(), goodScript()], 'journey-reviewer': [revise, approved] });

    await writeJourney(post.id);

    expect(runAgent.mock.calls[2][0].prompt).toContain('Hook kurang menyentuh');
  });

  it('hands over to the owner with the notes when revisions run out', async () => {
    const post = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript(), goodScript(), goodScript()], 'journey-reviewer': [revise, revise, revise] });

    const done = await writeJourney(post.id);

    expect(done.status).toBe('needs_script_approval');
    expect(done.note).toContain('Batas revisi otomatis');
  });

  it("follows the owner's feedback first and clears it afterwards", async () => {
    const post = createJourneyPost(idea);
    fs.writeFileSync(path.join(root, 'data', 'journey', `${post.id}.json`), JSON.stringify({ ...post, feedback: 'Pakai kisah Nabi Yunus' }));
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });

    await writeJourney(post.id);

    expect(runAgent.mock.calls[0][0].prompt).toContain('Pakai kisah Nabi Yunus');
    expect(getJourneyPost(post.id)?.feedback).toBeUndefined();
  });

  it("tells the writer to turn the owner's own words into the viewer's voice", async () => {
    const post = createJourneyPost({ ...idea, angle: '', ownerNotes: 'sering cemas soal rezeki, solusinya tawakal' });
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });

    await writeJourney(post.id);

    expect(runAgent.mock.calls[0][0].prompt).toContain(OWNER_NOTES_GUIDE);
    expect(runAgent.mock.calls[0][0].prompt).toContain('sering cemas soal rezeki');
  });

  it('leaves the owner-notes guide out of researched ideas', async () => {
    const post = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });

    await writeJourney(post.id);

    expect(runAgent.mock.calls[0][0].prompt).not.toContain(OWNER_NOTES_GUIDE);
  });

  it("shows the writer and the reviewer the other scripts' hooks so a new one opens differently", async () => {
    const first = createJourneyPost(idea);
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });
    await writeJourney(first.id);

    const second = createJourneyPost({ ...idea, feeling: 'gengsi minta maaf ke pasangan' });
    agentAnswers({ 'journey-penulis': [goodScript()], 'journey-reviewer': [approved] });
    await writeJourney(second.id);

    const [writer, reviewer] = runAgent.mock.calls.slice(-2).map(([spec]) => spec.prompt);
    for (const prompt of [writer, reviewer]) {
      expect(prompt).toContain('Naskah lain yang sudah ada');
      expect(prompt).toContain('Senyum di depan anak, nangis di kamar mandi?');
    }
  });

  it('sends back a stock phrase the latest script already used, but not a first use', async () => {
    const withPhrase = () => {
      const script = goodScript();
      script.beats = [...script.beats.slice(0, 2), { kind: 'feeling', narration: 'Itu manusiawi.', onScreen: 'Itu manusiawi' }, ...script.beats.slice(2)];
      return script;
    };
    const first = createJourneyPost({ ...idea, feeling: 'ragu menikah' });
    agentAnswers({ 'journey-penulis': [withPhrase()], 'journey-reviewer': [approved] });
    await writeJourney(first.id);
    expect(runAgent.mock.calls.map(([spec]) => spec.peran)).toEqual(['journey-penulis', 'journey-reviewer']);

    const second = createJourneyPost({ ...idea, feeling: 'iri pada teman' });
    agentAnswers({ 'journey-penulis': [withPhrase(), goodScript()], 'journey-reviewer': [approved] });
    await writeJourney(second.id);
    expect(runAgent.mock.calls[3][0].prompt).toContain('"itu manusiawi", yang sudah dipakai naskah terbaru');
  });

  it('refuses a post that does not exist', async () => {
    await expect(writeJourney('journey-none')).rejects.toThrow('tidak ditemukan');
  });
});

describe('otherScriptsNote', () => {
  const post = (id: string, created: string, hook?: string, extra: Partial<JourneyPost> = {}) =>
    ({
      id,
      created,
      idea: { ...idea, feeling: `masalah ${id}` },
      script: hook ? { ...goodScript(), beats: [{ kind: 'hook', narration: hook, onScreen: hook }] } : undefined,
      ...extra,
    }) as JourneyPost;

  it('lists the newest other scripts with their hook, problem and evidence, up to the limit', () => {
    const posts = [post('a', '2026-12-01', 'Hook lama'), post('b', '2026-12-03', 'Hook baru'), post('c', '2026-12-02', 'Hook tengah')];
    const note = otherScriptsNote(posts, { id: 'x' }, 2);
    expect(note.split('\n').slice(1)).toEqual([
      '- Hook: "Hook baru" | masalah: masalah b | dalil: QS. Maryam: 23–26',
      '- Hook: "Hook tengah" | masalah: masalah c | dalil: QS. Maryam: 23–26',
    ]);
  });

  it("leaves out the post itself, a long video's source reel and posts without a script", () => {
    const posts = [post('self', '2026-12-03', 'Sendiri'), post('reel', '2026-12-02', 'Sumber'), post('idea', '2026-12-01')];
    expect(otherScriptsNote(posts, { id: 'self', sourceId: 'reel' })).toBe('');
  });
});

describe('makeJourneyPosts', () => {
  it('researches the next theme and writes each idea', async () => {
    agentAnswers({
      'journey-riset': [{ ideas: [{ feeling: 'lelah', angle: 'Maryam', evidence: 'QS. Maryam: 23' }] }],
      'journey-penulis': [goodScript()],
      'journey-reviewer': [approved],
    });

    const posts = await makeJourneyPosts(1);

    expect(posts).toHaveLength(1);
    expect(posts[0].idea.theme).toBe(JOURNEY_THEMES[0]);
    expect(runAgent.mock.calls[0][0].prompt).toContain(`Tema: ${JOURNEY_THEMES[0]}`);
  });

  it('marks a post failed and keeps going when its writing fails', async () => {
    agentAnswers({
      'journey-riset': [{ ideas: [{ feeling: 'a', angle: 'b', evidence: 'c' }, { feeling: 'd', angle: 'e', evidence: 'f' }] }],
      'journey-penulis': [goodScript()],
      'journey-reviewer': [approved],
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const posts = await makeJourneyPosts(2);

    expect(posts).toHaveLength(1);
    expect(listJourneyPosts().map((p) => p.status).sort()).toEqual(['failed', 'needs_script_approval']);
  });
});

/** A long video's script: the hook kept short, the rest told in full (about four minutes), no carousel. */
const longScript = () => {
  const { slides: _slides, ...script } = goodScript();
  return {
    ...script,
    shortTitle: 'Saat kamu lelah: kisah Maryam dan pelajaran untuk kita',
    beats: [script.beats[0], ...Array.from({ length: 9 }, (_, i) => ({ kind: i % 3 === 0 ? 'story' : 'feeling', narration: words(50), onScreen: `Bagian ${i + 1}` })), script.beats[1], script.beats[3]],
  };
};

describe('makeLongJourneyVideo', () => {
  const approveReel = (theme: string = idea.theme) => {
    const reel = createJourneyPost({ ...idea, theme });
    fs.writeFileSync(path.join(root, 'data', 'journey', `${reel.id}.json`), JSON.stringify({ ...reel, status: 'ready', scheduledFor: '2026-12-22T05:00', script: goodScript() }));
    return reel;
  };

  it("writes a long video from an approved reel's theme with the long-video writer, and waits for the owner", async () => {
    const reel = approveReel();
    expect(JourneyLongScriptSchema.safeParse(longScript()).success).toBe(true);
    agentAnswers({ 'journey-penulis-panjang': [longScript()], 'journey-reviewer': [approved] });

    const long = await makeLongJourneyVideo();

    expect(long).toMatchObject({ format: 'long', sourceId: reel.id, status: 'needs_script_approval' });
    expect(long?.script?.slides).toEqual([]);
    expect(runAgent.mock.calls[0][0].prompt).toContain('Naskah Reel sumber');
    expect(runAgent.mock.calls[1][0].prompt).toContain(LONG_VIDEO_REVIEW_NOTE);
    expect(long?.review?.decision).toBe('approved');
  });

  it('starts two long videos, from the reels most viewed on YouTube, and none while two are in the making', async () => {
    const reels = [approveReel('lelah'), approveReel('cemas'), approveReel('marah')];
    const withViews = (id: string, count: number) => {
      const file = path.join(root, 'data', 'journey', `${id}.json`);
      fs.writeFileSync(file, JSON.stringify({ ...JSON.parse(fs.readFileSync(file, 'utf8')), youtubeViews: { count, at: 'x' } }));
    };
    withViews(reels[0].id, 10);
    withViews(reels[1].id, 500);
    withViews(reels[2].id, 90);
    agentAnswers({ 'journey-penulis-panjang': [longScript(), longScript()], 'journey-reviewer': [approved, approved] });

    const longs = await makeLongJourneyVideos();

    expect(longs.map((p) => p.sourceId)).toEqual([reels[1].id, reels[2].id]);
    expect(await makeLongJourneyVideos()).toEqual([]);
  });

  it('makes nothing when every approved reel already has its long video', async () => {
    approveReel();
    agentAnswers({ 'journey-penulis-panjang': [longScript()], 'journey-reviewer': [approved] });
    await makeLongJourneyVideo();
    expect(await makeLongJourneyVideo()).toBeUndefined();
  });
});
