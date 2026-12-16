// Short reactions a character plays from the moment its action starts: a fright jump ('startled') and a
// shout ('shouting'). Pure functions of frames, unit-tested.
import type { ArmPose, Mouth } from './motion';

const STARTLE_JUMP_FRAMES = 16;
const STARTLE_JUMP_HEIGHT = 40;
const TREMBLE_SPEED = 1.9;
/** After the fright the arms come down to the chest over this many frames, then stay still. */
const STARTLE_SETTLE_FRAMES = 24;
/** Arms flung up the moment of the fright, and the calmer pose they settle in (hands in front of the chest). */
const STARTLE_ARMS_UP = { bahu: 118, siku: 34 };
const STARTLE_ARMS_CHEST = { bahu: 20, siku: -120 };
const SHOUT_PULSE_PERIOD = 4;

/** Height of the fright jump `elapsed` frames after being startled (rig px, ≥ 0). */
export function startleJump(elapsed: number): number {
  if (elapsed < 0 || elapsed >= STARTLE_JUMP_FRAMES) return 0;
  return Math.sin((elapsed / STARTLE_JUMP_FRAMES) * Math.PI) * STARTLE_JUMP_HEIGHT;
}

/** Wide-open shouting mouth, pulsing a little with each call. */
export function shoutMouth(frame: number): Mouth {
  return { buka: 0.85 + Math.sin(frame / SHOUT_PULSE_PERIOD) * 0.15, bulat: 0.35 };
}

/**
 * Child's arms while shouting: the front hand at the corner of the mouth (elbow tucked in, solved for the
 * 50 + 44 px arm reaching the mouth) and the other fist raised and shaking ("Go away!").
 */
export function childShoutArms(frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const shake = Math.sin(frame * TREMBLE_SPEED) * 6;
  return { kiri: { bahu: 115 + shake, siku: 45 }, kanan: { bahu: -105, siku: -112 } };
}

/**
 * Child's arms in a fright, `elapsed` frames after it: flung up at once, then brought down to the chest and
 * held still (a shaking pose looked odd and never calmed down).
 */
export function childStartleArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = Math.min(1, Math.max(0, (elapsed - STARTLE_JUMP_FRAMES) / STARTLE_SETTLE_FRAMES));
  const eased = t * t * (3 - 2 * t);
  const pose: ArmPose = {
    bahu: STARTLE_ARMS_UP.bahu + (STARTLE_ARMS_CHEST.bahu - STARTLE_ARMS_UP.bahu) * eased,
    siku: STARTLE_ARMS_UP.siku + (STARTLE_ARMS_CHEST.siku - STARTLE_ARMS_UP.siku) * eased,
  };
  return { kiri: pose, kanan: pose };
}
