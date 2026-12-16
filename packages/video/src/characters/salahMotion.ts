// A child performing the prayer (actions 'performing-salah' and 'praying-hastily'), seen from the side and facing
// the qibla on the right: standing with folded hands (qiyam), bowing with a flat back and the hands on the knees
// (rukuk), standing up again (i'tidal), prostrating with the forehead on the mat (sujud), sitting between the two
// prostrations, and prostrating again. The calm prayer holds every posture; the hasty one rushes through them and
// now and then turns the head back towards the playground. Pure functions of the frames, unit-tested.

export interface Point {
  x: number;
  y: number;
}

/** The side-view skeleton in rig px (240×400, the feet on y≈390). */
export interface SalahSkeleton {
  hip: Point;
  knee: Point;
  ankle: Point;
  toe: Point;
  shoulder: Point;
  elbow: Point;
  hand: Point;
  head: Point;
  /** How far the head is turned from upright (degrees, clockwise = towards the qibla). */
  headTurnDeg: number;
}

export const SALAH_POSTURES = ['qiyam', 'rukuk', 'itidal', 'sujud', 'duduk'] as const;
export type SalahPosture = (typeof SALAH_POSTURES)[number];

/** One rakaat in order: stand, bow, stand up, prostrate, sit, prostrate again. */
export const RAKAAT: readonly SalahPosture[] = ['qiyam', 'rukuk', 'itidal', 'sujud', 'duduk', 'sujud'];

const p = (x: number, y: number): Point => ({ x, y });

export const SALAH_SKELETONS: Record<SalahPosture, SalahSkeleton> = {
  // standing, the right hand over the left on the chest, the eyes on the place of prostration
  qiyam: { ankle: p(116, 378), toe: p(146, 388), knee: p(116, 342), hip: p(114, 300), shoulder: p(118, 222), elbow: p(140, 270), hand: p(160, 246), head: p(122, 150), headTurnDeg: 8 },
  // the back flat and level with the hips, the arms straight down to the knees
  rukuk: { ankle: p(76, 378), toe: p(106, 388), knee: p(74, 342), hip: p(70, 300), shoulder: p(160, 296), elbow: p(120, 326), hand: p(78, 340), head: p(218, 292), headTurnDeg: 90 },
  // upright again, the arms hanging at the sides
  itidal: { ankle: p(116, 378), toe: p(146, 388), knee: p(116, 342), hip: p(114, 300), shoulder: p(118, 222), elbow: p(122, 266), hand: p(124, 306), head: p(122, 150), headTurnDeg: 0 },
  // kneeling, the hips up over the knees, the forehead and both palms on the mat
  sujud: { ankle: p(36, 378), toe: p(28, 390), knee: p(100, 380), hip: p(80, 306), shoulder: p(156, 344), elbow: p(166, 370), hand: p(190, 386), head: p(200, 330), headTurnDeg: 110 },
  // sitting on the heels between the two prostrations, the hands on the thighs
  duduk: { ankle: p(60, 382), toe: p(44, 390), knee: p(150, 380), hip: p(82, 352), shoulder: p(90, 268), elbow: p(108, 316), hand: p(144, 352), head: p(98, 192), headTurnDeg: 10 },
};

/** How a prayer moves: how long each posture lasts and how long the body takes to move into it (frames). */
export interface SalahPace {
  postureFrames: number;
  blendFrames: number;
}

/** A calm prayer holds each posture about a second and a half (tuma'ninah). */
export const CALM_PACE: SalahPace = { postureFrames: 45, blendFrames: 14 };
/** A hurried prayer barely stops: about half a second per posture. */
export const HASTY_PACE: SalahPace = { postureFrames: 14, blendFrames: 8 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The posture at `elapsed` frames, the one before it, and how far (0..1, eased) the body has moved into it. */
export function salahPosture(elapsed: number, pace: SalahPace): { posture: SalahPosture; previous: SalahPosture; blend: number } {
  const frames = Math.max(0, elapsed);
  const index = Math.floor(frames / pace.postureFrames) % RAKAAT.length;
  const previous = RAKAAT[(index + RAKAAT.length - 1) % RAKAAT.length];
  // the very first posture is already taken: the prayer starts standing still
  if (frames < pace.postureFrames) return { posture: RAKAAT[0], previous: RAKAAT[0], blend: 1 };
  const t = Math.min(1, (frames % pace.postureFrames) / pace.blendFrames);
  return { posture: RAKAAT[index], previous, blend: smooth(t) };
}

/** Every so often the hurried child turns the head back to the playground (frames between two glances). */
export const GLANCE_PERIOD_FRAMES = 96;
/** One glance lasts this long (frames), easing out and back in. */
export const GLANCE_FRAMES = 36;
/** How far the head turns back during a glance (degrees, against the qibla). */
export const GLANCE_TURN_DEG = 35;

/** How far the head is turned back (0..1): a smooth bell at the start of each glance period. */
export function glanceAmount(elapsed: number): number {
  const phase = Math.max(0, elapsed) % GLANCE_PERIOD_FRAMES;
  if (phase >= GLANCE_FRAMES) return 0;
  return Math.sin((Math.PI * phase) / GLANCE_FRAMES) ** 2;
}

/** The skeleton at `elapsed` frames since the prayer started; `hasty` rushes and glances back. */
export function salahSkeleton(elapsed: number, hasty: boolean): SalahSkeleton {
  const { posture, previous, blend } = salahPosture(elapsed, hasty ? HASTY_PACE : CALM_PACE);
  const from = SALAH_SKELETONS[previous];
  const to = SALAH_SKELETONS[posture];
  const mixed = Object.fromEntries(
    (['hip', 'knee', 'ankle', 'toe', 'shoulder', 'elbow', 'hand', 'head'] as const).map((joint) => [joint, mixPoint(from[joint], to[joint], blend)]),
  ) as Omit<SalahSkeleton, 'headTurnDeg'>;
  const glance = hasty ? glanceAmount(elapsed) * GLANCE_TURN_DEG : 0;
  return { ...mixed, headTurnDeg: lerp(from.headTurnDeg, to.headTurnDeg, blend) - glance };
}
