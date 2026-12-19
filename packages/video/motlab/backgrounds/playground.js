// Playground: swings, a slide and a seesaw on the lawn, a sandpit, trees at the back.
import { H, W, TAU, bush, clouds, ellipse, finish, flowers, grass, ground, grain, hgrad, rr, shadow, sky, sun, tree, vgrad, wave } from './lib.js';

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#7ECBF2', '#BFE6F8', '#E6F6FC'], 0, 780);
      sun(x, 260, 150, 64);
      clouds(x, t, [{ x: 800, y: 130, s: 0.7 }, { x: 1500, y: 220, s: 0.5 }]);
      for (const [i, px] of [120, 420, 1560, 1840].entries()) tree(x, t, px, 780, { scale: 0.75 + (i % 2) * 0.1, seed: 50 + i, sway: 3 });
    },
  },
  {
    still(x) {
      ground(x, 760, { far: '#86C670', near: '#9CD488' });
      shadow(x, 980, 850, 320, 56, 0.25);
      x.fillStyle = vgrad(x, 790, 890, ['#F2D59A', '#E6C27E']);
      x.beginPath();
      x.ellipse(980, 840, 300, 50, 0, 0, TAU);
      x.fill();
      x.strokeStyle = '#C9A060';
      x.lineWidth = 8;
      x.stroke();
      grain(x, 680, 790, 600, 100, 0.15, 3);
      // slide
      shadow(x, 1400, 772, 200, 14, 0.35);
      for (const px of [1240, 1340]) {
        x.fillStyle = hgrad(x, px, px + 20, ['#3A6EAE', '#6E9EDC', '#3A6EAE']);
        x.fillRect(px, 420, 20, 340);
      }
      for (const y of [480, 560, 640, 720]) {
        x.fillStyle = '#3A6EAE';
        x.fillRect(1240, y, 120, 10);
      }
      rr(x, 1230, 400, 140, 30, 8);
      x.fillStyle = '#F28C6B';
      x.fill();
      x.fillStyle = vgrad(x, 420, 770, ['#F8D468', '#E0AE2A']);
      x.beginPath();
      x.moveTo(1360, 420);
      x.quadraticCurveTo(1420, 430, 1470, 600);
      x.quadraticCurveTo(1500, 720, 1580, 750);
      x.lineTo(1580, 770);
      x.quadraticCurveTo(1480, 760, 1450, 640);
      x.quadraticCurveTo(1410, 470, 1360, 450);
      x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.5)';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(1370, 432);
      x.quadraticCurveTo(1430, 450, 1462, 610);
      x.stroke();
      // swing frame
      shadow(x, 660, 772, 220, 14, 0.35);
      x.strokeStyle = '#D9634F';
      x.lineWidth = 18;
      x.lineJoin = 'round';
      x.beginPath();
      x.moveTo(480, 760);
      x.lineTo(560, 380);
      x.lineTo(640, 760);
      x.moveTo(840, 760);
      x.lineTo(760, 380);
      x.lineTo(680, 760);
      x.stroke();
      rr(x, 550, 370, 220, 22, 8);
      x.fillStyle = '#C24F3C';
      x.fill();
      // seesaw base
      x.fillStyle = '#8A6440';
      x.beginPath();
      x.moveTo(200, 770);
      x.lineTo(240, 700);
      x.lineTo(280, 770);
      x.fill();
    },
  },
  {
    moving(x, t) {
      x.save();
      x.translate(660, 392);
      x.rotate((wave(t, 2) * 14 * Math.PI) / 180);
      x.strokeStyle = '#5A4A3A';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(-30, 0);
      x.lineTo(-30, 248);
      x.moveTo(30, 0);
      x.lineTo(30, 248);
      x.stroke();
      rr(x, -48, 244, 96, 16, 6);
      x.fillStyle = '#F5C842';
      x.fill();
      x.restore();
      x.save();
      x.translate(240, 700);
      x.rotate((wave(t, 1) * 8 * Math.PI) / 180);
      rr(x, -180, -10, 360, 20, 8);
      x.fillStyle = vgrad(x, -10, 10, ['#6CC08A', '#4A9A6A']);
      x.fill();
      x.fillStyle = '#3E8A5C';
      x.fillRect(-160, -40, 14, 34);
      x.fillRect(146, -40, 14, 34);
      x.restore();
      bush(x, t, 1760, 790, 220, { seed: 12 });
      grass(x, t, 780, { count: 280 });
      flowers(x, t, [880, 1100, 1700].map((fx, i) => ({ x: fx, y: 940 + (i % 2) * 30, color: i % 2 ? '#F7A6C1' : '#FFD36E' })));
      finish(x, { lightX: 260, lightY: 150, warm: '255,240,200', warmA: 0.16, vignette: 0.22 });
    },
  },
];
