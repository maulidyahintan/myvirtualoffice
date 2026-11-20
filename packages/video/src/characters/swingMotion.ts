// Motion of Mochi sitting on a swing (action 'sitting-on-swing'): it waits beside the swing for a moment, hops
// lightly onto the seat, then sits there relaxed, its tail dangling and wagging, while the swing slowly sways.
// Pure functions of the frames since the action started, in Mochi's rig coordinates (240 x 400). Unit-tested.

/** Frames Mochi waits beside the swing before hopping (0.4 s at 30 fps). */
export const HOP_DELAY_FRAMES = 12;
/** Frames of the light hop onto the seat (1 s at 30 fps). */
export const HOP_FRAMES = 30;
/** Frame on which Mochi lands on the seat. */
export const LANDING_FRAME = HOP_DELAY_FRAMES + HOP_FRAMES;
/** Where Mochi waits: this far left of the seat (rig px), beside the swing. */
const HOP_START_X_PX = -190;
/** How high above the floor Mochi sits on the seat (rig px). */
export const SEAT_LIFT_PX = 58;
/** Extra height of the hop's arc above the seat (rig px). */
const HOP_ARC_PX = 60;

/** Frames for the swing's sway to grow from still to full after landing (1.5 s at 30 fps). */
const SWAY_SETTLE_FRAMES = 45;
/** One slow back-and-forth of the swing (4 s at 30 fps). */
const SWAY_PERIOD_FRAMES = 120;
/** Largest sway angle of the swing around its top bar (degrees). */
export const SWAY_MAX_DEG = 6;

/** One gentle wag of the dangling tail (1.4 s at 30 fps). */
const TAIL_WAG_PERIOD_FRAMES = 42;
/** Largest wag angle of the tail around its base (degrees). */
export const TAIL_WAG_MAX_DEG = 16;

const FULL_TURN_RAD = Math.PI * 2;

export interface SwingHop {
  /** sideways offset of Mochi (rig px; 0 = on the middle of the seat) */
  x: number;
  /** height above the floor (rig px) */
  lift: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Where Mochi is, `elapsed` frames after the action started: beside the swing, mid-hop, or on the seat. */
export function swingHop(elapsed: number): SwingHop {
  const t = clamp01((elapsed - HOP_DELAY_FRAMES) / HOP_FRAMES);
  const along = smoothstep(t);
  return {
    x: HOP_START_X_PX * (1 - along),
    lift: SEAT_LIFT_PX * along + Math.sin(t * Math.PI) * HOP_ARC_PX,
  };
}

/** Sway of the swing (degrees, around its top bar): still until Mochi lands, then slowly growing. */
export function swingSway(elapsed: number): number {
  const seated = elapsed - LANDING_FRAME;
  if (seated <= 0) return 0;
  const strength = smoothstep(clamp01(seated / SWAY_SETTLE_FRAMES));
  return Math.sin((seated / SWAY_PERIOD_FRAMES) * FULL_TURN_RAD) * SWAY_MAX_DEG * strength;
}

/** Gentle wag of the dangling tail around its base (degrees). */
export function tailWag(frame: number): number {
  return Math.sin((frame / TAIL_WAG_PERIOD_FRAMES) * FULL_TURN_RAD) * TAIL_WAG_MAX_DEG;
}
