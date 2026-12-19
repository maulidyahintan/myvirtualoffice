// In front of the family's house: porch with the doorway (the door panel is drawn on top by the video so it can
// open: 800..1020 x 400..840), a window with curtains, a wall lamp, a shoe rack, plants and the doormat.
import { H, W, TAU, ellipse, finish, glow, grain, hgrad, pottedPlant, rr, shade, shadow, vgrad, wave, sky, clouds } from './lib.js';

const PORCH = 840;
const DOOR = { left: 800, right: 1020, top: 400, bottom: PORCH };

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#9CD4F2', '#D8F0FB'], 0, 130);
    },
  },
  {
    still(x) {
      // wall with wooden siding
      x.fillStyle = hgrad(x, 0, W, ['#EBD6B0', '#F6E6C8', '#F9EBD0', '#EBD6B0']);
      x.fillRect(0, 110, W, PORCH - 110);
      for (let i = 0; i < 16; i++) {
        x.fillStyle = 'rgba(170,130,80,0.22)';
        x.fillRect(0, 150 + i * 44, W, 3);
        x.fillStyle = 'rgba(255,255,255,0.25)';
        x.fillRect(0, 153 + i * 44, W, 2);
      }
      grain(x, 0, 110, W, PORCH - 110, 0.05, 4);
      // roof eave with its shadow
      x.fillStyle = vgrad(x, 64, 124, ['#C45A46', '#9E4436']);
      x.fillRect(0, 64, W, 56);
      x.fillStyle = vgrad(x, 120, 200, ['rgba(60,30,10,0.35)', 'rgba(60,30,10,0)']);
      x.fillRect(0, 120, W, 80);
      // doorway: warm light inside, a glimpse of the living room
      x.fillStyle = vgrad(x, DOOR.top, DOOR.bottom, ['#FFE7AE', '#F6C978']);
      x.fillRect(DOOR.left, DOOR.top, DOOR.right - DOOR.left, DOOR.bottom - DOOR.top);
      rr(x, DOOR.left + 60, DOOR.top + 70, 90, 70, 6);
      x.fillStyle = '#2F6F5E';
      x.fill();
      x.strokeStyle = '#E8B04A';
      x.lineWidth = 6;
      x.stroke();
      x.fillStyle = '#E9B97E';
      x.fillRect(DOOR.left, DOOR.bottom - 60, DOOR.right - DOOR.left, 60);
      x.fillStyle = hgrad(x, DOOR.left - 26, DOOR.left, ['#6E4428', '#9A6440']);
      x.fillRect(DOOR.left - 26, DOOR.top, 26, DOOR.bottom - DOOR.top);
      x.fillStyle = hgrad(x, DOOR.right, DOOR.right + 26, ['#9A6440', '#6E4428']);
      x.fillRect(DOOR.right, DOOR.top, 26, DOOR.bottom - DOOR.top);
      rr(x, DOOR.left - 26, DOOR.top - 26, DOOR.right - DOOR.left + 52, 26, 6);
      x.fillStyle = '#8A5A3C';
      x.fill();
      // window with curtains and warm light
      x.save();
      x.shadowColor = 'rgba(60,35,15,0.3)';
      x.shadowBlur = 18;
      x.shadowOffsetY = 8;
      rr(x, 1226, 346, 388, 308, 14);
      x.fillStyle = '#FFFFFF';
      x.fill();
      x.restore();
      x.fillStyle = vgrad(x, 360, 640, ['#FFF0C8', '#F6CC80']);
      x.fillRect(1240, 360, 360, 280);
      x.fillStyle = '#E8A87C';
      x.beginPath();
      x.moveTo(1240, 360);
      x.quadraticCurveTo(1300, 480, 1256, 640);
      x.lineTo(1240, 640);
      x.fill();
      x.beginPath();
      x.moveTo(1600, 360);
      x.quadraticCurveTo(1540, 480, 1584, 640);
      x.lineTo(1600, 640);
      x.fill();
      x.fillStyle = '#FFFFFF';
      x.fillRect(1415, 360, 10, 280);
      rr(x, 1214, 650, 412, 18, 6);
      x.fill();
      // shoe rack with shoes left outside
      shadow(x, 430, 842, 160, 12, 0.4);
      x.fillStyle = '#7A5236';
      x.fillRect(300, 720, 14, 120);
      x.fillRect(546, 720, 14, 120);
      for (const y of [720, 780]) {
        rr(x, 300, y, 260, 16, 4);
        x.fillStyle = vgrad(x, y, y + 16, ['#B07E52', '#8A5E3A']);
        x.fill();
      }
      for (const [i, sx] of [330, 400, 470].entries()) {
        const c = ['#5B8FD1', '#F2F2EE', '#E06A6A'][i];
        x.fillStyle = vgrad(x, 696, 720, [shade(c, 0.2), shade(c, -0.15)]);
        x.beginPath();
        x.ellipse(sx + 20, 710, 30, 12, 0, 0, TAU);
        x.fill();
      }
      // porch floor and doormat
      x.fillStyle = vgrad(x, PORCH, H, ['#CDBB98', '#E2D2B2']);
      x.fillRect(0, PORCH, W, H - PORCH);
      for (let i = 0; i < 14; i++) {
        x.fillStyle = 'rgba(150,120,80,0.35)';
        x.beginPath();
        x.moveTo(i * 150, PORCH);
        x.lineTo(i * 150 + 3, PORCH);
        x.lineTo(960 + (i * 150 - 960) * 1.5 + 3, H);
        x.lineTo(960 + (i * 150 - 960) * 1.5, H);
        x.fill();
      }
      x.fillStyle = vgrad(x, PORCH, PORCH + 40, ['rgba(60,35,15,0.35)', 'rgba(60,35,15,0)']);
      x.fillRect(0, PORCH, W, 40);
      rr(x, DOOR.left - 60, DOOR.bottom - 6, DOOR.right - DOOR.left + 120, 22, 6);
      x.fillStyle = '#B9AE9B';
      x.fill();
      rr(x, DOOR.left - 20, PORCH + 18, DOOR.right - DOOR.left + 40, 46, 10);
      x.fillStyle = vgrad(x, PORCH + 18, PORCH + 64, ['#D29A64', '#B27A48']);
      x.fill();
      rr(x, DOOR.left - 8, PORCH + 28, DOOR.right - DOOR.left + 16, 26, 6);
      x.strokeStyle = '#A06A3E';
      x.lineWidth = 4;
      x.stroke();
      grain(x, DOOR.left - 20, PORCH + 18, DOOR.right - DOOR.left + 40, 46, 0.2, 2);
    },
  },
  {
    moving(x, t) {
      // wall lamp
      glow(x, 1095, 460, 170, '255,229,154', 0.3 + 0.03 * wave(t, 2));
      rr(x, 1078, 430, 34, 60, 10);
      x.fillStyle = vgrad(x, 430, 490, ['#FFF2C0', '#FFD97A']);
      x.fill();
      x.strokeStyle = '#8A5A3C';
      x.lineWidth = 5;
      x.stroke();
      pottedPlant(x, t, 680, PORCH, { size: 0.9, seed: 31 });
      pottedPlant(x, t, 1720, PORCH, { size: 0.9, seed: 32 });
      finish(x, { lightX: 910, lightY: 600, warm: '255,225,160', warmA: 0.12, vignette: 0.26 });
    },
  },
];
