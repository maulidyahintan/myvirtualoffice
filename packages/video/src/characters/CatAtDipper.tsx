// Mochi lapping water from a dipper (gayung) standing on the floor at the child's right, for the action
// 'pointing-at-cat'. Mochi reuses its own drinking pose (bowed head, slow tongue laps, eyes shut); the dipper is drawn
// in front of it, over its usual bowl, so the chin dips behind the dipper's rim.
import React from 'react';
import type { RigProps } from './motion';
import { Mochi } from './Mochi';
import { LAP_START_FRAME, tongueOut } from './drinkingFromBowl';
import { CAT_SCALE, DIPPER_SPOT } from './pointingAtCat';

const DIPPER = { body: '#4FA3D9', edge: '#357FB3', light: '#9BD0F0', water: '#7FC8F2', shine: '#E4F5FF' } as const;
const EDGE_PX = 2.5;
/** The dipper in Mochi's rig coordinates: wide enough to hide the bowl Mochi normally drinks from (rig px). */
const CUP_PATH = 'M72 356 L80 388 Q120 397 160 388 L168 356 Z';
const RIM = { x: 120, y: 356, rx: 48, ry: 10 } as const;
const WATER = { rx: 42, ry: 7 } as const;
const HANDLE = { x1: 166, y1: 368, x2: 222, y2: 352, px: 12 } as const;
/** A soft ring spreads on the water each time the tongue touches it. */
const RIPPLE_MAX_SCALE = 0.6;
const RIPPLE_OPACITY = 0.7;
/** Mochi's own blink seed, so its eyes stay calm and shut while lapping. */
const MOCHI_SEED = 3;
/** Point of Mochi's rig that stands on the dipper spot: the middle of its feet on the floor (rig px). */
const MOCHI_FLOOR = { x: 120, y: 392 } as const;

/** The plastic dipper with its long handle, the water rippling where the tongue laps it. */
const Dipper: React.FC<{ ripple: number }> = ({ ripple }) => (
  <g>
    <line x1={HANDLE.x1} y1={HANDLE.y1} x2={HANDLE.x2} y2={HANDLE.y2} stroke={DIPPER.edge} strokeWidth={HANDLE.px + 3} strokeLinecap="round" />
    <line x1={HANDLE.x1} y1={HANDLE.y1} x2={HANDLE.x2} y2={HANDLE.y2} stroke={DIPPER.body} strokeWidth={HANDLE.px} strokeLinecap="round" />
    <path d={CUP_PATH} fill={DIPPER.body} stroke={DIPPER.edge} strokeWidth={EDGE_PX} strokeLinejoin="round" />
    <path d="M84 366 L88 384" stroke={DIPPER.light} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
    <ellipse cx={RIM.x} cy={RIM.y} rx={RIM.rx} ry={RIM.ry} fill={DIPPER.edge} />
    <ellipse cx={RIM.x} cy={RIM.y + 1} rx={WATER.rx} ry={WATER.ry} fill={DIPPER.water} />
    <ellipse
      cx={RIM.x}
      cy={RIM.y + 1}
      rx={WATER.rx * RIPPLE_MAX_SCALE * ripple}
      ry={WATER.ry * RIPPLE_MAX_SCALE * ripple}
      fill="none"
      stroke={DIPPER.shine}
      strokeWidth={EDGE_PX}
      opacity={RIPPLE_OPACITY * ripple}
    />
  </g>
);

/** Mochi, already bowed at the water, lapping slowly from the dipper beside the child. */
export const CatAtDipper: React.FC<{ f: number; elapsed: number }> = ({ f, elapsed }) => {
  const lapping = LAP_START_FRAME + elapsed;
  const rig: RigProps = {
    expression: 'happy',
    bicara: false,
    lambai: false,
    f,
    tutup: 0,
    mulut: { buka: 0, bulat: 0 },
    lihatX: 0,
    seed: MOCHI_SEED,
    jalan: null,
    action: 'drinking-from-bowl',
    actionFrames: lapping,
  };
  return (
    <g transform={`translate(${DIPPER_SPOT.x} ${DIPPER_SPOT.y}) scale(${CAT_SCALE}) translate(${-MOCHI_FLOOR.x} ${-MOCHI_FLOOR.y})`}>
      <Mochi {...rig} />
      <Dipper ripple={tongueOut(lapping)} />
    </g>
  );
};
