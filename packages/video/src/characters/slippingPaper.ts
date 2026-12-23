// Motion of Ali slipping a folded paper under a front door (action 'slipping-paper-under-door'): holding an umbrella
// over his head with the back hand, he squats down before the door at his right, lays the little folded paper on the
// floor at its foot and pushes it into the gap under the door until only a corner peeks out, stands up again and
// runs off home to the screen left with small, soft steps. Pure functions of `elapsed` (frames since the action
// started) in the standing child's rig (240×400, feet at y 392); points are floor coordinates (the squat included).
import { lerp, mixPose, type ArmPose } from './motion';
import { CROUCH_DEPTH_PX, CROUCH_DOWN_END, LID_CLOSED, STAND_END, crouchPx } from './puttingToysAway';
import { reachRightArm, type Point } from './stackingBlocks';

/** Timeline (frames at 30 fps): squat (0.8 s), lay the paper at the door (1 s), push it in (1 s), hand back (0.7 s). */
export const SQUAT_END = CROUCH_DOWN_END;
export const LAY_END = SQUAT_END + 30;
export const PUSH_END = LAY_END + 30;
export const HAND_BACK_END = PUSH_END + 20;
/** Standing up again takes as long as after tidying the toys (1 s); a short pause, then he runs (2 s). */
export const STAND_UP_END = HAND_BACK_END + (STAND_END - LID_CLOSED);
export const RUN_START = STAND_UP_END + 8;
export const RUN_FRAMES = 60;
export const RUN_END = RUN_START + RUN_FRAMES;
/** Over the last frames of the run he fades out softly, gone home. */
export const FADE_FRAMES = 18;

/** Where the front hand holds the folded paper in front of the tummy while standing (rig px). */
export const HOLD_GRIP: Point = { x: 182, y: 262 };
/** The paper laid on the floor just before the door's foot, and pushed under it with only a corner left (rig px). */
export const PAPER_ON_FLOOR: Point = { x: 192, y: 374 };
export const PAPER_UNDER_DOOR: Point = { x: 200, y: 368 };
/** Held upright the paper shows its face; lying on the floor it is seen flat, this share of its height. */
export const FLAT_PAPER_SCALE = 0.4;

/** The back hand holds the umbrella's handle under the chin, the shaft upright over the head (degrees). */
export const UMBRELLA_ARM: ArmPose = { bahu: -40, siku: -135 };
/** The front hand hangs relaxed while standing up, and swings softly while running (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const RUN_ARM: ArmPose = { bahu: 14, siku: -40 };
const RUN_ARM_SWING_DEG = 18;
/** The front arm bends into the running swing over this many frames, never with a jerk. */
const RUN_ARM_EASE_FRAMES = 12;

/** Running: the run goes this far to the screen left (rig px), with small soft hops and leg swings. */
export const RUN_DISTANCE_PX = 620;
export const RUN_HOP_PX = 6;
export const RUN_STRIDE_DEG = 20;
/** Frames per radian of the running steps: about two and a half steps a second, light but not hasty. */
const STEP_FRAMES_PER_RADIAN = 3.8;

/** Squatting, the head tilts and bows towards the door, the eyes on the paper (degrees, rig px, Face gaze). */
const HEAD_TILT_DEG = 7;
const HEAD_BOW_PX = 4;
const DOOR_GAZE_X = 0.9;
const STANDING_DOOR_GAZE_X = 0.5;
const PAPER_GAZE_Y = 0.8;
/** Running home he looks the way he goes. */
const RUN_GAZE_X = -1;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress (0..1) of the time between two frames. */
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, smooth(t)), y: lerp(a.y, b.y, smooth(t)) });

/** Frames since the start (never negative). */
const framesOf = (elapsed: number) => Math.max(0, elapsed);

/**
 * The same squat as tidying the toys, given as frames of that timeline: down while he slips the paper in, then up
 * again (so the shared squatting legs can be drawn with it).
 */
export function squatTimelineFrames(elapsed: number): number {
  const frames = framesOf(elapsed);
  if (frames < HAND_BACK_END) return Math.min(frames, CROUCH_DOWN_END);
  return Math.min(LID_CLOSED + frames - HAND_BACK_END, STAND_END);
}

/** How far the body has sunk into the squat (rig px). */
export const slipCrouchPx = (elapsed: number) => crouchPx(squatTimelineFrames(elapsed));

/** Whether he is squatting, getting down or standing up (the shared squatting legs are drawn until he is up). */
export const isSquatting = (elapsed: number) => framesOf(elapsed) < STAND_UP_END;

