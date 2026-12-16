// School canteen: menu board, serving counter with snacks and drinks, hanging lamps, tables.
import { H, W, TAU, dust, ellipse, finish, glow, grain, hgrad, rr, shade, shadow, sunbeam, vgrad, wall, wave, woodFloor } from './lib.js';

const FLOOR = 800;

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#FCEBD2', light: '#FFF5E6', dark: '#F0D8B6', lightX: 0.2 });
      woodFloor(x, FLOOR, { near: '#E8C094', far: '#CFA375', plank: 160 });
      // menu board
      x.save();
      x.shadowColor = 'rgba(60,35,15,0.35)';
      x.shadowBlur = 22;
      x.shadowOffsetY = 10;
      rr(x, 700, 110, 520, 210, 18);
      x.fillStyle = '#9C6E46';
      x.fill();
      x.restore();
      rr(x, 714, 124, 492, 182, 10);
      x.fillStyle = vgrad(x, 124, 306, ['#356A58', '#264F42']);
      x.fill();
      grain(x, 714, 124, 492, 182, 0.14, 4);
      x.textAlign = 'center';
      x.font = '800 52px Fredoka, Nunito, sans-serif';
      x.fillStyle = '#F5C842';
      x.fillText('KANTIN', 960, 182);
      x.font = '600 30px Fredoka, Nunito, sans-serif';
      x.fillStyle = '#F4F1E6';
      ['Nasi', 'Roti', 'Buah', 'Susu'].forEach((item, i) => x.fillText(item, 780 + i * 120, 262));
      // window light on the left
      rr(x, 60, 160, 300, 300, 10);
      x.fillStyle = vgrad(x, 160, 460, ['#BFE6F7', '#F4FBFE']);
      x.fill();
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 14;
      x.stroke();
      x.fillStyle = '#FFFFFF';
      x.fillRect(204, 160, 10, 300);
      // counter
      shadow(x, 960, 802, 440, 18, 0.45);
      rr(x, 560, 480, 800, 50, 10);
      x.fillStyle = vgrad(x, 480, 530, ['#D9A066', '#B07848']);
      x.fill();
      x.fillStyle = vgrad(x, 530, 800, ['#EDB06A', '#D38E4C']);
      x.fillRect(580, 530, 760, 270);
      for (const px of [640, 830, 1020, 1210]) {
        rr(x, px, 560, 110, 200, 12);
        x.fillStyle = vgrad(x, 560, 760, ['#F6CB8E', '#E6AE6A']);
        x.fill();
      }
      for (const [i, px] of [620, 700, 780].entries()) {
        ellipse(x, px, 474, 40, 10, 'rgba(0,0,0,0.12)');
        const c = ['#F28C8C', '#F5C842', '#8FD08A'][i];
        x.fillStyle = vgrad(x, 452, 482, [shade(c, 0.35), c]);
        x.beginPath();
        x.ellipse(px, 468, 34, 16, 0, 0, TAU);
        x.fill();
      }
      for (const px of [1100, 1160, 1220, 1280]) {
        rr(x, px, 410, 36, 70, 8);
        x.fillStyle = hgrad(x, px, px + 36, ['#A8D6EE', '#E6F6FD', '#9CCBE4']);
        x.fill();
        x.fillStyle = '#5B8FD1';
        x.fillRect(px, 440, 36, 14);
      }
      // tables and benches
      for (const tx of [200, 1500]) {
        shadow(x, tx + 130, 802, 170, 12, 0.4);
        rr(x, tx, 640, 260, 24, 8);
        x.fillStyle = vgrad(x, 640, 664, ['#E2AD72', '#B98050']);
        x.fill();
        x.fillStyle = '#8A5E3A';
        x.fillRect(tx + 20, 664, 16, 132);
        x.fillRect(tx + 224, 664, 16, 132);
        rr(x, tx - 20, 720, 300, 16, 6);
        x.fillStyle = '#C98F5B';
        x.fill();
      }
    },
  },
  {
    moving(x, t) {
      for (const [i, lx] of [420, 960, 1500].entries()) {
        const sway = wave(t, 1, i) * 2;
        x.strokeStyle = '#7A6A5A';
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(lx, 0);
        x.lineTo(lx + sway, 60);
        x.stroke();
        glow(x, lx + sway, 100, 200, '255,226,150', 0.3);
        x.fillStyle = vgrad(x, 50, 92, ['#F8D468', '#E0A830']);
        x.beginPath();
        x.moveTo(lx + sway - 44, 92);
        x.quadraticCurveTo(lx + sway, 36, lx + sway + 44, 92);
        x.fill();
      }
      sunbeam(x, t, { x0: 60, x1: 360, y: 460, bx0: 60, bx1: 760, by: 980, a: 0.32 });
      dust(x, t, { x: 140, y: 420, w: 560, h: 400, count: 26 });
      finish(x, { lightX: 210, lightY: 320, vignette: 0.26 });
    },
  },
];
