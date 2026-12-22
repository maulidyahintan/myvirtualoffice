// Pictures for the action 'petting-cat': Mochi standing calmly at the squatting child's right, eyes shut and content
// while its back is stroked, and the damp speckles and little droplets Mochi's sneeze left on the child's cap.
import React from 'react';
import type { RigProps } from './motion';
import { Mochi } from './Mochi';
import { CAT_SCALE, CAT_SPOT, catLeanDeg, catTailWagDeg, dropletShine } from './pettingCat';

/** Point of Mochi's rig that stands on the cat spot: the middle of its feet on the floor (rig px). */
const MOCHI_FLOOR = { x: 120, y: 392 } as const;
/** Mochi's own seed, so its idle sway differs from the child's. */
const MOCHI_SEED = 3;
/** Eyes fully shut: content while being petted. */
const EYES_SHUT = 1;

/** Mochi being petted: calm (no happy hops), eyes shut, the head leaning into the hand, the tail wagging slowly. */
export const PettedCat: React.FC<{ f: number; elapsed: number }> = ({ f, elapsed }) => {
  const rig: RigProps = {
    expression: 'calm',
    bicara: false,
    lambai: false,
    f,
    tutup: EYES_SHUT,
    mulut: { buka: 0, bulat: 0 },
    lihatX: 0,
    seed: MOCHI_SEED,
    jalan: null,
  };
  return (
    <g transform={`translate(${CAT_SPOT.x} ${CAT_SPOT.y}) scale(${CAT_SCALE}) translate(${-MOCHI_FLOOR.x} ${-MOCHI_FLOOR.y})`}>
      <Mochi {...rig} headTiltDeg={catLeanDeg(elapsed)} tailWagDeg={catTailWagDeg(f)} />
    </g>
  );
};

/** Damp darker patches on the knitted cap (head px, before the head's scale). */
const DAMP_PATCHES = [
  { x: 96, y: 58, rx: 9, ry: 5 },
  { x: 136, y: 50, rx: 8, ry: 4.5 },
  { x: 162, y: 74, rx: 7, ry: 4.5 },
  { x: 78, y: 80, rx: 7, ry: 4 },
] as const;
const DAMP_OPACITY = 0.45;
/** Little droplets resting on the cap (head px, scale). */
const DROPLETS = [
  { x: 104, y: 50, size: 1 },
  { x: 146, y: 62, size: 0.8 },
  { x: 124, y: 42, size: 0.7 },
  { x: 84, y: 70, size: 0.85 },
] as const;
const DROPLET_PATH = 'M0 -6 Q4.5 0 4 2.5 Q3 6 0 6 Q-3 6 -4 2.5 Q-4.5 0 0 -6 Z';
const DROPLET = { fill: '#CBEBFF', edge: '#7FB8DE', shine: '#FFFFFF' } as const;
const DROPLET_EDGE_PX = 1.2;

/** The cap speckled by Mochi's sneeze: damp patches and a few glistening droplets. */
export const DampCap: React.FC<{ f: number; damp: string }> = ({ f, damp }) => (
  <g>
    {DAMP_PATCHES.map((p) => (
      <ellipse key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={damp} opacity={DAMP_OPACITY} />
    ))}
    <g opacity={dropletShine(f)}>
      {DROPLETS.map((d) => (
        <g key={`${d.x}-${d.y}`} transform={`translate(${d.x} ${d.y}) scale(${d.size})`}>
          <path d={DROPLET_PATH} fill={DROPLET.fill} stroke={DROPLET.edge} strokeWidth={DROPLET_EDGE_PX} />
          <circle cx={-1.5} cy={1} r={1.3} fill={DROPLET.shine} />
        </g>
      ))}
    </g>
  </g>
);
