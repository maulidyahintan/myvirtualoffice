// A small water bowl on the floor that Mochi walks up to and drinks from (action 'drinking-from-bowl'), in Mochi's
// rig coordinates (240×400, floor at y≈392). The bowl is drawn in front of the cat so its chin dips behind the rim.
import React from 'react';
import { tongueOut, walkX } from './drinkingFromBowl';

const BOWL = { body: '#7FB8E0', edge: '#4E86B5', water: '#BFE6FA', shine: '#F2FAFF' } as const;
const TONGUE = { fill: '#F28C9A', edge: '#C0605A' } as const;
const BOWL_CENTER_X = 120;
const RIM_Y = 360;
const RIM_RADIUS_X_PX = 42;
const RIM_RADIUS_Y_PX = 8;
const WATER_RADIUS_X_PX = 36;
const WATER_RADIUS_Y_PX = 5;
const BOWL_PATH = 'M78 360 Q80 390 98 391 L142 391 Q160 390 162 360 Z';
const EDGE_PX = 2.5;
/** A soft ring spreads on the water each time the tongue touches it. */
const RIPPLE_MAX_SCALE = 0.7;
const RIPPLE_OPACITY = 0.7;
/** The tongue hangs below the mouth (rig px, before the head is bowed) and reaches down by this much. */
const TONGUE_TOP_Y = 264;
const TONGUE_REACH_PX = 14;
const TONGUE_RADIUS_X_PX = 6;
const TONGUE_MIN_RADIUS_Y_PX = 2;
const TONGUE_STROKE_PX = 1.5;

/** The little ceramic bowl with water, rippling softly where the tongue laps it. */
const Bowl: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const ripple = tongueOut(elapsed);
  return (
    <g>
      <path d={BOWL_PATH} fill={BOWL.body} stroke={BOWL.edge} strokeWidth={EDGE_PX} strokeLinejoin="round" />
      <ellipse cx={BOWL_CENTER_X} cy={RIM_Y} rx={RIM_RADIUS_X_PX} ry={RIM_RADIUS_Y_PX} fill={BOWL.body} stroke={BOWL.edge} strokeWidth={EDGE_PX} />
      <ellipse cx={BOWL_CENTER_X} cy={RIM_Y} rx={WATER_RADIUS_X_PX} ry={WATER_RADIUS_Y_PX} fill={BOWL.water} />
      <ellipse
        cx={BOWL_CENTER_X}
        cy={RIM_Y}
        rx={WATER_RADIUS_X_PX * RIPPLE_MAX_SCALE * ripple}
        ry={WATER_RADIUS_Y_PX * RIPPLE_MAX_SCALE * ripple}
        fill="none"
        stroke={BOWL.shine}
        strokeWidth={EDGE_PX}
        opacity={RIPPLE_OPACITY * ripple}
      />
    </g>
  );
};

/** Mochi's tongue lapping slowly down into the water (drawn inside the bowed head). */
export const DrinkingTongue: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const out = tongueOut(elapsed);
  const radiusY = TONGUE_MIN_RADIUS_Y_PX + (out * TONGUE_REACH_PX) / 2;
  return (
    <ellipse
      cx={BOWL_CENTER_X}
      cy={TONGUE_TOP_Y + radiusY}
      rx={TONGUE_RADIUS_X_PX}
      ry={radiusY}
      fill={TONGUE.fill}
      stroke={TONGUE.edge}
      strokeWidth={TONGUE_STROKE_PX}
    />
  );
};

interface MochiDrinkingFromBowlProps {
  /** frames since the action started */
  elapsed: number;
  /** Mochi itself, already walking, bowing and lapping */
  children: React.ReactNode;
}

/** Mochi walking in to the water bowl and drinking from it. */
export const MochiDrinkingFromBowl: React.FC<MochiDrinkingFromBowlProps> = ({ elapsed, children }) => (
  <g>
    <g transform={`translate(${walkX(elapsed)} 0)`}>{children}</g>
    <Bowl elapsed={elapsed} />
  </g>
);
