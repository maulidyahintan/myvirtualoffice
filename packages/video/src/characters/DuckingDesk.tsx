// The long sturdy wooden desk Mamas ducks under ('ducking-under-desk'), with Mother kneeling under it beside him,
// her head ducked and both hands over it, and Mochi curled up between them covering its head. Drawn in Mamas's
// rig, outside his body's sway so the desk stands still.
import React from 'react';
import type { RigProps } from './motion';
import { eyelid } from './motion';
import { COVERED_FRAME } from './coveringHead';
import { Mochi } from './Mochi';
import { Mother } from './Mother';
import {
  DESK,
  DESK_LEFT_LEG_X,
  DESK_RIGHT_LEG_X,
  MOCHI_TO_CHILD_SCALE,
  MOCHI_UNDER_X,
  MOTHER_BESIDE_X,
  MOTHER_TO_CHILD_SCALE,
  mochiUnderTransform,
  motherBesideTransform,
} from './duckingUnderDesk';

const WOOD = '#B07A4C';
const WOOD_LIGHT = '#C99566';
const WOOD_DARK = '#8A5A33';
const WOOD_LINE = '#6E4526';
/** The apron board under the top, between the legs (rig px). */
const APRON_HEIGHT_PX = 22;
/** The back legs stand a little inwards and higher, behind the child (rig px). */
const BACK_LEG_INSET_PX = 26;
const BACK_LEG_RAISE_PX = 18;
/** Mother's seed in the rigs, so her blinking differs from Mamas's. */
const MOTHER_SEED = 2;
/** Mother looks towards Mamas, on her left (screen left). */
const LOOK_AT_MAMAS = -1;
const MOTHER_SHADOW_RX = 150;
/** Mochi's seed in the rigs, so its blinking differs from the others'. */
const MOCHI_SEED = 3;
const MOCHI_SHADOW_RX = 90;
const MOTHER_SHADOW_RY_PX = 10;

const Leg: React.FC<{ x: number; top: number; bottom: number; fill: string }> = ({ x, top, bottom, fill }) => (
  <rect x={x - DESK.legWidthPx / 2} y={top} width={DESK.legWidthPx} height={bottom - top} rx={4} fill={fill} stroke={WOOD_LINE} strokeWidth={2.5} />
);

/** The desk behind the crouching child: back legs, apron, front legs and the thick top above his head. */
export const StudyDesk: React.FC = () => {
  const underTop = DESK.topY + DESK.topThicknessPx;
  return (
    <g>
      <Leg x={DESK_LEFT_LEG_X + BACK_LEG_INSET_PX} top={underTop} bottom={DESK.floorY - BACK_LEG_RAISE_PX} fill={WOOD_DARK} />
      <Leg x={DESK_RIGHT_LEG_X - BACK_LEG_INSET_PX} top={underTop} bottom={DESK.floorY - BACK_LEG_RAISE_PX} fill={WOOD_DARK} />
      <rect x={DESK.left + 20} y={underTop} width={DESK.right - DESK.left - 40} height={APRON_HEIGHT_PX} fill={WOOD_DARK} stroke={WOOD_LINE} strokeWidth={2.5} />
      <Leg x={DESK_LEFT_LEG_X} top={underTop} bottom={DESK.floorY} fill={WOOD} />
      <Leg x={DESK_RIGHT_LEG_X} top={underTop} bottom={DESK.floorY} fill={WOOD} />
      <rect x={DESK.left} y={DESK.topY} width={DESK.right - DESK.left} height={DESK.topThicknessPx} rx={5} fill={WOOD} stroke={WOOD_LINE} strokeWidth={3} />
      <path d={`M${DESK.left + 8} ${DESK.topY + 6} L${DESK.right - 8} ${DESK.topY + 6}`} stroke={WOOD_LIGHT} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

/** Mother kneeling under the desk beside Mamas, ducking with both hands over her head, quietly looking at Mamas. */
export const MotherBesideDesk: React.FC<{ rig: RigProps }> = ({ rig }) => {
  const motherRig: RigProps = {
    ...rig,
    bicara: false,
    lambai: false,
    seed: MOTHER_SEED,
    tutup: eyelid(rig.f, MOTHER_SEED),
    mulut: { buka: 0, bulat: 0 },
    lihatX: LOOK_AT_MAMAS,
    jalan: null,
    action: 'ducking-under-desk',
    heldItem: undefined,
    carriedCat: undefined,
  };
  return (
    <g>
      <ellipse cx={MOTHER_BESIDE_X} cy={DESK.floorY} rx={MOTHER_SHADOW_RX} ry={MOTHER_SHADOW_RY_PX * MOTHER_TO_CHILD_SCALE} fill="rgba(0,0,0,0.15)" />
      <g transform={motherBesideTransform()}>
        <Mother {...motherRig} />
      </g>
    </g>
  );
};

/** Mochi curled up under the desk between Mamas and Mother, its paws over its head (already there when they come). */
export const MochiUnderDesk: React.FC<{ rig: RigProps }> = ({ rig }) => {
  const mochiRig: RigProps = {
    ...rig,
    bicara: false,
    lambai: false,
    seed: MOCHI_SEED,
    tutup: eyelid(rig.f, MOCHI_SEED),
    mulut: { buka: 0, bulat: 0 },
    jalan: null,
    action: 'covering-head-with-paws',
    // already curled up when they come, peeking out now and then as the scene goes on
    actionFrames: COVERED_FRAME + rig.f,
    heldItem: undefined,
    carriedCat: undefined,
  };
  return (
    <g>
      <ellipse cx={MOCHI_UNDER_X} cy={DESK.floorY} rx={MOCHI_SHADOW_RX} ry={MOTHER_SHADOW_RY_PX * MOCHI_TO_CHILD_SCALE} fill="rgba(0,0,0,0.15)" />
      <g transform={mochiUnderTransform()}>
        <Mochi {...mochiRig} />
      </g>
    </g>
  );
};
