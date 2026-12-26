// Shared look of the tasnie.journey doodle cut: hand-drawn cream lines that "boil" a little (a new pose six times a
// second, like animation drawn on paper), a sky that moves from night to dawn over the whole video, and subtitles
// that light up word by word with the voice. Every scene page calls run(index, draw). Kept in the repo and copied into
// every post's Motlab project; the animator agent writes only scenes.js against it.
import * as beatsData from '../beats.js';

const { BEATS } = beatsData;
/** Follow list lines; older projects without one show the handle only. */
const SOCIALS = beatsData.SOCIALS ?? [];
/** A long YouTube video is drawn 16:9; a reel (and every project written before) 9:16. */
const WIDE = beatsData.FORMAT === 'long';

/**
 * Scenes always draw on the reel's 1080×1920 canvas (`W`, `H`), so the animator writes one kind of scene whatever the
 * format; on a wide video the screen is 1920×1080 (`SW`, `SH`) and the scene's picture area is fitted into its left
 * panel (see PANEL).
 */
export const W = 1080, H = 1920;
const SW = WIDE ? 1920 : W, SH = WIDE ? 1080 : H;
/**
 * Where the words go. The reel stacks them (title or verse on top, picture, subtitles); the wide video puts the hook
 * title and the verse in a column on the right, the picture on the left, the subtitles along the bottom.
 */
const LAYOUT = WIDE
  ? { subtitleY: 972, subtitleWidth: 1640, textColumnX: 1420, textColumnWidth: 740, textTop: 150, textBottom: 790, sourceY: 72, watermarkY: 902, watermarkSpread: 1.7 }
  : { subtitleY: 1430, subtitleWidth: SW - 160, textColumnX: W / 2, textColumnWidth: 920, textTop: 250, textBottom: 520, sourceY: 250, watermarkY: 1292, watermarkSpread: 1 };
export const C = {
  night: '#1B2140', dusk: '#46385E', dawn: '#B97E7A', glow: '#F1CFA0', cream: '#F7F1E6', gold: '#D9B26F', dim: 'rgba(247,241,230,0.36)', rose: '#E09A8C',
};
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const outCubic = (k) => 1 - (1 - clamp(k)) ** 3;
export const inOutCubic = (k) => ((k = clamp(k)), k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
export const outBack = (k) => ((k = clamp(k) - 1), 1 + 2.70158 * k ** 3 + 1.70158 * k ** 2);
export const inOutSine = (k) => -(Math.cos(Math.PI * clamp(k)) - 1) / 2;
const hash = (n) => { const s = Math.sin(n * 91.345) * 24634.6345; return s - Math.floor(s); };

const POSES_PER_SECOND = 6;
const WOBBLE_PX = 2.2;
let pose = 0;
let slideMode = false;
/** A point nudged by the current pose, so lines tremble like a drawing redrawn each pose. */
export const wob = (x, y, seed) => [x + (hash(seed * 13.1 + pose * 7.7) - 0.5) * 2 * WOBBLE_PX, y + (hash(seed * 5.3 + pose * 3.1) - 0.5) * 2 * WOBBLE_PX];

/** Points along a cubic Bézier. */
export function bezier(p0, p1, p2, p3, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = (1 - k) ** 3, b = 3 * (1 - k) ** 2 * k, c = 3 * (1 - k) * k ** 2, d = k ** 3;
    pts.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
  }
  return pts;
}
/** Points around an ellipse (from angle a0 to a1). */
export function ellipse(cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 40) {
  return Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
}
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];

/** Draw the first `k` (0..1, by length) of a hand-drawn line through `pts`. */
export function line(g, pts, k = 1, { color = C.cream, width = 6, seed = 1, fill = null, alpha = 1 } = {}) {
  if (k <= 0 || pts.length < 2) return;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const stop = lens.at(-1) * clamp(k);
  g.save();
  g.globalAlpha *= alpha;
  g.beginPath();
  g.moveTo(...wob(pts[0][0], pts[0][1], seed));
  for (let i = 1; i < pts.length; i++) {
    if (lens[i] <= stop) { g.lineTo(...wob(pts[i][0], pts[i][1], seed + i)); continue; }
    const f = (stop - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    g.lineTo(...wob(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f), seed + i));
    break;
  }
  if (fill && k >= 1) { g.fillStyle = fill; g.fill(); }
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
  g.stroke();
  g.restore();
}

/** A soft round glow. */
export function glow(g, x, y, r, color = C.glow, alpha = 0.5) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalAlpha *= alpha; g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}

const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; };

/** Night sky that warms toward dawn over the whole video (`k` 0..1), with stars that fade as it lightens. */
function sky(g, k, t) {
  const top = k < 0.6 ? mix(C.night, C.dusk, k / 0.6) : mix(C.dusk, '#7A5C7E', (k - 0.6) / 0.4);
  const bottom = k < 0.5 ? mix(C.dusk, C.dawn, k / 0.5) : mix(C.dawn, '#E8B48E', (k - 0.5) / 0.5);
  const grad = g.createLinearGradient(0, 0, 0, SH);
  grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  g.fillStyle = grad; g.fillRect(0, 0, SW, SH);
  glow(g, SW / 2, SH * 1.05, 900, C.glow, 0.25 + 0.35 * k);
  for (let i = 0; i < 46; i++) {
    const twinkle = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1);
    g.fillStyle = `rgba(247,241,230,${(0.55 - 0.5 * k) * twinkle})`;
    g.beginPath(); g.arc(hash(i) * SW, hash(i + 99) * SH * 0.55, 1.5 + hash(i + 7) * 2.2, 0, Math.PI * 2); g.fill();
  }
}

