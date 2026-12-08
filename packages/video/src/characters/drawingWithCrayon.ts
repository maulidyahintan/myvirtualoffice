// Motion of a child sitting cross-legged on the grass drawing with a crayon (action 'drawing-with-crayon'): the
// front hand slowly scribbles a little flower on a sheet of paper in front of him, and now and then he lifts his
// head to look at what he is drawing, then bows over the paper again. Pure functions of the frames since the
// action started, unit-tested. Coordinates are in the child's rig (before the sitting shift).
import type { ArmPose } from './motion';
import { reachRightArm, type Point } from './stackingBlocks';

/** Bowing over the paper and scribbling: 3.5 seconds at 30 fps. */
export const DRAW_FRAMES = 105;
/** Head lifted, looking at what he draws: 1.8 seconds at 30 fps. */
export const LOOK_FRAMES = 54;
export const CYCLE_FRAMES = DRAW_FRAMES + LOOK_FRAMES;
/** The head lifts and lowers softly over half a second at 30 fps. */
const LOOK_EASE_FRAMES = 15;
/** Drawing spells needed to finish the little picture. */
export const DRAWING_SPELLS = 3;

/** Crayon tip relative to the gripping point under the palm (the crayon leans a little outwards; rig px). */
export const CRAYON_TIP: Point = { x: 4, y: 15 };
/** The small back-and-forth of the scribbling hand (rig px, frames per radian). */
const SCRIBBLE_PX = 2.5;
const SCRIBBLE_FRAMES = 4;

/** Head bowed over the paper versus lifted to look up (rig px, positive = down). */
const HEAD_BOW_PX = 5;
const HEAD_LIFT_PX = -5;
/** Gaze: down and towards the paper while drawing; up and out to the thing he draws while looking. */
const GAZE_DRAWING: Point = { x: 0.6, y: 1 };
const GAZE_LOOKING: Point = { x: 1, y: -0.6 };

/** The other hand rests on the lap, breathing gently (degrees, frames per radian). */
const LAP_ARM: ArmPose = { bahu: 4, siku: -40 };
const REST_SWAY_DEG = 2;
const REST_SWAY_FRAMES = 30;

/** The sheet of paper lying on the grass in front of the child, slightly foreshortened (rig px). */
export const PAPER = { topY: 298, bottomY: 326, topLeftX: 134, topRightX: 200, bottomLeftX: 126, bottomRightX: 208 } as const;

/** Flower head: center, radii (flattened by the paper's tilt) and wavy petals. */
const FLOWER = { x: 166, y: 306, rx: 8, ry: 5, petalDip: 0.45, petals: 6, samples: 24 } as const;
/** Little sun in the paper's top-right corner. */
const SUN = { x: 186, y: 304, rx: 4, ry: 2.5, samples: 12 } as const;

export interface Stroke {
  points: readonly Point[];
  /** Whether the crayon touches the paper here (otherwise the hand just travels to the next stroke). */
  drawn: boolean;
}

export function ellipseLoop(cx: number, cy: number, radius: (angle: number) => { rx: number; ry: number }, samples: number): Point[] {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const angle = (i / samples) * 2 * Math.PI;
    const { rx, ry } = radius(angle);
    return { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
  });
}

function petalRadius(angle: number): { rx: number; ry: number } {
  const wave = 1 - FLOWER.petalDip * (0.5 - 0.5 * Math.cos(angle * FLOWER.petals));
  return { rx: FLOWER.rx * wave, ry: FLOWER.ry * wave };
}

const PETALS = ellipseLoop(FLOWER.x, FLOWER.y, petalRadius, FLOWER.samples);
const SUN_LOOP = ellipseLoop(SUN.x, SUN.y, () => ({ rx: SUN.rx, ry: SUN.ry }), SUN.samples);
const STEM_BOTTOM: Point = { x: FLOWER.x, y: 322 };
const STEM_TOP: Point = { x: FLOWER.x, y: FLOWER.y + FLOWER.ry };
const LEAF: Point[] = [{ x: 158, y: 318 }, { x: 162, y: 314 }, { x: FLOWER.x, y: 316 }];

/** The picture in drawing order: stem, petals, a leaf, a little sun; with the hand's moves between them. */
export const STROKES: readonly Stroke[] = [
  { points: [STEM_BOTTOM, STEM_TOP], drawn: true },
  { points: [STEM_TOP, PETALS[0]], drawn: false },
  { points: PETALS, drawn: true },
  { points: [PETALS[PETALS.length - 1], LEAF[0]], drawn: false },
  { points: LEAF, drawn: true },
  { points: [LEAF[LEAF.length - 1], SUN_LOOP[0]], drawn: false },
  { points: SUN_LOOP, drawn: true },
];

