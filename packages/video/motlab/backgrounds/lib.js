// Painting kit of the Tasnie Kids backgrounds drawn with Motlab. A background module exports `layers`: still
// layers are painted once and cached, moving layers are drawn every frame. Stage coordinates are the drawn
// backgrounds' 1920×1080, so beds, doors and floors stay where the characters expect them. Every motion repeats
// every LOOP seconds (whole sine periods, wrapping particles), so a clip loops without a jump.

export const W = 1920;
export const H = 1080;
export const LOOP = 12;
export const TAU = Math.PI * 2;

/** Seeded random numbers in [0, 1): the same picture on every render. */
export function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** A sine that repeats `k` whole times per loop. */
export const wave = (t, k = 1, phase = 0) => Math.sin(TAU * ((k * t) / LOOP) + phase);
/** 0..1 progress that wraps `k` times per loop. */
export const cycle = (t, k = 1, offset = 0) => (((k * t) / LOOP + offset) % 1 + 1) % 1;

export function rr(x, px, py, w, h, r) {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
}

export function vgrad(x, y0, y1, stops) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export function hgrad(x, x0, x1, stops) {
  const g = x.createLinearGradient(x0, 0, x1, 0);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export function radial(x, cx, cy, r0, r1, inner, outer) {
  const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  return g;
}

/** Fine paper/plaster grain. */
export function grain(x, x0, y0, w, h, amount = 0.05, seed = 1) {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 90; i++) {
    x.fillStyle = r() > 0.5 ? `rgba(255,255,255,${amount * r()})` : `rgba(80,55,30,${amount * r()})`;
    x.fillRect(x0 + r() * w, y0 + r() * h, 1.4, 1.4);
  }
}

/** Soft elliptical contact shadow. */
export function shadow(x, cx, cy, rx, ry, a = 0.4, color = '60,35,15') {
  x.save();
  x.translate(cx, cy);
  x.scale(1, ry / rx);
  x.fillStyle = radial(x, 0, 0, 0, rx, `rgba(${color},${a})`, `rgba(${color},0)`);
  x.beginPath();
  x.arc(0, 0, rx, 0, TAU);
  x.fill();
  x.restore();
}

export function glow(x, cx, cy, r, color, a) {
  x.fillStyle = radial(x, cx, cy, 0, r, `rgba(${color},${a})`, `rgba(${color},0)`);
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
}

export function ellipse(x, cx, cy, rx, ry, fill) {
  x.fillStyle = fill;
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  x.fill();
}

// ---------------------------------------------------------------- rooms

/** Plaster wall with light from one side, a faint pattern and grain. */
export function wall(x, { top = 0, bottom, base, light, dark, pattern = true, lightX = 0.7, seed = 11 }) {
  const side = x.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, dark);
  side.addColorStop(Math.max(0.05, lightX - 0.25), base);
  side.addColorStop(lightX, light);
  side.addColorStop(Math.min(0.95, lightX + 0.25), base);
  side.addColorStop(1, dark);
  x.fillStyle = side;
  x.fillRect(0, top, W, bottom - top);
  x.fillStyle = vgrad(x, top, top + 260, ['rgba(90,60,30,0.22)', 'rgba(90,60,30,0)']);
  x.fillRect(0, top, W, 260);
  if (pattern) {
    for (let px = 62; px < W; px += 64)
      for (let py = top + 40; py < bottom - 140; py += 90) ellipse(x, px, py, 4, 8, 'rgba(150,120,80,0.10)');
  }
  grain(x, 0, top, W, bottom - top, 0.05, seed);
}

/** Wainscot panels, chair rail and skirting above the floor line. */
export function wainscot(x, floorY, { panel = '#D6BC94', rail = '#C9A97A', skirting = '#B98F62', height = 120 } = {}) {
  x.fillStyle = vgrad(x, floorY - height, floorY, [panel, shade(panel, -0.06)]);
  x.fillRect(0, floorY - height, W, height);
  x.fillStyle = rail;
  x.fillRect(0, floorY - height - 8, W, 10);
  x.fillStyle = 'rgba(255,255,255,0.35)';
  x.fillRect(0, floorY - height - 8, W, 2);
  x.strokeStyle = 'rgba(120,90,55,0.3)';
  x.lineWidth = 3;
  for (let px = 40; px < W; px += 240) {
    rr(x, px, floorY - height + 16, 200, height - 40, 6);
    x.stroke();
  }
  skirtingBoard(x, floorY, skirting);
}

