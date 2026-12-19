// Ablution place: tiled wall with three arches, a row of taps with running water, a basin, tiled floor.
import { H, W, TAU, cycle, dust, ellipse, finish, grain, hgrad, rr, shadow, tileFloor, vgrad, wall, wave } from './lib.js';

const FLOOR = 820;
const TAPS = [320, 640, 960, 1280, 1600];

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#E2F1EF', light: '#F2FAF9', dark: '#CFE4E1', lightX: 0.5, pattern: false });
      x.strokeStyle = 'rgba(150,195,190,0.45)';
      x.lineWidth = 3;
      for (let px = 0; px < W; px += 85) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 760); x.stroke(); }
      for (let py = 0; py < 760; py += 85) { x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); }
      for (const cx of [420, 960, 1500]) {
        x.save();
        x.shadowColor = 'rgba(40,90,80,0.25)';
        x.shadowBlur = 16;
        x.beginPath();
        x.moveTo(cx - 170, 520);
        x.lineTo(cx - 170, 300);
        x.quadraticCurveTo(cx, 120, cx + 170, 300);
        x.lineTo(cx + 170, 520);
        x.closePath();
        x.fillStyle = vgrad(x, 160, 520, ['#FFFFFF', '#EAF5F3']);
        x.fill();
        x.restore();
        x.strokeStyle = '#3F8C7A';
        x.lineWidth = 10;
        x.stroke();
        x.fillStyle = '#E8B04A';
        x.beginPath();
        x.moveTo(cx, 230);
        x.lineTo(cx + 30, 260);
        x.lineTo(cx, 290);
        x.lineTo(cx - 30, 260);
        x.fill();
        x.strokeStyle = 'rgba(63,140,122,0.35)';
        x.lineWidth = 3;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU;
          x.beginPath();
          x.moveTo(cx, 400);
          x.lineTo(cx + Math.cos(a) * 60, 400 + Math.sin(a) * 60);
          x.stroke();
        }
        x.beginPath();
        x.arc(cx, 400, 60, 0, TAU);
        x.stroke();
      }
      // pipe and taps
      rr(x, 160, 560, 1600, 40, 12);
      x.fillStyle = vgrad(x, 560, 600, ['#D6DEE4', '#98A6B0']);
      x.fill();
      for (const tx of TAPS) {
        x.fillStyle = hgrad(x, tx - 12, tx + 12, ['#8A98A2', '#D6DEE4', '#8A98A2']);
        x.fillRect(tx - 12, 600, 24, 44);
        rr(x, tx - 28, 640, 56, 20, 8);
        x.fillStyle = vgrad(x, 640, 660, ['#E2E8EC', '#A9B5BD']);
        x.fill();
      }
      // basin
      shadow(x, 960, 830, 880, 20, 0.35, '30,70,70');
      rr(x, 120, 760, 1680, 60, 14);
      x.fillStyle = vgrad(x, 760, 820, ['#B5DCE2', '#86BCC6']);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,0.5)';
      x.fillRect(140, 764, 1640, 4);
      tileFloor(x, FLOOR, { near: '#D2E6E5', far: '#B9D6D4', line: 'rgba(80,140,140,0.25)' });
      grain(x, 0, 0, W, H, 0.025, 6);
    },
  },
  {
    moving(x, t) {
      for (const [i, tx] of TAPS.entries()) {
        if (i % 2) continue;
        x.fillStyle = vgrad(x, 660, 770, ['rgba(160,220,245,0.8)', 'rgba(160,220,245,0.45)']);
        rr(x, tx - 5 + wave(t, 6, i) * 0.8, 660, 10, 106, 5);
        x.fill();
        for (let k = 0; k < 3; k++) {
          const p = cycle(t, 6, k / 3 + i * 0.1);
          x.strokeStyle = `rgba(220,245,255,${0.6 * (1 - p)})`;
          x.lineWidth = 2;
          x.beginPath();
          x.ellipse(tx, 770, 8 + p * 30, (8 + p * 30) * 0.25, 0, 0, TAU);
          x.stroke();
        }
        x.fillStyle = 'rgba(255,255,255,0.7)';
        x.fillRect(tx - 2, 670 + cycle(t, 8, i * 0.3) * 90, 2, 12);
      }
      dust(x, t, { x: 500, y: 400, w: 900, h: 300, count: 20 });
      finish(x, { lightX: 960, lightY: 200, warm: '240,255,250', warmA: 0.12, vignette: 0.24 });
    },
  },
];
