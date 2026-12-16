// Market: shophouses at the back, bunting, three stalls with tarps (fruit, vegetables, cakes), paved ground.
import { H, W, TAU, clouds, finish, grain, hgrad, rr, shade, shadow, sky, vgrad, wave } from './lib.js';

function stall(x, t, left, tarp, goods) {
  shadow(x, left + 200, 768, 240, 14, 0.4);
  for (const px of [left + 10, left + 376]) {
    x.fillStyle = hgrad(x, px, px + 14, ['#6E4A2C', '#9A6B47', '#6E4A2C']);
    x.fillRect(px, 330, 14, 430);
  }
  const sag = wave(t, 1, left) * 3;
  x.fillStyle = vgrad(x, 250, 330, [shade(tarp, 0.12), shade(tarp, -0.1)]);
  x.beginPath();
  x.moveTo(left - 20, 330);
  x.lineTo(left + 420, 330);
  x.lineTo(left + 400, 250);
  x.lineTo(left, 250);
  x.fill();
  x.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 4; i++) {
    x.beginPath();
    x.moveTo(left + 22 + i * 110, 252);
    x.lineTo(left + 36 + i * 110, 252);
    x.lineTo(left + 30 + i * 110, 330);
    x.lineTo(left + 14 + i * 110, 330);
    x.fill();
  }
  x.fillStyle = shade(tarp, -0.05);
  x.beginPath();
  x.moveTo(left - 20, 330);
  for (let i = 0; i < 8; i++) x.quadraticCurveTo(left - 20 + i * 55 + 27.5, 364 + sag, left - 20 + (i + 1) * 55, 330);
  x.fill();
  rr(x, left - 10, 560, 420, 30, 6);
  x.fillStyle = vgrad(x, 560, 590, ['#C99A6A', '#A87850']);
  x.fill();
  x.fillStyle = vgrad(x, 590, 760, ['#9A6B47', '#7A5236']);
  x.fillRect(left, 590, 400, 170);
  for (let i = 0; i < 4; i++) {
    const cx = left + 55 + i * 100;
    x.fillStyle = vgrad(x, 520, 560, ['#D8A872', '#B07E4E']);
    x.beginPath();
    x.moveTo(cx - 45, 560);
    x.lineTo(cx + 45, 560);
    x.lineTo(cx + 35, 520);
    x.lineTo(cx - 35, 520);
    x.fill();
    const items = goods === 'fruit' ? [[-22, 512], [0, 512], [22, 512], [-11, 494], [11, 494]] : goods === 'veg' ? [[-20, 506], [0, 504], [20, 506]] : [[-22, 504], [0, 504], [22, 504]];
    items.forEach(([dx, dy], j) => {
      const c = goods === 'fruit' ? ['#E0504A', '#F2A33A', '#F5D547', '#5FA35A'][(i + j) % 4] : goods === 'veg' ? ['#5FA35A', '#7CC46E', '#E07A3A'][(i + j) % 3] : ['#F7A6C1', '#F2C48D', '#A6D8F7'][(i + j) % 3];
      const g = x.createRadialGradient(cx + dx - 5, dy - 5, 1, cx + dx, dy, 16);
      g.addColorStop(0, shade(c, 0.4));
      g.addColorStop(1, c);
      x.fillStyle = g;
      if (goods === 'cake') {
        rr(x, cx + dx - 14, dy - 8, 28, 20, 5);
        x.fill();
      } else {
        x.beginPath();
        x.ellipse(cx + dx, dy, goods === 'veg' ? 16 : 14, goods === 'veg' ? 20 : 14, 0, 0, TAU);
        x.fill();
      }
    });
  }
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#86CCF0', '#C8E8F8', '#F0F9FC'], 0, 400);
      clouds(x, t, [{ x: 600, y: 80, s: 0.5 }]);
    },
  },
  {
    still(x) {
      for (const [i, bx] of [0, 480, 960, 1440].entries()) {
        const c = ['#F6E1C3', '#EFD3B0', '#F3E8D2', '#EAD6BC'][i];
        x.fillStyle = hgrad(x, bx, bx + 480, [shade(c, -0.05), c, shade(c, -0.08)]);
        x.fillRect(bx, 140, 480, 640);
        x.strokeStyle = 'rgba(150,120,80,0.3)';
        x.lineWidth = 4;
        x.strokeRect(bx, 140, 480, 640);
        x.fillStyle = 'rgba(80,50,20,0.2)';
        x.fillRect(bx, 140, 480, 16);
        for (const wx of [60, 310]) {
          rr(x, bx + wx, 180, 110, 90, 6);
          x.fillStyle = vgrad(x, 180, 270, ['#CDEBF8', '#9FCBE4']);
          x.fill();
          x.strokeStyle = '#FFFFFF';
          x.lineWidth = 6;
          x.stroke();
        }
      }
      grain(x, 0, 140, W, 640, 0.04, 9);
      x.fillStyle = vgrad(x, 760, H, ['#BBA888', '#D2C2A4']);
      x.fillRect(0, 760, W, H - 760);
      for (let i = 0; i < 14; i++) {
        x.fillStyle = 'rgba(140,120,90,0.4)';
        x.beginPath();
        x.moveTo(i * 150, 760);
        x.lineTo(i * 150 + 3, 760);
        x.lineTo(960 + (i * 150 - 960) * 1.6 + 3, H);
        x.lineTo(960 + (i * 150 - 960) * 1.6, H);
        x.fill();
      }
      x.fillStyle = vgrad(x, 760, 800, ['rgba(60,40,20,0.3)', 'rgba(60,40,20,0)']);
      x.fillRect(0, 760, W, 40);
    },
  },
  {
    moving(x, t) {
      x.strokeStyle = '#8A6A5A';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(0, 120);
      x.quadraticCurveTo(480, 180, 960, 120);
      x.quadraticCurveTo(1440, 180, 1920, 120);
      x.stroke();
      for (let i = 0; i < 24; i++) {
        const fx = i * 80 + 20, u = (fx % 960) / 960, fy = 120 + Math.sin(u * Math.PI) * 30, sw = wave(t, 2, i) * 4;
        x.fillStyle = ['#E0504A', '#F5C842', '#4F8FD9', '#5BAE7A'][i % 4];
        x.beginPath();
        x.moveTo(fx, fy);
        x.lineTo(fx + 20, fy);
        x.lineTo(fx + 10 + sw, fy + 26);
        x.fill();
      }
      stall(x, t, 60, '#E86A5A', 'fruit');
      stall(x, t, 760, '#4F9ED9', 'veg');
      stall(x, t, 1460, '#5BAE7A', 'cake');
      finish(x, { lightX: 960, lightY: 100, warm: '255,240,210', warmA: 0.12, vignette: 0.24 });
    },
  },
];
