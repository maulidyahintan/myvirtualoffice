// Motion of a child sitting cross-legged on the carpet beside Mother, drawing a daily schedule on a big sheet of
// paper with crayons (action 'writing-schedule'): one picture per spell (a television, a ball, a broom and the
// Qur'an), each with a little scribbled "word" under it, in its own crayon colour. After each picture he turns his
// head to Mother and nods softly, then bows over the paper again. Pure functions of the frames since the action
// started, unit-tested. Coordinates are in the child's rig (before the sitting shift).
import type { ArmPose } from './motion';
import { reachRightArm, type Point } from './stackingBlocks';
import { CRAYON_TIP, ellipseLoop, strokeLength, truncate, type Stroke } from './drawingWithCrayon';

/** Bowing over the paper drawing one picture: 4 seconds at 30 fps. */
export const WRITE_FRAMES = 120;
/** Turned to Mother, nodding: 2 seconds at 30 fps. */
export const GLANCE_FRAMES = 60;
export const CYCLE_FRAMES = WRITE_FRAMES + GLANCE_FRAMES;
/** The head turns to Mother and back softly over half a second at 30 fps. */
const GLANCE_EASE_FRAMES = 15;
/** Soft nods while looking at Mother, and how far the head dips in each (rig px). */
const NODS_PER_GLANCE = 2;
const NOD_PX = 3;

/** The small back-and-forth of the scribbling hand (rig px, frames per radian). */
const SCRIBBLE_PX = 2;
const SCRIBBLE_FRAMES = 4;

/** Head bowed over the paper (rig px, positive = down) and tilted towards Mother when looking at her (degrees). */
const HEAD_BOW_PX = 5;
const HEAD_TILT_TO_MOTHER_DEG = 5;
/** Gaze while drawing: down and towards the paper at his front hand. */
const GAZE_WRITING: Point = { x: 0.6, y: 1 };
/** Gaze while looking at Mother: level with her face. */
const GAZE_MOTHER_Y = -0.1;

/** The other hand rests on the lap, breathing gently (degrees, frames per radian). */
const LAP_ARM: ArmPose = { bahu: 4, siku: -40 };
const REST_SWAY_DEG = 2;
const REST_SWAY_FRAMES = 30;

/** The big sheet of paper lying on the carpet in front of the child, slightly foreshortened (rig px). */
export const PAPER = { topY: 288, bottomY: 324, topLeftX: 124, topRightX: 220, bottomLeftX: 118, bottomRightX: 226 } as const;

/** Each picture's cell: center x on the paper, top of the pictures and the line of scribbled words (rig px). */
const CELL_X = [138, 160, 182, 204] as const;
const WORD_Y = 316;
const WORD_HALF_WIDTH_PX = 7;
const WORD_WAVE_PX = 1.5;
const WORD_WAVES = 2;

const BALL = { y: 302, r: 6.5, samples: 16 } as const;
const BOOK_ORNAMENT = { y: 303, r: 3 } as const;

const p = (x: number, y: number): Point => ({ x, y });
const line = (...points: Point[]): Stroke => ({ points, drawn: true });

function television(cx: number): Stroke[] {
  return [
    line(p(cx - 4, 293), p(cx, 297), p(cx + 4, 293)),
    { points: [p(cx + 4, 293), p(cx - 8, 297)], drawn: false },
    line(p(cx - 8, 297), p(cx + 8, 297), p(cx + 8, 308), p(cx - 8, 308), p(cx - 8, 297)),
  ];
}

function ball(cx: number): Stroke[] {
  const loop = ellipseLoop(cx, BALL.y, () => ({ rx: BALL.r, ry: BALL.r }), BALL.samples);
  return [line(...loop), line(p(cx + BALL.r, BALL.y), p(cx - BALL.r, BALL.y))];
}

function broom(cx: number): Stroke[] {
  return [
    line(p(cx + 6, 292), p(cx, 302)),
    { points: [p(cx, 302), p(cx - 4, 302)], drawn: false },
    line(p(cx - 4, 302), p(cx + 4, 302), p(cx + 6, 310), p(cx - 6, 310), p(cx - 4, 302)),
    { points: [p(cx - 4, 302), p(cx, 302)], drawn: false },
    line(p(cx, 302), p(cx, 310)),
  ];
}

