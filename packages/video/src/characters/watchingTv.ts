// A child watching television on the sofa, hugging a pillow (action 'watching-tv-hugging-pillow'): he sits on a
// sofa, both arms wrapped round a pillow at his chest, eyes on the glowing TV at his right. He slowly leans in
// towards the screen, absorbed, and now and then gives a small happy wiggle, squeezing the pillow. The TV screen
// shifts its colours slowly (never flickering). Pure functions of the frames since the action started.
import { mixPose, type ArmPose } from './motion';

/** The child sits this far lower than standing, on the sofa seat (rig px). */
export const SOFA_SIT_DROP_PX = 40;
/** The body leans from the hips (body px, before the sitting drop). */
export const LEAN_PIVOT = { x: 120, y: 330 } as const;

/** Frames to settle in and lean towards the screen. */
export const LEAN_IN_FRAMES = 36;
/** How far the absorbed child leans in towards the TV (degrees, clockwise = towards screen right). */
export const LEAN_DEG = 5;
/** The head drops a little forward while leaning in (rig px). */
export const LEAN_HEAD_DUCK_PX = 5;

/** A happy wiggle repeats every this many frames (about 4 s), first after a short wait. */
export const WIGGLE_CYCLE_FRAMES = 120;
export const WIGGLE_DELAY_FRAMES = 60;
/** One wiggle lasts this long (frames) and rocks side to side twice. */
export const WIGGLE_FRAMES = 48;
const WIGGLE_ROCKS = 2;
/** How far the body rocks and hops up in a wiggle (degrees, rig px). */
export const WIGGLE_DEG = 3;
export const WIGGLE_HOP_PX = 3;

/** Both forearms wrapped round the pillow in front of the chest (degrees). */
export const PILLOW_HUG_ARM: ArmPose = { bahu: 16, siku: -112 };
/** Squeezing the pillow tighter during a wiggle (degrees). */
const PILLOW_SQUEEZE_ARM: ArmPose = { bahu: 18, siku: -122 };
/** Slow breathing of the hugging arms (degrees, frames per radian). */
const BREATH_DEG = 1.5;
const BREATH_PERIOD_FRAMES = 30;
/** The pillow is squashed by this share at the tightest squeeze. */
export const PILLOW_SQUASH = 0.06;

/** Eyes on the TV at screen right, a little down at the screen (Face lihatX, lihatY). */
export const TV_GAZE = { x: 1, y: 0.15 } as const;

/** The screen colours cycle slowly: one full round of hues takes this many frames (12 s). */
export const SCREEN_HUE_CYCLE_FRAMES = 360;
const FULL_TURN_DEG = 360;
/** Soft glow around the screen, breathing slowly (opacity, frames per radian). */
export const GLOW_BASE_OPACITY = 0.3;
export const GLOW_PULSE_OPACITY = 0.08;
const GLOW_PERIOD_FRAMES = 40;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** How far he has leaned in towards the screen: 0 at the start .. 1, eased. */
export function leanIn(elapsed: number): number {
  return smoothstep(clamp01(elapsed / LEAN_IN_FRAMES));
}

/** Progress through the current happy wiggle (0..1), or null between wiggles. */
export function wiggleProgress(elapsed: number): number | null {
  if (elapsed < WIGGLE_DELAY_FRAMES) return null;
  const inCycle = (elapsed - WIGGLE_DELAY_FRAMES) % WIGGLE_CYCLE_FRAMES;
  return inCycle < WIGGLE_FRAMES ? inCycle / WIGGLE_FRAMES : null;
}

/** Strength of the wiggle: rises and falls softly over one wiggle (0 between wiggles). */
export function wiggleEnvelope(elapsed: number): number {
  const t = wiggleProgress(elapsed);
  return t === null ? 0 : Math.sin(Math.PI * t);
}

export interface TvBodyMotion {
  /** Rotation of the body about LEAN_PIVOT (degrees). */
  leanDeg: number;
  /** How far the body hops up off the seat (rig px, ≥ 0). */
  hopPx: number;
}

/** The body leaning in towards the TV, rocking and hopping softly in a happy wiggle. */
export function tvBodyMotion(elapsed: number): TvBodyMotion {
  const t = wiggleProgress(elapsed);
  const envelope = wiggleEnvelope(elapsed);
  const rock = t === null ? 0 : Math.sin(2 * Math.PI * WIGGLE_ROCKS * t) * envelope * WIGGLE_DEG;
  return { leanDeg: leanIn(elapsed) * LEAN_DEG + rock, hopPx: envelope * WIGGLE_HOP_PX };
}

/** SVG transform of the body group: seated on the sofa, leaning and wiggling. */
export function tvBodyTransform(elapsed: number): string {
  const { leanDeg, hopPx } = tvBodyMotion(elapsed);
  return `translate(0 ${SOFA_SIT_DROP_PX - hopPx}) rotate(${leanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`;
}

/** Both arms hugging the pillow, breathing softly and squeezing it in a wiggle. */
export function pillowHugArms(elapsed: number, f: number): { kiri: ArmPose; kanan: ArmPose } {
  const hug = mixPose(PILLOW_HUG_ARM, PILLOW_SQUEEZE_ARM, wiggleEnvelope(elapsed));
  const arm = { bahu: hug.bahu + Math.sin(f / BREATH_PERIOD_FRAMES) * BREATH_DEG, siku: hug.siku };
  return { kiri: arm, kanan: arm };
}

/** How much the hugged pillow is squashed (0 = round .. PILLOW_SQUASH at the tightest squeeze). */
export function pillowSquash(elapsed: number): number {
  return wiggleEnvelope(elapsed) * PILLOW_SQUASH;
}

/** How far the head ducks forward towards the screen (rig px). */
export function tvHeadDuckPx(elapsed: number): number {
  return leanIn(elapsed) * LEAN_HEAD_DUCK_PX;
}

/** Hue of the TV picture (degrees), turning slowly round the colour wheel. */
export function screenHue(f: number): number {
  return ((f % SCREEN_HUE_CYCLE_FRAMES) / SCREEN_HUE_CYCLE_FRAMES) * FULL_TURN_DEG;
}

/** Opacity of the soft glow around the switched-on screen. */
export function screenGlow(f: number): number {
  return GLOW_BASE_OPACITY + Math.sin(f / GLOW_PERIOD_FRAMES) * GLOW_PULSE_OPACITY;
}