export function skirtingBoard(x, floorY, color = '#B98F62') {
  x.fillStyle = color;
  x.fillRect(0, floorY - 16, W, 16);
  x.fillStyle = 'rgba(255,240,210,0.4)';
  x.fillRect(0, floorY - 16, W, 2);
}

/** Lighten (amount > 0) or darken a #rrggbb colour. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Wooden plank floor in perspective, from the floor line to the bottom. */
export function woodFloor(x, floorY, { near = '#D3A877', far = '#B4865A', seed = 5, plank = 120 } = {}) {
  x.fillStyle = vgrad(x, floorY, H, [far, near]);
  x.fillRect(0, floorY, W, H - floorY);
  const vx = 960, vy = floorY - 700, r = rng(seed);
  x.strokeStyle = 'rgba(100,62,30,0.3)';
  x.lineWidth = 1.6;
  for (let i = -40; i <= 40; i++) {
    const bx = vx + i * plank;
    const tx = vx + (bx - vx) * ((floorY - vy) / (H - vy));
    x.beginPath();
    x.moveTo(tx, floorY);
    x.lineTo(bx, H);
    x.stroke();
    for (let k = 0; k < 4; k++) {
      const yy = floorY + Math.pow(r(), 0.8) * (H - floorY);
      const s = (yy - vy) / (H - vy);
      x.beginPath();
      x.moveTo(vx + (bx - vx) * s, yy);
      x.lineTo(vx + (bx + plank - vx) * s, yy);
      x.stroke();
    }
  }
  for (let i = 0; i < 420; i++) {
    const yy = floorY + r() * (H - floorY), xx = r() * W, len = 8 + r() * 26;
    x.strokeStyle = `rgba(${r() > 0.5 ? '255,230,190' : '110,70,35'},${0.04 + r() * 0.05})`;
    x.lineWidth = 0.8 + r() * 1.2;
    x.beginPath();
    x.moveTo(xx, yy);
    x.lineTo(xx + ((xx - vx) / (yy - vy)) * len, yy + len);
    x.stroke();
  }
  floorShade(x, floorY);
}

/** Tiles in perspective (kitchen, ablution, shop). */
export function tileFloor(x, floorY, { near, far, line = 'rgba(0,0,0,0.08)', size = 150 } = {}) {
  x.fillStyle = vgrad(x, floorY, H, [far, near]);
  x.fillRect(0, floorY, W, H - floorY);
  const vx = 960, vy = floorY - 650;
  x.strokeStyle = line;
  x.lineWidth = 2;
  for (let i = -30; i <= 30; i++) {
    const bx = vx + i * size;
    x.beginPath();
    x.moveTo(vx + (bx - vx) * ((floorY - vy) / (H - vy)), floorY);
    x.lineTo(bx, H);
    x.stroke();
  }
  for (let k = 0; k < 7; k++) {
    const yy = floorY + (H - floorY) * Math.pow(k / 6, 1.5);
    x.beginPath();
    x.moveTo(0, yy);
    x.lineTo(W, yy);
    x.stroke();
  }
  floorShade(x, floorY);
}

/** The floor darker against the wall (ambient occlusion). */
export function floorShade(x, floorY, a = 0.35) {
  x.fillStyle = vgrad(x, floorY, floorY + 40, [`rgba(50,30,15,${a})`, 'rgba(50,30,15,0)']);
  x.fillRect(0, floorY, W, 40);
}

/** Oval rug with a border and a geometric pattern. */
export function rug(x, cx, cy, rx, ry, { base = '#C47E68', border = '#F2D6A8', accent = '#7E3F3A', seed = 7 } = {}) {
  shadow(x, cx, cy + 10, rx + 40, ry + 16, 0.3);
  x.save();
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  x.clip();
  x.fillStyle = vgrad(x, cy - ry, cy + ry, [shade(base, -0.1), shade(base, 0.08)]);
  x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  x.strokeStyle = border;
  x.lineWidth = 6;
  x.beginPath();
  x.ellipse(cx, cy, rx - 40, ry - 12, 0, 0, TAU);
  x.stroke();
  const n = Math.floor(rx / 100);
  for (let k = -n; k <= n; k++) {
    const px = cx + k * 92;
    x.fillStyle = k % 2 ? border : accent;
    x.beginPath();
    x.moveTo(px, cy - ry * 0.28);
    x.lineTo(px + 26, cy);
    x.lineTo(px, cy + ry * 0.28);
    x.lineTo(px - 26, cy);
    x.closePath();
    x.fill();
  }
  grain(x, cx - rx, cy - ry, rx * 2, ry * 2, 0.16, seed);
  x.restore();
}

