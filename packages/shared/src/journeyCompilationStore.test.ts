import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-compilation-'));
process.env.KANTOR_ROOT = root;
const { compilationReadiness, createJourneyCompilation, journeyScenesFile } = await import('./journeyCompilationStore.ts');
const { getJourneyPost, journeyFilesDir, saveJourneyPost } = await import('./journeyStore.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

/** A finished reel saved with its voice files and, unless told otherwise, its doodle scenes. */
function savedReel(id: string, { scenes = true } = {}) {
  const beats = [
    { kind: 'hook' as const, narration: 'n', onScreen: 'o' },
    { kind: 'cta' as const, narration: 'n', onScreen: 'o' },
  ];
  const audio = ['suara-1.wav', 'suara-2.wav'];
  const dir = journeyFilesDir(id);
  for (const file of audio) fs.writeFileSync(path.join(dir, file), `voice of ${id}/${file}`);
  if (scenes) {
    fs.mkdirSync(path.dirname(journeyScenesFile(id)), { recursive: true });
    fs.writeFileSync(journeyScenesFile(id), 'export const SCENES = [];');
  }
  return saveJourneyPost({
    id,
    status: 'ready',
    created: '2026-12-20T01:00:00Z',
    updated: '2026-12-20T01:00:00Z',
    idea: { theme: 't', feeling: 'f', angle: '', evidence: '' },
    script: { title: id, shortTitle: `Judul ${id} #Shorts`, beats, evidences: [{ text: 'x', source: 'QS. Al-Asr: 1' }], slides: [], caption: '', hashtags: [] },
    audio,
    audioSeconds: [4, 5],
    voiceModel: 'gemini',
    log: [],
  });
}

describe('createJourneyCompilation', () => {
  it("saves a long post waiting to render, with every reel's voices copied in order", () => {
    savedReel('reel-a');
    savedReel('reel-b');

    const post = createJourneyCompilation(['reel-b', 'reel-a'], 'Kumpulan Al-Asr', Date.UTC(2026, 11, 22));

    expect(post).toMatchObject({ format: 'long', status: 'rendering', audioSeconds: [4, 5, 4, 5] });
    expect(post.compilation?.map((p) => [p.id, p.beatCount])).toEqual([
      ['reel-b', 2],
      ['reel-a', 2],
    ]);
    expect(post.audio).toEqual(['bagian-1-suara-1.wav', 'bagian-1-suara-2.wav', 'bagian-2-suara-1.wav', 'bagian-2-suara-2.wav']);
    expect(fs.readFileSync(path.join(journeyFilesDir(post.id), 'bagian-2-suara-2.wav'), 'utf8')).toBe('voice of reel-a/suara-2.wav');
    expect(getJourneyPost(post.id)?.script?.beats).toHaveLength(4);
  });

  it('refuses reels without doodle scenes or voice files, naming each', () => {
    savedReel('reel-c', { scenes: false });
    const missing = savedReel('reel-d');
    fs.rmSync(path.join(journeyFilesDir('reel-d'), 'suara-2.wav'));

    expect(compilationReadiness(missing)).toEqual(['file suaranya hilang']);
    expect(() => createJourneyCompilation(['reel-c', 'reel-d'], 'Judul')).toThrow('"reel-c": belum punya animasi doodle\n- "reel-d": file suaranya hilang');
  });

  it('needs a title and two to twelve different reels', () => {
    expect(() => createJourneyCompilation(['reel-a', 'reel-b'], '  ')).toThrow('Isi judul kompilasi');
    expect(() => createJourneyCompilation(['reel-a', 'reel-a'], 'Judul')).toThrow('Pilih 2–12 reel (sekarang 1)');
    expect(() => createJourneyCompilation(['reel-a', 'nope'], 'Judul')).toThrow('Reel nope tidak ditemukan');
  });
});
