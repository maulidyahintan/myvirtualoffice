// Inside the mosque: arched walls with stained-glass windows, the mihrab in the middle, hanging lamps, a red
// prayer carpet with rows.
import { H, W, TAU, dust, finish, glow, grain, rr, sunbeam, vgrad, wall, wave } from './lib.js';

const FLOOR = 760;

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#F2E8D4', light: '#FAF3E4', dark: '#E2D3B6', lightX: 0.5, pattern: false });
      for (const [i, cx] of [160, 560, 1360, 1760].entries()) {
        x.beginPath();
        x.moveTo(cx - 130, 760);
        x.lineTo(cx - 130, 330);
        x.quadraticCurveTo(cx, 150, cx + 130, 330);
        x.lineTo(cx + 130, 760);
        x.fillStyle = vgrad(x, 150, 760, ['#EADCC0', '#DCC9A6']);
        x.fill();
        x.strokeStyle = '#C9A86A';
        x.lineWidth = 8;
        x.stroke();
        x.beginPath();
        x.moveTo(cx - 60, 520);
        x.lineTo(cx - 60, 360);
        x.quadraticCurveTo(cx, 280, cx + 60, 360);
        x.lineTo(cx + 60, 520);
        x.closePath();
        x.save();
        x.clip();
        const colors = i % 2 ? ['#7EC4D8', '#B7E0C9', '#F2D27A', '#9FD3E0'] : ['#B7E0C9', '#F2D27A', '#7EC4D8', '#E8A0A0'];
        for (let k = 0; k < 8; k++) {
          x.fillStyle = colors[k % 4];
          x.fillRect(cx - 60 + (k % 2) * 60, 280 + Math.floor(k / 2) * 60, 60, 60);
        }
        x.restore();
        x.strokeStyle = '#FFFFFF';
        x.lineWidth = 6;
        x.stroke();
        x.beginPath();
        x.moveTo(cx, 300);
        x.lineTo(cx, 520);
        x.moveTo(cx - 60, 430);
        x.lineTo(cx + 60, 430);
        x.stroke();
      }
      // mihrab
      x.save();
      x.shadowColor = 'rgba(40,60,50,0.35)';
      x.shadowBlur = 24;
      x.beginPath();
      x.moveTo(800, 780);
      x.lineTo(800, 360);
      x.quadraticCurveTo(960, 160, 1120, 360);
      x.lineTo(1120, 780);
      x.fillStyle = '#2F6F5E';
      x.fill();
      x.restore();
      x.strokeStyle = '#C9A86A';
      x.lineWidth = 12;
      x.stroke();
      x.beginPath();
      x.moveTo(850, 780);
      x.lineTo(850, 390);
      x.quadraticCurveTo(960, 240, 1070, 390);
      x.lineTo(1070, 780);
      x.fillStyle = vgrad(x, 240, 780, ['#4A9A86', '#2F6F5E']);
      x.fill();
      for (let k = 0; k < 5; k++) {
        const px = 880 + k * 40;
        x.fillStyle = 'rgba(232,176,74,0.9)';
        x.beginPath();
        x.moveTo(px, 420);
        x.lineTo(px + 20, 440);
        x.lineTo(px, 460);
        x.lineTo(px - 20, 440);
        x.fill();
      }
      x.textAlign = 'center';
      x.font = '700 64px "Noto Naskh Arabic", serif';
      x.fillStyle = '#F4E3B0';
      x.fillText('الله', 960, 560);
      // prayer carpet with rows
      x.fillStyle = vgrad(x, FLOOR, H, ['#8E2832', '#B23A46']);
      x.fillRect(0, FLOOR, W, H - FLOOR);
      for (let i = 0; i < 7; i++) {
        const y = 790 + i * (44 + i * 4);
        x.fillStyle = `rgba(214,180,110,${0.6 - i * 0.05})`;
        x.fillRect(0, y, W, 8 + i);
        for (let px = 40; px < W; px += 120) {
          x.fillStyle = 'rgba(214,180,110,0.25)';
          x.beginPath();
          x.moveTo(px, y + 14 + i * 2);
          x.quadraticCurveTo(px + 40, y - 6, px + 80, y + 14 + i * 2);
          x.fill();
        }
      }
      x.fillStyle = vgrad(x, FLOOR, FLOOR + 40, ['rgba(40,10,10,0.4)', 'rgba(40,10,10,0)']);
      x.fillRect(0, FLOOR, W, 40);
      grain(x, 0, FLOOR, W, H - FLOOR, 0.08, 14);
    },
  },
  {
    moving(x, t) {
      for (const cx of [160, 560, 1360, 1760]) sunbeam(x, t, { x0: cx - 60, x1: cx + 60, y: 520, bx0: cx - 140, bx1: cx + 140, by: 860, a: 0.22 });
      for (const [i, lx] of [520, 1400].entries()) {
        x.save();
        x.translate(lx, 0);
        x.rotate((wave(t, 1, i) * 2.5 * Math.PI) / 180);
        x.strokeStyle = '#8A6A3A';
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(0, 0);
        x.lineTo(0, 160);
        x.stroke();
        glow(x, 0, 210, 260, '255,220,150', 0.3);
        x.fillStyle = vgrad(x, 170, 230, ['#F2C45A', '#C98E2A']);
        x.beginPath();
        x.moveTo(-70, 170);
        x.lineTo(70, 170);
        x.lineTo(40, 230);
        x.lineTo(-40, 230);
        x.fill();
        for (const dx of [-45, -15, 15, 45]) {
          glow(x, dx, 240, 20, '255,240,184', 0.8);
          x.fillStyle = '#FFF0B8';
          x.beginPath();
          x.arc(dx, 240, 8, 0, TAU);
          x.fill();
        }
        x.restore();
      }
      dust(x, t, { x: 300, y: 320, w: 1300, h: 420, count: 30 });
      finish(x, { lightX: 960, lightY: 300, vignette: 0.3 });
    },
  },
];
