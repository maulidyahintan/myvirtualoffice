import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const repo = path.resolve(import.meta.dirname, '..', '..', '..');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-animate-'));
process.env.KANTOR_ROOT = root;
// the project reads the doodle library and fonts from the repo
fs.cpSync(path.join(repo, 'packages', 'agents', 'motlab'), path.join(root, 'packages', 'agents', 'motlab'), { recursive: true });
fs.cpSync(path.join(repo, 'packages', 'video', 'public', 'fonts'), path.join(root, 'packages', 'video', 'public', 'fonts'), { recursive: true });

const runAgent = vi.fn();
vi.mock('./run-agent.ts', () => ({ runAgent: (...args: unknown[]) => runAgent(...args) }));

const { SceneError, animatedBeats, compilationScenesFile, hasScenes, prepareProject, retryBrowserStall, scenePage, slidePage, writeCompilationScenes, writeScenes, MAX_ANIMATION_ATTEMPTS, SLIDE_OUTPUT, WIDE_LAYOUT_GUIDE } = await import('./journeyAnimate.ts');
const { animationCodeProblems, FPS, JOURNEY_BREATH_SECONDS, journeyScenesFile } = await import('@kantor/shared');
type JourneyPost = import('@kantor/shared').JourneyPost;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
beforeEach(() => runAgent.mockReset());

const post: JourneyPost = {
  id: 'journey-a1',
  status: 'rendering',
  created: '',
  updated: '',
  idea: { theme: 'lelah', feeling: 'capek', angle: 'Maryam', evidence: 'QS. Maryam: 23' },
  script: {
    title: 'Lelah',
    beats: [
      { kind: 'hook', narration: 'Kalau kamu capek, dengar ini.', onScreen: 'Capek banget?' },
      { kind: 'verse', narration: 'Ia berkata, andai aku mati.', onScreen: '', arabic: 'يَا لَيْتَنِي', translation: 'Aduhai, andai aku', source: 'QS. Maryam: 23' },
    ],
    evidences: [],
    slides: [],
    caption: '',
    hashtags: [],
    shortTitle: '',
  },
  audio: ['a.wav', 'b.wav'],
  audioSeconds: [2, 3],
  log: [],
};
const phrases = [[{ text: 'Kalau kamu capek, dengar ini.', start: 0, end: 2 }], [{ text: 'Ia berkata, andai aku mati.', start: 0, end: 3 }]];
const good = "import { line } from './lib.js';\nconst a = (g, t) => line(g, [[0, 0], [t, t]]);\nexport const SCENES = [a, a];";

describe('animatedBeats', () => {
  it('gives each scene its words, verse, voice, length and subtitle lines', () => {
    const [hook, verse] = animatedBeats(post, phrases);
    expect(hook).toMatchObject({ kind: 'hook', onScreen: 'Capek banget?', arabic: null, translation: null, voice: 2, phrases: phrases[0] });
    expect(hook.total).toBeCloseTo(2 + JOURNEY_BREATH_SECONDS);
    expect(verse).toMatchObject({ kind: 'verse', arabic: 'يَا لَيْتَنِي', translation: 'Aduhai, andai aku', source: 'QS. Maryam: 23' });
    expect(hook.part).toBeNull();
  });

  it('tells each beat of a compilation which reel it comes from', () => {
    const compilation = { ...post, compilation: [{ id: 'r1', title: 'Satu', beatCount: 1 }, { id: 'r2', title: 'Dua', beatCount: 1 }] };
    expect(animatedBeats(compilation, phrases).map((b) => b.part)).toEqual([
      { index: 0, total: 2, title: 'Satu' },
      { index: 1, total: 2, title: 'Dua' },
    ]);
  });
});

