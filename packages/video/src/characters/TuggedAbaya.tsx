// Mother standing at Mamas's right while he tugs the hem of her abaya ('tugging-mothers-dress'), and the little
// fold of her abaya pulled out between her hem and his hand. Drawn in Mamas's rig, outside his body's sway, behind him.
import React from 'react';
import type { RigProps } from './motion';
import { eyelid } from './motion';
import { Mother, paletIbu } from './Mother';
import { useLook } from './looks';
import { HEM_GRIP_POINT, MOTHER_BESIDE_TRANSFORM, MOTHER_BESIDE_X, MOTHER_TO_CHILD_SCALE, SWAY_PIVOT, tugHand } from './tuggingDress';

/** Mother's seed in the rigs, so her blinking differs from Mamas's. */
const MOTHER_SEED = 2;
/** Mother looks down towards Mamas, on her left (screen left). */
const LOOK_AT_MAMAS = -1;
const MOTHER_SHADOW_RX = 110;
const MOTHER_SHADOW_RY_PX = 10;
/** The pulled fold: how far it starts inside the abaya's edge, its width there and at the hand (rig px). */
const FOLD_INSET_PX = 6;
const FOLD_HALF_WIDTH_AT_HEM_PX = 13;
const FOLD_HALF_WIDTH_AT_HAND_PX = 6;

/** Mother standing calmly beside Mamas, looking down at him. */
export const MotherBesideChild: React.FC<{ rig: RigProps }> = ({ rig }) => {
  const motherRig: RigProps = {
    ...rig,
    expression: 'calm',
    bicara: false,
    lambai: false,
    seed: MOTHER_SEED,
    tutup: eyelid(rig.f, MOTHER_SEED),
    mulut: { buka: 0, bulat: 0 },
    lihatX: LOOK_AT_MAMAS,
    jalan: null,
    action: undefined,
    actionFrames: undefined,
    heldItem: undefined,
    carriedCat: undefined,
  };
  return (
    <g>
      <ellipse cx={MOTHER_BESIDE_X} cy={SWAY_PIVOT.y} rx={MOTHER_SHADOW_RX} ry={MOTHER_SHADOW_RY_PX * MOTHER_TO_CHILD_SCALE} fill="rgba(0,0,0,0.15)" />
      <g transform={MOTHER_BESIDE_TRANSFORM}>
        <Mother {...motherRig} />
      </g>
    </g>
  );
};

/** The fold of the abaya hem pulled out to Mamas's hand (drawn under his hand, which holds its tip). */
export const PulledHem: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const w = paletIbu(useLook('mother'));
  const hand = tugHand(elapsed);
  const hemX = HEM_GRIP_POINT.x + FOLD_INSET_PX;
  const top = { x: hemX, y: HEM_GRIP_POINT.y - FOLD_HALF_WIDTH_AT_HEM_PX };
  const bottom = { x: hemX, y: HEM_GRIP_POINT.y + FOLD_HALF_WIDTH_AT_HEM_PX };
  const fold = `M${top.x} ${top.y} Q${(top.x + hand.x) / 2} ${top.y + 4} ${hand.x} ${hand.y - FOLD_HALF_WIDTH_AT_HAND_PX} L${hand.x} ${hand.y + FOLD_HALF_WIDTH_AT_HAND_PX} Q${(bottom.x + hand.x) / 2} ${bottom.y - 4} ${bottom.x} ${bottom.y} Z`;
  return (
    <g>
      <path d={fold} fill={w.abaya} stroke={w.abayaBayang} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${hemX} ${HEM_GRIP_POINT.y} L${hand.x} ${hand.y}`} stroke={w.abayaGelap} strokeWidth={2} strokeLinecap="round" opacity={0.7} />
    </g>
  );
};
