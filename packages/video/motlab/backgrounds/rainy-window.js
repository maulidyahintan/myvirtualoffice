// A rainy day: a wide three-pane window on a cool wall, rain and wind outside, a warm floor lamp.
import { H, W, TAU, curtain, curtainRod, cycle, ellipse, finish, glow, grain, pottedPlant, rain, rng, rr, rug, shadow, sky, tree, vgrad, wainscot, wall, wave, woodFloor } from './lib.js';

const FLOOR = 820;
const WIN = { x: 500, y: 110, w: 920, h: 500 };

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#D9D0C1', light: '#E4DCCF', dark: '#C4B9A7', lightX: 0.5 });
      wainscot(x, FLOOR, { panel: '#C9BCA6', rail: '#B8A88E', skirting: '#9E8A70' });
      woodFloor(x, FLOOR, { near: '#BC9A76', far: '#9C7C5C' });
      rug(x, 960, 950, 640, 80, { base: '#8FA3B3', border: '#E8DECD', accent: '#5E7182' });
    },
  },
  {
    moving(x, t) {
      // outside: grey sky, neighbour's house, trees in the wind, rain, mist
      x.save();
      rr(x, WIN.x, WIN.y, WIN.w, WIN.h, 6);
      x.clip();
      sky(x, ['#5F6C84', '#A3AEBD'], WIN.y, WIN.y + WIN.h);
      for (let i = 0; i < 5; i++) ellipse(x, WIN.x + i * 230 + wave(t, 1, i) * 30, WIN.y + 40 + (i % 2) * 30, 200, 60, 'rgba(80,92,112,0.6)');
      x.fillStyle = '#7D8290';
      x.fillRect(WIN.x + 430, WIN.y + 250, 240, 150);
      x.fillStyle = '#5F6472';
      x.beginPath();
      x.moveTo(WIN.x + 410, WIN.y + 255);
      x.lineTo(WIN.x + 550, WIN.y + 175);
      x.lineTo(WIN.x + 690, WIN.y + 255);
      x.fill();
      glow(x, WIN.x + 510, WIN.y + 315, 60, '243,212,140', 0.5);
      x.fillStyle = '#F3D48C';
      x.fillRect(WIN.x + 480, WIN.y + 290, 60, 50);
      for (const [i, px] of [60, 200, 690, 830].entries()) tree(x, t, WIN.x + px, WIN.y + 400, { scale: 0.5, seed: 30 + i, sway: 14, leaf: ['#4C6455', '#556E5E', '#5E7868', '#6A8474'], trunk: '#4F4A46' });
      x.fillStyle = '#56635F';
      x.fillRect(WIN.x, WIN.y + 400, WIN.w, 100);
      for (const [i, px] of [140, 420, 610, 780].entries()) {
        ellipse(x, WIN.x + px, WIN.y + 455 + (i % 2) * 14, 70, 12, 'rgba(138,154,166,0.6)');
        const k = cycle(t, 6, i / 4);
        x.strokeStyle = `rgba(226,234,240,${0.7 * (1 - k)})`;
        x.lineWidth = 2;
        x.beginPath();
        x.ellipse(WIN.x + px, WIN.y + 455 + (i % 2) * 14, 10 + k * 40, (10 + k * 40) * 0.28, 0, 0, TAU);
        x.stroke();
      }
      rain(x, t, { x0: WIN.x, y0: WIN.y, w: WIN.w, h: WIN.h, count: 160, heavy: true });
      x.fillStyle = vgrad(x, WIN.y, WIN.y + WIN.h, ['rgba(230,236,242,0)', 'rgba(230,236,242,0.35)']);
      x.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
      // drops on the glass
      const r = rng(8);
      for (let i = 0; i < 50; i++) ellipse(x, WIN.x + r() * WIN.w, WIN.y + r() * WIN.h, 2 + r() * 3, 3 + r() * 3, 'rgba(238,244,250,0.45)');
      for (let i = 0; i < 18; i++) {
        const dx = WIN.x + 20 + r() * (WIN.w - 40), k = cycle(t, 2, r()), dy = WIN.y + k * WIN.h;
        x.strokeStyle = `rgba(238,244,250,${0.5 * (1 - k)})`;
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(dx, dy - 40);
        x.lineTo(dx, dy);
        x.stroke();
        ellipse(x, dx, dy, 5, 7, `rgba(244,248,252,${0.8 * (1 - k)})`);
      }
      x.restore();
      // frame, mullions, sill
      x.strokeStyle = '#F4EFE6';
      x.lineWidth = 36;
      x.strokeRect(WIN.x, WIN.y, WIN.w, WIN.h);
      x.fillStyle = '#F4EFE6';
      for (let i = 1; i < 3; i++) x.fillRect(WIN.x + (i * WIN.w) / 3 - 9, WIN.y, 18, WIN.h);
      rr(x, WIN.x - 50, WIN.y + WIN.h + 14, WIN.w + 100, 32, 8);
      x.fillStyle = '#E8DECD';
      x.fill();
      x.fillStyle = 'rgba(120,100,80,0.3)';
      x.fillRect(WIN.x - 46, WIN.y + WIN.h + 46, WIN.w + 92, 8);
      pottedPlant(x, t, WIN.x + 80, WIN.y + WIN.h + 16, { size: 0.45, seed: 12 });
      curtainRod(x, WIN.x - 130, WIN.x + WIN.w + 130, WIN.y - 30, '#C9B48C');
      curtain(x, t, { left: WIN.x - 120, top: WIN.y - 24, width: 130, height: WIN.h + 90, color: '#9FB7C9' });
      curtain(x, t, { left: WIN.x + WIN.w - 10, top: WIN.y - 24, width: 130, height: WIN.h + 90, color: '#9FB7C9', phase: 2 });
      // grey daylight on the floor
      x.fillStyle = vgrad(x, FLOOR, H, ['rgba(214,226,238,0.3)', 'rgba(214,226,238,0)']);
      x.beginPath();
      x.moveTo(WIN.x, FLOOR);
      x.lineTo(WIN.x + WIN.w, FLOOR);
      x.lineTo(WIN.x + WIN.w + 220, H);
      x.lineTo(WIN.x - 220, H);
      x.fill();
      // warm floor lamp: the room feels safe
      shadow(x, 230, 818, 80, 12, 0.5);
      x.fillStyle = '#6E5A48';
      x.fillRect(224, 380, 12, 440);
      ellipse(x, 230, 818, 60, 12, '#6E5A48');
      glow(x, 230, 340, 300, '255,214,150', 0.3 + 0.03 * wave(t, 2));
      x.fillStyle = vgrad(x, 290, 380, ['#FFF0CC', '#F2D49A']);
      x.beginPath();
      x.moveTo(160, 380);
      x.lineTo(300, 380);
      x.lineTo(270, 290);
      x.lineTo(190, 290);
      x.fill();
      pottedPlant(x, t, 1700, 818, { seed: 19 });
      finish(x, { lightX: 230, lightY: 340, warm: '255,210,150', warmA: 0.12, vignette: 0.34 });
    },
  },
];
