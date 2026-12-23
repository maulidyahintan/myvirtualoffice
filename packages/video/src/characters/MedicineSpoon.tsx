// Pictures for Mother giving the child medicine (action 'giving-medicine-spoon'), in Mother's rig: the edge of the
// bed she sits on with her abaya falling to the floor, the small syrup bottle in her left hand (tipping to pour, with
// a thin stream of syrup) and the little spoon in her right hand that slowly fills with pink syrup.
import React from 'react';
import { SEATED_DROP_RIG, SPOON_BOWL_OFFSET, bottleTilt, spoonFill, syrupStream } from './givingMedicine';

const SYRUP = { base: '#F28DAE', shade: '#D96A8F' } as const;
const GLASS = { base: '#E9C9A8', shade: '#B98D66', label: '#FFFFFF' } as const;
const CAP = '#F6F1E7';
const SPOON = { base: '#DCE3EA', shade: '#9AA7B4' } as const;
const WOOD = { base: '#C99A6B', shade: '#A9794D' } as const;
const MATTRESS = { base: '#FBF6EA', shade: '#E4DAC4' } as const;
/** Same pink blanket as the one on the children's bed. */
const BLANKET = { base: '#F2A7B5', shade: '#D98597' } as const;

/** Bottle size, held at its middle (rig units); its mouth is the top of the neck. */
const BOTTLE_WIDTH = 18;
const BOTTLE_BODY_HEIGHT = 24;
const BOTTLE_NECK_WIDTH = 8;
const BOTTLE_NECK_HEIGHT = 6;
const BOTTLE_CORNER = 5;
/** How far the syrup falls from the bottle's mouth into the spoon (rig units), and its thickness. */
const STREAM_LENGTH = 20;
const STREAM_WIDTH = 2.5;

/** Spoon size (rig units): the handle from the palm to the bowl, and the bowl itself. */
const SPOON_HANDLE_WIDTH = 4;
const SPOON_BOWL_RX = 9;
const SPOON_BOWL_RY = 5;

/** The bed's near end behind her (Mother's rig, not lowered): left edge, right edge, mattress top and height. */
const BED = { left: -60, right: 186, mattressTop: 300, mattressHeight: 34, legHeight: 52 } as const;
const BED_LEG_WIDTH = 14;
const BED_CORNER = 10;
const BLANKET_HEIGHT = 16;

/** Small syrup bottle, tipped by `tilt` degrees around the hand; the stream falls straight down from its mouth. */
export const SyrupBottle: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const tilt = bottleTilt(elapsed);
  const stream = syrupStream(elapsed);
  const mouthDistance = BOTTLE_BODY_HEIGHT / 2 + BOTTLE_NECK_HEIGHT;
  const radians = (tilt * Math.PI) / 180;
  const mouth = { x: Math.sin(radians) * mouthDistance, y: -Math.cos(radians) * mouthDistance };
  return (
    <g>
      <g transform={`rotate(${tilt})`}>
        <rect x={-BOTTLE_WIDTH / 2} y={-BOTTLE_BODY_HEIGHT / 2} width={BOTTLE_WIDTH} height={BOTTLE_BODY_HEIGHT} rx={BOTTLE_CORNER} fill={GLASS.base} stroke={GLASS.shade} strokeWidth={2} />
        <rect x={-BOTTLE_WIDTH / 2 + 3} y={-2} width={BOTTLE_WIDTH - 6} height={8} rx={2} fill={GLASS.label} opacity={0.9} />
        <rect x={-BOTTLE_NECK_WIDTH / 2} y={-mouthDistance} width={BOTTLE_NECK_WIDTH} height={BOTTLE_NECK_HEIGHT + 1} rx={2} fill={CAP} stroke={GLASS.shade} strokeWidth={1.5} />
      </g>
      {stream > 0 ? (
        <line x1={mouth.x} y1={mouth.y} x2={mouth.x} y2={mouth.y + STREAM_LENGTH} stroke={SYRUP.base} strokeWidth={STREAM_WIDTH} strokeLinecap="round" opacity={stream} />
      ) : null}
    </g>
  );
};