/** When word `w` of subtitle line `p` of a beat is spoken (seconds into the scene). */
export function wordTime(beat, p, w) {
  const ph = beat.phrases[p];
  if (ph.words?.[w] !== undefined) return ph.words[w];
  const n = ph.text.split(/\s+/).length;
  return ph.start + ((ph.end - ph.start) * w) / n;
}

function wrap(g, words, maxWidth) {
  const lines = [[]];
  for (const word of words) {
    const test = [...lines.at(-1), word].join(' ');
    if (g.measureText(test).width > maxWidth && lines.at(-1).length) lines.push([word]);
    else lines.at(-1).push(word);
  }
  return lines;
}

/** The line being spoken, each word lit as it is said and the rest dim, rising in when it starts. */
function subtitle(g, t, beat) {
  const phrases = beat.phrases;
  const i = Math.max(0, phrases.findLastIndex((p) => p.start <= t));
  const p = phrases[i];
  const words = p.text.split(/\s+/);
  // words light up when they are spoken (their own start times), else spread evenly over the line
  const lit = p.words
    ? Math.max(1, p.words.filter((start) => start <= t).length)
    : Math.max(1, Math.ceil(words.length * clamp((t - p.start) / (p.end - p.start))));
  const enter = i === 0 ? 1 : outCubic(prog(t, p.start, p.start + 0.2));
  const size = beat.kind === 'hook' ? 58 : 48;
  // the caller's alpha (fading out at the end card) dims every word
  const base = g.globalAlpha;
  g.save();
  g.font = `${beat.kind === 'hook' ? 700 : 500} ${size}px Lora`;
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(16,18,38,0.65)'; g.shadowBlur = 18;
  const lines = wrap(g, words, LAYOUT.subtitleWidth);
  const space = g.measureText(' ').width;
  let index = 0;
  lines.forEach((ln, row) => {
    const width = g.measureText(ln.join(' ')).width;
    let x = (SW - width) / 2;
    const y = LAYOUT.subtitleY + row * size * 1.32 + (1 - enter) * 18;
    for (const word of ln) {
      g.globalAlpha = base * enter * (index < lit ? 1 : 0.38);
      g.fillStyle = C.cream; g.fillText(word, x, y);
      x += g.measureText(word).width + space; index++;
    }
  });
  g.restore();
}

/**
 * The highest the verse may start: above it Instagram and TikTok lay the account name and buttons over the reel,
 * and the verse would sit against the top edge.
 */
const VERSE_TOP_Y = 420;

/** Line height of the verse's Arabic (px). */
const VERSE_ROW_PX = 88;

/**
 * The verse's meaning, italic, under the Arabic. The block may grow past the Arabic and source alone only by
 * `allowancePx`, the room the scenes leave. `sizes` are the ones still easy to read on a phone; a quote that does not
 * fit at any of them is shown in two pages instead, the Arabic first and then its meaning (`pageSizes`).
 */
const TRANSLATION = { sizes: [36, 34, 32, 30], pageSizes: [42, 40, 38, 36, 34, 32, 30, 28, 26, 24], lineHeight: 1.3, belowArabicPx: 46, sourceGapPx: 58, allowancePx: 130 };
const ARABIC_SIZES = [50, 46, 42];
const ARABIC_PAGE_SIZES = [50, 46, 42, 38, 34];
const ARABIC_ROW_PER_PX = VERSE_ROW_PX / ARABIC_SIZES[0];
/** From the Arabic's last baseline to the source's, without a meaning (px). */
const SOURCE_BELOW_ARABIC_PX = VERSE_ROW_PX + 10;
/** The tallest block that stays above the drawing (from y 420 to about 860), whatever the quote's length. */
const QUOTE_MAX_PX = 440;

/** The share of a beat its Arabic page stays, by how much there is to read; the meaning gets the rest. */
const ARABIC_PAGE_SHARE = { min: 0.35, max: 0.5 };
const PAGE_FADE_SECONDS = 0.35;

/** Which page of a two-page quote shows at `t`, and how far it has faded in: the Arabic, then the meaning. */
function quotePage(t, beat) {
  const arabicWords = beat.arabic.split(/\s+/).length, meaningWords = beat.translation.split(/\s+/).length;
  const turn = beat.total * clamp(arabicWords / (arabicWords + meaningWords), ARABIC_PAGE_SHARE.min, ARABIC_PAGE_SHARE.max);
  return t < turn
    ? { isMeaning: false, alpha: 1 - prog(t, turn - PAGE_FADE_SECONDS, turn) }
    : { isMeaning: true, alpha: prog(t, turn, turn + PAGE_FADE_SECONDS) };
}

const arabicHeight = (lines, size) => (lines.length - 1) * size * ARABIC_ROW_PER_PX;
const meaningHeight = (lines, size) => size + (lines.length - 1) * size * TRANSLATION.lineHeight + TRANSLATION.sourceGapPx;

/** The first of `sizes` whose wrapped words are at most `room` tall, else the smallest. */
function firstFit(sizes, wrapAt, heightOf, room) {
  let fit;
  for (const size of sizes) {
    const lines = wrapAt(size);
    fit = { lines, size };
    if (heightOf(lines, size) <= room) break;
  }
  return fit;
}

