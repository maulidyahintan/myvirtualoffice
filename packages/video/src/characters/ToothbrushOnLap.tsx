// Mamas's knee with a toothbrush lying on it, for Mochi's action 'yawning-and-sneezing-at-toothbrush': Mochi stretches,
// yawns "Hoaaam", walks up behind the knee, sniffs the brush and sneezes "Hatchi!". Drawn in Mochi's rig coordinates
// (240×400, floor at y≈392); the knee is drawn in front of Mochi, so it peeks over it at the brush.
import React from 'react';
import { shade, useLook } from './looks';
import { brushWobble, sneezeWord, yawnSneezePose, yawnWord, type FloatingWord, type YawnSneezePose } from './yawningSneezingAtToothbrush';

const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
const OUTLINE_PX = 3;
/** Where Mochi's front paw rests (rig px): the body tips front-down around it while stretching. */
const FRONT_PAW_X = 88;

/** Mamas's trousers when unchanged in Settings (same as his rig), and how much darker the outline is. */
const DEFAULT_PANTS = '#4B5468';
const PANTS_OUTLINE_SHADE = -0.2;
const PANTS_FOLD_SHADE = 0.12;
/** Mamas's bent knee coming in from the left, as he sits on the floor (rig px). */
const KNEE = 'M-260 392 L-260 304 Q-120 288 -6 296 Q34 300 38 342 Q40 378 34 392 Z';
const KNEE_FOLD = 'M-40 304 Q-10 312 6 334';

/** The toothbrush lying across the top of the knee, its bristles at the right end near Mochi's nose (rig px). */
const BRUSH_PIVOT = { x: 10, y: 292 } as const;
const BRUSH = { handle: '#5BB6E8', handleLine: '#3E8DBA', bristles: '#FFFFFF', bristleLine: '#C9D6E0' } as const;

/** The yawning mouth on Mochi's face (head coordinates), opening wide with a little pink tongue. */
const YAWN_MOUTH = { x: 120, y: 268, rx: 13, ry: 18, tongueRx: 8, tongueRy: 5 } as const;
const YAWN_MOUTH_MIN_SCALE = 0.2;
const MOUTH_COLOR = '#8A3434';
const TONGUE_COLOR = '#F28C9A';

/** Where the floating words appear, above the head (rig px), and their look. */
const YAWN_WORD = { x: 150, y: 140, color: '#7C8BC9', text: 'Hoaaam' } as const;
const SNEEZE_WORD = { x: 70, y: 150, color: '#5FA8E8', text: 'Hatchi!' } as const;
const WORD_FONT_PX = 34;
const WORD_OUTLINE = '#FFFFFF';
const WORD_OUTLINE_PX = 6;
const WORD_TILT_DEG = -8;

function usePantsColor(): string {
  const { base, changed } = useLook('mamas');
  return changed('pants') ? base.pants : DEFAULT_PANTS;
}

/** Mamas's knee in his trousers, drawn in front of Mochi. */
const MamasKnee: React.FC = () => {
  const pants = usePantsColor();
  return (
    <g>
      <path d={KNEE} fill={pants} stroke={shade(pants, PANTS_OUTLINE_SHADE)} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
      <path d={KNEE_FOLD} stroke={shade(pants, PANTS_FOLD_SHADE)} strokeWidth={OUTLINE_PX} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** The toothbrush on the knee; it wobbles softly after the sneeze. */
const LapToothbrush: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g transform={`translate(${BRUSH_PIVOT.x} ${BRUSH_PIVOT.y}) rotate(${brushWobble(elapsed)})`}>
    <rect x={-60} y={-4} width={68} height={8} rx={4} fill={BRUSH.handle} stroke={BRUSH.handleLine} strokeWidth={1.5} />
    <rect x={6} y={-3} width={22} height={6} rx={3} fill={BRUSH.handle} stroke={BRUSH.handleLine} strokeWidth={1.5} />
    <rect x={10} y={-13} width={18} height={10} rx={2} fill={BRUSH.bristles} stroke={BRUSH.bristleLine} strokeWidth={1.2} />
  </g>
);

/** Mochi's mouth opening wide while yawning (drawn on the head so it moves with it). */
export const YawningMouth: React.FC<{ open: number }> = ({ open }) => {
  if (open <= 0) return null;
  const scale = YAWN_MOUTH_MIN_SCALE + (1 - YAWN_MOUTH_MIN_SCALE) * open;
  const { x, y } = YAWN_MOUTH;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`}>
      <ellipse cx={x} cy={y} rx={YAWN_MOUTH.rx} ry={YAWN_MOUTH.ry} fill={MOUTH_COLOR} />
      <ellipse cx={x} cy={y + YAWN_MOUTH.ry - YAWN_MOUTH.tongueRy - 2} rx={YAWN_MOUTH.tongueRx} ry={YAWN_MOUTH.tongueRy} fill={TONGUE_COLOR} />
    </g>
  );
};

/** A floating word ("Hoaaam" or "Hatchi!") beside Mochi's head. */
const WordArt: React.FC<{ word: FloatingWord; at: { x: number; y: number; color: string; text: string } }> = ({ word, at }) => {
  if (!word.visible) return null;
  return (
    <text
      x={at.x}
      y={at.y - word.rise}
      transform={`rotate(${WORD_TILT_DEG} ${at.x} ${at.y})`}
      fontSize={WORD_FONT_PX}
      fontFamily="Fredoka, sans-serif"
      fontWeight={700}
      textAnchor="middle"
      fill={at.color}
      stroke={WORD_OUTLINE}
      strokeWidth={WORD_OUTLINE_PX}
      paintOrder="stroke"
      opacity={word.opacity}
    >
      {at.text}
    </text>
  );
};

/** Places Mochi: shifted sideways, tipped front-down around its front paw, and stretched around the floor. */
function bodyTransform(pose: YawnSneezePose): string {
  const frontPawX = FRONT_PAW_X + pose.frontPaw.dx;
  return `translate(${pose.x} 0) rotate(${pose.bodyTiltDeg} ${frontPawX} ${FLOOR_Y}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

interface MochiYawningAndSneezingProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: YawnSneezePose) => React.ReactNode;
}

/** Mochi stretching, yawning, then sniffing the toothbrush on Mamas's knee and sneezing. */
export const MochiYawningAndSneezing: React.FC<MochiYawningAndSneezingProps> = ({ elapsed, renderMochi }) => {
  const pose = yawnSneezePose(elapsed);
  return (
    <g>
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      <MamasKnee />
      <LapToothbrush elapsed={elapsed} />
      <g transform={`translate(${pose.x} 0)`}>
        <WordArt word={yawnWord(elapsed)} at={YAWN_WORD} />
        <WordArt word={sneezeWord(elapsed)} at={SNEEZE_WORD} />
      </g>
    </g>
  );
};
