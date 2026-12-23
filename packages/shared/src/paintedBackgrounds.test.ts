import { describe, expect, it } from 'vitest';
import {
  CLOSING_BACKGROUND,
  OPENING_BACKGROUND,
  PAINTED_BACKGROUNDS,
  backgroundsToPaint,
  isPaintedBackgroundsOn,
  paintedBackgroundKey,
  paintedBackgroundVideos,
  videoBackgrounds,
} from './paintedBackgrounds.ts';

const sources = {
  'lib.js': 'export const W = 1920;',
  'garden.js': "import { W } from './lib.js';\nexport function sunnyMeadow() {}",
  'bee-garden.js': "import { sky } from './lib.js';\nimport { sunnyMeadow } from './garden.js';",
  'kitchen.js': "import { W } from './lib.js';",
};

describe('paintedBackgroundKey', () => {
  it('changes when the background, a module it imports or the shared kit changes', () => {
    const key = paintedBackgroundKey('bee-garden', sources);
    expect(paintedBackgroundKey('bee-garden', { ...sources, 'garden.js': `${sources['garden.js']} // new` })).not.toBe(key);
    expect(paintedBackgroundKey('bee-garden', { ...sources, 'lib.js': 'export const W = 1080;' })).not.toBe(key);
  });

  it('stays the same when an unrelated background changes', () => {
    expect(paintedBackgroundKey('bee-garden', { ...sources, 'kitchen.js': '// other' })).toBe(paintedBackgroundKey('bee-garden', sources));
  });
});

describe('backgroundsToPaint', () => {
  const keys = { kitchen: 'k1', garden: 'g1', 'bedroom-storm': 's1' } as const;

  it('paints used backgrounds that are missing or painted from older code, once each', () => {
    expect(backgroundsToPaint(['kitchen', 'garden', 'kitchen'], { kitchen: { key: 'old', frames: 360 }, garden: { key: 'g1', frames: 360 } }, keys)).toEqual(['kitchen']);
  });

  it('never paints the storm backgrounds, whose lightning follows the story', () => {
    expect(PAINTED_BACKGROUNDS).not.toContain('bedroom-storm');
    expect(backgroundsToPaint(['bedroom-storm'], {}, keys)).toEqual([]);
  });
});

describe('paintedBackgroundVideos', () => {
  it('hands the video only clips painted from the current code', () => {
    const videos = paintedBackgroundVideos(['kitchen', 'garden', 'school'], { kitchen: { key: 'k1', frames: 360 }, garden: { key: 'stale', frames: 360 } }, { kitchen: 'k1', garden: 'g1', school: 's' });
    expect(videos).toEqual({ kitchen: { src: 'latar-motlab/kitchen.mp4', frames: 360 } });
  });
});

describe('isPaintedBackgroundsOn', () => {
  it('is on unless the owner turned it off', () => {
    expect(isPaintedBackgroundsOn({})).toBe(true);
    expect(isPaintedBackgroundsOn({ paintedBackgrounds: false })).toBe(false);
  });
});

describe('painting modules', () => {
  it('has a Motlab painting for every background that is painted', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const dir = path.join(import.meta.dirname, '..', '..', 'video', 'motlab', 'backgrounds');
    const missing = PAINTED_BACKGROUNDS.filter((id) => !fs.existsSync(path.join(dir, `${id}.js`)));
    expect(missing).toEqual([]);
  });
});

describe('videoBackgrounds', () => {
  it('paints the opening, closing and cover places along with the scenes, once each', () => {
    expect(videoBackgrounds(['kitchen', 'garden', 'kitchen'], 'yard', false)).toEqual([OPENING_BACKGROUND, CLOSING_BACKGROUND, 'yard', 'kitchen']);
  });

  it('paints only the opening and closing cards of a memorization video, whose verses have their own page', () => {
    expect(videoBackgrounds(['mosque'], undefined, true)).toEqual([OPENING_BACKGROUND, CLOSING_BACKGROUND]);
  });

  it('uses painted places for the opening and closing cards', () => {
    expect(PAINTED_BACKGROUNDS).toEqual(expect.arrayContaining([OPENING_BACKGROUND, CLOSING_BACKGROUND]));
  });
});