/** The Arabic and the meaning together at readable sizes, else (`paged`) each on a page of its own. */
function verseLayout(g, beat, width) {
  const wrapIn = (font, text) => { const words = text.split(/\s+/); return (size) => ((g.font = font(size)), wrap(g, words, width)); };
  const arabicAt = wrapIn((size) => `500 ${size}px Naskh`, beat.arabic);
  const plain = arabicAt(ARABIC_SIZES[0]);
  if (!beat.translation) return { arabic: { lines: plain, size: ARABIC_SIZES[0] }, meaning: null, paged: false };
  const meaningAt = wrapIn((size) => `italic 500 ${size}px Lora`, beat.translation);
  const room = Math.min(QUOTE_MAX_PX, arabicHeight(plain, ARABIC_SIZES[0]) + SOURCE_BELOW_ARABIC_PX + TRANSLATION.allowancePx);
  for (const arabicSize of ARABIC_SIZES) {
    const arabic = arabicAt(arabicSize);
    for (const size of TRANSLATION.sizes) {
      const meaning = meaningAt(size);
      if (arabicHeight(arabic, arabicSize) + TRANSLATION.belowArabicPx + meaningHeight(meaning, size) <= room) {
        return { arabic: { lines: arabic, size: arabicSize }, meaning: { lines: meaning, size }, paged: false };
      }
    }
  }
  return {
    arabic: firstFit(ARABIC_PAGE_SIZES, arabicAt, (lines, size) => arabicHeight(lines, size) + SOURCE_BELOW_ARABIC_PX, room),
    meaning: firstFit(TRANSLATION.pageSizes, meaningAt, meaningHeight, room),
    paged: true,
  };
}

/** Soft dark plate behind a verse with its meaning, so the words stay readable over the drawing. */
const VERSE_PLATE = { padX: 50, padTop: 70, padBottom: 34, radius: 36, color: 'rgba(30,28,58,0.5)', blurPx: 40 };

/** The verse a scene asked for this frame; painted by run() after the scene's drawing, so it stays on top. */
let pendingVerse = null;
/** Whether the scene wrote its beat's verse itself this frame. */
let verseAsked = false;

/**
 * Arabic verse, its meaning and its source, for verse beats: above the picture on a reel (never higher than
 * VERSE_TOP_Y); on a wide video the card on the right writes them (where `y` is not used). With a meaning it is
 * painted over the drawing on a soft plate; without one it is painted at once, under the drawing, as before.
 */
export function verse(g, beat, alpha, y = VERSE_TOP_Y) {
  // on a carousel slide the slide writes its own verse below the drawing
  if (!beat.arabic || slideMode || WIDE) return;
  verseAsked = true;
  if (beat.translation) pendingVerse = { beat, alpha, y };
  else paintVerse(g, beat, alpha, y);
}

function paintVerse(g, beat, alpha, y, t = 0) {
  g.save();
  g.globalAlpha = alpha; g.textAlign = 'center'; g.fillStyle = C.cream;
  const width = SW - 180;
  const { arabic, meaning, paged } = verseLayout(g, beat, width);
  const top = Math.max(y, VERSE_TOP_Y);
  const page = paged ? quotePage(t, beat) : undefined;
  const lastArabicY = top + arabicHeight(arabic.lines, arabic.size);
  // on a page of its own the meaning starts where the Arabic did
  const meaningTop = meaning ? (paged ? top - VERSE_PLATE.padTop / 2 : lastArabicY + TRANSLATION.belowArabicPx) + meaning.size : 0;
  const meaningSourceY = meaning ? meaningTop - meaning.size + meaningHeight(meaning.lines, meaning.size) : 0;
  const arabicSourceY = lastArabicY + SOURCE_BELOW_ARABIC_PX;
  if (meaning) {
    // the plate keeps one size over both pages
    const bottom = paged ? Math.max(arabicSourceY, meaningSourceY) : meaningSourceY;
    g.save();
    g.fillStyle = VERSE_PLATE.color; g.shadowColor = VERSE_PLATE.color; g.shadowBlur = VERSE_PLATE.blurPx;
    const plateTop = top - VERSE_PLATE.padTop;
    g.beginPath();
    g.roundRect((SW - width) / 2 - VERSE_PLATE.padX, plateTop, width + VERSE_PLATE.padX * 2, bottom + VERSE_PLATE.padBottom - plateTop, VERSE_PLATE.radius);
    g.fill();
    g.restore();
  }
  g.shadowColor = 'rgba(16,18,38,0.6)'; g.shadowBlur = 14;
  if (!page?.isMeaning) {
    g.globalAlpha = alpha * (page?.alpha ?? 1); g.direction = 'rtl'; g.font = `500 ${arabic.size}px Naskh`;
    arabic.lines.forEach((ln, row) => g.fillText(ln.join(' '), LAYOUT.textColumnX, top + row * arabic.size * ARABIC_ROW_PER_PX));
  }
  g.direction = 'ltr';
  if (meaning && (!page || page.isMeaning)) {
    g.globalAlpha = alpha * (page?.alpha ?? 1) * 0.95; g.font = `italic 500 ${meaning.size}px Lora`;
    meaning.lines.forEach((ln, i) => g.fillText(ln.join(' '), LAYOUT.textColumnX, meaningTop + i * meaning.size * TRANSLATION.lineHeight));
  }
  g.globalAlpha = alpha * (page?.alpha ?? 1); g.font = '700 32px Jakarta'; g.fillStyle = C.gold;
  if (beat.source) g.fillText(beat.source, LAYOUT.textColumnX, meaning && (!page || page.isMeaning) ? meaningSourceY : arabicSourceY, width);
  g.restore();
}

/**
 * Paint the verse the scene asked for, over its drawing, faded with the beat. A scene that quotes a verse or hadith but
 * forgot to ask gets it too: no quote is ever left out.
 */
function flushVerse(g, fade, t, sceneBeat) {
  if (!verseAsked) verse(g, sceneBeat, 1);
  verseAsked = false;
  if (!pendingVerse) return;
  const { beat, alpha, y } = pendingVerse;
  pendingVerse = null;
  paintVerse(g, beat, alpha * fade, y, t);
}