describe('writeCompilationScenes', () => {
  it("copies every reel's scenes beside the library and plays them one after another", () => {
    for (const id of ['r1', 'r2']) {
      fs.mkdirSync(path.dirname(journeyScenesFile(id)), { recursive: true });
      fs.writeFileSync(journeyScenesFile(id), `export const SCENES = ['${id}'];`);
    }
    const projectDir = path.join(root, 'kompilasi');
    fs.mkdirSync(path.join(projectDir, 'scenes'), { recursive: true });

    writeCompilationScenes({ ...post, compilation: [{ id: 'r1', title: 'Satu', beatCount: 1 }, { id: 'r2', title: 'Dua', beatCount: 1 }] }, projectDir);

    expect(fs.readFileSync(path.join(projectDir, 'scenes', compilationScenesFile(1)), 'utf8')).toBe("export const SCENES = ['r2'];");
    expect(fs.readFileSync(path.join(projectDir, 'scenes', 'scenes.js'), 'utf8')).toBe(
      "import { SCENES as PART_1 } from './bagian-1.js';\nimport { SCENES as PART_2 } from './bagian-2.js';\n\nexport const SCENES = [...PART_1, ...PART_2];\n",
    );
  });
});

describe('scenePage', () => {
  it('wires one scene of scenes.js to the library', () => {
    const page = scenePage(2);
    expect(page).toContain("import { SCENES } from './scenes.js';");
    expect(page).toContain('run(2, SCENES[2]);');
    expect(page).toContain('aspect-ratio: 9 / 16');
  });

  it('shows a long video scene 16:9', () => {
    expect(scenePage(0, 'long')).toContain('aspect-ratio: 16 / 9');
  });
});

describe('slidePage', () => {
  it('draws one carousel slide with the scene of its beat', () => {
    const page = slidePage(1);
    expect(page).toContain("import { SLIDES } from '../slides.js';");
    expect(page).toContain('runSlide(SLIDES[1], SCENES[SLIDES[1].beat]);');
  });
});

