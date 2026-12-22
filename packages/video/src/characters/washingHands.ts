// Motion of a child washing his hands at a small sink (action 'washing-hands'): both hands wet under the running tap,
// the tap turns off while the palms and then the fingers are rubbed into a soapy lather, the tap runs again to rinse
// the soap away, and finally he lifts both clean hands up beside his head, proudly showing them. Runs once, then the
// last pose is held. Pure functions of the frames since the action started, unit-tested.
import { lerp, mixPose, type ArmPose } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';
import { reachBackArm } from './wudhu';

export const WASHING_PHASES = ['wetting', 'scrubbing-palms', 'scrubbing-fingers', 'rinsing', 'showing'] as const;
export type WashingPhase = (typeof WASHING_PHASES)[number];

/** How long each phase lasts (frames at 30 fps); the last one is held for the rest of the scene. */
export const PHASE_FRAMES: Record<WashingPhase, number> = {
  wetting: 60,
  'scrubbing-palms': 75,
  'scrubbing-fingers': 75,
  rinsing: 75,
  showing: Number.POSITIVE_INFINITY,
};
/** The hands glide from one phase's pose to the next over this many frames; lifting them up to show takes longer. */
const PHASE_BLEND_FRAMES = 30;
const SHOW_BLEND_FRAMES = 54;

/** Horizontal position of the water falling from the tap (rig px), in front of the child's tummy. */
export const TAP_WATER_X = 144;

/** The child's front shoulder (see Mamas.tsx). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };

/** Both palms under the stream, a little apart (rig px). */
const BACK_PALM_IN_WATER: Point = { x: TAP_WATER_X - 12, y: 292 };
const FRONT_PALM_IN_WATER: Point = { x: TAP_WATER_X + 12, y: 290 };
/** Palms pressed together over the basin, out of the stream (rig px). */
const BACK_PALM_SCRUBBING: Point = { x: TAP_WATER_X - 10, y: 282 };
const FRONT_PALM_SCRUBBING: Point = { x: TAP_WATER_X + 6, y: 282 };
/** Clean hands lifted up beside the head, palms out, shown proudly (rig px). */
const BACK_PALM_SHOWN: Point = { x: 26, y: 150 };
const FRONT_PALM_SHOWN: Point = { x: 214, y: 150 };

/** Palms slide up and down against each other, slowly (rig px, frames per radian: about 1.25 s per stroke). */
const PALM_RUB_PX = 4;
/** Interlaced fingers slide sideways, a little shorter (rig px). */
const FINGER_RUB_PX = 3;
const RUB_PERIOD_FRAMES = 6;
/** Under the water the hands bob gently (rig px). */
const WATER_BOB_PX = 2;
const WATER_BOB_PERIOD_FRAMES = 10;
/** Shown hands sway softly side to side (rig px, frames per radian). */
const SHOW_SWAY_PX = 3;
const SHOW_SWAY_PERIOD_FRAMES = 20;

/** The head bows over the sink while washing (rig px) and tilts a little, proudly, when showing (degrees). */
const WASHING_HEAD_DUCK_PX = 5;
const PROUD_HEAD_TILT_DEG = -4;
/** While washing the eyes are on the hands: a little to the front side and down (-1..1). */
const HANDS_GAZE: Point = { x: 0.3, y: 0.8 };

/** Soap lather builds up while scrubbing the palms and is rinsed off soon after the water runs again (frames). */
const SUDS_RINSE_DELAY_FRAMES = 15;
const SUDS_RINSE_FRAMES = 45;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const offset = (point: Point, dx: number, dy: number): Point => ({ x: point.x + dx, y: point.y + dy });

/** Where the phase starts (frames since the action started). */
export function phaseStart(phase: WashingPhase): number {
  let start = 0;
  for (const p of WASHING_PHASES) {
    if (p === phase) return start;
    start += PHASE_FRAMES[p];
  }
  return start;
}

export interface PhaseState {
  phase: WashingPhase;
  previous: WashingPhase;
  /** How far (0..1, eased) the hands have moved from the previous phase's pose. */
  blend: number;
  /** Frames since this phase started. */
  within: number;
}

/** Current phase, the one before it and the eased blend between them (the first phase starts fully blended). */
export function washingPhase(elapsed: number): PhaseState {
  const frames = Math.max(0, elapsed);
  const index = WASHING_PHASES.findIndex((p) => frames < phaseStart(p) + PHASE_FRAMES[p]);
  const phase = WASHING_PHASES[index];
  const within = frames - phaseStart(phase);
  const blendFrames = phase === 'showing' ? SHOW_BLEND_FRAMES : PHASE_BLEND_FRAMES;
  const blend = index === 0 ? 1 : smoothstep(clamp01(within / blendFrames));
  return { phase, previous: WASHING_PHASES[Math.max(0, index - 1)], blend, within };
}