/** The source of a beat without Arabic (a story or a scholar's words), at the top where verse sources sit. */
const SOURCE_LABEL = { y: LAYOUT.sourceY, size: 30, maxWidth: SW - 160 };
function sourceLabel(g, beat, alpha) {
  if (beat.arabic || !beat.source || slideMode) return;
  g.save();
  g.globalAlpha = alpha; g.textAlign = 'center'; g.direction = 'ltr'; g.fillStyle = C.gold;
  g.shadowColor = 'rgba(16,18,38,0.6)'; g.shadowBlur = 10;
  g.font = `700 ${SOURCE_LABEL.size}px Jakarta`;
  g.fillText(beat.source, SW / 2, SOURCE_LABEL.y, SOURCE_LABEL.maxWidth);
  g.restore();
}

const offsets = BEATS.map((_, i) => BEATS.slice(0, i).reduce((s, b) => s + b.total, 0));
const VIDEO_TOTAL = BEATS.reduce((s, b) => s + b.total, 0);
const fonts = [
  ['Lora', 'lora-latin-500-normal', '500', 'normal'], ['Lora', 'lora-latin-700-normal', '700', 'normal'], ['Lora', 'lora-latin-500-italic', '500', 'italic'],
  ['Jakarta', 'plus-jakarta-sans-latin-700-normal', '700', 'normal'], ['Jakarta', 'plus-jakarta-sans-latin-500-normal', '500', 'normal'],
  ['Naskh', 'noto-naskh-arabic-arabic-500-normal', '500', 'normal'],
  ['Cormorant', 'cormorant-garamond-latin-600-normal', '600', 'normal'],
];

/**
 * The handle as a quiet watermark in the empty band between the drawing and the subtitles: cutting it off would cut
 * the words or the picture too, and app buttons and captions never cover it. Each beat it sits a little elsewhere
 * and drifts slowly, so watermark removers that expect a fixed spot cannot erase it.
 */
const WATERMARK = { y: LAYOUT.watermarkY, alpha: 0.42, size: 24, drift: 26, spots: [0, -150, 120, -70, 160, -130, 60] };
function watermark(g, index, t) {
  const x = SW / 2 + (WATERMARK.spots[index % WATERMARK.spots.length] + Math.sin(t * 0.35 + index) * WATERMARK.drift) * LAYOUT.watermarkSpread;
  g.save();
  g.globalAlpha = WATERMARK.alpha; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
  g.letterSpacing = '1px'; g.font = `500 ${WATERMARK.size}px Jakarta`; g.fillStyle = C.cream;
  g.shadowColor = 'rgba(16,18,38,0.5)'; g.shadowBlur = 6;
  g.fillText('@tasnie.journey', x, WATERMARK.y);
  g.restore();
}

/** Spacing of the follow list (px at scale 1). */
const SOCIAL_ROW_PX = 92, SOCIAL_NAME_OFFSET_PX = 36, SOCIAL_CARD_PAD_PX = 34, SOCIAL_CARD_WIDTH_PX = 520;

/** The follow list on a soft dark card: per line the platforms (small gold capitals) over the account name. */
function socials(g, alpha, top, scale = 1) {
  if (!SOCIALS.length || alpha <= 0) return;
  const height = socialsHeight(scale);
  const width = SOCIAL_CARD_WIDTH_PX * scale;
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = 'rgba(16,18,38,0.32)';
  g.beginPath(); g.roundRect(SW / 2 - width / 2, top, width, height, 28 * scale); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
  g.shadowColor = 'rgba(16,18,38,0.5)'; g.shadowBlur = 8;
  SOCIALS.forEach((s, i) => {
    const y = top + (SOCIAL_CARD_PAD_PX + 12 + i * SOCIAL_ROW_PX) * scale;
    g.letterSpacing = `${3 * scale}px`;
    g.font = `700 ${Math.round(20 * scale)}px Jakarta`; g.fillStyle = C.gold; g.fillText(s.platforms.toUpperCase(), SW / 2, y);
    g.letterSpacing = '0px';
    g.font = `500 ${Math.round(34 * scale)}px Lora`; g.fillStyle = C.cream; g.fillText(s.name, SW / 2, y + SOCIAL_NAME_OFFSET_PX * scale);
  });
  g.restore();
}

/**
 * The hook's words as a big title from the very first frame, so someone scrolling past with the sound off still
 * reads why to stay; it fades out as the hook ends.
 */
const HOOK_TITLE = { top: LAYOUT.textTop, bottom: LAYOUT.textBottom, size: 92, minSize: 64, lineHeight: 1.12, width: LAYOUT.textColumnWidth, fadeSeconds: 0.4 };
function hookTitle(g, t, beat) {
  const words = (beat.onScreen || '').split(/\s+/).filter(Boolean);
  if (!words.length) return;
  let size = HOOK_TITLE.size, lines;
  // shrink until the title fits its band
  for (;;) {
    g.font = `600 ${size}px Cormorant`;
    lines = wrap(g, words, HOOK_TITLE.width);
    if (lines.length * size * HOOK_TITLE.lineHeight <= HOOK_TITLE.bottom - HOOK_TITLE.top || size <= HOOK_TITLE.minSize) break;
    size -= 4;
  }
  const step = size * HOOK_TITLE.lineHeight;
  const top = (HOOK_TITLE.top + HOOK_TITLE.bottom) / 2 - (lines.length * step) / 2 + size * 0.8;
  g.save();
  g.globalAlpha = 1 - prog(t, beat.total - HOOK_TITLE.fadeSeconds, beat.total);
  g.textAlign = 'center'; g.fillStyle = C.cream;
  g.shadowColor = 'rgba(16,18,38,0.55)'; g.shadowBlur = 18;
  lines.forEach((l, i) => g.fillText(l.join(' '), LAYOUT.textColumnX, top + i * step));
  g.restore();
}

