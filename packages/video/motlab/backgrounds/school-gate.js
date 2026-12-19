// In front of the school gate in the morning: the school building, fence, open gate with the arch and the sign
// SEKOLAH CERIA, trees, the sidewalk.
import { H, W, TAU, bush, clouds, finish, grain, hgrad, rr, shade, shadow, sky, sun, tree, vgrad, wave } from './lib.js';

const GROUND = 800;

export function schoolBuilding(x, left, top, width, height, doors = false) {
  shadow(x, left + width / 2, top + height, width / 2 + 40, 18, 0.3);
  x.fillStyle = vgrad(x, top - 110, top, ['#E2735C', '#C4553F']);
  x.beginPath();
  x.moveTo(left - 30, top);
  x.lineTo(left + width / 2, top - 110);
  x.lineTo(left + width + 30, top);
  x.fill();
  x.fillStyle = '#A8432F';
  x.fillRect(left - 30, top - 6, width + 60, 16);
  x.fillStyle = hgrad(x, left, left + width, ['#F4E2BE', '#FFF2D6', '#F0DCB4']);
  x.fillRect(left, top + 10, width, height - 10);
  x.fillStyle = vgrad(x, top + 10, top + 40, ['rgba(80,40,10,0.25)', 'rgba(80,40,10,0)']);
  x.fillRect(left, top + 10, width, 30);
  x.fillStyle = '#E2C08E';
  x.fillRect(left, top + height - 26, width, 26);
  const n = Math.floor(width / 150);
  for (let i = 0; i < n; i++) {
    const wx = left + 40 + i * ((width - 80) / n);
    if (doors && i % 2 === 1) {
      rr(x, wx + 20, top + height - 170, 80, 144, 6);
      x.fillStyle = vgrad(x, top + height - 170, top + height, ['#6E9EDC', '#4A78B8']);
      x.fill();
      x.strokeStyle = '#F8F2E4';
      x.lineWidth = 6;
      x.stroke();
    } else {
      rr(x, wx + 10, top + 50, 100, 90, 6);
      x.fillStyle = vgrad(x, top + 50, top + 140, ['#CDEBF8', '#9FCBE4']);
      x.fill();
      x.strokeStyle = '#F8F2E4';
      x.lineWidth = 8;
      x.stroke();
      x.fillStyle = '#F8F2E4';
      x.fillRect(wx + 58, top + 50, 5, 90);
    }
  }
  grain(x, left, top, width, height, 0.04, 5);
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#7EC6EE', '#BFE4F7', '#E6F6FC'], 0, 700);
      sun(x, 1700, 150, 60);
      clouds(x, t, [{ x: 300, y: 130, s: 0.7 }, { x: 1100, y: 190, s: 0.5 }]);
    },
  },
  {
    still(x) {
      schoolBuilding(x, 160, 330, 1600, 330);
      x.fillStyle = vgrad(x, 660, GROUND, ['#D2C8AE', '#DED5BE']);
      x.fillRect(0, 660, W, GROUND - 660);
      for (let i = 0; i < 33; i++) {
        const fx = i * 60;
        if (fx > 640 && fx < 1280) continue;
        rr(x, fx + 18, 600, 14, 200, 6);
        x.fillStyle = hgrad(x, fx + 18, fx + 32, ['#2F7A5C', '#4FA07E', '#2F7A5C']);
        x.fill();
      }
      for (const y of [630, 740]) {
        x.fillStyle = '#2F7A5C';
        x.fillRect(0, y, 660, 14);
        x.fillRect(1260, y, 660, 14);
      }
      for (const px of [620, 1240]) {
        shadow(x, px + 30, 812, 60, 10, 0.4);
        rr(x, px, 420, 60, 390, 8);
        x.fillStyle = hgrad(x, px, px + 60, ['#E2D2B0', '#F8EDD6', '#D6C29C']);
        x.fill();
      }
      x.fillStyle = vgrad(x, 300, 470, ['#4F86BE', '#2E5E92']);
      x.beginPath();
      x.moveTo(620, 430);
      x.quadraticCurveTo(960, 300, 1300, 430);
      x.lineTo(1300, 470);
      x.quadraticCurveTo(960, 345, 620, 470);
      x.fill();
      x.save();
      x.shadowColor = 'rgba(20,40,70,0.35)';
      x.shadowBlur = 14;
      x.shadowOffsetY = 6;
      rr(x, 760, 330, 400, 84, 18);
      x.fillStyle = '#FFFFFF';
      x.fill();
      x.restore();
      x.strokeStyle = '#3E6E9E';
      x.lineWidth = 8;
      rr(x, 760, 330, 400, 84, 18);
      x.stroke();
      x.textAlign = 'center';
      x.font = '800 44px Fredoka, Nunito, sans-serif';
      x.fillStyle = '#2E5782';
      x.fillText('SEKOLAH CERIA', 960, 388);
      for (const [a, b] of [[680, 760], [1240, 1160]]) {
        x.fillStyle = 'rgba(47,122,92,0.9)';
        x.beginPath();
        x.moveTo(a, 600);
        x.lineTo(b, 640);
        x.lineTo(b, 800);
        x.lineTo(a, 800);
        x.fill();
      }
      x.fillStyle = vgrad(x, GROUND, H, ['#C6BCA8', '#DAD2C2']);
      x.fillRect(0, GROUND, W, H - GROUND);
      for (let i = 0; i < 14; i++) {
        x.fillStyle = 'rgba(140,125,100,0.35)';
        x.fillRect(i * 150, GROUND, 4, H - GROUND);
      }
      x.fillStyle = 'rgba(0,0,0,0.15)';
      x.fillRect(0, GROUND, W, 6);
    },
  },
  {
    moving(x, t) {
      tree(x, t, 120, GROUND, { scale: 1, seed: 14, sway: 3 });
      tree(x, t, 1820, GROUND, { scale: 0.95, seed: 15, sway: 3 });
      bush(x, t, 360, 790, 300, { seed: 6 });
      bush(x, t, 1560, 790, 320, { seed: 7 });
      finish(x, { lightX: 1700, lightY: 150, warm: '255,240,200', warmA: 0.14, vignette: 0.22 });
    },
  },
];
