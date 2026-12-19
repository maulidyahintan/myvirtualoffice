// Seaside: bright sky, layered waves rolling, a small sailboat bobbing, sandy beach in front.
import { H, W, TAU, clouds, finish, grain, rng, shadow, sky, sun, vgrad, wave } from './lib.js';

function sea(x, t, y, color, phase, amp) {
  const shift = wave(t, 1, phase) * 30;
  x.fillStyle = vgrad(x, y - amp, y + 200, [color[0], color[1]]);
  x.beginPath();
  x.moveTo(-60, H);
  x.lineTo(-60, y);
  for (let px = -60; px <= W + 60; px += 120) x.quadraticCurveTo(px + 30 + shift, y - amp * (0.6 + 0.4 * wave(t, 2, px * 0.01 + phase)), px + 60 + shift, y);
  x.lineTo(W + 60, H);
  x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.35)';
  x.lineWidth = 3;
  x.beginPath();
  for (let px = -60; px <= W + 60; px += 120) {
    x.moveTo(px + 20 + shift, y - 2);
    x.quadraticCurveTo(px + 30 + shift, y - amp * 0.5, px + 50 + shift, y - 2);
  }
  x.stroke();
}

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#79C6EE', '#C7E9F8', '#EAF8FD'], 0, 600);
      sun(x, 400, 220, 80);
      clouds(x, t, [{ x: 900, y: 160, s: 0.7 }, { x: 1500, y: 220, s: 0.5 }]);
      sea(x, t, 560, ['#6DC0E6', '#3E9ED3'], 0, 16);
      // sailboat
      const bx = 1300 + wave(t, 1) * 20, by = 590 + wave(t, 3) * 6;
      x.save();
      x.translate(bx, by);
      x.rotate(wave(t, 3, 1) * 0.04);
      x.fillStyle = vgrad(x, 0, 30, ['#C58B5B', '#8E5E36']);
      x.beginPath();
      x.moveTo(-70, 0);
      x.lineTo(70, 0);
      x.lineTo(50, 30);
      x.lineTo(-50, 30);
      x.fill();
      x.strokeStyle = '#6B4A30';
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(0, -120);
      x.stroke();
      x.fillStyle = vgrad(x, -116, -10, ['#FFFFFF', '#E6EEF2']);
      x.beginPath();
      x.moveTo(6, -116);
      x.lineTo(70, -10);
      x.lineTo(6, -10);
      x.fill();
      x.restore();
      sea(x, t, 660, ['#4EAAD8', '#2C86C0'], 1.5, 22);
      sea(x, t, 780, ['#3A94C8', '#1F6FA6'], 3, 28);
      // foam on the shore and the sand
      x.fillStyle = vgrad(x, 880, H, ['#F6E4BC', '#EDD3A0']);
      x.beginPath();
      x.moveTo(0, 920);
      x.quadraticCurveTo(600, 880 + wave(t, 2) * 10, 1200, 930);
      x.quadraticCurveTo(1560, 950, W, 900);
      x.lineTo(W, H);
      x.lineTo(0, H);
      x.fill();
      x.strokeStyle = `rgba(255,255,255,${0.6 + 0.2 * wave(t, 2)})`;
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(0, 918);
      x.quadraticCurveTo(600, 878 + wave(t, 2) * 10, 1200, 928);
      x.quadraticCurveTo(1560, 948, W, 898);
      x.stroke();
      grain(x, 0, 900, W, 180, 0.08, 5);
      finish(x, { lightX: 400, lightY: 220, warm: '255,240,200', warmA: 0.14, vignette: 0.22 });
    },
  },
];