/**
 * The end card: once the closing words are said the picture and subtitle fade and the follow list comes up large
 * in the middle of the screen, where no platform lays its caption or buttons over the reel. It fills the reel's
 * last seconds (the shared JOURNEY_END_HOLD_SECONDS keeps that much after the voice).
 */
const END_CARD = { seconds: 3, fadeSeconds: 0.5, scale: 1.45 };

/** The follow list's height at `scale` (px). */
const socialsHeight = (scale) => (SOCIAL_CARD_PAD_PX * 2 + SOCIAL_ROW_PX * SOCIALS.length - (SOCIAL_ROW_PX - SOCIAL_NAME_OFFSET_PX - 24)) * scale;

/** How far the end card has come in at `t` of the last beat, 0 (not yet) .. 1 (fully shown). */
function endCardShown(t, beat) {
  const start = beat.total - END_CARD.seconds;
  return outCubic(prog(t, start, start + END_CARD.fadeSeconds));
}

/** The hook's picture starts this far in, so the first frame already shows it half drawn instead of an empty sky. */
const HOOK_HEAD_START_SECONDS = 0.8;

// ---- the wide (16:9) YouTube video: picture panel on the left, a card of words on the right, hills, subtitle band ----

/**
 * Where a scene's picture lands on the wide screen: the reel's picture area (y SCENE_TOP–SCENE_BOTTOM, the whole
 * width) shrunk into the left panel, so the drawing fills half the screen instead of floating small in the sky.
 */
const PANEL = { x: 60, y: 184, scale: 0.82, sceneTop: 440 };
/** Where the drawn ground of a scene (reel y ±1210) lands, so the hills across the screen meet it. */
const HORIZON_Y = PANEL.y + (1210 - PANEL.sceneTop) * PANEL.scale;
/** The card of words on the right: label, key line or verse, source. */
const CARD = { x: 990, y: 110, width: 860, height: 640, minHeight: 380, pad: 60, minPad: 40, radius: 36, riseSeconds: 0.5, risePx: 22 };
const CARD_TEXT_WIDTH = CARD.width - CARD.pad * 2;
/** A verse's meaning may take more of the card than a key line: it is the verse itself, in Indonesian. */
const CARD_TRANSLATION_MAX_PX = 210;
/** Below this size the meaning gets a page of its own. */
const CARD_TRANSLATION_MIN_SIZE = 28;
/** Room for the Arabic or the meaning alone on the card. */
const CARD_PAGE_MAX_PX = 380;
const CARD_CENTER_X = CARD.x + CARD.width / 2;
/** How far below its label the gold stroke runs (px). */
const RULE_OFFSET_PX = 8;
const HEADLINE = { size: 76, hookSize: 96, minSize: 48, lineHeight: 1.14 };
const SUBTITLE_BAND = { top: 872, alpha: 0.42 };
const PROGRESS = { height: 6, gapPx: 4 };

/** The beats of the same reel as beat `i`: in a compilation its own part, else the whole video. */
const samePart = (i) => BEATS.filter((b) => (b.part?.index ?? 0) === (BEATS[i].part?.index ?? 0));
/** Each beat's step number within its reel (1-based for a step), so the card can say "Langkah 2 dari 4". */
const STEP_NUMBER = BEATS.map((b, i) => BEATS.slice(0, i + 1).filter((x) => x.kind === 'step' && (x.part?.index ?? 0) === (b.part?.index ?? 0)).length);
const STEP_TOTAL = BEATS.map((_, i) => samePart(i).filter((b) => b.kind === 'step').length);
const HADITH_SOURCE = /\bHR\b|Bukhari|Muslim|Tirmidzi|Abu Dawud|Ahmad/i;

/** The small gold label of a beat's card: which part of the video this is. */
function cardLabel(beat, index) {
  switch (beat.kind) {
    case 'feeling': return 'MASALAHNYA';
    case 'story': return beat.source ? 'KISAHNYA' : 'PELAJARANNYA';
    case 'verse': return HADITH_SOURCE.test(beat.source ?? '') && !/\bQS\b/.test(beat.source ?? '') ? 'SABDA NABI ﷺ' : 'FIRMAN ALLAH';
    case 'step': return STEP_TOTAL[index] > 1 ? `LANGKAH ${STEP_NUMBER[index]} DARI ${STEP_TOTAL[index]}` : 'LANGKAH KECIL';
    case 'cta': return 'PENUTUP';
    // in a compilation each reel opens with its part, so the viewer knows a new one starts
    case 'hook': return beat.part ? `BAGIAN ${beat.part.index + 1} DARI ${beat.part.total}` : '';
    default: return '';
  }
}

/** Lines of a text in a font, shrunk from `size` until they fit `maxHeight`. */
function fitLines(g, text, family, weight, size, minSize, maxHeight, lineHeight) {
  const words = (text || '').split(/\s+/).filter(Boolean);
  for (;;) {
    g.font = `${weight} ${size}px ${family}`;
    const lines = wrap(g, words, CARD_TEXT_WIDTH);
    if (lines.length * size * lineHeight <= maxHeight || size <= minSize) return { lines: lines.map((l) => l.join(' ')), size };
    size -= 4;
  }
}

/** How tall a card's blocks stand, with the gaps between them (px). */
const blocksHeight = (blocks) => blocks.reduce((sum, b) => sum + b.lines.length * b.size * (b.lineHeight ?? 1.25) + b.gap, 0);

