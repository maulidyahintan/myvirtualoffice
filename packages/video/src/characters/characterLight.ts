// How light falls on the characters in each background, so they sit in the painted rooms instead of looking
// pasted on: the side the main light comes from, the tint of the lit edge and of the shading. The light positions
// match the painted backgrounds (packages/video/motlab/backgrounds, the `finish` light of every module).
import type { Background } from '@kantor/shared/types';

/** -1: light from screen left, 1: from screen right, 0: from above/the front. */
export type LightSide = -1 | 0 | 1;

export interface CharacterLight {
  side: LightSide;
  /** colour of the lit edge (rgb hex) */
  highlight: string;
  /** colour of the shaded side */
  shade: string;
  /** 0..1, how strong the shading is */
  strength: number;
}

/** Stage centre and the band around it where a light counts as coming from the front. */
const STAGE_CENTER_X = 960;
const FRONT_BAND_PX = 120;

/** Main light x per background (stage px, 0..1920); missing ones take the day/night default. */
const LIGHT_X: Partial<Record<Background, number>> = {
  ablution: 960,
  'bee-garden': 1680,
  dawn: 960,
  'bedroom-night': 1050,
  desert: 1450,
  honeycomb: 1300,
  'house-front': 910,
  garden: 1660,
  'inside-mosque': 960,
  library: 960,
  kitchen: 1180,
  'living-room': 1400,
  mosque: 380,
  'night-sky': 1500,
  mountain: 1500,
  market: 960,
  'school-canteen': 210,
  playground: 260,
  'rainy-window': 230,
  ocean: 400,
  store: 960,
  school: 1640,
  'school-yard': 1750,
  'school-gate': 1700,
  'yard-evening': 640,
  yard: 900,
};

const NIGHT: readonly Background[] = ['bedroom-night', 'bedroom-storm', 'night-storm', 'night-sky'];
const DUSK: readonly Background[] = ['dawn', 'yard-evening'];

/** Which side of the stage a light at `lightX` shines from. */
export function lightSide(lightX: number): LightSide {
  if (Math.abs(lightX - STAGE_CENTER_X) <= FRONT_BAND_PX) return 0;
  return lightX < STAGE_CENTER_X ? -1 : 1;
}

/** The light on the characters in a background. */
export function characterLight(background: Background): CharacterLight {
  const side = lightSide(LIGHT_X[background] ?? 1400);
  if (NIGHT.includes(background)) return { side, highlight: '#FFD9A0', shade: '#1E2450', strength: 0.75 };
  if (DUSK.includes(background)) return { side, highlight: '#FFC08A', shade: '#3A2C5A', strength: 0.65 };
  return { side, highlight: '#FFF4DC', shade: '#5A3A2A', strength: 0.5 };
}
