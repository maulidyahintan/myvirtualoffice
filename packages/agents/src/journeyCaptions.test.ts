import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-captions-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({}));

const runAgent = vi.fn();
vi.mock('./run-agent.ts', () => ({ runAgent: (spec: unknown) => runAgent(spec) }));

const shared = await import('@kantor/shared');
const { acceptedCaptions, writeJourneyCaptions, JourneyCaptionsSchema } = await import('./journeyCaptions.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const script = {
  title: 'Saat lelah',
  shortTitle: 'Saat kamu lelah',
  caption: 'Untuk kamu yang lelah.',
  hashtags: ['renungan'],
  beats: [{ kind: 'hook', narration: 'Capek?', onScreen: 'Capek?' }],
  evidences: [{ text: 'Allah tidak membebani', source: 'QS. Al-Baqarah: 286' }],
  slides: [],
} as never;

const reel = {
  instagram: { caption: 'Hook IG', hashtags: ['a', 'b', 'c', 'd', 'e'] },
  tiktok: { caption: 'Cara tenang saat lelah?', hashtags: ['dakwahislam', 'lelah'] },
  youtube: { caption: 'Deskripsi', hashtags: ['tawakal'], title: 'Lelah? Ini kata Al-Quran' },
  facebook: { caption: 'Cerita FB', hashtags: ['doa'] },
};
const carousel = {
  instagram: { caption: '3 hal saat lelah, geser pelan-pelan', hashtags: ['lelah'] },
  facebook: { caption: 'Catatan renungan', hashtags: ['doa'] },
  tiktok: { caption: 'Geser sampai akhir', hashtags: ['lelah'], title: 'Cara tenang saat lelah' },
  threads: { caption: 'Pernah capek pura-pura kuat?', hashtags: ['renunganislam'] },
  youtube: { caption: 'Untuk kalian yang lelah', hashtags: ['tawakal'] },
};
const written = { keywords: { main: 'cara tenang saat lelah', related: ['capek hati'] }, reel, carousel };

describe('acceptedCaptions', () => {
  it('keeps every reel and carousel caption that fits its platform', () => {
    expect(acceptedCaptions(written, script)).toEqual({ reel, carousel, rejected: [] });
  });

  it('leaves out a caption over the limit, so that platform uses the shared caption', () => {
    const { carousel: kept, rejected } = acceptedCaptions({ reel, carousel: { ...carousel, threads: { caption: 'x'.repeat(600), hashtags: [] } } }, script);
    expect(kept.threads).toBeUndefined();
    expect(rejected[0]).toContain('Threads');
  });
});

describe('writeJourneyCaptions', () => {
  it("asks the caption specialist with the post's script and slides, and saves both kinds of captions", async () => {
    const post = shared.createJourneyIdeaPost({ theme: 'lelah', feeling: 'capek', angle: '', evidence: '' }, 'uji');
    shared.saveJourneyPost({ ...post, script });
    runAgent.mockResolvedValue(written);

    await writeJourneyCaptions(post.id);

    expect(runAgent.mock.calls[0][0]).toMatchObject({ peran: 'journey-caption', guide: 'journey' });
    expect(runAgent.mock.calls[0][0].prompt).toContain('QS. Al-Baqarah: 286');
    const saved = shared.getJourneyPost(post.id);
    expect(saved?.captions?.youtube?.title).toBe('Lelah? Ini kata Al-Quran');
    expect(saved?.carouselCaptions?.tiktok?.title).toBe('Cara tenang saat lelah');
    expect(saved?.log.at(-1)?.message).toContain('cara tenang saat lelah');
  });

  it('refuses a post without a script', async () => {
    await expect(writeJourneyCaptions('journey-none')).rejects.toThrow('belum ada');
  });

  it('asks for keywords, 4 reel and 5 carousel captions with the titles', () => {
    expect(JourneyCaptionsSchema.safeParse(written).success).toBe(true);
    expect(JourneyCaptionsSchema.safeParse({ ...written, carousel: { ...carousel, tiktok: { caption: 'x', hashtags: [] } } }).success).toBe(false);
    expect(JourneyCaptionsSchema.safeParse({ reel, carousel }).success).toBe(false);
  });
});