/** A window opening: frame with depth, glass glare, mullions and sill. `view(x)` paints the outside, clipped. */
export function windowPane(x, { x: wx, y: wy, w, h, frame = '#F7F3EC', mullionX = true, mullionY = true, sill = true, round = 12 }, view) {
  x.save();
  x.shadowColor = 'rgba(60,35,15,0.3)';
  x.shadowBlur = 20;
  x.shadowOffsetY = 10;
  rr(x, wx - 14, wy - 14, w + 28, h + 28, round);
  x.fillStyle = frame;
  x.fill();
  x.restore();
  x.save();
  rr(x, wx, wy, w, h, round / 2);
  x.clip();
  view(x);
  const glare = x.createLinearGradient(wx, wy, wx + w * 0.7, wy + h);
  glare.addColorStop(0, 'rgba(255,255,255,0.26)');
  glare.addColorStop(0.35, 'rgba(255,255,255,0)');
  glare.addColorStop(0.6, 'rgba(255,255,255,0.1)');
  glare.addColorStop(0.7, 'rgba(255,255,255,0)');
  x.fillStyle = glare;
  x.fillRect(wx, wy, w, h);
  x.restore();
  x.fillStyle = frame;
  if (mullionX) x.fillRect(wx + w / 2 - 6, wy, 12, h);
  if (mullionY) x.fillRect(wx, wy + h / 2 - 5, w, 10);
  if (sill) {
    rr(x, wx - 24, wy + h + 10, w + 48, 20, 6);
    x.fillStyle = frame;
    x.fill();
    x.fillStyle = 'rgba(100,70,40,0.25)';
    x.fillRect(wx - 20, wy + h + 30, w + 40, 6);
  }
}

/** Curtain panel with folds, swaying a little at the hem. */
export function curtain(x, t, { left, top, width, height, color = '#E8A87C', phase = 0, tie = true, folds = 6 }) {
  const swing = wave(t, 1, phase) * 7 + wave(t, 2, phase) * 3;
  const light = shade(color, 0.18), dark = shade(color, -0.14);
  for (let i = 0; i < folds; i++) {
    const u0 = i / folds, u1 = (i + 1) / folds;
    const x0 = left + u0 * width, x1 = left + u1 * width;
    x.fillStyle = hgrad(x, x0, x1, [dark, light, dark]);
    x.beginPath();
    x.moveTo(x0, top);
    x.lineTo(x1, top);
    x.quadraticCurveTo(x1 + swing * 0.4, top + height * 0.6, x1 + swing * (0.6 + u1 * 0.4), top + height);
    x.lineTo(x0 + swing * (0.6 + u0 * 0.4), top + height);
    x.quadraticCurveTo(x0 + swing * 0.4, top + height * 0.6, x0, top);
    x.fill();
  }
  if (tie) {
    x.fillStyle = dark;
    rr(x, left + 6 + swing * 0.5, top + height * 0.58, width - 12, 12, 6);
    x.fill();
  }
}

export function curtainRod(x, x0, x1, y, color = '#8A6238') {
  x.fillStyle = color;
  rr(x, x0, y - 5, x1 - x0, 10, 5);
  x.fill();
  x.fillStyle = '#C99A55';
  for (const px of [x0 - 4, x1 + 4]) {
    x.beginPath();
    x.arc(px, y, 11, 0, TAU);
    x.fill();
  }
}

/** Light falling from a window opening down to the floor, breathing slowly. */
export function sunbeam(x, t, { x0, x1, y, bx0, bx1, by, color = '255,236,190', a = 0.38 }) {
  const k = 0.85 + 0.15 * wave(t, 1, 1.3);
  x.save();
  x.globalCompositeOperation = 'screen';
  const g = x.createLinearGradient((x0 + x1) / 2, y, (bx0 + bx1) / 2, by);
  g.addColorStop(0, `rgba(${color},${a * k})`);
  g.addColorStop(1, `rgba(${color},0)`);
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(x0, y);
  x.lineTo(x1, y);
  x.lineTo(bx1, by);
  x.lineTo(bx0, by);
  x.closePath();
  x.fill();
  x.restore();
}