const segmentLength = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

export function strokeLength(points: readonly Point[]): number {
  return points.slice(1).reduce((sum, p, i) => sum + segmentLength(points[i], p), 0);
}

const TOTAL_LENGTH = STROKES.reduce((sum, s) => sum + strokeLength(s.points), 0);

/** The start of a polyline up to `length` along it. */
export function truncate(points: readonly Point[], length: number): Point[] {
  const out: Point[] = [points[0]];
  let left = length;
  for (let i = 1; i < points.length && left > 0; i++) {
    const step = segmentLength(points[i - 1], points[i]);
    const t = Math.min(1, left / step);
    out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t });
    left -= step;
  }
  return out;
}

const smoothstep = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

const frameInCycle = (elapsed: number): number => Math.max(0, elapsed) % CYCLE_FRAMES;

/** How far the head is lifted to look up (0 = bowed over the paper, 1 = looking up). */
export function lookUp(elapsed: number): number {
  if (!Number.isFinite(elapsed)) return 0;
  const t = frameInCycle(elapsed);
  if (t < DRAW_FRAMES) return 0;
  return Math.min(smoothstep((t - DRAW_FRAMES) / LOOK_EASE_FRAMES), smoothstep((CYCLE_FRAMES - t) / LOOK_EASE_FRAMES));
}

/** Share of the picture already drawn (0..1); it only grows while he is bowed over the paper. */
export function drawingProgress(elapsed: number): number {
  if (!Number.isFinite(elapsed)) return 1;
  const frames = Math.max(0, elapsed);
  const drawnFrames = Math.floor(frames / CYCLE_FRAMES) * DRAW_FRAMES + Math.min(frameInCycle(frames), DRAW_FRAMES);
  return Math.min(1, drawnFrames / (DRAW_FRAMES * DRAWING_SPELLS));
}

/** The visible crayon lines on the paper `elapsed` frames after the action started. */
export function visibleStrokes(elapsed: number): Point[][] {
  let left = drawingProgress(elapsed) * TOTAL_LENGTH;
  const visible: Point[][] = [];
  for (const stroke of STROKES) {
    if (left <= 0) break;
    const length = strokeLength(stroke.points);
    if (stroke.drawn) visible.push(truncate(stroke.points, left));
    left -= length;
  }
  return visible;
}

/** Where the crayon's tip is on the path through the picture (without the scribble). */
function penOnPath(progress: number): Point {
  let left = progress * TOTAL_LENGTH;
  for (const stroke of STROKES) {
    const length = strokeLength(stroke.points);
    if (left <= length) {
      const drawn = truncate(stroke.points, left);
      return drawn[drawn.length - 1];
    }
    left -= length;
  }
  return SUN_LOOP[SUN_LOOP.length - 1];
}

/** Crayon tip: following the picture, scribbling softly back and forth, still while he looks up. */
export function crayonTip(elapsed: number, frame: number): Point {
  const pen = penOnPath(drawingProgress(elapsed));
  const scribble = Math.sin(frame / SCRIBBLE_FRAMES) * SCRIBBLE_PX * (1 - lookUp(elapsed));
  return { x: pen.x + scribble, y: pen.y };
}

/** Both arms while drawing: the left hand on the lap, the right hand guiding the crayon on the paper. */
export function crayonArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const tip = crayonTip(elapsed, frame);
  const sway = Math.sin(frame / REST_SWAY_FRAMES) * REST_SWAY_DEG;
  return {
    kiri: { bahu: LAP_ARM.bahu + sway, siku: LAP_ARM.siku },
    kanan: reachRightArm({ x: tip.x - CRAYON_TIP.x, y: tip.y - CRAYON_TIP.y }),
  };
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Head drop (rig px) and gaze while drawing: bowed over the paper, or lifted to look at the thing he draws. */
export function crayonHead(elapsed: number): { dropPx: number; gazeX: number; gazeY: number } {
  const up = lookUp(elapsed);
  return {
    dropPx: lerp(HEAD_BOW_PX, HEAD_LIFT_PX, up),
    gazeX: lerp(GAZE_DRAWING.x, GAZE_LOOKING.x, up),
    gazeY: lerp(GAZE_DRAWING.y, GAZE_LOOKING.y, up),
  };
}
