// Example for the animator agent: the eight scenes of "Lelah, ingin menyerah" (the owner chose this cut), one per
// beat. Objects, light and nature only: no living beings.
import { C, H, W, bezier, clamp, ellipse, glow, inOutSine, lerp, line, outBack, outCubic, prog, rect, verse, wordTime } from './lib.js';

const rotateAround = (pts, cx, cy, a) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const shift = (pts, dx, dy, s = 1) => pts.map(([x, y]) => [dx + x * s, dy + y * s]);

const GROUND_Y = 1210;
function ground(g, k, seed = 900) {
  line(g, bezier([-20, GROUND_Y + 30], [300, GROUND_Y - 40], [700, GROUND_Y + 50], [1100, GROUND_Y - 10], 40), k, { seed, width: 5 });
}

/** The date palm: trunk, rings and fronds drawn by `k`, swaying by `sway` radians, dates grown by `dates`. */
function palm(g, t, { k = 1, top = 640, sway = 0.012, dates = 0, shake = 0 } = {}) {
  const baseX = 545, baseY = GROUND_Y + 5;
  const a = sway * Math.sin(t * 1.1) + shake * Math.sin(t * 38) * 0.02;
  const crown = [565, top];
  const R = (pts) => rotateAround(pts, baseX, baseY, a);
  const kt = prog(k, 0, 0.45), kr = prog(k, 0.3, 0.6), kf = prog(k, 0.45, 1);
  line(g, R(bezier([baseX - 32, baseY], [baseX - 30, lerp(baseY, top, 0.4)], [crown[0] - 30, lerp(baseY, top, 0.7)], [crown[0] - 16, top + 10])), kt, { seed: 10 });
  line(g, R(bezier([baseX + 32, baseY], [baseX + 26, lerp(baseY, top, 0.4)], [crown[0] + 14, lerp(baseY, top, 0.7)], [crown[0] + 16, top + 10])), kt, { seed: 20 });
  const rings = Math.floor((baseY - top) / 46);
  for (let i = 1; i < rings; i++) {
    const y = baseY - i * 46, x = lerp(baseX, crown[0], i / rings);
    line(g, R(bezier([x - 26, y], [x - 8, y + 12], [x + 8, y + 12], [x + 26, y], 8)), prog(kr, i / rings - 0.2, i / rings), { seed: 30 + i, width: 4, alpha: 0.8 });
  }
  const fronds = [[-172, 300], [-145, 330], [-118, 300], [-92, 250], [-64, 300], [-36, 330], [-8, 300]];
  fronds.forEach(([deg, len], i) => {
    const r = (deg * Math.PI) / 180, side = Math.cos(r);
    const droop = 70 + 150 * Math.abs(side);
    const p1 = [crown[0] + side * len * 0.35, crown[1] + Math.sin(r) * len * 0.55 - 40];
    const p2 = [crown[0] + side * len * 0.8, crown[1] + Math.sin(r) * len * 0.45];
    const p3 = [crown[0] + side * len, crown[1] + Math.sin(r) * len * 0.15 + droop];
    const frond = R(bezier(crown, p1, p2, p3, 22));
    const kk = prog(kf, i * 0.07, i * 0.07 + 0.5);
    line(g, frond, kk, { seed: 50 + i * 7, width: 5 });
    for (let j = 3; j < 21; j++) {
      if (j / 22 > kk) break;
      const [x, y] = frond[j], [nx, ny] = frond[j + 1];
      const tx = nx - x, ty = ny - y, tl = Math.hypot(tx, ty) || 1;
      const leaf = 52 * (1 - j / 26);
      for (const s2 of [-1, 1]) {
        let vx = (-ty / tl) * s2 * 0.7 + (tx / tl) * 0.35, vy = (tx / tl) * s2 * 0.7 + (ty / tl) * 0.35 + 0.75;
        const vl = Math.hypot(vx, vy); vx /= vl; vy /= vl;
        line(g, [[x, y], [x + vx * leaf * 0.5 + 3, y + vy * leaf * 0.5], [x + vx * leaf, y + vy * leaf]], 1, { seed: 200 + i * 40 + j * 2 + s2, width: 2.5, alpha: 0.7 });
      }
    }
  });
  const rows = [3, 3, 2, 1];
  [[-48, 0], [52, 1]].forEach(([dx, side]) => {
    const stemTop = R([[crown[0] + dx * 0.4, crown[1] + 20]])[0], stemEnd = R([[crown[0] + dx, crown[1] + 70]])[0];
    if (dates > 0) line(g, [stemTop, stemEnd], prog(dates, side * 0.1, side * 0.1 + 0.2), { color: C.gold, width: 4, seed: 300 + side });
    let n = 0;
    rows.forEach((count, row) => {
      for (let c = 0; c < count; c++, n++) {
        const pop = outBack(prog(dates, 0.15 + n * 0.05 + side * 0.1, 0.45 + n * 0.05 + side * 0.1));
        if (pop <= 0) continue;
        const [x, y] = R([[crown[0] + dx + (c - (count - 1) / 2) * 24, crown[1] + 92 + row * 28]])[0];
        g.save(); g.fillStyle = C.gold; g.beginPath(); g.ellipse(x, y, 11 * pop, 15 * pop, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
    });
  });
  return { crown: R([crown])[0], a };
}

/** Grains of sand blown across the dunes. */
function sand(g, t, strength = 1) {
  for (let i = 0; i < 40; i++) {
    const speed = 160 + (i % 7) * 40;
    const x = ((i * 137 + t * speed) % (W + 200)) - 100;
    const y = GROUND_Y - 30 - ((i * 53) % 180) + Math.sin(t * 2 + i) * 8;
    g.fillStyle = `rgba(241,207,160,${0.35 * strength})`;
    g.fillRect(x, y, 14, 2.5);
  }
}

// 1 — hook: a phone battery draining in the dark
function battery(g, t) {
  const push = 1 + 0.06 * (t / 7.5);
  g.save(); g.translate(W / 2, 800); g.scale(push, push); g.translate(-W / 2, -800);
  glow(g, 540, 800, 520, C.glow, 0.18);
  line(g, rect(350, 470, 380, 640), outCubic(prog(t, 0, 0.9)), { seed: 1, width: 8 });
  line(g, rect(475, 420, 130, 50), outCubic(prog(t, 0.5, 1.1)), { seed: 9, width: 8 });
  const drainAt = [null, 4.2, 2.6, 1.3];
  for (let b = 0; b < 4; b++) {
    const y = 1110 - 30 - (b + 1) * 135 + 20;
    const appear = outCubic(prog(t, 0.6 + b * 0.12, 1 + b * 0.12));
    if (b === 0) {
      const low = t > 4.6;
      const blink = low ? (Math.sin(t * 7) > 0 ? 1 : 0.3) : 1;
      g.save(); g.globalAlpha *= appear * blink; g.fillStyle = low ? C.rose : C.gold; g.fillRect(385, y, 310, 112); g.restore();
      continue;
    }
    const shown = 1 - prog(t, drainAt[b], drainAt[b] + 0.25);
    if (shown <= 0) continue;
    g.save(); g.globalAlpha *= appear * shown; g.fillStyle = C.gold; g.fillRect(385, y + 112 * (1 - shown), 310, 112 * shown); g.restore();
  }
  g.restore();
}

// 2 — a lantern that stays lit in the rain
function lantern(g, t, beat) {
  const k = outCubic(prog(t, 0, 1.6));
  const brighter = outCubic(prog(t, beat.phrases.at(-1).start, beat.phrases.at(-1).start + 1));
  const flicker = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3);
  glow(g, 540, 820, 330 + 220 * brighter, C.glow, (0.45 + 0.3 * brighter) * flicker);
  line(g, [[540, 300], [540, 470]], k, { seed: 3, width: 5 });
  line(g, ellipse(540, 470, 24, 18, Math.PI, Math.PI * 2, 12), k, { seed: 4, width: 5 });
  line(g, [[450, 560], [490, 500], [590, 500], [630, 560], [450, 560]], k, { seed: 5 });
  line(g, rect(460, 560, 160, 300), k, { seed: 6 });
  line(g, [[440, 860], [640, 860], [610, 900], [470, 900], [440, 860]], k, { seed: 7 });
  line(g, [[500, 560], [500, 860]], k, { seed: 8, width: 3, alpha: 0.6 });
  line(g, [[580, 560], [580, 860]], k, { seed: 9, width: 3, alpha: 0.6 });
  const f = prog(t, 1.2, 1.8);
  if (f > 0) {
    g.save(); g.globalAlpha *= f; g.fillStyle = C.glow;
    const h = 70 * flicker;
    g.beginPath(); g.moveTo(540, 790 - h); g.bezierCurveTo(575, 760, 570, 800, 540, 812); g.bezierCurveTo(510, 800, 505, 760, 540, 790 - h); g.fill(); g.restore();
  }
  for (let i = 0; i < 70; i++) {
    const x = (i * 97.3) % W, speed = 900 + (i % 5) * 120;
    const y = ((i * 311 + t * speed) % (H * 0.75)) - 60;
    g.strokeStyle = 'rgba(247,241,230,0.28)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 46); g.stroke();
  }
}

// 3 — Maryam 23: a lone palm drawing itself in the wind
function lonePalm(g, t, beat) {
  verse(g, beat, outCubic(prog(t, 0.2, 1.2)), 230);
  ground(g, outCubic(prog(t, 0, 1.2)));
  palm(g, t, { k: inOutSine(prog(t, 0.6, 5.2)), top: 760, sway: 0.02 });
  sand(g, t, 1);
}

// 4 — Maryam 24–25: water runs at its foot, dates appear, the trunk is to be shaken
function spring(g, t, beat) {
  verse(g, beat, outCubic(prog(t, 0, 0.8)), 220);
  ground(g, 1);
  const water = prog(t, wordTime(beat, 2, 1) - 0.3, wordTime(beat, 2, 1) + 1.4);
  const dates = prog(t, wordTime(beat, 2, 2), wordTime(beat, 2, 2) + 1.4);
  const shakeAt = beat.phrases.at(-1).start;
  const shake = clamp(prog(t, shakeAt, shakeAt + 0.3) - prog(t, shakeAt + 2.2, shakeAt + 2.6));
  palm(g, t, { k: 1, top: 780, sway: 0.012, dates, shake });
  for (let w = 0; w < 3; w++) {
    const y = GROUND_Y + 50 + w * 26;
    const pts = Array.from({ length: 50 }, (_, i) => [i * 24 - 40, y + Math.sin(i * 0.5 - t * 3 + w) * 7]);
    line(g, pts, outCubic(water), { color: '#BFD3E6', width: 4, seed: 400 + w * 50, alpha: 0.85 - w * 0.2 });
  }
  if (shake > 0) {
    for (const s of [-1, 1]) line(g, ellipse(545 + s * 70, GROUND_Y - 120, 20, 46, s < 0 ? Math.PI * 0.6 : -Math.PI * 0.4, s < 0 ? Math.PI * 1.4 : Math.PI * 0.4, 10), 1, { color: C.gold, width: 5, seed: 500 + s, alpha: shake });
  }
}

// 5 — "Cukup bergerak sedikit": the sun begins, one date falls
function fallingDate(g, t, beat) {
  const sun = outCubic(prog(t, 0, 9));
  glow(g, 540, GROUND_Y - 60 * sun, 420, C.glow, 0.35 + 0.3 * sun);
  line(g, ellipse(540, GROUND_Y + 10 - 70 * sun, 120, 120, Math.PI, Math.PI * 2, 30), outCubic(prog(t, 0.3, 2)), { color: C.glow, width: 6, seed: 700 });
  ground(g, 1);
  const move = beat.phrases.at(-1).start;
  const shake = clamp(prog(t, move, move + 0.2) - prog(t, move + 1, move + 1.4));
  const { crown, a } = palm(g, t, { k: 1, top: 660, sway: 0.015, dates: 1, shake });
  const fall = prog(t, move + 0.4, move + 1.3);
  if (fall > 0) {
    const bounce = fall < 1 ? fall ** 2 : 1;
    const x = crown[0] - 48 + Math.sin(a) * 10 + 40 * fall;
    const y = lerp(crown[1] + 150, GROUND_Y - 10, bounce) - (fall >= 1 ? Math.abs(Math.sin((t - move - 1.3) * 8)) * 40 * Math.exp(-(t - move - 1.3) * 4) : 0);
    g.fillStyle = C.gold; g.beginPath(); g.ellipse(x, y, 13, 18, 0.3, 0, Math.PI * 2); g.fill();
    const ring = prog(t, move + 1.3, move + 2.4);
    if (ring > 0 && ring < 1) line(g, ellipse(x, GROUND_Y + 5, 30 + 90 * ring, 8 + 20 * ring, 0, Math.PI * 2, 30), 1, { color: C.glow, width: 3, seed: 800, alpha: 1 - ring });
  }
}

// 6 — a feeling that heavy is still heard: waves rise to a light
function heard(g, t, beat) {
  const bright = outCubic(prog(t, beat.phrases.at(-1).start, beat.phrases.at(-1).start + 1.2));
  glow(g, 540, 430, 260 + 200 * bright, C.glow, 0.3 + 0.5 * bright);
  const star = 40 + 30 * bright + 6 * Math.sin(t * 3);
  g.save(); g.fillStyle = C.glow; g.globalAlpha *= 0.7 + 0.3 * bright;
  g.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 === 0 ? star : star * 0.28, an = (i * Math.PI) / 4 - Math.PI / 2; g.lineTo(540 + Math.cos(an) * r, 430 + Math.sin(an) * r); }
  g.closePath(); g.fill(); g.restore();
  line(g, ellipse(540, 1180, 30, 30), outCubic(prog(t, 0, 0.8)), { seed: 600, width: 5 });
  for (let w = 0; w < 9; w++) {
    const life = (t - w * 0.85) / 4.2;
    if (life <= 0 || life >= 1) continue;
    const y = lerp(1140, 520, outCubic(life)), r = lerp(60, 300, life);
    line(g, ellipse(540, y, r, r * 0.35, Math.PI * 1.08, Math.PI * 1.92, 24), 1, { seed: 610 + w * 30, width: 5, alpha: Math.sin(Math.PI * life) });
  }
}

