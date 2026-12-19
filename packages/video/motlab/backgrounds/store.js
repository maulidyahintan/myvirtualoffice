// A small shop: shelves of colourful goods left and right, the TOKO sign, the cashier's counter.
import { H, W, TAU, finish, glow, grain, hgrad, rng, rr, shade, shadow, tileFloor, vgrad, wall, wave } from './lib.js';

const FLOOR = 780;

function shelves(x, left, seed) {
  const r = rng(seed);
  x.save();
  x.shadowColor = 'rgba(40,60,80,0.25)';
  x.shadowBlur = 22;
  x.shadowOffsetY = 12;
  rr(x, left, 160, 560, 620, 10);
  x.fillStyle = hgrad(x, left, left + 560, ['#C9D4DC', '#E6EDF2', '#C2CED7']);
  x.fill();
  x.restore();
  for (const y of [300, 440, 580, 720]) {
    x.fillStyle = 'rgba(60,80,100,0.15)';
    x.fillRect(left + 12, y - 130, 536, 130);
    let gx = left + 22;
    while (gx < left + 520) {
      const kind = r(), w = 40 + r() * 26, h = 60 + r() * 50;
      const c = ['#E0504A', '#4F8FD9', '#F5C842', '#5BAE7A', '#F28C6B', '#A06BC8', '#F2F2F2'][Math.floor(r() * 7)];
      x.fillStyle = hgrad(x, gx, gx + w, [shade(c, -0.2), shade(c, 0.2), shade(c, -0.22)]);
      if (kind < 0.35) {
        rr(x, gx, y - h, w - 6, h, 10);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,0.75)';
        x.fillRect(gx + 6, y - h * 0.6, w - 18, h * 0.25);
      } else if (kind < 0.65) {
        rr(x, gx + 4, y - h, w - 14, h, 4);
        x.fill();
        x.fillStyle = shade(c, -0.3);
        x.fillRect(gx + 10, y - h - 10, w - 26, 12);
      } else {
        rr(x, gx, y - h * 0.8, w - 6, h * 0.8, 6);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,0.4)';
        x.fillRect(gx + 4, y - h * 0.8 + 8, 6, h * 0.6);
      }
      gx += w;
    }
    rr(x, left, y, 560, 14, 3);
    x.fillStyle = vgrad(x, y, y + 14, ['#AAB8C2', '#8496A4']);
    x.fill();
  }
}

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#EEF3F6', light: '#FAFCFD', dark: '#DCE5EB', lightX: 0.5, pattern: false });
      x.fillStyle = vgrad(x, 0, 70, ['#D9E3EA', '#E6EDF2']);
      x.fillRect(0, 0, W, 70);
      tileFloor(x, FLOOR, { near: '#EEF2F4', far: '#D6DEE3', line: 'rgba(120,140,155,0.25)' });
      shelves(x, 60, 3);
      shelves(x, 1300, 9);
      // sign
      x.save();
      x.shadowColor = 'rgba(20,60,50,0.35)';
      x.shadowBlur = 20;
      x.shadowOffsetY = 10;
      rr(x, 720, 110, 480, 110, 20);
      x.fillStyle = vgrad(x, 110, 220, ['#3A8270', '#255C4E']);
      x.fill();
      x.restore();
      x.textAlign = 'center';
      x.font = '700 64px Fredoka, Nunito, sans-serif';
      x.fillStyle = '#FFF3C4';
      x.fillText('TOKO', 960, 186);
      // counter with a register and a basket
      shadow(x, 960, 782, 260, 16, 0.4);
      rr(x, 760, 560, 400, 220, 16);
      x.fillStyle = vgrad(x, 560, 780, ['#C99A6A', '#A87850']);
      x.fill();
      rr(x, 740, 540, 440, 34, 10);
      x.fillStyle = vgrad(x, 540, 574, ['#E2B07A', '#C48E5A']);
      x.fill();
      rr(x, 1040, 460, 100, 80, 8);
      x.fillStyle = '#5A6479';
      x.fill();
      rr(x, 1052, 472, 76, 40, 4);
      x.fillStyle = '#9FE0C9';
      x.fill();
      x.fillStyle = vgrad(x, 500, 540, ['#F06A5E', '#C8443A']);
      x.beginPath();
      x.moveTo(800, 540);
      x.lineTo(900, 540);
      x.lineTo(890, 500);
      x.lineTo(810, 500);
      x.fill();
      x.strokeStyle = '#C8443A';
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(812, 500);
      x.quadraticCurveTo(850, 460, 888, 500);
      x.stroke();
      grain(x, 0, 0, W, H, 0.025, 12);
    },
  },
  {
    moving(x, t) {
      // ceiling lights, slightly breathing
      for (const lx of [300, 960, 1620]) {
        rr(x, lx - 160, 20, 320, 16, 8);
        x.fillStyle = '#FFFFFF';
        x.fill();
        glow(x, lx, 40, 360, '255,255,240', 0.22 + 0.02 * wave(t, 2, lx));
      }
      finish(x, { lightX: 960, lightY: 40, warm: '255,250,235', warmA: 0.1, vignette: 0.24 });
    },
  },
];
