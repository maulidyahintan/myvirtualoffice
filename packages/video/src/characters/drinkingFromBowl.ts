// Motion of Mochi drinking from a small water bowl (action 'drinking-from-bowl'): Mochi walks slowly in from the
// right to a bowl standing on the floor in front of it, pauses, bows its head down to the water, then laps the water
// slowly with its tongue, eyes shut in relief, while its tail wags gently.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400).

/** Frames of one full walking step cycle; the walk lasts a whole number of cycles so the paws land flat. */
export const STEP_CYCLE_FRAMES = 20;
const WALK_STEP_CYCLES = 3;
/** Frames Mochi walks towards the bowl, and how far to the right it starts (rig px). */
export const WALK_FRAMES = STEP_CYCLE_FRAMES * WALK_STEP_CYCLES;
export const WALK_START_X_PX = 80;
/** Short pause at the bowl before bowing down (frames). */
const PAUSE_FRAMES = 10;
/** Frames to bow the head down to the water, and how far the head drops (rig px). */
export const BOW_START_FRAME = WALK_FRAMES + PAUSE_FRAMES;
const BOW_FRAMES = 30;
export const BOW_PX = 80;
/** Frame from which Mochi laps the water. */
export const LAP_START_FRAME = BOW_START_FRAME + BOW_FRAMES;
/** Frames of one slow lap of the tongue (out into the water and back). */
export const LAP_FRAMES = 24;
/** The head dips a little further with each lap (rig px). */
const LAP_DIP_PX = 3;
/** Relieved tail wag while drinking: amplitude (degrees), period and ease-in (frames). */
export const TAIL_WAG_DEG = 12;
const TAIL_WAG_PERIOD_FRAMES = 60;
const TAIL_WAG_EASE_IN_FRAMES = 30;

const FULL_TURN = 2 * Math.PI;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smooth(progress: number): number {
  const p = clamp01(progress);
  return p * p * (3 - 2 * p);
}

/** Mochi's sideways offset (rig px): from the right, easing slowly to rest in front of the bowl. */
export function walkX(elapsed: number): number {
  return WALK_START_X_PX * (1 - smooth(elapsed / WALK_FRAMES));
}

/** Walking step phase (radians) while walking towards the bowl; null once Mochi stands still. */
export function walkStep(elapsed: number): number | null {
  if (elapsed < 0 || elapsed >= WALK_FRAMES) return null;
  return (elapsed / STEP_CYCLE_FRAMES) * FULL_TURN;
}

/** How far the tongue is out into the water: 0 inside the mouth, 1 dipped in; slow, soft laps. */
export function tongueOut(elapsed: number): number {
  if (elapsed < LAP_START_FRAME) return 0;
  const t = ((elapsed - LAP_START_FRAME) % LAP_FRAMES) / LAP_FRAMES;
  return Math.sin(Math.PI * t) ** 2;
}

/** How far the head is bowed down towards the bowl (rig px), dipping a little with every lap. */
export function drinkingBow(elapsed: number): number {
  return smooth((elapsed - BOW_START_FRAME) / BOW_FRAMES) * BOW_PX + tongueOut(elapsed) * LAP_DIP_PX;
}

/** Mochi shuts its eyes contentedly once its head is down at the water. */
export function eyesShutWhileDrinking(elapsed: number): boolean {
  return elapsed >= LAP_START_FRAME;
}

/** Gentle, relieved swing of the tail (degrees) once Mochi is drinking. */
export function drinkingTailWag(elapsed: number): number {
  const sinceLap = elapsed - LAP_START_FRAME;
  const easeIn = smooth(sinceLap / TAIL_WAG_EASE_IN_FRAMES);
  return Math.sin((sinceLap / TAIL_WAG_PERIOD_FRAMES) * FULL_TURN) * TAIL_WAG_DEG * easeIn;
}