// 7 — one small step: water, a date, wudhu, the prayer mat, each ticked as it is said
const icons = [
  (k) => { line(g7, shift([[-70, -100], [70, -100], [55, 110], [-55, 110], [-70, -100]], ...at7), k, { seed: 1000 }); line(g7, shift(Array.from({ length: 12 }, (_, i) => [-64 + i * 11.6, -20 + Math.sin(i) * 5]), ...at7), k, { seed: 1010, color: '#BFD3E6', width: 4 }); },
  (k) => { line(g7, shift(ellipse(0, 0, 55, 100, -Math.PI / 2, Math.PI * 1.5, 36), ...at7), k, { seed: 1100 }); line(g7, shift(bezier([0, -80], [14, -30], [14, 30], [0, 80], 12), ...at7), k, { seed: 1120, width: 3 }); },
  (k) => { line(g7, shift([...bezier([0, -110], [40, -40], [80, 10], [60, 60], 16), ...bezier([60, 60], [30, 120], [-30, 120], [-60, 60], 16), ...bezier([-60, 60], [-80, 10], [-40, -40], [0, -110], 16)], ...at7), k, { seed: 1200, color: '#BFD3E6' }); },
  (k) => { line(g7, shift(rect(-90, -120, 180, 240), ...at7), k, { seed: 1300 }); line(g7, shift([[-55, 80], [-55, -40], ...ellipse(0, -40, 55, 50, Math.PI, Math.PI * 2, 16), [55, 80]], ...at7), k, { seed: 1320, color: C.gold, width: 4 }); for (let i = 0; i < 7; i++) line(g7, shift([[-75 + i * 25, 120], [-75 + i * 25, 145]], ...at7), k, { seed: 1340 + i, width: 3 }); },
];
let g7, at7;
function steps(g, t, beat) {
  g7 = g;
  const times = [wordTime(beat, 1, 0), wordTime(beat, 1, 1), wordTime(beat, 1, 2), wordTime(beat, 2, 1)];
  const whisper = beat.phrases.at(-1).start;
  const fade = 1 - 0.65 * outCubic(prog(t, whisper, whisper + 0.8));
  const cells = [[330, 560], [750, 560], [330, 990], [750, 990]];
  g.save(); g.globalAlpha *= fade;
  cells.forEach(([x, y], i) => {
    at7 = [x, y, 1];
    line(g, ellipse(x, y, 175, 175), outCubic(prog(t, 0.1 + i * 0.15, 0.9 + i * 0.15)), { seed: 1400 + i, width: 3, alpha: 0.35 });
    icons[i](outCubic(prog(t, times[i] - 0.4, times[i] + 0.6)));
    const tick = outCubic(prog(t, times[i] + 0.4, times[i] + 0.8));
    line(g, [[x + 90, y + 110], [x + 120, y + 145], [x + 180, y + 60]], tick, { color: C.gold, width: 10, seed: 1500 + i });
  });
  g.restore();
  const h = outCubic(prog(t, whisper + 0.8, whisper + 2));
  if (h > 0) {
    glow(g, 540, 780, 420, C.glow, 0.5 * h);
    g.save(); g.globalAlpha *= h; g.textAlign = 'center'; g.font = '700 108px Lora'; g.fillStyle = C.glow;
    g.shadowColor = 'rgba(16,18,38,0.6)'; g.shadowBlur = 24;
    g.fillText('Hasbiyallah', 540, 800 + (1 - h) * 30);
    g.font = '500 38px Jakarta'; g.fillStyle = C.cream; g.fillText('QS. At-Taubah: 129', 540, 880); g.restore();
  }
}

