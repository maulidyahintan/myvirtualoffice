// Motion of a child brushing his teeth at a sink (action 'brushing-teeth'): the front hand slowly brushes the upper
// teeth, the lower teeth, the front teeth and then the back teeth, while white foam builds up at the mouth; then the
// back hand lifts a small cup to the mouth, the head tips back a little to gargle and the foam is rinsed away. The
// stages follow each other slowly and loop. Pure functions of the frames since the action started, unit-tested.
import { lerp, mixPose, type ArmPose } from './motion';
import { headPointOnBody, reachFrontArm, type Point } from './scratchingHead';
import { reachBackArm } from './wudhu';

export const BRUSHING_STAGES = ['upper', 'lower', 'front', 'back', 'rinse'] as const;
export type BrushingStage = (typeof BRUSHING_STAGES)[number];

/** How long each stage lasts (frames at 30 fps): 2.5 s per part of the teeth, 4 s to gargle. */
export const STAGE_FRAMES: Record<BrushingStage, number> = { upper: 75, lower: 75, front: 75, back: 75, rinse: 120 };
/** One whole round: four parts of the teeth brushed, then one rinse. */
export const CYCLE_FRAMES = BRUSHING_STAGES.reduce((sum, stage) => sum + STAGE_FRAMES[stage], 0);
/** The hands glide from one stage's position to the next over this many frames. */
const STAGE_BLEND_FRAMES = 36;

/** The mouth on the head drawing (head coordinates: the face is drawn at 120/132, the mouth 38 px below). */
const MOUTH_ON_HEAD: Point = { x: 120, y: 170 };
/** The child's front shoulder (see Mamas.tsx). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };

/** The fist holds the brush this far right of the mouth, so the brush head sits on the teeth (rig px). */
const BRUSH_REACH: Point = { x: 26, y: 4 };
/** One slow brushing stroke back and forth (frames per radian; about 1.25 s per stroke). */
const STROKE_PERIOD_FRAMES = 6;
/** How far a stroke moves the brush (rig px). */
const SIDE_STROKE_PX = 5;
const UP_DOWN_STROKE_PX = 4;
const BACK_STROKE_PX = 3;
/** Upper teeth a little higher, lower teeth a little lower (rig px). */
const UPPER_TEETH_PX = -3;
const LOWER_TEETH_PX = 4;
/** For the back teeth the brush goes deeper into the corner of the mouth (rig px). */
const BACK_TEETH_DEPTH_PX = -11;
/** The brush tips so its bristles point at the teeth being brushed (degrees, positive = clockwise). */
const BRUSH_TILT_DEG: Record<BrushingStage, number> = { upper: -12, lower: 12, front: 0, back: -4, rinse: 20 };
/** Brushing the back teeth the head leans a little away from the brush (degrees). */
const BACK_TEETH_HEAD_TILT_DEG = -4;

/** Where the hands wait when not busy (rig px): the brush lowered over the sink, the cup in front of the tummy. */
const BRUSH_HAND_REST: Point = { x: 176, y: 300 };
const CUP_HAND_REST: Point = { x: 92, y: 292 };
/** Gargling the head tips back a little and bobs very gently (rig px). */
export const RINSE_HEAD_LIFT_PX = 4;
const GARGLE_BOB_PX = 1;
const GARGLE_PERIOD_FRAMES = 4;
/** The fist holds the cup this far left of and below the mouth, so the rim touches the lips (rig px). */
const CUP_REACH: Point = { x: -12, y: 18 };

/** Foam builds up over the first part of brushing, then is rinsed away during the gargle (frames). */
const FOAM_BUILD_FRAMES = 60;
const FOAM_RINSE_START_FRAMES = 30;
const FOAM_RINSE_FRAMES = 40;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const offset = (point: Point, by: Point): Point => ({ x: point.x + by.x, y: point.y + by.y });

/** Where the stage starts within one round (frames). */
function stageStart(stage: BrushingStage): number {
  let start = 0;
  for (const s of BRUSHING_STAGES) {
    if (s === stage) return start;
    start += STAGE_FRAMES[s];
  }
  return start;
}

export interface StageState {
  stage: BrushingStage;
  previous: BrushingStage;
  /** How far (0..1, eased) the hands have moved from the previous stage's position. */
  blend: number;
  /** Frames since this stage started. */
  within: number;
}

/** Current stage of the round, the one before it and the eased blend between them. */
export function brushingStage(elapsed: number): StageState {
  const inCycle = Math.max(0, elapsed) % CYCLE_FRAMES;
  const index = BRUSHING_STAGES.findIndex((s) => inCycle < stageStart(s) + STAGE_FRAMES[s]);
  const stage = BRUSHING_STAGES[index];
  const within = inCycle - stageStart(stage);
  return {
    stage,
    previous: BRUSHING_STAGES[(index + BRUSHING_STAGES.length - 1) % BRUSHING_STAGES.length],
    blend: smoothstep(clamp01(within / STAGE_BLEND_FRAMES)),
    within,
  };
}