/** Dust motes drifting up through a beam of light. */
export function dust(x, t, { x: dx, y: dy, w, h, count = 40, seed = 42, color = '255,248,225' }) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const m = { x: dx + r() * w, y: r(), d: 20 + r() * 40, s: 1 + r() * 2.2, k: 1 + Math.floor(r() * 2), p: r() * TAU };
    const y = dy + h - cycle(t, 1, m.y) * h;
    const px = m.x + wave(t, m.k, m.p) * m.d;
    const a = 0.2 + 0.35 * (0.5 + 0.5 * wave(t, 2 * m.k, m.p));
    x.fillStyle = `rgba(${color},${a})`;
    x.beginPath();
    x.arc(px, y, m.s, 0, TAU);
    x.fill();
  }
}

/** Warm light from one side and a soft vignette over the whole frame. */
export function finish(x, { lightX = 1400, lightY = 300, warm = '255,230,180', warmA = 0.16, vignette = 0.3 } = {}) {
  x.fillStyle = radial(x, lightX, lightY, 50, 1300, `rgba(${warm},${warmA})`, `rgba(${warm},0)`);
  x.fillRect(0, 0, W, H);
  x.fillStyle = radial(x, 960, 560, 500, 1250, 'rgba(30,15,10,0)', `rgba(30,15,10,${vignette})`);
  x.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- furniture and plants

/** Potted plant with long leaves swaying gently. */
export function pottedPlant(x, t, cx, baseY, { size = 1, pot = '#C27C5A', seed = 77, leaves = 16 } = {}) {
  shadow(x, cx, baseY - 2, 120 * size, 16 * size, 0.45);
  const top = baseY - 128 * size;
  x.fillStyle = hgrad(x, cx - 64 * size, cx + 64 * size, [shade(pot, -0.15), shade(pot, 0.15), shade(pot, -0.25)]);
  x.beginPath();
  x.moveTo(cx - 64 * size, top);
  x.lineTo(cx + 64 * size, top);
  x.lineTo(cx + 48 * size, baseY);
  x.lineTo(cx - 48 * size, baseY);
  x.closePath();
  x.fill();
  rr(x, cx - 74 * size, top - 12 * size, 148 * size, 22 * size, 8);
  x.fillStyle = shade(pot, -0.05);
  x.fill();
  const r = rng(seed);
  for (let i = 0; i < leaves; i++) {
    const base = -2.6 + (i / (leaves - 1)) * 2.2 + (r() - 0.5) * 0.2;
    const a = base + wave(t, 1, r() * TAU) * 0.05;
    const len = (90 + r() * 70) * size, wid = (18 + r() * 10) * size;
    const bx = cx, by = top - 4, tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len;
    const nx = -Math.sin(a) * wid, ny = Math.cos(a) * wid, mx = (bx + tx) / 2, my = (by + ty) / 2;
    x.fillStyle = vgrad(x, ty, by, ['#8CCB78', ['#4F8F48', '#5FA357', '#6DB565', '#3F7A3B'][i % 4]]);
    x.beginPath();
    x.moveTo(bx, by);
    x.quadraticCurveTo(mx + nx, my + ny, tx, ty);
    x.quadraticCurveTo(mx - nx, my - ny, bx, by);
    x.fill();
  }
}

/** Leafy tree: trunk and clustered foliage with light from the upper right, swaying. */
export function tree(x, t, cx, baseY, { scale = 1, trunk = '#7A5634', leaf = ['#4E8F47', '#5FA357', '#6DB565', '#78B86A'], seed = 3, sway = 4, fruit } = {}) {
  const s = scale, r = rng(seed);
  shadow(x, cx, baseY, 150 * s, 22 * s, 0.35);
  x.fillStyle = hgrad(x, cx - 22 * s, cx + 22 * s, [shade(trunk, -0.2), shade(trunk, 0.15), shade(trunk, -0.3)]);
  x.beginPath();
  x.moveTo(cx - 24 * s, baseY);
  x.quadraticCurveTo(cx - 14 * s, baseY - 140 * s, cx - 10 * s, baseY - 260 * s);
  x.lineTo(cx + 10 * s, baseY - 260 * s);
  x.quadraticCurveTo(cx + 14 * s, baseY - 140 * s, cx + 24 * s, baseY);
  x.fill();
  const crownY = baseY - 330 * s;
  const blobs = Array.from({ length: 22 }, () => ({ dx: (r() - 0.5) * 300 * s, dy: (r() - 0.5) * 220 * s, rad: (50 + r() * 50) * s, p: r() * TAU }));
  blobs.sort((a, b) => a.dy - b.dy);
  const off = wave(t, 1) * sway * s;
  for (const [k, b] of blobs.entries()) {
    const bx = cx + b.dx + off * (1 - b.dy / (300 * s)) + wave(t, 2, b.p) * 1.5;
    const by = crownY + b.dy;
    x.fillStyle = radial(x, bx + b.rad * 0.3, by - b.rad * 0.4, b.rad * 0.1, b.rad * 1.1, leaf[3], leaf[k % 3]);
    x.beginPath();
    x.arc(bx, by, b.rad, 0, TAU);
    x.fill();
  }
  if (fruit) {
    for (let i = 0; i < 7; i++) {
      const fx = cx + (r() - 0.5) * 240 * s + off, fy = crownY + (r() - 0.2) * 160 * s;
      ellipse(x, fx, fy, 12 * s, 16 * s, fruit);
      ellipse(x, fx - 4 * s, fy - 5 * s, 4 * s, 5 * s, 'rgba(255,255,255,0.4)');
    }
  }
}

export function bush(x, t, cx, cy, width, { colors = ['#4F9350', '#5FA35A', '#74B86A'], seed = 9 } = {}) {
  const r = rng(seed);
  shadow(x, cx, cy + 20, width * 0.6, 18, 0.3);
  for (let i = 0; i < 12; i++) {
    const bx = cx + (r() - 0.5) * width * 0.8 + wave(t, 1, i) * 2, by = cy - r() * 50, rad = 30 + r() * 30;
    x.fillStyle = radial(x, bx + rad * 0.3, by - rad * 0.4, 4, rad, colors[2], colors[i % 2]);
    x.beginPath();
    x.arc(bx, by, rad, 0, TAU);
    x.fill();
  }
}

/** Grass blades along a ground line, swaying. */
export function grass(x, t, y0, { color = '#5E9E50', light = '#8FCB7C', count = 260, height = 26, seed = 13, from = 0, to = W } = {}) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const gx = from + r() * (to - from), gy = y0 + r() * 220, hgt = height * (0.6 + r() * 0.8) * (0.6 + (gy - y0) / 300);
    const bend = wave(t, 1, gx * 0.01) * 4;
    x.strokeStyle = r() > 0.5 ? color : light;
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(gx, gy);
    x.quadraticCurveTo(gx + bend * 0.5, gy - hgt * 0.6, gx + bend, gy - hgt);
    x.stroke();
  }
}