// 8 — tell someone you trust; send it to a tired friend
function cups(g, t, beat) {
  const k = outCubic(prog(t, 0, 1.6));
  [[360, 0], [720, 1]].forEach(([x, i]) => {
    line(g, ellipse(x, 1020, 132, 24), k, { seed: 1600 + i * 40, width: 5 });
    line(g, [...bezier([x - 100, 820], [x - 100, 1010], [x + 100, 1010], [x + 100, 820], 24), [x - 100, 820]], k, { seed: 1610 + i * 40 });
    line(g, ellipse(x + 112, 880, 40, 46, -Math.PI / 2, Math.PI / 2, 16), k, { seed: 1620 + i * 40 });
    for (let s = 0; s < 2; s++) {
      const pts = Array.from({ length: 20 }, (_, j) => [x - 30 + s * 60 + Math.sin(j * 0.5 - t * 2.5 + s) * 16, 790 - j * 12]);
      line(g, pts, prog(t, 1.2 + s * 0.3, 2.4 + s * 0.3), { seed: 1700 + i * 10 + s, width: 4, alpha: 0.55 });
    }
  });
  glow(g, 540, 900, 380, C.glow, 0.25);
  const send = beat.phrases.at(-1).start;
  const fly = inOutSine(prog(t, send, send + 2.6));
  if (fly > 0) {
    const path = bezier([520, 760], [700, 600], [520, 420], [920, 300], 40);
    const n = Math.max(1, Math.floor(fly * 40));
    const trail = path.slice(0, n + 1);
    g.save(); g.setLineDash([14, 16]); line(g, trail, 1, { color: C.gold, width: 4, seed: 1800, alpha: 0.8 }); g.restore();
    const [x, y] = path[n], [px, py] = path[n - 1] ?? path[0];
    const an = Math.atan2(y - py, x - px);
    line(g, rotateAround([[x - 40, y - 26], [x + 34, y], [x - 40, y + 26], [x - 24, y], [x - 40, y - 26]], x, y, an), 1, { seed: 1810, width: 5, fill: 'rgba(247,241,230,0.9)' });
  }
  const cta = outCubic(prog(t, send + 2, send + 2.8));
  if (cta > 0) {
    g.save(); g.globalAlpha *= cta; g.textAlign = 'center'; g.font = '700 40px Jakarta'; g.fillStyle = C.gold;
    g.fillText('SIMPAN · KIRIM · AAMIIN', 540, 1230 + (1 - cta) * 20); g.restore();
  }
}

export const SCENES = [battery, lantern, lonePalm, spring, fallingDate, heard, steps, cups];