/** How much a phase shapes the current frame (0..1). */
function phaseWeight(state: PhaseState, phase: WashingPhase): number {
  const now = state.phase === phase ? state.blend : 0;
  const before = state.previous === phase && state.previous !== state.phase ? 1 - state.blend : 0;
  return now + before;
}

/** Where the back and front palms are during a phase (rig px), with the phase's gentle rubbing or swaying. */
export function palmTargets(phase: WashingPhase, frame: number): { back: Point; front: Point } {
  const rub = Math.sin(frame / RUB_PERIOD_FRAMES);
  switch (phase) {
    case 'wetting':
    case 'rinsing': {
      const bob = Math.sin(frame / WATER_BOB_PERIOD_FRAMES) * WATER_BOB_PX;
      return { back: offset(BACK_PALM_IN_WATER, 0, bob), front: offset(FRONT_PALM_IN_WATER, 0, -bob) };
    }
    case 'scrubbing-palms':
      return { back: offset(BACK_PALM_SCRUBBING, 0, rub * PALM_RUB_PX), front: offset(FRONT_PALM_SCRUBBING, 0, -rub * PALM_RUB_PX) };
    case 'scrubbing-fingers':
      return { back: offset(BACK_PALM_SCRUBBING, -rub * FINGER_RUB_PX, 0), front: offset(FRONT_PALM_SCRUBBING, rub * FINGER_RUB_PX, 0) };
    case 'showing': {
      const sway = Math.sin(frame / SHOW_SWAY_PERIOD_FRAMES) * SHOW_SWAY_PX;
      return { back: offset(BACK_PALM_SHOWN, sway, 0), front: offset(FRONT_PALM_SHOWN, sway, 0) };
    }
  }
}

function phaseArms(phase: WashingPhase, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const { back, front } = palmTargets(phase, frame);
  return { kiri: reachBackArm(back), kanan: reachFrontArm(FRONT_SHOULDER, front) };
}

/** How strongly the tap runs (0..1): on while wetting and rinsing, off (saving water) while scrubbing and after. */
export function tapFlow(elapsed: number): number {
  const state = washingPhase(elapsed);
  return phaseWeight(state, 'wetting') + phaseWeight(state, 'rinsing');
}

/** How much soap lather is on the hands (0..1): it builds up while scrubbing and is rinsed off under the water. */
export function sudsAmount(elapsed: number): number {
  const { phase, within } = washingPhase(elapsed);
  switch (phase) {
    case 'wetting':
    case 'showing':
      return 0;
    case 'scrubbing-palms':
      return smoothstep(clamp01(within / PHASE_FRAMES['scrubbing-palms']));
    case 'scrubbing-fingers':
      return 1;
    case 'rinsing':
      return 1 - smoothstep(clamp01((within - SUDS_RINSE_DELAY_FRAMES) / SUDS_RINSE_FRAMES));
  }
}

/** How far the child has turned to proudly showing his clean hands (0..1). */
export function proudAmount(elapsed: number): number {
  return phaseWeight(washingPhase(elapsed), 'showing');
}

export interface WashingMotion {
  kiri: ArmPose;
  kanan: ArmPose;
  headDuckPx: number;
  headTiltDeg: number;
  gazeX: number;
  gazeY: number;
  /** 0..1: showing the clean hands with a proud smile. */
  proud: number;
}

/**
 * Arms, head and gaze for the frame (frames since the action started). `restingGazeX` is where the child looks when
 * not busy (towards Mother), used while showing the hands. Whole poses are blended, so no hand sweeps through the body.
 */
export function washingHandsMotion(elapsed: number, restingGazeX: number): WashingMotion {
  const state = washingPhase(elapsed);
  const frame = Math.max(0, elapsed);
  const from = phaseArms(state.previous, frame);
  const to = phaseArms(state.phase, frame);
  const proud = proudAmount(elapsed);
  return {
    kiri: mixPose(from.kiri, to.kiri, state.blend),
    kanan: mixPose(from.kanan, to.kanan, state.blend),
    headDuckPx: (1 - proud) * WASHING_HEAD_DUCK_PX,
    headTiltDeg: proud * PROUD_HEAD_TILT_DEG,
    gazeX: lerp(HANDS_GAZE.x, restingGazeX, proud),
    gazeY: lerp(HANDS_GAZE.y, 0, proud),
    proud,
  };
}

/** Little sparkles beside the shown hands twinkle slowly and never vanish, so nothing flickers (frames per radian). */
const SPARKLE_PERIOD_FRAMES = 14;
const SPARKLE_MIN_OPACITY = 0.45;

/** Opacity of the clean-hand sparkle `index` (0..1), fading in with the proud pose. */
export function cleanSparkle(elapsed: number, index: number): number {
  const twinkle = (Math.sin(Math.max(0, elapsed) / SPARKLE_PERIOD_FRAMES + index * 2) + 1) / 2;
  return proudAmount(elapsed) * lerp(SPARKLE_MIN_OPACITY, 1, twinkle);
}