/** The mouth on the body for a head lifted by `liftPx` (rig px). */
function mouthOnBody(liftPx: number): Point {
  return headPointOnBody(MOUTH_ON_HEAD, 0, -liftPx);
}

/**
 * Where the brushing fist is at the teeth during a stage (rig px), with a slow stroke. While rinsing it stays at the
 * back teeth' spot; the arm itself is then lowered by blending towards its resting pose.
 */
export function brushHandTarget(stage: BrushingStage, frame: number): Point {
  const stroke = Math.sin(frame / STROKE_PERIOD_FRAMES);
  const atTeeth = offset(mouthOnBody(0), BRUSH_REACH);
  switch (stage) {
    case 'upper':
      return offset(atTeeth, { x: stroke * SIDE_STROKE_PX, y: UPPER_TEETH_PX });
    case 'lower':
      return offset(atTeeth, { x: stroke * SIDE_STROKE_PX, y: LOWER_TEETH_PX });
    case 'front':
      return offset(atTeeth, { x: 0, y: stroke * UP_DOWN_STROKE_PX });
    case 'back':
    case 'rinse':
      return offset(atTeeth, { x: BACK_TEETH_DEPTH_PX + stroke * BACK_STROKE_PX, y: 0 });
  }
}

/** Where the fist with the cup is while gargling (rig px): the rim at the lips of the tipped-up head. */
export function cupAtLips(): Point {
  return offset(mouthOnBody(RINSE_HEAD_LIFT_PX), CUP_REACH);
}

/** How much the child is rinsing now (0..1): rising into the gargle and easing out of it (not before the first one). */
export function rinseAmount(elapsed: number): number {
  const { stage, previous, blend } = brushingStage(elapsed);
  if (stage === 'rinse') return blend;
  const afterARinse = previous === 'rinse' && elapsed >= CYCLE_FRAMES;
  return afterARinse ? 1 - blend : 0;
}

/** How much white foam is at the mouth (0..1): it builds up while brushing and is rinsed away when gargling. */
export function foamAmount(elapsed: number): number {
  const { stage, within } = brushingStage(elapsed);
  if (stage === 'rinse') return 1 - smoothstep(clamp01((within - FOAM_RINSE_START_FRAMES) / FOAM_RINSE_FRAMES));
  const brushed = Math.max(0, elapsed) % CYCLE_FRAMES;
  return smoothstep(clamp01(brushed / FOAM_BUILD_FRAMES));
}

/** Tilt of the brush in the fist (degrees), easing from one stage to the next. */
export function brushTiltDeg(elapsed: number): number {
  const { stage, previous, blend } = brushingStage(elapsed);
  return lerp(BRUSH_TILT_DEG[previous], BRUSH_TILT_DEG[stage], blend);
}

export interface BrushingMotion {
  kiri: ArmPose;
  kanan: ArmPose;
  headTiltDeg: number;
  /** How far the head tips up (rig px). */
  headLiftPx: number;
}

const stageWeight = (state: StageState, stage: BrushingStage): number => {
  const now = state.stage === stage ? state.blend : 0;
  return now + (state.previous === stage ? 1 - state.blend : 0);
};

/** Arms and head for the frame (frames since the action started). */
export function brushingMotion(elapsed: number): BrushingMotion {
  const state = brushingStage(elapsed);
  const frame = Math.max(0, elapsed);
  const brush = mixPoint(brushHandTarget(state.previous, frame), brushHandTarget(state.stage, frame), state.blend);
  const rinse = rinseAmount(elapsed);
  const gargle = Math.sin(frame / GARGLE_PERIOD_FRAMES) * GARGLE_BOB_PX * rinse;
  // blending whole poses (not hand points) keeps the hands from sweeping through the shoulder on the way
  return {
    kiri: mixPose(reachBackArm(CUP_HAND_REST), reachBackArm(cupAtLips()), rinse),
    kanan: mixPose(reachFrontArm(FRONT_SHOULDER, brush), reachFrontArm(FRONT_SHOULDER, BRUSH_HAND_REST), rinse),
    headTiltDeg: stageWeight(state, 'back') * BACK_TEETH_HEAD_TILT_DEG,
    headLiftPx: rinse * RINSE_HEAD_LIFT_PX + gargle,
  };
}

/** Gargle bubbles float this high above the mouth over their short, slow life (rig px, frames). */
const BUBBLE_RISE_PX = 16;
const BUBBLE_FRAMES = 36;
const BUBBLE_STAGGER_FRAMES = 12;

/** Little gargle bubbles rising softly from the mouth: height above it (rig px) and opacity, per bubble. */
export function gargleBubble(elapsed: number, index: number): { risePx: number; opacity: number } {
  const t = ((Math.max(0, elapsed) + index * BUBBLE_STAGGER_FRAMES) % BUBBLE_FRAMES) / BUBBLE_FRAMES;
  return { risePx: t * BUBBLE_RISE_PX, opacity: rinseAmount(elapsed) * Math.sin(t * Math.PI) };
}
