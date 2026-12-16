// Classroom: green chalkboard in the middle, wall clock left, sunny window right, desks at the back.
import { H, W, TAU, clouds, dust, finish, grain, hgrad, rr, shadow, sky, sunbeam, tree, vgrad, wall, wainscot, woodFloor, windowPane } from './lib.js';

const FLOOR = 780;

function desk(x, left) {
  shadow(x, left + 130, 812, 160, 12, 0.4);
  rr(x, left, 638, 260, 30, 8);
  x.fillStyle = vgrad(x, 638, 668, ['#E2AD72', '#B98050']);
  x.fill();
  x.fillStyle = '#8A5E3A';
  x.fillRect(left + 20, 668, 18, 142);
  x.fillRect(left + 222, 668, 18, 142);
}

export const layers = [
  {
    still(x) {
      wall(x, { bottom: FLOOR, base: '#FAEDD5', light: '#FFF6E6', dark: '#EEDCBC', lightX: 0.8, pattern: false });
      wainscot(x, FLOOR, { panel: '#9FC6B8', rail: '#7FAE9E', skirting: '#6E9A8A', height: 150 });
      woodFloor(x, FLOOR, { near: '#D6AE80', far: '#B88E62', plank: 140 });
      // chalkboard
      x.save();
      x.shadowColor = 'rgba(60,35,15,0.35)';
      x.shadowBlur = 24;
      x.shadowOffsetY = 12;
      rr(x, 552, 122, 816, 416, 20);
      x.fillStyle = '#9C6E46';
      x.fill();
      x.restore();
      rr(x, 570, 140, 780, 380, 10);
      x.fillStyle = vgrad(x, 140, 520, ['#356A58', '#264F42']);
      x.fill();
      grain(x, 570, 140, 780, 380, 0.14, 9);
      x.strokeStyle = 'rgba(244,241,230,0.85)';
      x.lineWidth = 7;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(640, 250);
      x.quadraticCurveTo(680, 200, 720, 250);
      x.quadraticCurveTo(760, 300, 800, 250);
      x.stroke();
      x.font = '800 72px Fredoka, Nunito, sans-serif';
      x.fillStyle = 'rgba(244,241,230,0.9)';
      x.textAlign = 'center';
      x.fillText('1 + 2 = 3', 960, 340);
      x.strokeStyle = 'rgba(245,200,66,0.9)';
      x.lineWidth = 6;
      x.beginPath();
      x.arc(1220, 420, 34, 0, TAU);
      x.stroke();
      rr(x, 596, 528, 728, 16, 6);
      x.fillStyle = '#9C6E46';
      x.fill();
      x.fillStyle = '#F4F1E6';
      x.fillRect(700, 516, 40, 10);
      desk(x, 180);
      desk(x, 1500);
    },
  },
  {
    moving(x, t) {
      windowPane(x, { x: 1480, y: 170, w: 320, h: 300, mullionY: false }, (v) => {
        sky(v, ['#86C8EC', '#E2F4FB'], 170, 470);
        clouds(v, t, [{ x: 1540, y: 230, s: 0.35 }]);
        tree(v, t, 1700, 500, { scale: 0.5, seed: 12, sway: 8 });
      });
      // wall clock
      shadow(x, 268, 232, 80, 80, 0.25);
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc(260, 220, 70, 0, TAU);
      x.fill();
      x.strokeStyle = '#E07A5F';
      x.lineWidth = 12;
      x.stroke();
      x.strokeStyle = '#2E2A3B';
      x.lineCap = 'round';
      const a = (t / 12) * TAU;
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(260, 220);
      x.lineTo(260 + Math.sin(a) * 44, 220 - Math.cos(a) * 44);
      x.stroke();
      x.lineWidth = 9;
      x.beginPath();
      x.moveTo(260, 220);
      x.lineTo(288, 220);
      x.stroke();
      sunbeam(x, t, { x0: 1480, x1: 1800, y: 470, bx0: 1200, bx1: 1820, by: 1000, a: 0.32 });
      dust(x, t, { x: 1300, y: 480, w: 500, h: 360, count: 26 });
      finish(x, { lightX: 1640, lightY: 320, vignette: 0.26 });
    },
  },
];
