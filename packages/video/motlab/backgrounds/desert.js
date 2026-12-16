// Desert: warm sky with a big sun, sand dunes with ripples, date palms swaying.
import { H, W, TAU, clouds, finish, grain, hill, rng, shadow, sky, sun, vgrad, wave } from './lib.js';

function palm(x, t, cx, baseY, scale = 1) {
  const s = scale, sway = wave(t, 1, cx) * 4 * s;
  shadow(x, cx + 40, baseY, 120 * s, 14 * s, 0.3, '120,70,20');
  x.strokeStyle = '#8C6440';
  x.lineWidth = 22 * s;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(cx, baseY);
  x.quadraticCurveTo(cx - 14 * s, baseY - 140 * s, cx + 10 * s + sway, baseY - 250 * s);
  x.stroke();
  x.strokeStyle = 'rgba(80,50,20,0.35)';
  x.lineWidth = 3;
  for (let k = 1; k < 10; k++) {
    const y = baseY - k * 25 * s;
    x.beginPath();
    x.moveTo(cx - 10 * s, y);
    x.lineTo(cx + 10 * s, y - 4);
    x.stroke();
  }
  const top = [cx + 10 * s + sway, baseY - 250 * s];
  for (const [i, a] of [-160, -120, -80, -40, -10, 20, 200].entries()) {
    const ang = ((a + wave(t, 1, i) * 4) * Math.PI) / 180, len = 150 * s;
    const ex = top[0] + Math.cos(ang) * len, ey = top[1] + Math.sin(ang) * len * 0.6 + 50 * s;
    x.strokeStyle = i % 2 ? '#5E9B4E' : '#4C8840';
    x.lineWidth = 16 * s;
    x.beginPath();
    x.moveTo(top[0], top[1]);
    x.quadraticCurveTo((top[0] + ex) / 2, top[1] - 30 * s, ex, ey);
    x.stroke();
  }
  for (const d of [-12, 8]) {
    x.fillStyle = '#B5652E';
    x.beginPath();
    x.arc(top[0] + d * s, top[1] + 18 * s, 10 * s, 0, TAU);
    x.fill();
  }
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#F5B97A', '#F9D6A2', '#FDEBCB'], 0, 760);
      sun(x, 1450, 260, 110, '255,231,166');
      clouds(x, t, [{ x: 300, y: 180, s: 0.5 }], { color: '255,244,226', shadowColor: '240,210,180' });
      hill(x, [700, 610, 690, 640, 680], 600, 900, ['#EFC892', '#E2B074']);
      hill(x, [820, 760, 830, 790, 800], 740, H, ['#E8B87C', '#D9A466']);
      const r = rng(4);
      x.strokeStyle = 'rgba(160,100,40,0.18)';
      x.lineWidth = 2;
      for (let i = 0; i < 60; i++) {
        const y = 840 + r() * 230, x0 = r() * W;
        x.beginPath();
        x.moveTo(x0, y);
        x.quadraticCurveTo(x0 + 60, y - 8, x0 + 120, y);
        x.stroke();
      }
      grain(x, 0, 700, W, 380, 0.05, 3);
      palm(x, t, 260, 740, 1.1);
      palm(x, t, 1660, 770, 1);
      finish(x, { lightX: 1450, lightY: 260, warm: '255,220,160', warmA: 0.2, vignette: 0.24 });
    },
  },
];