describe('prepareProject', () => {
  it('writes the library, fonts, beats, one page per beat and a silent project file', () => {
    const dir = path.join(root, 'proyek');
    prepareProject(animatedBeats(post, phrases), dir);
    expect(fs.existsSync(path.join(dir, 'scenes', 'lib.js'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'fonts', 'lora-latin-500-normal.woff2'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'fonts', 'cormorant-garamond-latin-600-normal.woff2'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'beats.js'), 'utf8')).toMatch(/^export const BEATS = /);
    expect(fs.existsSync(path.join(dir, 'scenes', '02.html'))).toBe(true);
    expect(JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8'))).toEqual({ fps: FPS, scenes: ['scenes/01.html', 'scenes/02.html'], audio: [] });
    expect(fs.readFileSync(path.join(dir, 'beats.js'), 'utf8')).toContain('export const FORMAT = "reel";');
  });

  it('tells the library a long video is drawn wide', () => {
    const dir = path.join(root, 'proyek-panjang');
    prepareProject(animatedBeats(post, phrases), dir, 'long');
    expect(fs.readFileSync(path.join(dir, 'beats.js'), 'utf8')).toContain('export const FORMAT = "long";');
  });
});

describe('writeScenes', () => {
  const dir = path.join(root, 'tulis');
  const beats = animatedBeats(post, phrases);
  prepareProject(beats, dir);
  const scenes = path.join(dir, 'scenes', 'scenes.js');

  it('keeps the first scenes that draw without errors', async () => {
    runAgent.mockResolvedValue({ code: good });
    const check = vi.fn().mockResolvedValue(undefined);
    await writeScenes(post, beats, dir, check);
    expect(fs.readFileSync(scenes, 'utf8')).toBe(good);
    expect(hasScenes(dir)).toBe(true);
    expect(runAgent.mock.calls[0][0]).toMatchObject({ peran: 'journey-animator', guide: 'journey' });
    expect(runAgent.mock.calls[0][0].prompt).not.toContain(WIDE_LAYOUT_GUIDE);
  });

  it('gives the animator the 16:9 layout for a long video', async () => {
    runAgent.mockResolvedValue({ code: good });
    await writeScenes({ ...post, format: 'long' }, beats, dir, vi.fn().mockResolvedValue(undefined));
    expect(runAgent.mock.calls.at(-1)?.[0].prompt).toContain(WIDE_LAYOUT_GUIDE);
  });

  it('sends Motlab’s error and the code back to the animator to fix', async () => {
    runAgent.mockResolvedValueOnce({ code: `${good}\n// salah` }).mockResolvedValueOnce({ code: good });
    const check = vi.fn().mockRejectedValueOnce(new SceneError('FAILED: ReferenceError: x is not defined')).mockResolvedValue(undefined);
    expect(await writeScenes(post, beats, dir, check)).toBe(2);
    const retry = runAgent.mock.calls[1][0].prompt as string;
    expect(retry).toContain('FAILED: ReferenceError: x is not defined');
    expect(retry).toContain('// salah');
    expect(fs.readFileSync(scenes, 'utf8')).toBe(good);
  });

  it('never draws code that fails the checks', async () => {
    runAgent.mockResolvedValueOnce({ code: "fetch('/x');" }).mockResolvedValue({ code: good });
    const check = vi.fn().mockResolvedValue(undefined);
    await writeScenes(post, beats, dir, check);
    expect(check).toHaveBeenCalledTimes(1);
    expect(runAgent.mock.calls[1][0].prompt).toContain('Tidak boleh memakai akses jaringan');
  });

  it('gives up after the last try and leaves no broken scenes behind', async () => {
    runAgent.mockResolvedValue({ code: good });
    const check = vi.fn().mockRejectedValue(new SceneError('FAILED: boom'));
    await expect(writeScenes(post, beats, dir, check)).rejects.toThrow(`Animasi gagal setelah ${MAX_ANIMATION_ATTEMPTS} percobaan`);
    expect(fs.existsSync(scenes)).toBe(false);
  });

  it('does not retry on errors that are not about the scenes', async () => {
    runAgent.mockResolvedValue({ code: good });
    const check = vi.fn().mockRejectedValue(new Error('Chrome tidak ada'));
    await expect(writeScenes(post, beats, dir, check)).rejects.toThrow('Chrome tidak ada');
    expect(runAgent).toHaveBeenCalledTimes(1);
  });
});

describe('the example scenes the animator learns from', () => {
  it('pass the same checks as the animator’s own code', () => {
    expect(animationCodeProblems(fs.readFileSync(path.join(repo, 'packages', 'agents', 'motlab', 'doodle', 'example-scenes.js'), 'utf8'))).toEqual([]);
  });
});

describe('retryBrowserStall', () => {
  const stall = () => new SceneError('FAILED: Chrome DevTools WebSocket did not open within 15 s');

  it('draws again when the browser stalled', async () => {
    const draw = vi.fn().mockRejectedValueOnce(stall()).mockResolvedValue('drawn');
    await expect(retryBrowserStall(draw, [0])).resolves.toBe('drawn');
  });

  it('reports a stall that lasts, and a broken scene at once', async () => {
    const stalled = vi.fn().mockRejectedValue(stall());
    await expect(retryBrowserStall(stalled, [0, 0])).rejects.toThrow('WebSocket');
    expect(stalled).toHaveBeenCalledTimes(3);
    const broken = vi.fn().mockRejectedValue(new SceneError('FAILED: x is not defined'));
    await expect(retryBrowserStall(broken, [0, 0])).rejects.toThrow('not defined');
    expect(broken).toHaveBeenCalledTimes(1);
  });
});

describe('SLIDE_OUTPUT', () => {
  it('saves slides in 4:5 at the largest width Instagram keeps', () => {
    expect(SLIDE_OUTPUT.width / SLIDE_OUTPUT.height).toBe(4 / 5);
    expect(SLIDE_OUTPUT.width).toBe(1440);
  });
});
