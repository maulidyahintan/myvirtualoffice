// Dawn (Subuh): deep blue to rose sky with the last stars, the sun rising behind hills, a mosque in silhouette.
import { H, W, TAU, finish, glow, hill, sky, stars, sun, vgrad, wave } from './lib.js';

export const layers = [
  {
    moving(x, t) {
      sky(x, ['#2E3A7C', '#5A4F94', '#C98BB5', '#FFC48A', '#FFE6B8'], 0, 860);
      stars(x, t, { count: 50, seed: 5, bottom: 340 });
      glow(x, 960, 760, 700, '255,214,150', 0.45 + 0.05 * wave(t, 1));
      sun(x, 960, 770, 150, '255,226,154');
      hill(x, [760, 710, 770, 730, 740], 700, H, ['#5C6E9E', '#4A5A88']);
      // mosque silhouette with lit windows
      x.fillStyle = '#34416E';
      x.fillRect(1410, 690, 180, 80);
      x.beginPath();
      x.moveTo(1440, 694);
      x.quadraticCurveTo(1500, 610, 1560, 694);
      x.fill();
      x.fillRect(1610, 590, 24, 180);
      x.beginPath();
      x.moveTo(1606, 594);
      x.lineTo(1622, 560);
      x.lineTo(1638, 594);
      x.fill();
      for (const wx of [1432, 1490, 1548]) {
        glow(x, wx + 10, 735, 26, '255,214,138', 0.5);
        x.fillStyle = '#FFD98A';
        x.fillRect(wx, 724, 20, 24);
      }
      hill(x, [860, 810, 870, 850, 850], 800, H, ['#46588A', '#33426E']);
      finish(x, { lightX: 960, lightY: 760, warm: '255,200,150', warmA: 0.16, vignette: 0.32 });
    },
  },
];