/** The blocks of words in a beat's card, top to bottom: label, then the verse (Arabic, source, gist) or the key line and source. */
function cardBlocks(g, beat, index, t) {
  const blocks = [];
  const label = cardLabel(beat, index);
  if (label) blocks.push({ lines: [label], size: 22, family: 'Jakarta', weight: 700, color: C.gold, gap: 44, spacing: 4, rule: true });
  if (beat.arabic) {
    const source = beat.source ? [{ lines: [beat.source], size: 28, family: 'Jakarta', weight: 700, color: C.gold, gap: 26, squeeze: true }] : [];
    const arabicBlock = (maxPx) => ({ ...fitLines(g, beat.arabic, 'Naskh', 500, 56, 38, maxPx, 1.7), family: 'Naskh', weight: 500, color: C.cream, gap: 18, rtl: true, lineHeight: 1.7 });
    const meaningBlock = (size, minSize, maxPx) => ({ ...fitLines(g, beat.translation, 'Lora', 'italic 500', size, minSize, maxPx, 1.3), family: 'Lora', weight: 'italic 500', color: C.cream, gap: 22, lineHeight: 1.3 });
    if (!beat.translation) {
      const gist = beat.onScreen ? [{ ...fitLines(g, beat.onScreen, 'Lora', 500, 38, 28, 140, 1.3), family: 'Lora', weight: 500, color: C.cream, gap: 0, lineHeight: 1.3 }] : [];
      return [...blocks, arabicBlock(300), ...source, ...gist];
    }
    const arabic = arabicBlock(300), meaning = meaningBlock(36, CARD_TRANSLATION_MIN_SIZE, CARD_TRANSLATION_MAX_PX);
    const together = [...blocks, arabic, ...source, { ...meaning, gap: 0 }];
    if (blocksHeight(together) <= CARD.height - CARD.minPad * 2) return together;
    // too long to read together: the Arabic first, then its meaning
    const page = quotePage(t, beat);
    return [...blocks, ...[page.isMeaning ? meaningBlock(42, 24, CARD_PAGE_MAX_PX) : arabicBlock(CARD_PAGE_MAX_PX), ...source].map((block) => ({ ...block, alpha: page.alpha }))];
  }
  const isHook = beat.kind === 'hook';
  const headline = fitLines(g, beat.onScreen, 'Cormorant', 600, isHook ? HEADLINE.hookSize : HEADLINE.size, HEADLINE.minSize, isHook ? 470 : 400, HEADLINE.lineHeight);
  blocks.push({ ...headline, family: 'Cormorant', weight: 600, color: C.cream, gap: 26, lineHeight: HEADLINE.lineHeight });
  if (beat.source) blocks.push({ lines: [beat.source], size: 26, family: 'Jakarta', weight: 700, color: C.gold, gap: 0, squeeze: true });
  return blocks;
}

/** The card of words beside the picture, rising in as the beat starts; the hook's is there from the first frame. */
function infoCard(g, t, beat, index, alpha) {
  if (alpha <= 0) return;
  const enter = index === 0 ? 1 : outCubic(prog(t, 0, CARD.riseSeconds));
  const blocks = cardBlocks(g, beat, index, t);
  const height = blocksHeight(blocks);
  g.save();
  g.globalAlpha = alpha * enter;
  g.translate(0, (1 - enter) * CARD.risePx);
  // the card hugs its words (never smaller than minHeight), centred in the space beside the picture
  const isPaged = blocks.some((b) => b.alpha !== undefined);
  const cardHeight = isPaged ? CARD.height : clamp(height + CARD.pad * 2, CARD.minHeight, CARD.height);
  const cardTop = CARD.y + (CARD.height - cardHeight) / 2;
  g.fillStyle = 'rgba(16,18,38,0.30)';
  g.beginPath(); g.roundRect(CARD.x, cardTop, CARD.width, cardHeight, CARD.radius); g.fill();
  g.strokeStyle = 'rgba(217,178,111,0.35)'; g.lineWidth = 2; g.stroke();
  let y = cardTop + (cardHeight - height) / 2;
  g.textAlign = 'center'; g.textBaseline = 'top';
  g.shadowColor = 'rgba(16,18,38,0.55)'; g.shadowBlur = 14;
  for (const b of blocks) {
    g.globalAlpha = alpha * enter * (b.alpha ?? 1);
    g.font = `${b.weight} ${b.size}px ${b.family}`; g.fillStyle = b.color; g.direction = b.rtl ? 'rtl' : 'ltr';
    g.letterSpacing = `${b.spacing ?? 0}px`;
    const step = b.size * (b.lineHeight ?? 1.25);
    for (const ln of b.lines) {
      g.fillText(ln, CARD_CENTER_X, y, b.squeeze ? CARD_TEXT_WIDTH : undefined);
      y += step;
    }
    g.letterSpacing = '0px';
    if (b.rule) {
      // a short hand-drawn gold stroke under the label, drawn in as the card comes up
      const k = index === 0 ? 1 : outCubic(prog(t, 0.15, 0.9));
      const ruleY = y + RULE_OFFSET_PX;
      line(g, bezier([CARD_CENTER_X - 70, ruleY], [CARD_CENTER_X - 20, ruleY - 6], [CARD_CENTER_X + 20, ruleY + 6], [CARD_CENTER_X + 70, ruleY], 16), k, { color: C.gold, width: 3, seed: 40 + index, alpha: 0.8 });
    }
    y += b.gap;
  }
  g.restore();
}

