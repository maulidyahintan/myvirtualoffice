// School yard: long classroom block with doors, a corridor, the flagpole with a waving flag, a tree, a bench.
import { H, W, TAU, clouds, finish, grass, ground, rr, shadow, sky, sun, tree, vgrad, wave } from './lib.js';
import { schoolBuilding } from './school-gate.js';

function flag(x, t, px, top) {
  shadow(x, px, 812, 50, 8, 0.4);
  rr(x, px - 4, top, 10, 820 - top, 4);
  x.fillStyle = '#C9CED6';
  x.fill();
  x.fillStyle = '#E8C35A';
  x.beginPath();
  x.arc(px + 1, top, 9, 0, TAU);
  x.fill();
  const cloth = (y0, color) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(px + 6, y0);
    for (let k = 0; k <= 10; k++) x.lineTo(px + 6 + k * 9, y0 + wave(t, 3, k * 0.6) * 5 * (k / 10));
    for (let k = 10; k >= 0; k--) x.lineTo(px + 6 + k * 9, y0 + 32 + wave(t, 3, k * 0.6) * 5 * (k / 10));
    x.fill();
  };
  cloth(top + 12, '#E03A3A');
  cloth(top + 44, '#FFFFFF');
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#7EC6EE', '#BFE4F7', '#E6F6FC'], 0, 720);
      sun(x, 1750, 130, 56);
      clouds(x, t, [{ x: 400, y: 110, s: 0.6 }, { x: 1200, y: 160, s: 0.45 }]);
    },
  },
  {
    still(x) {
      schoolBuilding(x, 80, 300, 1760, 420, true);
      x.fillStyle = vgrad(x, 690, 720, ['#D9B98A', '#C4A272']);
      x.fillRect(80, 690, 1760, 30);
      ground(x, 720, { far: '#93BD6A', near: '#AED688' });
      x.fillStyle = 'rgba(150,190,110,0.45)';
      x.beginPath();
      x.ellipse(960, 960, 700, 70, 0, 0, TAU);
      x.fill();
      shadow(x, 580, 800, 120, 10, 0.35);
      rr(x, 480, 740, 200, 16, 6);
      x.fillStyle = '#C98F5B';
      x.fill();
      x.fillStyle = '#8A5A3C';
      x.fillRect(495, 756, 12, 44);
      x.fillRect(653, 756, 12, 44);
    },
  },
  {
    moving(x, t) {
      flag(x, t, 1500, 380);
      tree(x, t, 260, 760, { scale: 0.85, seed: 17, sway: 3 });
      grass(x, t, 760, { count: 240 });
      finish(x, { lightX: 1750, lightY: 130, warm: '255,240,200', warmA: 0.14, vignette: 0.22 });
    },
  },
];
