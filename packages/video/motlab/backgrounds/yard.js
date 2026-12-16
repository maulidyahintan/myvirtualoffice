// The family's yard by day: the house on the right, a white picket fence, a mango tree, flowers on the lawn.
import { H, W, TAU, bush, clouds, ellipse, finish, flowers, grain, grass, ground, hgrad, rr, shade, shadow, sky, sun, tree, vgrad } from './lib.js';

/** The house at 1180..1780 with door at 1420..1550 (same as the drawn yard). */
export function house(x, { wall = '#F6E1C3', roof = '#D9634F', door = '#9A6B47', windowGlass = ['#BFE3F5', '#E8F6FC'], lit = false } = {}) {
  shadow(x, 1480, 765, 340, 20, 0.35);
  x.fillStyle = hgrad(x, 1180, 1780, [shade(wall, -0.06), wall, shade(wall, -0.1)]);
  x.fillRect(1180, 330, 600, 430);
  x.strokeStyle = 'rgba(120,80,40,0.08)';
  x.lineWidth = 2;
  for (let y = 350; y < 760; y += 28) {
    x.beginPath();
    x.moveTo(1180, y);
    x.lineTo(1780, y);
    x.stroke();
  }
  x.fillStyle = 'rgba(60,30,10,0.25)';
  x.fillRect(1180, 330, 600, 26);
  x.fillStyle = vgrad(x, 140, 350, [shade(roof, 0.1), shade(roof, -0.15)]);
  x.beginPath();
  x.moveTo(1130, 350);
  x.lineTo(1480, 140);
  x.lineTo(1830, 350);
  x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.12)';
  for (let k = 1; k < 8; k++) {
    x.beginPath();
    x.moveTo(1130 + k * 44, 350 - k * 26.4);
    x.lineTo(1830 - k * 44, 350 - k * 26.4);
    x.stroke();
  }
  rr(x, 1420, 540, 130, 220, 10);
  x.fillStyle = vgrad(x, 540, 760, [shade(door, 0.1), shade(door, -0.15)]);
  x.fill();
  rr(x, 1436, 560, 98, 80, 6);
  x.strokeStyle = 'rgba(0,0,0,0.18)';
  x.lineWidth = 3;
  x.stroke();
  ellipse(x, 1530, 650, 8, 8, '#E8B04A');
  for (const wx of [1240, 1610]) {
    if (lit) {
      const g = x.createRadialGradient(wx + 65, 485, 10, wx + 65, 485, 140);
      g.addColorStop(0, 'rgba(255,217,138,0.4)');
      g.addColorStop(1, 'rgba(255,217,138,0)');
      x.fillStyle = g;
      x.fillRect(wx - 80, 360, 290, 260);
    }
    rr(x, wx, 430, 130, 110, 8);
    x.fillStyle = vgrad(x, 430, 540, windowGlass);
    x.fill();
    x.strokeStyle = lit ? '#D9CBB8' : '#FFFFFF';
    x.lineWidth = 10;
    x.stroke();
    x.fillStyle = lit ? '#D9CBB8' : '#FFFFFF';
    x.fillRect(wx + 61, 430, 8, 110);
  }
  grain(x, 1130, 140, 700, 620, 0.04, 8);
}

export function fence(x, color = '#FFFFFF', edge = '#E2D6C2') {
  for (let i = 0; i < 36; i++) {
    const px = i * 56 - 10;
    x.fillStyle = hgrad(x, px, px + 40, [color, shade(color.length === 7 ? color : '#FFFFFF', -0.06)]);
    x.beginPath();
    x.moveTo(px, 820);
    x.lineTo(px, 690);
    x.lineTo(px + 20, 670);
    x.lineTo(px + 40, 690);
    x.lineTo(px + 40, 820);
    x.fill();
    x.strokeStyle = edge;
    x.lineWidth = 3;
    x.stroke();
  }
  x.fillStyle = color;
  x.fillRect(0, 718, W, 18);
  x.fillStyle = 'rgba(0,0,0,0.08)';
  x.fillRect(0, 734, W, 4);
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#82C8EE', '#C3E6F8', '#EAF7FD'], 0, 800);
      sun(x, 900, 150, 60);
      clouds(x, t, [{ x: 500, y: 140, s: 0.7 }, { x: 1400, y: 110, s: 0.45 }]);
    },
  },
  {
    still(x) {
      house(x);
      fence(x);
      ground(x, 800, { far: '#86C670', near: '#9CD488' });
      x.fillStyle = vgrad(x, 800, H, ['#E2D2B4', '#EDE0C6']);
      x.beginPath();
      x.moveTo(1460, 800);
      x.lineTo(1520, 800);
      x.lineTo(1600, H);
      x.lineTo(1400, H);
      x.fill();
    },
  },
  {
    moving(x, t) {
      tree(x, t, 280, 820, { scale: 1.2, seed: 6, sway: 4, fruit: '#F2B33A' });
      grass(x, t, 830, { count: 300 });
      flowers(x, t, [640, 820, 1000].map((fx, i) => ({ x: fx, y: 880 + (i % 2) * 30, color: i % 2 ? '#F7A6C1' : '#FFD36E' })));
      bush(x, t, 1140, 790, 160, { seed: 2 });
      finish(x, { lightX: 900, lightY: 150, warm: '255,240,200', warmA: 0.16, vignette: 0.22 });
    },
  },
];