/** Two layers of soft hand-drawn hills across the screen, the ground the picture stands on, drifting very slowly. */
function horizon(g, global) {
  const layers = [
    { y: HORIZON_Y - 26, amp: 26, waves: 2.2, fill: 'rgba(16,18,38,0.16)', stroke: 0.22, seed: 7, drift: 6 },
    { y: HORIZON_Y, amp: 18, waves: 3.1, fill: 'rgba(16,18,38,0.26)', stroke: 0.5, seed: 3, drift: 10 },
  ];
  for (const layer of layers) {
    const shift = Math.sin(global * 0.05 + layer.seed) * layer.drift;
    const pts = [];
    for (let x = -40; x <= SW + 40; x += 40) pts.push([x + shift, layer.y - layer.amp * Math.sin((x / SW) * Math.PI * layer.waves + layer.seed)]);
    g.save();
    g.fillStyle = layer.fill;
    g.beginPath(); g.moveTo(pts[0][0], SH);
    for (const [x, y] of pts) g.lineTo(x, y);
    g.lineTo(pts.at(-1)[0], SH); g.closePath(); g.fill();
    g.restore();
    line(g, pts, 1, { color: C.cream, width: 3, seed: layer.seed, alpha: layer.stroke });
  }
}

/** A soft dark band under the subtitles so the words read on the bright dawn sky at the end of the video. */
function subtitleBand(g, alpha) {
  const grad = g.createLinearGradient(0, SUBTITLE_BAND.top, 0, SH);
  grad.addColorStop(0, 'rgba(16,18,38,0)'); grad.addColorStop(0.45, `rgba(16,18,38,${SUBTITLE_BAND.alpha * alpha})`); grad.addColorStop(1, `rgba(16,18,38,${SUBTITLE_BAND.alpha * alpha})`);
  g.fillStyle = grad; g.fillRect(0, SUBTITLE_BAND.top, SW, SH - SUBTITLE_BAND.top);
}

/** The progress bar cut into one segment per beat, so the viewer sees the parts of the video and where they are. */
function segmentedProgress(g, global) {
  g.save();
  BEATS.forEach((b, i) => {
    const x = (offsets[i] / VIDEO_TOTAL) * SW + (i ? PROGRESS.gapPx / 2 : 0);
    const width = (b.total / VIDEO_TOTAL) * SW - PROGRESS.gapPx;
    const done = clamp((global - offsets[i]) / b.total);
    g.fillStyle = 'rgba(247,241,230,0.18)'; g.fillRect(x, 0, width, PROGRESS.height);
    g.fillStyle = C.gold; g.globalAlpha = 0.9; g.fillRect(x, 0, width * done, PROGRESS.height); g.globalAlpha = 1;
  });
  g.restore();
}

/** Move the scene's reel coordinates into the wide screen's left panel. */
function toPanel(g) {
  g.translate(PANEL.x, PANEL.y - PANEL.sceneTop * PANEL.scale);
  g.scale(PANEL.scale, PANEL.scale);
}

/** Wire scene `index` to the page contract; `draw(g, t, beat)` paints its picture over the sky. */
export function run(index, draw) {
  const beat = BEATS[index];
  if (!beat) throw new Error(`Beat ${index + 1} tidak ada di beats.js`);
  if (typeof draw !== 'function') throw new Error(`SCENES[${index}] belum ada: tulis satu fungsi gambar untuk setiap beat`);
  const params = new URLSearchParams(location.search), SCALE = parseFloat(params.get('scale') || '1');
  const cv = document.querySelector('#c'), ctx = cv.getContext('2d');
  cv.width = Math.round(SW * SCALE); cv.height = Math.round(SH * SCALE);
  const render = (t) => {
    pose = Math.floor(t * POSES_PER_SECOND + 1e-6) + index * 100;
    const g = ctx;
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const global = offsets[index] + t;
    sky(g, global / VIDEO_TOTAL, global);
    if (WIDE) horizon(g, global);
    const isHook = index === 0 && beat.kind === 'hook';
    const fadeIn = isHook ? 1 : outCubic(prog(t, 0, 0.35));
    const isLast = index === BEATS.length - 1;
    const endCard = isLast && beat.kind === 'cta' ? endCardShown(t, beat) : 0;
    const fadeOut = isLast ? 1 - endCard : 1 - prog(t, beat.total - 0.3, beat.total);
    g.save(); g.globalAlpha = fadeIn * fadeOut; if (WIDE) toPanel(g); draw(g, isHook ? t + HOOK_HEAD_START_SECONDS : t, beat); g.restore();
    flushVerse(g, fadeIn * fadeOut, t, beat);
    if (WIDE) infoCard(g, t, beat, index, isHook ? fadeOut : fadeIn * fadeOut);
    else if (isHook) hookTitle(g, t, beat);
    else sourceLabel(g, beat, fadeIn * fadeOut);
    if (WIDE) subtitleBand(g, fadeOut);
    g.save(); g.globalAlpha = fadeOut; subtitle(g, t, beat); g.restore();
    if (WIDE) segmentedProgress(g, global);
    else { g.fillStyle = C.gold; g.globalAlpha = 0.85; g.fillRect(0, 0, (W * global) / VIDEO_TOTAL, 6); g.globalAlpha = 1; }
    if (endCard > 0) socials(g, endCard, (SH - socialsHeight(END_CARD.scale)) / 2, END_CARD.scale);
    else if (beat.kind !== 'cta') watermark(g, index, t);
    g.textAlign = 'start';
  };
  window.TOTAL = beat.total;
  window.renderAt = render;
  window.ready = Promise.all(fonts.map(([family, file, weight, style]) => new FontFace(family, `url(${new URL(`../fonts/${file}.woff2`, import.meta.url)})`, { weight, style }).load().then((f) => document.fonts.add(f)))).then(() => {
    if (params.has('t') || window.top !== window) render(parseFloat(params.get('t') || '0'));
    else requestAnimationFrame(function loop(ms) { render((ms / 1000) % beat.total); requestAnimationFrame(loop); });
    return true;
  });
}

// ---- carousel slides (4:5): the scene's drawing above, the slide's words below, on the same sky ----

