// Pure parts of the extra grown-ups' rig (Adult.tsx): their palettes, arm poses and head sway, kept apart from the
// drawing so they can be unit-tested without loading fonts.
import { isSadLike } from './emotion';
import { noise, noiseS, type ArmPose, type RigProps } from './motion';
import { shade } from './looks';

export type AdultId = 'man' | 'woman' | 'teacher';

/** The colors one adult is painted with, from its base colors in Settings. */
export interface AdultPalette {
  skin: string;
  skinLight: string;
  skinDark: string;
  /** The peci (man) or the hijab (women). */
  head: string;
  headLight: string;
  headDark: string;
  shirt: string;
  shirtLight: string;
  shirtDark: string;
  /** Trousers (man) or skirt (women). */
  lower: string;
  lowerDark: string;
  shoe: string;
  outline: string;
}

export function adultPalette(id: AdultId, base: Record<string, string>): AdultPalette {
  const head = id === 'man' ? base.cap : base.hijab;
  const lower = id === 'man' ? base.pants : base.skirt;
  return {
    skin: base.skin,
    skinLight: shade(base.skin, 0.4),
    skinDark: shade(base.skin, -0.2),
    head,
    headLight: shade(head, 0.35),
    headDark: shade(head, -0.2),
    shirt: base.shirt,
    shirtLight: shade(base.shirt, 0.3),
    shirtDark: shade(base.shirt, -0.22),
    lower,
    lowerDark: shade(lower, -0.2),
    shoe: '#3A2E2E',
    outline: '#4A3A40',
  };
}

/** Pak Hasan's beard: dark brown, softer than his black peci. */
export const BEARD_COLOR = '#4A3428';

/** Where the shoulders sit (rig px), the same as Mother's so the adults stand at her height. */
export const SHOULDER_Y = 196;
export const LEFT_SHOULDER_X = 74;
export const RIGHT_SHOULDER_X = 166;
/** How far the legs swing (rig px) while walking in. */
export const STRIDE_PX = 8;
/** The teacher's book held to her chest with her left arm. */
export const BOOK_ARM: ArmPose = { bahu: -16, siku: -78 };

/** Arm poses: hands folded calmly, gesturing while talking, waving, holding, raising hands in du'a. */
export function adultPose(r: RigProps, holdsBook: boolean): { kiri: ArmPose; kanan: ArmPose } {
  const { f, expression, bicara } = r;
  const sway = Math.sin(f / 30) * 2;
  const folded: ArmPose = { bahu: -12 + sway, siku: -42 };
  const left = holdsBook ? BOOK_ARM : folded;
  if (r.jalan !== null) {
    const s = Math.sin(r.jalan) * 12;
    return { kiri: holdsBook ? BOOK_ARM : { bahu: 4 + s, siku: 10 }, kanan: { bahu: 4 - s, siku: 10 } };
  }
  switch (r.action) {
    case 'waving-goodbye':
      return { kiri: left, kanan: { bahu: 140, siku: 20 + Math.sin(f / 5) * 20 } };
    case 'reading-quran':
      return { kiri: { bahu: -16, siku: -70 }, kanan: { bahu: -16, siku: -70 } };
    case 'praying': {
      const s = Math.sin(f / 40) * 2;
      return { kiri: { bahu: 20 + s, siku: -140 }, kanan: { bahu: 20 + s, siku: -140 } };
    }
    case 'holding':
      return { kiri: left, kanan: { bahu: 8 + sway, siku: -88 } };
  }
  if (expression === 'surprised') return { kiri: holdsBook ? BOOK_ARM : { bahu: -8, siku: -78 }, kanan: { bahu: -8, siku: -78 } };
  if (expression === 'thinking') return { kiri: left, kanan: { bahu: -6, siku: -96 + Math.sin(f / 22) * 4 } };
  if (bicara) {
    const g = noise(f / 24, r.seed + 5);
    return { kiri: left, kanan: { bahu: 6 + g * 22, siku: 30 + g * 60 } };
  }
  if (expression === 'happy') return { kiri: holdsBook ? BOOK_ARM : { bahu: 10 + sway, siku: 50 }, kanan: { bahu: 10 - sway, siku: 50 } };
  return { kiri: left, kanan: { bahu: -12 - sway, siku: -42 } };
}

/** How the head tilts and drops: a slow sway, nodding while talking, hanging when sad, tilted while thinking. */
export function headTilt(r: RigProps): { tilt: number; drop: number } {
  let tilt = noiseS(r.f / 55, r.seed) * 2.5 + 2;
  let drop = 0;
  if (r.bicara) {
    tilt += noiseS(r.f / 14, r.seed + 4) * 3;
    drop = r.mulut.buka * 1.5;
  }
  if (isSadLike(r.expression)) {
    tilt += 4;
    drop += 3;
  }
  if (r.expression === 'thinking') tilt += 5;
  if (r.action === 'reading-quran') drop += 4;
  return { tilt, drop };
}
