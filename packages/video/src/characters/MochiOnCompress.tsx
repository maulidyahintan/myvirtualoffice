// Mochi pulling the wet compress cloth off the bed edge, sleeping on it, then startling at the cold and sneezing
// "Hatchi!" (action 'sleeping-on-cold-compress'), in Mochi's rig coordinates (240×400, floor at y≈392).
import React from 'react';
import { clothShape, coldCompressPose, dripFalls, isClothCarried, sneezeWord, type ClothShape, type ColdCompressPose } from './coldCompress';

const WOOD = { base: '#C99A6B', shade: '#A9794D' } as const;
const MATTRESS = { base: '#FBF6EA', shade: '#E4DAC4' } as const;
/** Same pink blanket as the one a child sleeps under. */
const BLANKET = { base: '#F2A7B5', shade: '#D98597' } as const;
/** Near end of a low bed at Mochi's left (rig px): the cloth lies on its mattress. */
const BED = { left: -220, right: 60, mattressTop: 228, mattressHeight: 40, frameHeight: 14, legWidth: 14 } as const;
const BED_CORNER_PX = 10;
const BLANKET_INSET_PX = 90;
const BLANKET_HEIGHT_PX = 16;
const FLOOR_Y = 392;

/** The wet compress cloth: pale blue band with a lighter fold, and its drips. */
const CLOTH = { base: '#D6ECFA', shade: '#8DBFE0', fold: '#F4FBFF', drip: '#7FC4F0' } as const;
const CLOTH_WIDTH_PX = 14;
const CLOTH_FOLD_WIDTH_PX = 5;
const DRIP_RADIUS_PX = 3.5;

/** The sleeping cat rests on the cloth, raised this much so the cloth shows beneath it (rig px). */
const CURLED_ON_CLOTH_PX = 6;
/** Puffed fur: tufts around the body and the top of the head (centres and radii in rig px). */
const BODY_FUR = { cx: 120, cy: 326, rx: 76, ry: 62 } as const;
const HEAD_FUR = { cx: 120, cy: 232, rx: 70, ry: 59 } as const;
const BODY_TUFT_ANGLES_DEG = [-160, -130, -50, -20, 0, 180];
const HEAD_TUFT_ANGLES_DEG = [-150, -115, -65, -30];
const TUFT_LENGTH_PX = 12;
const TUFT_HALF_WIDTH_DEG = 7;
const TUFT_STROKE_PX = 4;

/** Where the "Hatchi!" word appears, above and right of the head (rig px), and its look. */
const WORD = { x: 178, y: 150, fontPx: 34, color: '#5FA8E8', outline: '#FFFFFF', outlinePx: 6, tiltDeg: -8 } as const;

type Oval = { cx: number; cy: number; rx: number; ry: number };

function clothPath(cloth: ClothShape): string {
  const { grip, bend, far } = cloth;
  return `M${far.x} ${far.y} Q${bend.x} ${bend.y} ${grip.x} ${grip.y}`;
}

/** The near end of the bed: leg, frame, mattress and the blanket pulled back. */
const BedEdgeForCompress: React.FC = () => {
  const width = BED.right - BED.left;
  const frameTop = BED.mattressTop + BED.mattressHeight;
  return (
    <g>
      <rect x={BED.right - BED.legWidth - 6} y={frameTop} width={BED.legWidth} height={FLOOR_Y - frameTop} fill={WOOD.shade} />
      <rect x={BED.left} y={frameTop - 6} width={width} height={BED.frameHeight} rx={5} fill={WOOD.base} stroke={WOOD.shade} strokeWidth={3} />
      <rect x={BED.left} y={BED.mattressTop} width={width} height={BED.mattressHeight} rx={BED_CORNER_PX} fill={MATTRESS.base} stroke={MATTRESS.shade} strokeWidth={3} />
      <rect
        x={BED.left}
        y={BED.mattressTop - 4}
        width={width - BLANKET_INSET_PX}
        height={BLANKET_HEIGHT_PX}
        rx={6}
        fill={BLANKET.base}
        stroke={BLANKET.shade}
        strokeWidth={3}
      />
    </g>
  );
};

