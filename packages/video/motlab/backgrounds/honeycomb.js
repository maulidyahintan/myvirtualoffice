// Close-up of a honeycomb: glossy wax cells, honey dripping slowly, warm light.
import { H, W, TAU, cycle, ellipse, finish, glow, radial, vgrad } from './lib.js';

const R = 72;

function cell(x, cx, cy, full) {
  x.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + Math.PI / 6;
    x.lineTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4));
  }
  x.closePath();
  x.fillStyle = full ? radial(x, cx - 20, cy - 24, 4, R, '#FFD66B', '#D38A12') : radial(x, cx, cy, 4, R, '#6E3E0A', '#B9771C');
  x.fill();
  x.strokeStyle = '#E8B04A';
  x.lineWidth = 8;
  x.stroke();
  x.strokeStyle = 'rgba(120,60,0,0.5)';
  x.lineWidth = 2;
  x.stroke();
  if (full) ellipse(x, cx - 18, cy - 22, 16, 9, 'rgba(255,250,220,0.6)');
}

export const layers = [
  {
    still(x) {
      x.fillStyle = '#7A4A10';
      x.fillRect(0, 0, W, H);
      const sx = R * Math.sqrt(3), sy = R * 1.5;
      for (let row = -1; row < H / sy + 1; row++)
        for (let col = -1; col < W / sx + 1; col++) cell(x, col * sx + (row % 2 ? sx / 2 : 0), row * sy, (row * 7 + col * 3) % 5 !== 0);
    },
  },
  {
    moving(x, t) {
      for (const [i, dx] of [380, 960, 1500].entries()) {
        const k = cycle(t, 1, i / 3);
        x.fillStyle = vgrad(x, 0, 300, ['#E0A020', '#F7C548']);
        x.beginPath();
        x.moveTo(dx - 16, 0);
        x.lineTo(dx + 16, 0);
        x.lineTo(dx + 6, 120 + k * 160);
        x.quadraticCurveTo(dx, 140 + k * 170, dx - 6, 120 + k * 160);
        x.fill();
        ellipse(x, dx, 150 + k * 180, 12, 16, `rgba(240,180,40,${1 - k * 0.6})`);
        ellipse(x, dx - 4, 144 + k * 180, 4, 5, 'rgba(255,250,220,0.7)');
      }
      glow(x, 1300, 200, 900, '255,220,140', 0.22);
      finish(x, { lightX: 1300, lightY: 200, warm: '255,210,120', warmA: 0.12, vignette: 0.4 });
    },
  },
];
