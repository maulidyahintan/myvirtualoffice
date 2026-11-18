// A power cut: the room goes dark (with a short flicker as the lights die) and a flashlight can light a warm pool.
// Pure functions of the frame, unit-tested.

/** How dark the room gets (0..1): dark enough to feel the power cut, light enough that children still see. */
export const BLACKOUT_DARKNESS = 0.66;
/** The lights die with a flicker: dark, a short flash back, then dark for good (frames). */
const FLICKER_FRAMES = [0, 2, 4, 7] as const;
/** The flashlight's light pool grows to full size over this many frames once it is switched on. */
const LIGHT_GROW_FRAMES = 12;

/** Darkness at `frame` for a power cut starting at `start` (0 = the scene starts dark). */
export function blackoutDarkness(frame: number, start: number): number {
  const elapsed = frame - start;
  if (start <= 0) return BLACKOUT_DARKNESS;
  if (elapsed < 0) return 0;
  const [, flashFrom, flashTo, settled] = FLICKER_FRAMES;
  if (elapsed >= flashFrom && elapsed < flashTo) return BLACKOUT_DARKNESS * 0.3;
  return elapsed < settled ? BLACKOUT_DARKNESS * 0.85 : BLACKOUT_DARKNESS;
}

/** Size of the flashlight's light pool (0..1) at `frame`, switched on at `lightStart` (undefined = no light). */
export function lightPool(frame: number, lightStart: number | undefined): number {
  if (lightStart === undefined) return 0;
  if (lightStart <= 0) return 1;
  return Math.min(1, Math.max(0, (frame - lightStart) / LIGHT_GROW_FRAMES));
}