/** Flowers on stems, nodding in the breeze. */
export function flowers(x, t, list) {
  for (const [i, f] of list.entries()) {
    const sway = wave(t, 1, i * 1.7) * 6;
    x.strokeStyle = '#4E8F47';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(f.x, f.y);
    x.quadraticCurveTo(f.x + sway * 0.4, f.y - 40, f.x + sway, f.y - 70);
    x.stroke();
    const hx = f.x + sway, hy = f.y - 74;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      ellipse(x, hx + Math.cos(a) * 12, hy + Math.sin(a) * 12, 10, 10, f.color);
    }
    ellipse(x, hx, hy, 8, 8, '#F5C842');
  }
}

// ---------------------------------------------------------------- sky

export function sky(x, stops, top = 0, bottom = H) {
  x.fillStyle = vgrad(x, top, bottom, stops);
  x.fillRect(0, top, W, bottom - top);
}

export function sun(x, cx, cy, r, color = '255,226,140') {
  glow(x, cx, cy, r * 3.2, color, 0.35);
  x.fillStyle = radial(x, cx - r * 0.3, cy - r * 0.3, 0, r, '#FFF6D6', `rgb(${color})`);
  x.beginPath();
  x.arc(cx, cy, r, 0, TAU);
  x.fill();
}

export function crescent(x, cx, cy, r, shift = 0.45, color = '#FFE9A8') {
  glow(x, cx, cy, r * 2.6, '255,243,196', 0.14);
  x.save();
  x.beginPath();
  x.arc(cx, cy, r, 0, TAU);
  x.clip();
  // the lit part: inside the moon and outside the shadow disc
  x.beginPath();
  x.arc(cx, cy, r, 0, TAU);
  x.arc(cx + r * shift, cy - r * 0.2, r * 0.92, 0, TAU, true);
  x.fillStyle = radial(x, cx - r * 0.5, cy, 2, r, '#FFF6D6', color);
  x.fill('evenodd');
  x.restore();
}