/** Where the front hand grips the paper (rig px, floor coordinates): held, laid at the door, pushed under it. */
export function paperHand(elapsed: number): Point {
  const frames = framesOf(elapsed);
  const held = { x: HOLD_GRIP.x, y: HOLD_GRIP.y + slipCrouchPx(frames) };
  if (frames < SQUAT_END) return held;
  if (frames < LAY_END) return blend(held, PAPER_ON_FLOOR, progress(frames, SQUAT_END, LAY_END));
  return blend(PAPER_ON_FLOOR, PAPER_UNDER_DOOR, progress(frames, LAY_END, PUSH_END));
}

export interface PaperState {
  /** where the paper's near edge is (rig px, floor coordinates) */
  at: Point;
  /** its drawn height share: 1 upright in the hand, FLAT_PAPER_SCALE lying on the floor */
  heightScale: number;
  /** on the floor at the door: from here the door's bottom edge hides the part pushed under it */
  atDoor: boolean;
}

/** The folded paper: in the hand, then lying at the door and slipping under it, where a corner stays peeking out. */
export function paperState(elapsed: number): PaperState {
  const frames = framesOf(elapsed);
  return {
    at: paperHand(frames),
    heightScale: lerp(1, FLAT_PAPER_SCALE, smooth(progress(frames, SQUAT_END, LAY_END))),
    atDoor: frames >= LAY_END,
  };
}

/** Phase of the running steps (radians), 0 when the run starts. */
const stepPhase = (elapsed: number) => (framesOf(elapsed) - RUN_START) / STEP_FRAMES_PER_RADIAN;

/** The front arm: grips the paper down to the door, then comes back to hang, then swings softly while running. */
function frontArm(elapsed: number): ArmPose {
  const frames = framesOf(elapsed);
  const crouch = slipCrouchPx(frames);
  const reachTo = (p: Point) => reachRightArm({ x: p.x, y: p.y - crouch });
  if (frames < PUSH_END) return reachTo(paperHand(frames));
  if (frames < HAND_BACK_END) return mixPose(reachTo(PAPER_UNDER_DOOR), REST_ARM, smooth(progress(frames, PUSH_END, HAND_BACK_END)));
  const runShare = smooth(progress(frames, RUN_START, RUN_START + RUN_ARM_EASE_FRAMES));
  const bent = mixPose(REST_ARM, RUN_ARM, runShare);
  return { bahu: bent.bahu + Math.sin(stepPhase(frames)) * RUN_ARM_SWING_DEG * runShare, siku: bent.siku };
}

/** Both arms: the back hand keeps the umbrella up all the time, the front hand does the slipping. */
export function slippingPaperArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: UMBRELLA_ARM, kanan: frontArm(elapsed) };
}

export interface RunHome {
  /** how far he has run to the screen left (rig px, negative) */
  offsetPx: number;
  /** soft hop of the running steps (rig px, up) */
  hopPx: number;
  /** leg swing of the running steps (degrees) */
  strideDeg: number;
  /** 1 while here, fading to 0 as he is gone home */
  opacity: number;
}

/** Running home: speeding up gently, small hops and leg swings, then softly gone. Still before the run starts. */
export function runHome(elapsed: number): RunHome {
  const frames = framesOf(elapsed);
  if (frames < RUN_START) return { offsetPx: 0, hopPx: 0, strideDeg: 0, opacity: 1 };
  const t = progress(frames, RUN_START, RUN_END);
  const phase = stepPhase(frames);
  return {
    offsetPx: -RUN_DISTANCE_PX * t * t,
    hopPx: Math.abs(Math.sin(phase)) * RUN_HOP_PX,
    strideDeg: Math.sin(phase) * RUN_STRIDE_DEG,
    opacity: 1 - smooth(progress(frames, RUN_END - FADE_FRAMES, RUN_END)),
  };
}

/** The body's transform: sunk into the squat, or running off home with little hops. */
export function slipBodyTransform(elapsed: number): string {
  const run = runHome(elapsed);
  return `translate(${run.offsetPx} ${slipCrouchPx(elapsed) - run.hopPx})`;
}

export interface SlipLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  /** head lowered (rig px, positive = down) */
  headDropPx: number;
}

/** Eyes on the door and the paper, the head bowed towards it while squatting; running, he looks where he goes. */
export function slipLook(elapsed: number): SlipLook {
  const squat = slipCrouchPx(elapsed) / CROUCH_DEPTH_PX;
  // once up again he turns his eyes away from the door, to the way home
  const turnHome = smooth(progress(framesOf(elapsed), STAND_UP_END, RUN_START));
  return {
    gazeX: lerp(lerp(STANDING_DOOR_GAZE_X, DOOR_GAZE_X, squat), RUN_GAZE_X, turnHome),
    gazeY: PAPER_GAZE_Y * squat,
    headTiltDeg: HEAD_TILT_DEG * squat,
    headDropPx: HEAD_BOW_PX * squat,
  };
}
