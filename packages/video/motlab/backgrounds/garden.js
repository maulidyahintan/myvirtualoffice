// Garden on a sunny day: sky with clouds and sun, rolling green hills, a big tree left, flowers in the grass.
import { H, W, TAU, bush, clouds, finish, flowers, grass, ground, hill, sky, sun, tree, wave, rng, ellipse } from './lib.js';

export function sunnyMeadow(x, t, { sunAt = [1660, 180], treeAt = 270, seed = 1 } = {}) {
  sky(x, ['#79C2EC', '#BFE4F7', '#E6F6FC'], 0, 820);
  sun(x, sunAt[0], sunAt[1], 80);
  clouds(x, t, [{ x: 220, y: 170, s: 0.9 }, { x: 1000, y: 260, s: 0.6 }, { x: 1300, y: 140, s: 0.45 }]);
  hill(x, [690, 650, 700, 640, 690], 640, 800, ['#A9D892', '#8FC77A']);
  hill(x, [800, 760, 820, 780, 800], 760, 1080, ['#8DCB76', '#6FB25C']);
}

export const layers = [
  { moving: (x, t) => sunnyMeadow(x, t) },
  {
    moving(x, t) {
      ground(x, 900, { far: 'rgba(0,0,0,0)', near: 'rgba(40,80,30,0.18)' });
      tree(x, t, 270, 830, { scale: 1.25, seed: 7, sway: 5 });
      bush(x, t, 140, 860, 240);
      bush(x, t, 1820, 870, 260, { seed: 4 });
      grass(x, t, 840, { count: 340 });
      flowers(x, t, [520, 760, 1360, 1500, 1720].map((fx, i) => ({ x: fx, y: 920 + (i % 2) * 40, color: i % 2 ? '#F7A6C1' : '#FFD36E' })));
      finish(x, { lightX: 1660, lightY: 180, warm: '255,240,200', warmA: 0.18, vignette: 0.22 });
    },
  },
];