/** Twinkling stars in a band. */
export function stars(x, t, { count = 60, seed = 11, top = 0, bottom = 700, left = 0, right = W } = {}) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const sx = left + r() * (right - left), sy = top + Math.pow(r(), 1.3) * (bottom - top), s = 0.8 + r() * 2;
    const a = 0.45 + 0.4 * wave(t, 1 + (i % 3), r() * TAU);
    glow(x, sx, sy, s * 5, '255,248,225', a * 0.25);
    x.fillStyle = `rgba(255,248,225,${a})`;
    x.beginPath();
    x.arc(sx, sy, s, 0, TAU);
    x.fill();
  }
}

/** Soft clouds drifting a little back and forth. */
export function clouds(x, t, list, { color = '255,255,255', a = 0.92, shadowColor = '180,200,220' } = {}) {
  for (const [i, c] of list.entries()) {
    const cx = c.x + wave(t, 1, i * 2.1) * 30, s = c.s;
    const parts = [[0, 0, 70], [60, -26, 60], [120, 0, 66], [-60, 8, 50], [60, 14, 70], [180, 12, 44]];
    for (const [dx, dy, rad] of parts) {
      x.fillStyle = radial(x, cx + dx * s, c.y + (dy - 20) * s, rad * 0.2 * s, rad * s, `rgba(${color},${a})`, `rgba(${shadowColor},${a * 0.9})`);
      x.beginPath();
      x.arc(cx + dx * s, c.y + dy * s, rad * s, 0, TAU);
      x.fill();
    }
  }
}

/** Rolling hills from a ridge line down to the bottom. */
export function hill(x, points, top, bottom, fill) {
  x.fillStyle = vgrad(x, top, bottom, fill);
  x.beginPath();
  x.moveTo(0, H);
  x.lineTo(0, points[0]);
  const step = W / (points.length - 1);
  for (let i = 1; i < points.length; i++) {
    const px = i * step, prevX = (i - 1) * step;
    x.quadraticCurveTo(prevX + step / 2, (points[i - 1] + points[i]) / 2 - 20, px, points[i]);
  }
  x.lineTo(W, H);
  x.closePath();
  x.fill();
}

/** Ground with texture: grass field or dirt, darker towards the horizon. */
export function ground(x, y0, { far, near, seed = 17, speckle = 'rgba(40,70,30,0.12)' }) {
  x.fillStyle = vgrad(x, y0, H, [far, near]);
  x.fillRect(0, y0, W, H - y0);
  const r = rng(seed);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = speckle;
    const gy = y0 + Math.pow(r(), 0.7) * (H - y0);
    x.fillRect(r() * W, gy, 2 + r() * 3 * ((gy - y0) / (H - y0)), 1.5);
  }
}

/** Falling rain in a box, wrapping every loop. */
export function rain(x, t, { x0 = 0, y0 = 0, w = W, h = H, count = 120, seed = 5, color = '220,230,255', heavy = false }) {
  const r = rng(seed);
  x.strokeStyle = `rgba(${color},${heavy ? 0.55 : 0.4})`;
  x.lineWidth = heavy ? 2.2 : 1.6;
  for (let i = 0; i < count; i++) {
    const px = x0 + r() * w, len = (heavy ? 26 : 18) + r() * 14, k = 4 + Math.floor(r() * 3);
    const py = y0 + cycle(t, k, r()) * (h + len) - len;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px - len * 0.18, py + len);
    x.stroke();
  }
}

// ---------------------------------------------------------------- page

/** Wire a background module to Motlab's page contract (renderAt, TOTAL, ready). */
export function runBackground(layers) {
  const SCALE = parseFloat(new URLSearchParams(location.search).get('scale') || '1');
  const cv = document.querySelector('#c'), g = cv.getContext('2d');
  cv.width = Math.round(W * SCALE);
  cv.height = Math.round(H * SCALE);
  // consecutive still layers are painted once into one cached canvas
  const steps = [];
  for (const layer of layers) {
    if (layer.still) {
      const c = document.createElement('canvas');
      c.width = cv.width;
      c.height = cv.height;
      const x = c.getContext('2d');
      x.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      layer.still(x);
      steps.push({ image: c });
    } else steps.push({ moving: layer.moving });
  }
  const render = (t) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    for (const step of steps) {
      if (step.image) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(step.image, 0, 0);
      } else {
        g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        g.save();
        step.moving(g, t);
        g.restore();
      }
    }
  };
  window.TOTAL = LOOP;
  window.renderAt = (t) => render(((t % LOOP) + LOOP) % LOOP);
  window.ready = Promise.resolve().then(() => {
    render(0);
    return true;
  });
}
