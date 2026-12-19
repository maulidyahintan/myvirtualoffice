// The mosque in the late afternoon: warm sky, dome and minaret, arched windows, a path to the door.
import { H, W, TAU, bush, clouds, finish, glow, grain, ground, hgrad, rr, shadow, sky, sun, tree, vgrad, grass } from './lib.js';

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#F4B98C', '#F8D3AE', '#FCE8D2'], 0, 760);
      sun(x, 380, 300, 70, '255,214,150');
      clouds(x, t, [{ x: 200, y: 160, s: 0.7 }, { x: 1100, y: 120, s: 0.5 }], { color: '255,236,220', shadowColor: '230,180,170' });
    },
  },
  {
    still(x) {
      // minaret
      shadow(x, 1535, 742, 90, 12, 0.35);
      x.fillStyle = hgrad(x, 1500, 1570, ['#E2D6BE', '#F6EEDD', '#D6C8AC']);
      x.fillRect(1500, 170, 70, 570);
      rr(x, 1488, 330, 94, 22, 4);
      x.fillStyle = '#D2C2A2';
      x.fill();
      rr(x, 1488, 520, 94, 18, 4);
      x.fill();
      x.fillStyle = vgrad(x, 90, 180, ['#4FA08A', '#2F7462']);
      x.beginPath();
      x.moveTo(1488, 180);
      x.quadraticCurveTo(1535, 60, 1582, 180);
      x.fill();
      x.fillStyle = '#E8B04A';
      x.beginPath();
      x.arc(1535, 76, 9, 0, TAU);
      x.fill();
      // main hall
      shadow(x, 1010, 742, 520, 20, 0.4);
      x.fillStyle = hgrad(x, 560, 1460, ['#E6DCC8', '#F7F0E2', '#DCCFB4']);
      x.fillRect(560, 440, 900, 300);
      x.fillStyle = '#D9CBB0';
      x.fillRect(560, 440, 900, 16);
      // dome
      x.fillStyle = (() => {
        const g = x.createRadialGradient(920, 260, 20, 1010, 380, 320);
        g.addColorStop(0, '#6CC0A8');
        g.addColorStop(1, '#2C6E5C');
        return g;
      })();
      x.beginPath();
      x.moveTo(720, 450);
      x.quadraticCurveTo(1010, 120, 1300, 450);
      x.fill();
      x.strokeStyle = '#E8B04A';
      x.lineWidth = 8;
      x.beginPath();
      x.moveTo(1010, 210);
      x.lineTo(1010, 150);
      x.stroke();
      x.fillStyle = '#E8B04A';
      x.beginPath();
      x.arc(1010, 140, 14, 0, TAU);
      x.fill();
      // arched windows and the door
      for (const wx of [640, 820, 1180, 1360]) {
        x.beginPath();
        x.moveTo(wx, 700);
        x.lineTo(wx, 560);
        x.quadraticCurveTo(wx + 40, 500, wx + 80, 560);
        x.lineTo(wx + 80, 700);
        x.fillStyle = vgrad(x, 500, 700, ['#7EC4D8', '#4E8FA6']);
        x.fill();
        x.strokeStyle = '#C9B48C';
        x.lineWidth = 5;
        x.stroke();
      }
      x.beginPath();
      x.moveTo(955, 740);
      x.lineTo(955, 590);
      x.quadraticCurveTo(1010, 520, 1065, 590);
      x.lineTo(1065, 740);
      x.fillStyle = vgrad(x, 520, 740, ['#9A7350', '#6E4E32']);
      x.fill();
      grain(x, 560, 170, 1040, 570, 0.04, 4);
      ground(x, 740, { far: '#D2BE98', near: '#E6D6B6', speckle: 'rgba(120,90,50,0.12)' });
      x.fillStyle = vgrad(x, 740, H, ['#EEE0C4', '#F6ECD6']);
      x.beginPath();
      x.moveTo(955, 740);
      x.lineTo(1065, 740);
      x.lineTo(1180, H);
      x.lineTo(840, H);
      x.fill();
    },
  },
  {
    moving(x, t) {
      tree(x, t, 260, 780, { scale: 0.9, seed: 21, sway: 4 });
      bush(x, t, 480, 760, 200, { seed: 3 });
      bush(x, t, 1720, 770, 260, { seed: 8 });
      finish(x, { lightX: 380, lightY: 300, warm: '255,200,150', warmA: 0.2, vignette: 0.26 });
    },
  },
];
