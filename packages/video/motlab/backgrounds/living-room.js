// Living room: sofa on the left, calligraphy frame in the middle, sunny window and plant on the right.
import { H, W, TAU, curtain, curtainRod, dust, finish, grain, hgrad, pottedPlant, rr, rug, shadow, sunbeam, tree, vgrad, wainscot, wall, wave, windowPane, woodFloor, clouds, sky } from './lib.js';

const FLOOR = 820;

export function calligraphyFrame(x, cx, cy, w = 296, h = 216) {
  const left = cx - w / 2, top = cy - h / 2;
  x.save();
  x.shadowColor = 'rgba(70,40,15,0.35)';
  x.shadowBlur = 26;
  x.shadowOffsetY = 14;
  rr(x, left, top, w, h, 14);
  x.fillStyle = '#B88A3A';
  x.fill();
  x.restore();
  const frame = x.createLinearGradient(left, top, left + w, top + h);
  frame.addColorStop(0, '#F2CE7A');
  frame.addColorStop(0.5, '#C9962F');
  frame.addColorStop(1, '#8E6420');
  rr(x, left, top, w, h, 14);
  x.fillStyle = frame;
  x.fill();
  rr(x, left + 22, top + 22, w - 44, h - 44, 6);
  x.fillStyle = vgrad(x, top, top + h, ['#2C6E5C', '#1F5244']);
  x.fill();
  grain(x, left + 22, top + 22, w - 44, h - 44, 0.12, 3);
  x.strokeStyle = '#E8B85A';
  x.lineWidth = 7;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(cx - 90, cy + 30);
  x.bezierCurveTo(cx - 55, cy - 40, cx - 15, cy - 40, cx, cy + 30);
  x.bezierCurveTo(cx + 15, cy + 90, cx + 60, cy + 80, cx + 90, cy + 12);
  x.stroke();
  x.fillStyle = '#E8B85A';
  x.beginPath();
  x.arc(cx, cy - 36, 9, 0, TAU);
  x.fill();
}

export function sofa(x, left = 120, top = 540, color = ['#95BDB5', '#86AEA7', '#5F8A83', '#4E746D']) {
  const L = left, w = 560;
  shadow(x, L + w / 2, 815, 330, 26, 0.55);
  rr(x, L + 30, top, w - 60, 170, 46);
  x.fillStyle = vgrad(x, top, top + 170, [color[1], color[2]]);
  x.fill();
  for (const dx of [150, 280, 410]) {
    rr(x, L + dx - 66, top + 16, 132, 140, 34);
    x.fillStyle = vgrad(x, top, top + 156, [color[0], color[2]]);
    x.fill();
  }
  rr(x, L + 30, top + 140, w - 60, 92, 26);
  x.fillStyle = vgrad(x, top + 140, top + 232, [color[0], color[2]]);
  x.fill();
  rr(x, L + 20, top + 220, w - 40, 36, 12);
  x.fillStyle = color[3];
  x.fill();
  x.fillStyle = '#6B4A2C';
  for (const lx of [L + 50, L + w - 70]) {
    rr(x, lx, top + 252, 20, 22, 4);
    x.fill();
  }
  for (const ax of [L - 2, L + w - 78]) {
    rr(x, ax, top + 60, 82, 196, 34);
    x.fillStyle = vgrad(x, top + 60, top + 256, [color[1], color[3]]);
    x.fill();
  }
  x.save();
  x.translate(L + 130, top + 100);
  x.rotate(-0.12);
  rr(x, -50, -46, 100, 92, 22);
  x.fillStyle = vgrad(x, -46, 46, ['#F3C77A', '#D9A24F']);
  x.fill();
  x.restore();
  x.save();
  x.translate(L + 440, top + 102);
  x.rotate(0.1);
  rr(x, -46, -44, 92, 88, 22);
  x.fillStyle = vgrad(x, -44, 44, ['#E79A7E', '#C9765C']);
  x.fill();
  x.restore();
  grain(x, L, top, w, 270, 0.08, 9);
}

const WINDOW = { x: 1266, y: 176, w: 288, h: 248 };

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#F4E5CC', light: '#FBF0DC', dark: '#E6D2B2', lightX: 0.72 });
      wainscot(x, FLOOR);
      woodFloor(x, FLOOR);
      x.fillStyle = 'rgba(255,236,190,0.0)';
    },
  },
  {
    moving(x, t) {
      windowPane(x, WINDOW, (v) => {
        sky(v, ['#7FC3EA', '#D8F0FB'], WINDOW.y, WINDOW.y + WINDOW.h);
        clouds(v, t, [{ x: 1300, y: 230, s: 0.35 }, { x: 1460, y: 270, s: 0.28 }]);
        v.fillStyle = '#9CC98A';
        v.beginPath();
        v.ellipse(1340, 440, 200, 70, 0, 0, TAU);
        v.fill();
        tree(v, t, 1490, 430, { scale: 0.42, seed: 4, sway: 8 });
      });
    },
  },
  {
    still(x) {
      calligraphyFrame(x, 960, 250);
      rug(x, 960, 940, 620, 80);
      sofa(x);
    },
  },
  {
    moving(x, t) {
      curtainRod(x, 1180, 1640, 143);
      curtain(x, t, { left: 1192, top: 150, width: 96, height: 330 });
      curtain(x, t, { left: 1532, top: 150, width: 96, height: 330, phase: 1.7 });
      pottedPlant(x, t, 1680, 818);
      sunbeam(x, t, { x0: 1266, x1: 1554, y: 430, bx0: 900, bx1: 1500, by: 1000 });
      dust(x, t, { x: 980, y: 460, w: 560, h: 440 });
      finish(x);
    },
  },
];
