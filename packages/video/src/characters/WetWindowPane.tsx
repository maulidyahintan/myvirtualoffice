// A rain-wet window pane in front of the child (action 'pressing-hands-on-window'), seen from outside, drawn in the
// child rig's coordinates (240×400, feet at y≈392): the wooden frame, the faintly tinted glass with raindrops
// trickling down, the outside wall below the sill hiding the legs, and both palms pressed flat on the glass with a
// soft fog of breath around them.
import React from 'react';
import type { ArmPose } from './motion';
import { RAINDROP_COUNT, fingerAngleDeg, fogOpacity, palmPoint, raindrop, type ArmSide, type Pane } from './pressingHandsOnWindow';

/** The glass, wider and taller than the child's head and shoulders; its sill crosses the tummy (rig px). */
const PANE: Pane = { left: -18, right: 258, top: -22, bottom: 318 };
const PANE_WIDTH_PX = PANE.right - PANE.left;
const PANE_HEIGHT_PX = PANE.bottom - PANE.top;
/** The painted wooden frame around the glass and the sill sticking out below it (rig px). */
const FRAME_PX = 14;
const SILL_HEIGHT_PX = 12;
const SILL_OVERHANG_PX = 10;
/** The outside wall below the sill reaches past the feet (rig px). */
const WALL_BOTTOM_Y = 404;
const WALL_PLANK_PX = 22;
/** A raindrop: a round head with a short wet trail above it (rig px). */
const DROP_RADIUS_PX = 3.2;
const DROP_TRAIL_PX = 16;
/** A palm pressed on the glass: the flattened palm and the spread fingers (rig px, local: fingers point along +y). */
const PALM = { rx: 10, ry: 11 };
const FINGER = { width: 5, length: 15, gap: 5, from: 5 };
const FINGER_COUNT = 4;
const THUMB = { x: 10, y: -2, rx: 3, ry: 7, tiltDeg: -35 };
/** The fog of breath around a palm (rig px). */
const FOG = { rx: 20, ry: 24 };

const SIDES: readonly ArmSide[] = ['left', 'right'];

const PressedPalm: React.FC<{ pose: ArmPose; side: ArmSide; shoulderDropPx: number; skin: string; outline: string }> = ({ pose, side, shoulderDropPx, skin, outline }) => {
  const p = palmPoint(pose, side, shoulderDropPx);
  const mirror = side === 'left' ? 1 : -1;
  const firstFingerX = -((FINGER_COUNT - 1) * FINGER.gap) / 2;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${fingerAngleDeg(pose, side)}) scale(${mirror} 1)`}>
      {Array.from({ length: FINGER_COUNT }, (_, i) => (
        <rect key={i} x={firstFingerX + i * FINGER.gap - FINGER.width / 2} y={FINGER.from} width={FINGER.width} height={FINGER.length} rx={FINGER.width / 2} fill={skin} stroke={outline} strokeWidth={1.5} />
      ))}
      <ellipse cx={THUMB.x} cy={THUMB.y} rx={THUMB.rx} ry={THUMB.ry} fill={skin} stroke={outline} strokeWidth={1.5} transform={`rotate(${THUMB.tiltDeg} ${THUMB.x} ${THUMB.y})`} />
      <ellipse cx={0} cy={0} rx={PALM.rx} ry={PALM.ry} fill={skin} stroke={outline} strokeWidth={2} />
      {/* the skin pales a little where it presses on the glass */}
      <ellipse cx={0} cy={1} rx={PALM.rx * 0.6} ry={PALM.ry * 0.6} fill="#FFFFFF" opacity={0.22} />
    </g>
  );
};

const Raindrops: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {Array.from({ length: RAINDROP_COUNT }, (_, i) => {
      const drop = raindrop(i, f, PANE);
      return (
        <g key={i} opacity={drop.opacity}>
          <path d={`M${drop.x} ${drop.y - DROP_TRAIL_PX} L${drop.x} ${drop.y}`} stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.45} />
          <circle cx={drop.x} cy={drop.y} r={DROP_RADIUS_PX} fill="#E8F4FA" stroke="#9CC3D6" strokeWidth={1} />
          <circle cx={drop.x - 1} cy={drop.y - 1} r={DROP_RADIUS_PX / 3} fill="#FFFFFF" />
        </g>
      );
    })}
  </g>
);

const OutsideWall: React.FC = () => {
  const plankCount = Math.ceil((WALL_BOTTOM_Y - PANE.bottom) / WALL_PLANK_PX);
  return (
    <g>
      <rect x={PANE.left - FRAME_PX} y={PANE.bottom} width={PANE_WIDTH_PX + 2 * FRAME_PX} height={WALL_BOTTOM_Y - PANE.bottom} fill="#E6D6BC" />
      {Array.from({ length: plankCount }, (_, i) => (
        <path key={i} d={`M${PANE.left - FRAME_PX} ${PANE.bottom + (i + 1) * WALL_PLANK_PX} H${PANE.right + FRAME_PX}`} stroke="#CDB894" strokeWidth={2} />
      ))}
    </g>
  );
};

export const WetWindowPane: React.FC<{
  f: number;
  elapsed: number;
  arms: { kiri: ArmPose; kanan: ArmPose };
  shoulderDropPx: number;
  skin: string;
  outline: string;
}> = ({ f, elapsed, arms, shoulderDropPx, skin, outline }) => {
  const fog = fogOpacity(elapsed);
  return (
    <g>
      {/* a soft halo of fog on the glass around each palm, the palms themselves pressed clear on top */}
      {SIDES.map((side) => {
        const p = palmPoint(side === 'left' ? arms.kiri : arms.kanan, side, shoulderDropPx);
        return <ellipse key={side} cx={p.x} cy={p.y} rx={FOG.rx} ry={FOG.ry} fill="#FFFFFF" opacity={fog} />;
      })}
      {SIDES.map((side) => (
        <PressedPalm key={side} side={side} pose={side === 'left' ? arms.kiri : arms.kanan} shoulderDropPx={shoulderDropPx} skin={skin} outline={outline} />
      ))}
      {/* the glass: a faint cool tint with two soft shine streaks */}
      <rect x={PANE.left} y={PANE.top} width={PANE_WIDTH_PX} height={PANE_HEIGHT_PX} fill="#CFE6F2" opacity={0.18} />
      <path d={`M${PANE.left + 30} ${PANE.top + 150} L${PANE.left + 110} ${PANE.top + 20}`} stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" opacity={0.14} />
      <path d={`M${PANE.right - 60} ${PANE.bottom - 40} L${PANE.right - 20} ${PANE.bottom - 110}`} stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" opacity={0.12} />
      <Raindrops f={f} />
      <OutsideWall />
      {/* wooden frame and sill */}
      <rect x={PANE.left - FRAME_PX / 2} y={PANE.top - FRAME_PX / 2} width={PANE_WIDTH_PX + FRAME_PX} height={PANE_HEIGHT_PX + FRAME_PX} fill="none" stroke="#B98A5E" strokeWidth={FRAME_PX} />
      <rect x={PANE.left - FRAME_PX - SILL_OVERHANG_PX} y={PANE.bottom} width={PANE_WIDTH_PX + 2 * (FRAME_PX + SILL_OVERHANG_PX)} height={SILL_HEIGHT_PX} rx={3} fill="#A6774D" stroke="#8A5F3A" strokeWidth={2} />
    </g>
  );
};
