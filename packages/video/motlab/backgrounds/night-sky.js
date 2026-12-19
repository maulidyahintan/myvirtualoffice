// Night sky over the dunes: many stars, a big crescent, fireflies, a shooting star now and then.
import { H, W, TAU, crescent, cycle, finish, glow, hill, rng, sky, stars, wave } from './lib.js';

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#0E1433', '#1E2758', '#3B3F7A'], 0, 900);
      glow(x, 960, 900, 900, '120,110,200', 0.18);
      stars(x, t, { count: 140, seed: 11, bottom: 760 });
      crescent(x, 1500, 230, 90);
      // a shooting star once per loop
      const k = cycle(t, 1, 0.2);
      if (k < 0.12) {
        const p = k / 0.12, sx = 300 + p * 500, sy = 120 + p * 160;
        const g = x.createLinearGradient(sx - 120, sy - 40, sx, sy);
        g.addColorStop(0, 'rgba(255,248,225,0)');
        g.addColorStop(1, `rgba(255,248,225,${1 - p})`);
        x.strokeStyle = g;
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(sx - 120, sy - 40);
        x.lineTo(sx, sy);
        x.stroke();
      }
      hill(x, [820, 760, 830, 790, 800], 760, H, ['#2C2A55', '#1E1C40']);
      hill(x, [920, 880, 930, 900, 910], 880, H, ['#232046', '#17152F']);
      const r = rng(2);
      for (let i = 0; i < 12; i++) {
        const fx = r() * W + wave(t, 1, r() * TAU) * 40, fy = 600 + r() * 360 + wave(t, 2, r() * TAU) * 20, a = 0.4 + 0.5 * (0.5 + 0.5 * wave(t, 3, i));
        glow(x, fx, fy, 22, '220,255,150', a * 0.6);
        x.fillStyle = `rgba(240,255,190,${a})`;
        x.beginPath();
        x.arc(fx, fy, 3, 0, TAU);
        x.fill();
      }
      finish(x, { lightX: 1500, lightY: 230, warm: '255,240,190', warmA: 0.08, vignette: 0.38 });
    },
  },
];