export const SLIDE_W = 1080, SLIDE_H = 1350;
/** The beat's drawing is shrunk into the top of the slide. */
const SLIDE_ART = { scale: 0.6, top: 40, sceneTop: 230, bottom: 700 };
const SLIDE_TEXT = { top: 740, bottom: 1215, width: 900 };
/** Height of the follow list on the last slide. */
const SLIDE_SOCIALS_PX = 200;
/** A slide's moment of its scene: near the end, when everything has been drawn. */
const SLIDE_SCENE_SHARE = 0.9;

/** Lines of `text` at `size`, wrapped to the text width. */
function textLines(g, text, size, weight = 500, family = 'Lora') {
  g.font = `${weight} ${size}px ${family}`;
  return text.split('\n').flatMap((para) => wrap(g, para.split(/\s+/).filter(Boolean), SLIDE_TEXT.width).map((ln) => ln.join(' ')));
}

/** The words of a slide, shrunk until they fit between the drawing and the handle; returns the blocks to draw. */
function slideBlocks(g, slide, bottom = SLIDE_TEXT.bottom) {
  for (let scale = 1; scale > 0.5; scale -= 0.05) {
    const blocks = [];
    if (slide.title) blocks.push({ lines: textLines(g, slide.title, Math.round((slide.kind === 'cover' ? 56 : 44) * scale), 700), size: Math.round((slide.kind === 'cover' ? 56 : 44) * scale), weight: 700, family: 'Lora', color: C.cream, gap: 18 });
    if (slide.arabic) blocks.push({ lines: textLines(g, slide.arabic, Math.round(44 * scale), 500, 'Naskh'), size: Math.round(44 * scale), weight: 500, family: 'Naskh', color: C.cream, gap: 14, rtl: true });
    if (slide.body) blocks.push({ lines: textLines(g, slide.body, Math.round(32 * scale)), size: Math.round(32 * scale), weight: 500, family: 'Lora', color: C.cream, gap: 14 });
    if (slide.source) blocks.push({ lines: [slide.source], size: Math.round(28 * scale), weight: 700, family: 'Jakarta', color: C.gold, gap: 0 });
    const height = blocks.reduce((sum, b) => sum + b.lines.length * b.size * 1.35 + b.gap, 0);
    if (height <= bottom - SLIDE_TEXT.top || scale <= 0.55) return { blocks, height };
  }
  return { blocks: [], height: 0 };
}

/** Wire one carousel slide to the page contract: `draw` is the scene of the beat it belongs to. */
export function runSlide(slide, draw) {
  slideMode = true;
  const beat = BEATS[slide.beat];
  const cv = document.querySelector('#c'), g = cv.getContext('2d');
  const SCALE = parseFloat(new URLSearchParams(location.search).get('scale') || '1');
  cv.width = Math.round(SLIDE_W * SCALE); cv.height = Math.round(SLIDE_H * SCALE);
  const render = () => {
    pose = slide.position * 7;
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const k = slide.total > 1 ? (slide.position - 1) / (slide.total - 1) : 0;
    g.save(); g.scale(1, SLIDE_H / H); sky(g, k * 0.9, slide.position * 3.1); g.restore();
    g.save();
    g.beginPath(); g.rect(0, SLIDE_ART.top, SLIDE_W, SLIDE_ART.bottom - SLIDE_ART.top); g.clip();
    g.translate((SLIDE_W - W * SLIDE_ART.scale) / 2, SLIDE_ART.top - SLIDE_ART.sceneTop * SLIDE_ART.scale);
    g.scale(SLIDE_ART.scale, SLIDE_ART.scale);
    if (draw && beat) draw(g, beat.total * SLIDE_SCENE_SHARE, beat);
    g.restore();
    // the last slide keeps room under its words for the follow list
    const bottom = slide.kind === 'cta' ? SLIDE_TEXT.bottom - SLIDE_SOCIALS_PX : SLIDE_TEXT.bottom;
    const { blocks, height } = slideBlocks(g, slide, bottom);
    let y = SLIDE_TEXT.top + (bottom - SLIDE_TEXT.top - height) / 2;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'top'; g.shadowColor = 'rgba(16,18,38,0.6)'; g.shadowBlur = 14;
    for (const b of blocks) {
      g.font = `${b.weight} ${b.size}px ${b.family}`; g.fillStyle = b.color; g.direction = b.rtl ? 'rtl' : 'ltr';
      for (const ln of b.lines) { g.fillText(ln, SLIDE_W / 2, y, SLIDE_TEXT.width); y += b.size * 1.35; }
      y += b.gap;
    }
    g.restore();
    if (slide.kind === 'cta') socials(g, 1, y + 24, 0.8);
    g.font = '500 24px Jakarta'; g.textAlign = 'center'; g.fillStyle = 'rgba(247,241,230,0.7)'; g.direction = 'ltr';
    // the watermark sits between the drawing and the words, where cropping it would cut the slide's content
    if (slide.kind !== 'cta') { g.globalAlpha = 0.42; g.textBaseline = 'middle'; g.fillText(slide.handle, SLIDE_W / 2, (SLIDE_ART.bottom + SLIDE_TEXT.top) / 2); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; }
    g.textAlign = 'right'; g.fillText(`${slide.position}/${slide.total}`, SLIDE_W - 48, 84);
    g.textAlign = 'start';
  };
  window.TOTAL = 1;
  window.renderAt = render;
  window.ready = Promise.all(fonts.map(([family, file, weight, style]) => new FontFace(family, `url(${new URL(`../fonts/${file}.woff2`, import.meta.url)})`, { weight, style }).load().then((f) => document.fonts.add(f)))).then(() => {
    render();
    return true;
  });
}