/** The Qur'an drawn neatly and respectfully: a closed book with its spine and an ornament on the cover. */
function quran(cx: number): Stroke[] {
  const o = BOOK_ORNAMENT;
  return [
    line(p(cx - 7, 296), p(cx + 7, 296), p(cx + 7, 310), p(cx - 7, 310), p(cx - 7, 296)),
    { points: [p(cx - 7, 296), p(cx - 5, 296)], drawn: false },
    line(p(cx - 5, 296), p(cx - 5, 310)),
    { points: [p(cx - 5, 310), p(cx + 1, o.y - o.r)], drawn: false },
    line(p(cx + 1, o.y - o.r), p(cx + 1 + o.r, o.y), p(cx + 1, o.y + o.r), p(cx + 1 - o.r, o.y), p(cx + 1, o.y - o.r)),
  ];
}

/** A little wavy line under the picture, the child's "word" for it. */
function scribbledWord(cx: number): Point[] {
  const steps = WORD_WAVES * 2;
  return Array.from({ length: steps + 1 }, (_, i) => p(cx - WORD_HALF_WIDTH_PX + (i * 2 * WORD_HALF_WIDTH_PX) / steps, WORD_Y - (i % 2) * WORD_WAVE_PX));
}

const lastPoint = (strokes: readonly Stroke[]): Point => {
  const points = strokes[strokes.length - 1].points;
  return points[points.length - 1];
};

/** A picture followed by its word, the hand travelling (not drawing) between them. */
function withWord(picture: Stroke[], cx: number): Stroke[] {
  const word = scribbledWord(cx);
  return [...picture, { points: [lastPoint(picture), word[0]], drawn: false }, line(...word)];
}

export interface ScheduleItem {
  name: 'television' | 'ball' | 'broom' | 'quran';
  color: string;
  strokes: readonly Stroke[];
}

const PICTURES: readonly Omit<ScheduleItem, 'strokes'>[] = [
  { name: 'television', color: '#4A7BD0' },
  { name: 'ball', color: '#E0504A' },
  { name: 'broom', color: '#C9822B' },
  { name: 'quran', color: '#2F8F57' },
];
const DRAWERS = { television, ball, broom, quran } as const;

/** The schedule in drawing order; each item starts with the hand's move from where the previous one ended. */
export const SCHEDULE: readonly ScheduleItem[] = PICTURES.reduce<ScheduleItem[]>((items, picture, i) => {
  const own = withWord(DRAWERS[picture.name](CELL_X[i]), CELL_X[i]);
  const previous = items[items.length - 1];
  const travel: Stroke[] = previous ? [{ points: [lastPoint(previous.strokes), own[0].points[0]], drawn: false }] : [];
  return [...items, { ...picture, strokes: [...travel, ...own] }];
}, []);

const ITEM_LENGTHS = SCHEDULE.map((item) => item.strokes.reduce((sum, s) => sum + strokeLength(s.points), 0));

const smoothstep = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const frameInCycle = (elapsed: number): number => Math.max(0, elapsed) % CYCLE_FRAMES;

/** How far the head is turned to Mother (0 = bowed over the paper, 1 = looking at her). */
export function glanceAtMother(elapsed: number): number {
  if (!Number.isFinite(elapsed)) return 0;
  const t = frameInCycle(elapsed);
  if (t < WRITE_FRAMES) return 0;
  return Math.min(smoothstep((t - WRITE_FRAMES) / GLANCE_EASE_FRAMES), smoothstep((CYCLE_FRAMES - t) / GLANCE_EASE_FRAMES));
}

/** Index of the picture being drawn (or just finished) `elapsed` frames after the action started. */
export function currentItem(elapsed: number): number {
  if (!Number.isFinite(elapsed)) return SCHEDULE.length - 1;
  return Math.min(SCHEDULE.length - 1, Math.floor(Math.max(0, elapsed) / CYCLE_FRAMES));
}

