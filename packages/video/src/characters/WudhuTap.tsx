import React from 'react';
import type { ChildPalette } from './Mamas';
import { WATER_X, waterWobble } from './wudhu';

/** Standing tap post beside the child and its spout above the water (rig px). */
const POST_X = 226;
const PIPE_Y = 244;
const SPOUT_BOTTOM_Y = 258;
const FLOOR_Y = 392;
const WATER_WIDTH_PX = 7;
const METAL = '#A9B4BE';
const METAL_DARK = '#7D8893';
const WATER = '#8FD3F4';
const PIPE_PATH = `M${POST_X} ${PIPE_Y} L${WATER_X + 8} ${PIPE_Y} Q${WATER_X} ${PIPE_Y} ${WATER_X} ${PIPE_Y + 8} L${WATER_X} ${SPOUT_BOTTOM_Y}`;

/** A small standing tap with a gentle stream of water falling in front of the child. */
export const WudhuTap: React.FC<{ f: number }> = ({ f }) => {
  const sway = waterWobble(f);
  const left = WATER_X - WATER_WIDTH_PX / 2;
  const right = WATER_X + WATER_WIDTH_PX / 2;
  const midY = (SPOUT_BOTTOM_Y + FLOOR_Y) / 2;
  return (
    <g>
      <rect x={POST_X - 7} y={PIPE_Y - 6} width={14} height={FLOOR_Y - PIPE_Y + 6} rx={5} fill={METAL} stroke={METAL_DARK} strokeWidth={2} />
      <path d={PIPE_PATH} stroke={METAL_DARK} strokeWidth={11} fill="none" strokeLinecap="round" />
      <path d={PIPE_PATH} stroke={METAL} strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* tap handle */}
      <rect x={WATER_X + 22} y={PIPE_Y - 14} width={6} height={10} rx={2} fill={METAL_DARK} />
      <rect x={WATER_X + 14} y={PIPE_Y - 17} width={22} height={5} rx={2.5} fill="#5C7FB0" />
      {/* the falling water */}
      <path
        d={`M${left} ${SPOUT_BOTTOM_Y} Q${left + sway} ${midY} ${left} ${FLOOR_Y} L${right} ${FLOOR_Y} Q${right + sway} ${midY} ${right} ${SPOUT_BOTTOM_Y} Z`}
        fill={WATER}
        opacity={0.75}
      />
      <path d={`M${WATER_X - 1} ${SPOUT_BOTTOM_Y + 6} Q${WATER_X - 1 + sway} ${midY} ${WATER_X - 1} ${FLOOR_Y - 8}`} stroke="#FFFFFF" strokeWidth={1.5} fill="none" opacity={0.6} />
      {/* a soft splash on the floor */}
      <ellipse cx={WATER_X} cy={FLOOR_Y - 1} rx={16 + sway} ry={4} fill={WATER} opacity={0.55} />
    </g>
  );
};

/** Rolled-up trousers end above the ankle (rig px from the hip at y 312). */
const ROLLED_TROUSERS_PX = 44;

/**
 * Legs of the child at the tap: trousers rolled up, bare feet. The front knee comes up towards the viewer by
 * `footLiftPx`: the thigh looks shorter and the shin and foot rise with it, under the hem of the shirt.
 */
export const BareLegs: React.FC<{ k: ChildPalette; id: string; footLiftPx: number }> = ({ k, id, footLiftPx }) => (
  <>
    {[0, 1].map((i) => {
      const lift = i === 1 ? footLiftPx : 0;
      const trousers = Math.max(0, ROLLED_TROUSERS_PX - lift);
      const legX = 90 + i * 34;
      const footX = i * 40;
      return (
        <g key={i}>
          {trousers > 0 ? <rect x={legX} y={312} width={26} height={trousers} rx={Math.min(11, trousers / 2)} fill={`url(#celana-${id})`} /> : null}
          <g transform={`translate(0 ${-lift})`}>
            <rect x={legX + 4} y={352} width={18} height={18} rx={6} fill={k.kulit} />
            <rect x={legX - 2} y={347} width={30} height={9} rx={4.5} fill={k.celanaTerang} />
            <path d={`M${82 + footX} 388 Q${80 + footX} 370 ${100 + footX} 368 Q${120 + footX} 370 ${120 + footX} 388 Z`} fill={k.kulit} stroke={k.garis} strokeWidth={2} />
          </g>
        </g>
      );
    })}
  </>
);
