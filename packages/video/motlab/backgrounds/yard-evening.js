// The yard just after maghrib: glowing western sky, a thin new crescent (hilal) at 640/330, lit windows.
import { H, W, TAU, crescent, finish, glow, grass, ground, sky, stars, tree, vgrad } from './lib.js';
import { fence, house } from './yard.js';

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#1E2752', '#3F4386', '#9A6A9C', '#F2A36B'], 0, 800);
      glow(x, 700, 760, 700, '255,170,110', 0.3);
      stars(x, t, { count: 24, seed: 9, bottom: 300 });
      crescent(x, 640, 330, 64, 0.32, '#FFF1B8');
    },
  },
  {
    still(x) {
      house(x, { wall: '#8C7A8E', roof: '#7A3E48', door: '#5A3E33', windowGlass: ['#FFE6A6', '#FFC870'], lit: true });
      fence(x, '#C9C0D2', '#A89DB4');
      ground(x, 800, { far: '#2F5A3C', near: '#3E6A4C', speckle: 'rgba(10,30,15,0.2)' });
      x.fillStyle = vgrad(x, 800, H, ['#7A705E', '#8E8270']);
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
      tree(x, t, 280, 820, { scale: 1.2, seed: 6, sway: 3, trunk: '#4A3428', leaf: ['#284A34', '#2F5A3C', '#376544', '#40704C'] });
      grass(x, t, 830, { count: 260, color: '#2A4A34', light: '#3D6A48' });
      finish(x, { lightX: 640, lightY: 700, warm: '255,170,110', warmA: 0.14, vignette: 0.4 });
    },
  },
];
