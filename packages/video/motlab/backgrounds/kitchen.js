// Kitchen: wall cabinets left, counter with fruit and a steaming cup, fridge right, morning light.
import { H, W, TAU, dust, ellipse, finish, glow, grain, hgrad, rr, shade, shadow, sunbeam, tileFloor, vgrad, wall, wave, cycle } from './lib.js';

const FLOOR = 820;

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#DCEFE6', light: '#EEF8F2', dark: '#C8E2D6', lightX: 0.55, pattern: false });
      // tiled backsplash
      x.fillStyle = '#E6F4EE';
      x.fillRect(0, 330, W, 230);
      x.strokeStyle = 'rgba(120,170,150,0.35)';
      x.lineWidth = 2;
      for (let px = 0; px < W; px += 85) { x.beginPath(); x.moveTo(px, 330); x.lineTo(px, 560); x.stroke(); }
      for (let py = 330; py < 560; py += 46) { x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); }
      // window above the counter with soft morning light
      rr(x, 1000, 110, 360, 190, 10);
      x.fillStyle = vgrad(x, 110, 300, ['#BFE6F7', '#F2FAFD']);
      x.fill();
      x.fillStyle = '#FFFFFF';
      x.fillRect(1176, 110, 8, 190);
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 12;
      rr(x, 1000, 110, 360, 190, 10);
      x.stroke();
      // counter
      rr(x, 0, 540, 1540, 34, 6);
      x.fillStyle = vgrad(x, 540, 574, ['#F7EEDC', '#D9C3A0']);
      x.fill();
      x.fillStyle = vgrad(x, 574, FLOOR, ['#EBD9BA', '#D8C19A']);
      x.fillRect(0, 574, 1540, FLOOR - 574);
      for (let px = 40; px < 1520; px += 250) {
        rr(x, px, 600, 220, 190, 8);
        x.strokeStyle = 'rgba(140,105,60,0.35)';
        x.lineWidth = 3;
        x.stroke();
        rr(x, px + 90, 620, 40, 8, 4);
        x.fillStyle = '#B89A6A';
        x.fill();
      }
      // wall cabinets
      for (const cx of [120, 420]) {
        x.save();
        x.shadowColor = 'rgba(60,80,70,0.25)';
        x.shadowBlur = 18;
        x.shadowOffsetY = 10;
        rr(x, cx, 80, 290, 220, 12);
        x.fillStyle = vgrad(x, 80, 300, ['#FBF6EA', '#EADFC8']);
        x.fill();
        x.restore();
        rr(x, cx + 18, 98, 254, 184, 8);
        x.strokeStyle = 'rgba(150,120,80,0.35)';
        x.lineWidth = 3;
        x.stroke();
        rr(x, cx + 130, 250, 30, 8, 4);
        x.fillStyle = '#B89A6A';
        x.fill();
      }
      // fridge
      x.save();
      x.shadowColor = 'rgba(60,80,90,0.3)';
      x.shadowBlur = 24;
      x.shadowOffsetX = -10;
      rr(x, 1560, 160, 260, 660, 24);
      x.fillStyle = hgrad(x, 1560, 1820, ['#E2EAEE', '#FBFDFE', '#D6E0E6']);
      x.fill();
      x.restore();
      x.fillStyle = 'rgba(150,170,180,0.6)';
      x.fillRect(1560, 418, 260, 5);
      rr(x, 1586, 300, 12, 90, 6);
      x.fillStyle = '#AAB8C0';
      x.fill();
      rr(x, 1586, 450, 12, 130, 6);
      x.fill();
      tileFloor(x, FLOOR, { near: '#EBDAB8', far: '#D9C3A0', line: 'rgba(150,120,80,0.22)' });
      shadow(x, 1690, 822, 160, 14, 0.4);
      // fruit bowl and cup
      shadow(x, 900, 548, 150, 12, 0.35);
      ellipse(x, 900, 540, 130, 26, '#FFFFFF');
      for (const [fx, fy, fr, c] of [[860, 512, 30, '#E8604F'], [920, 506, 32, '#F5BC3A'], [972, 520, 24, '#7DBF5B'], [892, 490, 22, '#E8604F']]) {
        const g = x.createRadialGradient(fx - fr * 0.4, fy - fr * 0.4, 2, fx, fy, fr);
        g.addColorStop(0, shade(c, 0.4));
        g.addColorStop(1, c);
        x.fillStyle = g;
        x.beginPath();
        x.arc(fx, fy, fr, 0, TAU);
        x.fill();
      }
      shadow(x, 1208, 552, 50, 8, 0.35);
      rr(x, 1180, 498, 56, 54, 10);
      x.fillStyle = hgrad(x, 1180, 1236, ['#EDE6DA', '#FFFFFF', '#E0D6C6']);
      x.fill();
      x.strokeStyle = '#D9C3A0';
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(1236, 512);
      x.quadraticCurveTo(1258, 512, 1256, 528);
      x.quadraticCurveTo(1254, 544, 1236, 544);
      x.stroke();
      grain(x, 0, 0, W, H, 0.03, 31);
    },
  },
  {
    moving(x, t) {
      // steam rising from the cup
      for (let i = 0; i < 3; i++) {
        const k = cycle(t, 3, i / 3);
        x.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`;
        x.lineWidth = 5;
        x.lineCap = 'round';
        const sx = 1196 + i * 12, sy = 490 - k * 70;
        x.beginPath();
        x.moveTo(sx, sy + 30);
        x.bezierCurveTo(sx + 12 * wave(t, 3, i), sy + 18, sx - 12 * wave(t, 3, i), sy + 8, sx, sy);
        x.stroke();
      }
      sunbeam(x, t, { x0: 1000, x1: 1360, y: 300, bx0: 760, bx1: 1380, by: 1000, a: 0.3 });
      dust(x, t, { x: 760, y: 340, w: 600, h: 460, count: 30 });
      finish(x, { lightX: 1180, lightY: 220, vignette: 0.26 });
    },
  },
];
