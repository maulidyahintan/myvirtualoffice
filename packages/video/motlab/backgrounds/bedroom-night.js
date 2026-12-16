// Bedroom at night: bed on the left (Mochi sleeps at its foot, 790/640), bedside lamp, moonlit window right.
import { H, W, TAU, crescent, curtain, curtainRod, ellipse, finish, glow, grain, hgrad, radial, rr, rug, shade, shadow, sky, stars, vgrad, wall, wave, windowPane, woodFloor, skirtingBoard } from './lib.js';

const FLOOR = 800;
const WINDOW = { x: 1248, y: 148, w: 444, h: 364 };

export function bed(x, t, { quilt = ['#8DB8DE', '#6E9CC6'] } = {}) {
  shadow(x, 540, 845, 430, 30, 0.6, '10,10,30');
  // headboard
  rr(x, 124, 470, 76, 390, 26);
  x.fillStyle = hgrad(x, 124, 200, ['#5E4072', '#7A5890', '#4E3462']);
  x.fill();
  // frame and legs
  rr(x, 160, 700, 770, 130, 24);
  x.fillStyle = vgrad(x, 700, 830, ['#7C5A8E', '#563C66']);
  x.fill();
  x.fillStyle = '#3E2A4A';
  for (const lx of [176, 890]) {
    rr(x, lx, 820, 26, 30, 6);
    x.fill();
  }
  // mattress
  rr(x, 170, 600, 750, 120, 30);
  x.fillStyle = vgrad(x, 600, 720, ['#F4EEE2', '#D9D0C0']);
  x.fill();
  // pillow
  rr(x, 196, 548, 230, 96, 44);
  x.fillStyle = radial(x, 290, 570, 10, 160, '#FFFFFF', '#E6DCCB');
  x.fill();
  x.strokeStyle = 'rgba(150,130,110,0.35)';
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(240, 600);
  x.quadraticCurveTo(310, 584, 380, 600);
  x.stroke();
  // quilt draped over the end of the bed, with stitched squares
  x.fillStyle = vgrad(x, 590, 760, quilt);
  x.beginPath();
  x.moveTo(410, 628);
  x.quadraticCurveTo(640, 586, 928, 612);
  x.lineTo(936, 760);
  x.quadraticCurveTo(680, 780, 420, 760);
  x.closePath();
  x.fill();
  x.save();
  x.clip();
  x.strokeStyle = 'rgba(255,255,255,0.22)';
  x.setLineDash([8, 7]);
  x.lineWidth = 2;
  for (let px = 470; px < 940; px += 80) {
    x.beginPath();
    x.moveTo(px, 580);
    x.lineTo(px - 10, 780);
    x.stroke();
  }
  for (let py = 650; py < 780; py += 60) {
    x.beginPath();
    x.moveTo(400, py);
    x.quadraticCurveTo(680, py - 20, 940, py);
    x.stroke();
  }
  x.restore();
  grain(x, 160, 540, 780, 300, 0.07, 21);
}

export function lamp(x, t, on = true) {
  // nightstand
  shadow(x, 1050, 812, 110, 14, 0.5, '10,10,30');
  rr(x, 990, 700, 120, 110, 10);
  x.fillStyle = vgrad(x, 700, 810, ['#B98A5E', '#8A603C']);
  x.fill();
  x.fillStyle = 'rgba(0,0,0,0.18)';
  x.fillRect(1000, 750, 100, 3);
  ellipse(x, 1050, 760, 8, 5, '#E8C35A');
  // lamp
  x.fillStyle = '#7A5A3A';
  x.fillRect(1044, 640, 12, 60);
  ellipse(x, 1050, 700, 30, 7, '#6A4A2E');
  const k = on ? 0.9 + 0.1 * wave(t, 2) : 0;
  x.fillStyle = vgrad(x, 600, 650, on ? ['#FFF1C8', '#FFD98A'] : ['#D9CBB0', '#BBAA8E']);
  x.beginPath();
  x.moveTo(1010, 650);
  x.lineTo(1090, 650);
  x.lineTo(1072, 598);
  x.lineTo(1028, 598);
  x.closePath();
  x.fill();
  if (on) {
    glow(x, 1050, 640, 320, '255,210,130', 0.32 * k);
    glow(x, 1050, 760, 200, '255,210,130', 0.18 * k);
  }
}

export function nightWindow(x, t) {
  windowPane(x, { ...WINDOW, frame: '#E9D8B4', mullionY: false }, (v) => {
    sky(v, ['#0F1638', '#26306A'], WINDOW.y, WINDOW.y + WINDOW.h);
    stars(v, t, { count: 30, seed: 3, top: WINDOW.y, bottom: WINDOW.y + WINDOW.h - 60, left: WINDOW.x, right: WINDOW.x + WINDOW.w });
    crescent(v, 1548, 258, 50);
    // rooftops and a tree in silhouette
    v.fillStyle = '#121a3a';
    v.beginPath();
    v.moveTo(1248, 512);
    v.lineTo(1248, 460);
    v.lineTo(1330, 420);
    v.lineTo(1410, 460);
    v.lineTo(1410, 440);
    v.lineTo(1520, 440);
    v.lineTo(1520, 470);
    v.lineTo(1692, 470);
    v.lineTo(1692, 512);
    v.fill();
    v.fillStyle = 'rgba(255,217,138,0.8)';
    v.fillRect(1300, 470, 22, 18);
    v.fillRect(1560, 482, 18, 16);
  });
}

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#3A4778', light: '#4B5A90', dark: '#2A345E', lightX: 0.75, pattern: true });
      skirtingBoard(x, FLOOR, '#2C2A4E');
      woodFloor(x, FLOOR, { near: '#6A5478', far: '#4A3C5C', plank: 130 });
      rug(x, 1180, 930, 420, 64, { base: '#7C6AA8', border: '#E9D8B4', accent: '#4C3E78' });
      // moonlight from the window on the floor
      x.save();
      x.globalCompositeOperation = 'screen';
      x.fillStyle = vgrad(x, 520, 1080, ['rgba(160,180,255,0.22)', 'rgba(160,180,255,0)']);
      x.beginPath();
      x.moveTo(1248, 520);
      x.lineTo(1692, 520);
      x.lineTo(1820, 1080);
      x.lineTo(1060, 1080);
      x.fill();
      x.restore();
    },
  },
  { moving: nightWindow },
  {
    moving(x, t) {
      curtainRod(x, 1170, 1770, 120, '#C9B48C');
      curtain(x, t, { left: 1180, top: 126, width: 130, height: 430, color: '#A77BBE' });
      curtain(x, t, { left: 1630, top: 126, width: 130, height: 430, color: '#A77BBE', phase: 1.9 });
    },
  },
  { still: (x) => bed(x) },
  {
    moving(x, t) {
      lamp(x, t);
      finish(x, { lightX: 1050, lightY: 640, warm: '255,200,120', warmA: 0.12, vignette: 0.42 });
    },
  },
];