/** Share of one picture already drawn (0..1): one picture per drawing spell, never while looking at Mother. */
export function itemProgress(elapsed: number, index: number): number {
  if (!Number.isFinite(elapsed)) return 1;
  const spell = Math.floor(Math.max(0, elapsed) / CYCLE_FRAMES);
  if (spell === index) return Math.min(1, frameInCycle(elapsed) / WRITE_FRAMES);
  return Number(spell > index);
}

/** The visible crayon lines of a picture drawn up to `length` px along its path. */
function drawnLines(strokes: readonly Stroke[], length: number): Point[][] {
  let left = length;
  const visible: Point[][] = [];
  for (const stroke of strokes) {
    if (left <= 0) break;
    if (stroke.drawn) visible.push(truncate(stroke.points, left));
    left -= strokeLength(stroke.points);
  }
  return visible;
}

/** Where the crayon's tip is `length` px along a picture's path. */
function penAlong(strokes: readonly Stroke[], length: number): Point {
  let left = length;
  for (const stroke of strokes) {
    const strokeLen = strokeLength(stroke.points);
    if (left <= strokeLen) {
      const drawn = truncate(stroke.points, left);
      return drawn[drawn.length - 1];
    }
    left -= strokeLen;
  }
  return lastPoint(strokes);
}

/** The pictures on the paper so far, each in its own crayon colour. */
export function visibleSchedule(elapsed: number): { color: string; lines: Point[][] }[] {
  return SCHEDULE.map((item, i) => ({ color: item.color, lines: drawnLines(item.strokes, itemProgress(elapsed, i) * ITEM_LENGTHS[i]) })).filter(
    (item) => item.lines.length > 0,
  );
}

/** The colour of the crayon in his hand: the one of the picture he is drawing. */
export function crayonColor(elapsed: number): string {
  return SCHEDULE[currentItem(elapsed)].color;
}

/** Crayon tip: following the picture, scribbling softly back and forth, still while he looks at Mother. */
export function scheduleCrayonTip(elapsed: number, frame: number): Point {
  const index = currentItem(elapsed);
  const pen = penAlong(SCHEDULE[index].strokes, itemProgress(elapsed, index) * ITEM_LENGTHS[index]);
  const scribble = Math.sin(frame / SCRIBBLE_FRAMES) * SCRIBBLE_PX * (1 - glanceAtMother(elapsed));
  return { x: pen.x + scribble, y: pen.y };
}

/** Both arms while drawing the schedule: the left hand on the lap, the right hand guiding the crayon. */
export function scheduleArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const tip = scheduleCrayonTip(elapsed, frame);
  const sway = Math.sin(frame / REST_SWAY_FRAMES) * REST_SWAY_DEG;
  return {
    kiri: { bahu: LAP_ARM.bahu + sway, siku: LAP_ARM.siku },
    kanan: reachRightArm({ x: tip.x - CRAYON_TIP.x, y: tip.y - CRAYON_TIP.y }),
  };
}

/** How far the head dips in the soft nods while looking at Mother (rig px). */
export function nodDipPx(elapsed: number): number {
  const glance = glanceAtMother(elapsed);
  if (glance === 0) return 0;
  const phase = (frameInCycle(elapsed) - WRITE_FRAMES) / GLANCE_FRAMES;
  return glance * NOD_PX * (0.5 - 0.5 * Math.cos(2 * Math.PI * NODS_PER_GLANCE * phase));
}

/**
 * Head while drawing the schedule: bowed over the paper, or turned to Mother (on `motherSide`: -1 left, 1 right,
 * 0 when she isn't there and he looks at the viewer) nodding softly.
 */
export function scheduleHead(elapsed: number, motherSide: number): { dropPx: number; tiltDeg: number; gazeX: number; gazeY: number } {
  const glance = glanceAtMother(elapsed);
  const side = Math.sign(motherSide);
  return {
    dropPx: lerp(HEAD_BOW_PX, 0, glance) + nodDipPx(elapsed),
    tiltDeg: HEAD_TILT_TO_MOTHER_DEG * side * glance,
    gazeX: lerp(GAZE_WRITING.x, side, glance),
    gazeY: lerp(GAZE_WRITING.y, GAZE_MOTHER_Y, glance),
  };
}
