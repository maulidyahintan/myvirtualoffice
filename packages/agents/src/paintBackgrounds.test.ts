import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-latar-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));
const sources = path.join(root, 'packages', 'video', 'motlab', 'backgrounds');
const clips = path.join(root, 'packages', 'video', 'public', 'latar-motlab');

const motlab = vi.fn();
vi.mock('./journeyAnimate.ts', () => ({ motlab }));
const { backgroundPage, preparePaintedBackgrounds } = await import('./paintBackgrounds.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

/** Motlab stand-in: "renders" the project into out/<id>.mp4, or fails for the ids in `failing`. */
function fakeMotlab(failing: string[] = []) {
  motlab.mockReset().mockImplementation(async ([, project]: string[]) => {
    const id = path.basename(project);
    if (failing.includes(id)) throw new Error(`FAILED: ${id} threw`);
    fs.mkdirSync(path.join(project, 'out'), { recursive: true });
    fs.writeFileSync(path.join(project, 'out', `${id}.mp4`), `clip of ${id}`);
    return '';
  });
}

beforeEach(() => {
  fs.rmSync(path.join(root, 'packages'), { recursive: true, force: true });
  fs.mkdirSync(sources, { recursive: true });
  for (const [file, code] of Object.entries({ 'lib.js': '// kit', 'kitchen.js': "import { W } from './lib.js';", 'garden.js': "import { W } from './lib.js';" })) fs.writeFileSync(path.join(sources, file), code);
  fakeMotlab();
});

describe('preparePaintedBackgrounds', () => {
  it('paints the used backgrounds once and hands the video their looping clips', async () => {
    const videos = await preparePaintedBackgrounds(['kitchen', 'kitchen', 'garden']);

    expect(motlab).toHaveBeenCalledTimes(2);
    expect(motlab.mock.calls[0][0]).toEqual(expect.arrayContaining(['render', '--scale', '2']));
    expect(videos).toEqual({ kitchen: { src: 'latar-motlab/kitchen.mp4', frames: 360 }, garden: { src: 'latar-motlab/garden.mp4', frames: 360 } });
    expect(fs.readFileSync(path.join(clips, 'kitchen.mp4'), 'utf8')).toBe('clip of kitchen');
  });

  it('reuses clips painted from the same code and paints again after the code changed', async () => {
    await preparePaintedBackgrounds(['kitchen']);
    motlab.mockClear();
    await preparePaintedBackgrounds(['kitchen']);
    expect(motlab).not.toHaveBeenCalled();

    fs.writeFileSync(path.join(sources, 'kitchen.js'), "import { W } from './lib.js'; // brighter");
    await preparePaintedBackgrounds(['kitchen']);
    expect(motlab).toHaveBeenCalledTimes(1);
  });

  it('keeps the drawn background when painting fails, and says so', async () => {
    fakeMotlab(['garden']);
    const lines: string[] = [];
    const videos = await preparePaintedBackgrounds(['garden', 'kitchen'], (line) => lines.push(line));

    expect(Object.keys(videos)).toEqual(['kitchen']);
    expect(lines.some((line) => line.includes('Latar garden gagal dilukis, memakai latar gambar biasa'))).toBe(true);
  });

  it('leaves backgrounds without a painting, and the storm ones, to the drawn version', async () => {
    expect(await preparePaintedBackgrounds(['school', 'bedroom-storm'])).toEqual({});
    expect(motlab).not.toHaveBeenCalled();
  });
});

describe('backgroundPage', () => {
  it('runs the background module on the shared kit', () => {
    expect(backgroundPage('kitchen')).toContain("import { layers } from './kitchen.js';");
    expect(backgroundPage('kitchen')).toContain('runBackground(layers);');
  });
});