/** Little spoon held by its handle, the bowl towards the child, filling with syrup. */
export const MedicineSpoon: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const fill = spoonFill(elapsed);
  const bowl = SPOON_BOWL_OFFSET;
  return (
    <g>
      <line x1={-4} y1={0} x2={bowl.x - SPOON_BOWL_RX} y2={bowl.y} stroke={SPOON.shade} strokeWidth={SPOON_HANDLE_WIDTH + 2} strokeLinecap="round" />
      <line x1={-4} y1={0} x2={bowl.x - SPOON_BOWL_RX} y2={bowl.y} stroke={SPOON.base} strokeWidth={SPOON_HANDLE_WIDTH} strokeLinecap="round" />
      <ellipse cx={bowl.x} cy={bowl.y} rx={SPOON_BOWL_RX} ry={SPOON_BOWL_RY} fill={SPOON.base} stroke={SPOON.shade} strokeWidth={2} />
      {fill > 0 ? (
        <ellipse cx={bowl.x} cy={bowl.y} rx={(SPOON_BOWL_RX - 2) * fill} ry={(SPOON_BOWL_RY - 1.5) * fill} fill={SYRUP.base} stroke={SYRUP.shade} strokeWidth={1} />
      ) : null}
    </g>
  );
};

/** The edge of the bed she sits on: legs, frame, mattress and blanket (drawn behind her, not lowered). */
export const BedSeat: React.FC = () => {
  const frameTop = BED.mattressTop + BED.mattressHeight;
  const width = BED.right - BED.left;
  return (
    <g transform={`translate(0 ${-SEATED_DROP_RIG})`}>
      <rect x={BED.left + 6} y={frameTop} width={BED_LEG_WIDTH} height={BED.legHeight} fill={WOOD.shade} />
      <rect x={BED.right - BED_LEG_WIDTH - 6} y={frameTop} width={BED_LEG_WIDTH} height={BED.legHeight} fill={WOOD.shade} />
      <rect x={BED.left} y={frameTop - 6} width={width} height={14} rx={5} fill={WOOD.base} stroke={WOOD.shade} strokeWidth={3} />
      <rect x={BED.left} y={BED.mattressTop} width={width} height={BED.mattressHeight} rx={BED_CORNER} fill={MATTRESS.base} stroke={MATTRESS.shade} strokeWidth={3} />
      <rect x={BED.left} y={BED.mattressTop - 4} width={width - 70} height={BLANKET_HEIGHT} rx={6} fill={BLANKET.base} stroke={BLANKET.shade} strokeWidth={3} />
    </g>
  );
};

/** Her abaya while seated: the upper body, and the skirt over her knees falling down to her shoes on the floor. */
export const SeatedAbaya: React.FC<{ fill: string; stroke: string; accent: string; shoe: string }> = ({ fill, stroke, accent, shoe }) => (
  <>
    <g transform={`translate(0 ${-SEATED_DROP_RIG})`}>
      <path d="M58 322 Q52 360 56 388 L184 388 Q188 360 182 322 Z" fill={fill} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
      <path d="M120 326 L120 386 M88 330 Q84 360 86 386 M152 330 Q156 360 154 386" stroke={stroke} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M60 382 Q120 392 180 382" stroke={accent} strokeWidth={5} fill="none" strokeLinecap="round" />
      <ellipse cx={96} cy={394} rx={16} ry={7} fill={shoe} />
      <ellipse cx={144} cy={394} rx={16} ry={7} fill={shoe} />
    </g>
    <path d="M80 186 Q66 230 62 266 Q120 280 178 266 Q174 230 160 186 Z" fill={fill} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
    <path d="M120 214 L120 272" stroke={accent} strokeWidth={5} strokeLinecap="round" />
  </>
);