const CompressCloth: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const cloth = clothShape(elapsed);
  const d = clothPath(cloth);
  return (
    <g>
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke={CLOTH.shade} strokeWidth={CLOTH_WIDTH_PX + 4} />
        <path d={d} stroke={CLOTH.base} strokeWidth={CLOTH_WIDTH_PX} />
        <path d={d} stroke={CLOTH.fold} strokeWidth={CLOTH_FOLD_WIDTH_PX} opacity={0.8} />
      </g>
      {dripFalls(elapsed).map((fall, i) => (
        <circle key={i} cx={cloth.far.x} cy={cloth.far.y + fall} r={DRIP_RADIUS_PX} fill={CLOTH.drip} opacity={0.8} />
      ))}
    </g>
  );
};

function tuftPath(oval: Oval, angleDeg: number): string {
  const at = (deg: number, grow: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${(oval.cx + Math.cos(rad) * (oval.rx + grow)).toFixed(1)} ${(oval.cy + Math.sin(rad) * (oval.ry + grow)).toFixed(1)}`;
  };
  return `M${at(angleDeg - TUFT_HALF_WIDTH_DEG, 0)} L${at(angleDeg, TUFT_LENGTH_PX)} L${at(angleDeg + TUFT_HALF_WIDTH_DEG, 0)}`;
}

/** Little spiky tufts of fur standing up with the cold, growing in with `fluff`. */
const PuffedFur: React.FC<{ fluff: number; headBowPx: number; color: string }> = ({ fluff, headBowPx, color }) => {
  if (fluff <= 0) return null;
  const tufts = (oval: Oval, angles: number[]) =>
    angles.map((deg) => (
      <path key={deg} d={tuftPath(oval, deg)} stroke={color} strokeWidth={TUFT_STROKE_PX} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    ));
  return (
    <g opacity={fluff}>
      {tufts(BODY_FUR, BODY_TUFT_ANGLES_DEG)}
      <g transform={`translate(0 ${headBowPx})`}>{tufts(HEAD_FUR, HEAD_TUFT_ANGLES_DEG)}</g>
    </g>
  );
};

/** The "Hatchi!" word floating up beside the head after the sneeze. */
const SneezeWordArt: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const word = sneezeWord(elapsed);
  if (!word.visible) return null;
  return (
    <text
      x={WORD.x}
      y={WORD.y - word.rise}
      transform={`rotate(${WORD.tiltDeg} ${WORD.x} ${WORD.y})`}
      fontSize={WORD.fontPx}
      fontFamily="Fredoka, sans-serif"
      fontWeight={700}
      textAnchor="middle"
      fill={WORD.color}
      stroke={WORD.outline}
      strokeWidth={WORD.outlinePx}
      paintOrder="stroke"
      opacity={word.opacity}
    >
      Hatchi!
    </text>
  );
};

interface MochiOnColdCompressProps {
  /** frames since the action started */
  elapsed: number;
  /** darker fur colour, for the puffed-up tufts */
  furStripe: string;
  /** draws the standing cat in the given pose (so this file doesn't depend on the Mochi rig) */
  renderStanding: (pose: ColdCompressPose) => React.ReactNode;
  /** draws the curled-up sleeping cat */
  renderCurled: () => React.ReactNode;
}

/** The bed edge and the cloth, with Mochi pulling it down, sleeping on it, startling and sneezing. */
export const MochiOnColdCompress: React.FC<MochiOnColdCompressProps> = ({ elapsed, furStripe, renderStanding, renderCurled }) => {
  const pose = coldCompressPose(elapsed);
  const curledOpacity = 1 - pose.standingOpacity;
  // while carried the cloth hangs from the mouth in front of the chest; else it lies behind the cat
  const carried = isClothCarried(elapsed);
  return (
    <g>
      <BedEdgeForCompress />
      {carried ? null : <CompressCloth elapsed={elapsed} />}
      {curledOpacity > 0 ? (
        <g opacity={curledOpacity} transform={`translate(0 ${-CURLED_ON_CLOTH_PX})`}>
          {renderCurled()}
        </g>
      ) : null}
      {pose.standingOpacity > 0 ? (
        <g opacity={pose.standingOpacity} transform={`translate(${pose.bodyX} ${-pose.lift})`}>
          {renderStanding(pose)}
          <PuffedFur fluff={pose.fluff} headBowPx={pose.headBowPx} color={furStripe} />
        </g>
      ) : null}
      {carried ? <CompressCloth elapsed={elapsed} /> : null}
      <SneezeWordArt elapsed={elapsed} />
    </g>
  );
};
