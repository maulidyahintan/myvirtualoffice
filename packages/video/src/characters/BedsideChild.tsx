// The bed Mother sits on while stroking the child's head ('stroking-child-head'), with Mamas asleep on it at her
// right, his head on the pillow next to her. Drawn in Mother's rig, behind her.
import React from 'react';
import { eyelid, type RigProps } from './motion';
import { Mamas } from './Mamas';
import { BEDSIDE_BED, bedsideChildTransform } from './strokingChildHead';

const WOOD = { base: '#C99A6B', shade: '#A9794D' } as const;
const MATTRESS = { base: '#FBF6EA', shade: '#E4DAC4' } as const;
/** Mamas's seed in the rigs, so his breathing and blinking differ from Mother's. */
const MAMAS_SEED = 1;
const LEG_WIDTH_PX = 16;
const LEG_INSET_PX = 12;
const RAIL_HEIGHT_PX = 12;
const CORNER_RADIUS_PX = 10;

/** The bed: wooden legs and side rail, and the mattress whose near end she sits on. */
const Bed: React.FC = () => {
  const { left, right, mattressTop, mattressHeight, floorY } = BEDSIDE_BED;
  const railTop = mattressTop + mattressHeight;
  const width = right - left;
  return (
    <g>
      <rect x={left + LEG_INSET_PX} y={railTop} width={LEG_WIDTH_PX} height={floorY - railTop} fill={WOOD.shade} />
      <rect x={right - LEG_INSET_PX - LEG_WIDTH_PX} y={railTop} width={LEG_WIDTH_PX} height={floorY - railTop} fill={WOOD.shade} />
      <rect x={left} y={railTop - 4} width={width} height={RAIL_HEIGHT_PX} rx={5} fill={WOOD.base} stroke={WOOD.shade} strokeWidth={3} />
      <rect x={left} y={mattressTop} width={width} height={mattressHeight} rx={CORNER_RADIUS_PX} fill={MATTRESS.base} stroke={MATTRESS.shade} strokeWidth={3} />
    </g>
  );
};

/** The bed with Mamas asleep on it under his blanket, breathing slowly. */
export const BedsideChild: React.FC<{ rig: RigProps }> = ({ rig }) => {
  const childRig: RigProps = {
    ...rig,
    expression: 'calm',
    bicara: false,
    lambai: false,
    seed: MAMAS_SEED,
    tutup: eyelid(rig.f, MAMAS_SEED),
    mulut: { buka: 0, bulat: 0 },
    jalan: null,
    action: 'sleeping-in-bed',
    heldItem: undefined,
    carriedCat: undefined,
  };
  return (
    <g>
      <Bed />
      <g transform={bedsideChildTransform()}>
        <Mamas {...childRig} />
      </g>
    </g>
  );
};
