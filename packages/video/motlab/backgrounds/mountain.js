// Mountains: two snowy peaks with shaded faces, mist, green foothills and a meadow.
import { H, W, TAU, clouds, finish, grass, hill, sky, tree, vgrad, ground } from './lib.js';

function peak(x, left, top, right, base, colors) {
  const cx = (left + right) / 2 + (top[0] - (left + right) / 2);
  x.fillStyle = vgrad(x, top[1], base, colors);
  x.beginPath();
  x.moveTo(left, base);
  x.lineTo(top[0], top[1]);
  x.lineTo(right, base);
  x.fill();
  // shaded right face
  x.fillStyle = 'rgba(40,60,90,0.22)';
  x.beginPath();
  x.moveTo(top[0], top[1]);
  x.lineTo(right, base);
  x.lineTo(top[0] + 40, base);
  x.fill();
  // snow cap
  x.fillStyle = '#FFFFFF';
  x.beginPath();
  x.moveTo(top[0], top[1]);
  x.lineTo(top[0] - 100, top[1] + 114);
  x.lineTo(top[0] - 50, top[1] + 100);
  x.lineTo(top[0], top[1] + 140);
  x.lineTo(top[0] + 50, top[1] + 98);
  x.lineTo(top[0] + 102, top[1] + 114);
  x.fill();
  x.fillStyle = 'rgba(180,200,225,0.5)';
  x.beginPath();
  x.moveTo(top[0], top[1]);
  x.lineTo(top[0] + 102, top[1] + 114);
  x.lineTo(top[0] + 50, top[1] + 98);
  x.lineTo(top[0], top[1] + 140);
  x.fill();
  void cx;
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#8CCDF0', '#C9E8F8', '#EEF8FD'], 0, 800);
      clouds(x, t, [{ x: 160, y: 150, s: 0.8 }, { x: 1300, y: 260, s: 0.55 }]);
      peak(x, -100, [420, 260], 940, 820, ['#8FA9C4', '#6E8AA8']);
      peak(x, 700, [1260, 200], 1820, 840, ['#7E9CBC', '#5E7E9E']);
      x.fillStyle = vgrad(x, 600, 780, ['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)']);
      x.fillRect(0, 600, W, 180);
      hill(x, [760, 700, 770, 720, 740], 690, 900, ['#9CD488', '#7EBE6A']);
      for (const [i, px] of [120, 260, 1500, 1680, 1820].entries()) tree(x, t, px, 790 + (i % 2) * 10, { scale: 0.45, seed: 40 + i, sway: 3, leaf: ['#3E7A44', '#4E8F50', '#5FA35A', '#6DB565'] });
      hill(x, [880, 820, 890, 860, 870], 820, H, ['#86C670', '#69AE57']);
      grass(x, t, 870, { count: 300 });
      finish(x, { lightX: 1500, lightY: 150, warm: '255,245,220', warmA: 0.12, vignette: 0.22 });
    },
  },
];
