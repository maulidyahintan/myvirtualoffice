// Bee garden: a big tree with a beehive on its branch, many flowers in the meadow (the bees fly in front).
import { H, W, TAU, bush, ellipse, finish, flowers, grass, rr, shade, tree, vgrad, wave } from './lib.js';
import { sunnyMeadow } from './garden.js';

function beehive(x, t, cx, top) {
  x.strokeStyle = '#6E4A2C';
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(cx, top - 30);
  x.lineTo(cx, top);
  x.stroke();
  for (let i = 0; i < 5; i++) {
    const w = 70 - Math.abs(i - 2) * 12;
    rr(x, cx - w, top + i * 26, w * 2, 30, 14);
    x.fillStyle = vgrad(x, top + i * 26, top + i * 26 + 30, ['#F2C04A', '#C98E22']);
    x.fill();
  }
  ellipse(x, cx, top + 100, 14, 10, '#4A2E12');
}

export const layers = [
  { moving: (x, t) => sunnyMeadow(x, t, { sunAt: [1680, 170] }) },
  {
    moving(x, t) {
      tree(x, t, 270, 830, { scale: 1.4, seed: 2, sway: 3 });
      x.strokeStyle = '#7A5634';
      x.lineWidth = 26;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(300, 470);
      x.quadraticCurveTo(420, 430, 520, 440);
      x.stroke();
      beehive(x, t, 490, 470);
      bush(x, t, 1820, 870, 260, { seed: 4 });
      grass(x, t, 840, { count: 320 });
      flowers(x, t, [640, 820, 1000, 1360, 1520, 1720, 1160].map((fx, i) => ({ x: fx, y: 900 + (i % 2) * 40, color: ['#F7A6C1', '#FFD36E', '#C9A6F7'][i % 3] })));
      finish(x, { lightX: 1680, lightY: 170, warm: '255,240,200', warmA: 0.18, vignette: 0.22 });
    },
  },
];
