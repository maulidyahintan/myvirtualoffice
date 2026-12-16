// Library: two tall bookshelves, a round window in the middle, a reading table with a lamp.
import { H, W, TAU, dust, ellipse, finish, glow, grain, hgrad, rng, rr, rug, shade, shadow, sky, sunbeam, tree, vgrad, wall, wainscot, woodFloor, clouds } from './lib.js';

const FLOOR = 810;

function shelf(x, left, seed) {
  const r = rng(seed);
  x.save();
  x.shadowColor = 'rgba(60,35,15,0.35)';
  x.shadowBlur = 24;
  x.shadowOffsetY = 12;
  rr(x, left, 140, 420, 680, 12);
  x.fillStyle = hgrad(x, left, left + 420, ['#7A4E30', '#9A6844', '#6E4428']);
  x.fill();
  x.restore();
  for (const y of [260, 420, 580, 740]) {
    x.fillStyle = 'rgba(40,20,10,0.45)';
    x.fillRect(left + 16, y - 130, 388, 130);
    let bx = left + 22;
    while (bx < left + 392) {
      const w = 26 + r() * 22, h = 92 + r() * 30, c = ['#C9584A', '#4F86C9', '#D9A23A', '#4F9E6E', '#8E63B8', '#E08FA0', '#E9DCC2'][Math.floor(r() * 7)];
      const lean = r() < 0.08 ? 0.12 : 0;
      x.save();
      x.translate(bx, y);
      x.rotate(lean);
      x.fillStyle = hgrad(x, 0, w, [shade(c, -0.2), shade(c, 0.15), shade(c, -0.25)]);
      x.fillRect(0, -h, w - 3, h);
      x.fillStyle = 'rgba(255,240,200,0.6)';
      x.fillRect(4, -h + 14, w - 11, 4);
      x.fillRect(4, -26, w - 11, 3);
      x.restore();
      bx += w;
    }
    rr(x, left, y, 420, 18, 3);
    x.fillStyle = vgrad(x, y, y + 18, ['#8A5A3A', '#5E3A22']);
    x.fill();
  }
  grain(x, left, 140, 420, 680, 0.06, seed + 3);
}

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#F0DFC2', light: '#F8EBD4', dark: '#E0CBA8', lightX: 0.5 });
      wainscot(x, FLOOR, { panel: '#C9A57A', rail: '#A87E52', skirting: '#8A603C' });
      woodFloor(x, FLOOR, { near: '#C29466', far: '#9E7048' });
      rug(x, 960, 930, 640, 80, { base: '#6E9C94', border: '#F2E2C0', accent: '#3E6A62' });
    },
  },
  {
    moving(x, t) {
      // round window
      x.save();
      x.beginPath();
      x.arc(960, 300, 150, 0, TAU);
      x.clip();
      sky(x, ['#86C8EC', '#DFF2FB'], 150, 450);
      clouds(x, t, [{ x: 880, y: 250, s: 0.4 }]);
      tree(x, t, 1030, 470, { scale: 0.5, seed: 5, sway: 8 });
      x.restore();
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 18;
      x.beginPath();
      x.arc(960, 300, 150, 0, TAU);
      x.stroke();
      x.lineWidth = 10;
      x.beginPath();
      x.moveTo(810, 300);
      x.lineTo(1110, 300);
      x.moveTo(960, 150);
      x.lineTo(960, 450);
      x.stroke();
      sunbeam(x, t, { x0: 830, x1: 1090, y: 440, bx0: 700, bx1: 1240, by: 980, a: 0.3 });
    },
  },
  {
    still(x) {
      shelf(x, 120, 3);
      shelf(x, 1380, 8);
      // reading table with an open book
      shadow(x, 960, 818, 240, 18, 0.45);
      rr(x, 760, 636, 400, 30, 10);
      x.fillStyle = vgrad(x, 636, 666, ['#B07E52', '#8A5E3A']);
      x.fill();
      x.fillStyle = '#7A5236';
      x.fillRect(790, 666, 20, 150);
      x.fillRect(1110, 666, 20, 150);
      x.fillStyle = '#F7F1E3';
      x.beginPath();
      x.moveTo(840, 634);
      x.quadraticCurveTo(880, 620, 920, 632);
      x.quadraticCurveTo(960, 620, 1000, 634);
      x.lineTo(1000, 640);
      x.lineTo(840, 640);
      x.fill();
      x.strokeStyle = 'rgba(120,100,80,0.4)';
      x.beginPath();
      x.moveTo(920, 632);
      x.lineTo(920, 640);
      x.stroke();
    },
  },
  {
    moving(x, t) {
      x.fillStyle = '#5A4A3A';
      x.fillRect(1060, 560, 12, 78);
      glow(x, 1066, 590, 220, '255,220,150', 0.28);
      x.fillStyle = vgrad(x, 510, 560, ['#6FC08C', '#4F9E6E']);
      x.beginPath();
      x.moveTo(1020, 560);
      x.lineTo(1110, 560);
      x.lineTo(1090, 510);
      x.lineTo(1040, 510);
      x.fill();
      dust(x, t, { x: 720, y: 440, w: 520, h: 400 });
      finish(x, { lightX: 960, lightY: 300, vignette: 0.32 });
    },
  },
];
