// A tall wooden garden fence at the child's right with the roof of the house next door peeking over it (action
// 'pointing-over-fence'). Drawn behind the child in the child rig's coordinates (240×400, feet at y≈392); the
// fence top sits at about eye level, so the child has to stand on tiptoe to look over it.
import React from 'react';

const FLOOR_Y = 392;
const WOOD = { plank: '#D9B47E', edge: '#A57C47', rail: '#C49A61' } as const;
/** The fence starts just right of the child's shoulder and runs off the rig to the right (rig px). */
const FENCE_START_X = 192;
const FENCE_END_X = 640;
/** Pickets: spacing, width, the top of the pointed tip and where the tip starts (rig px). */
const PICKET_SPACING_PX = 34;
const PICKET_WIDTH_PX = 24;
const PICKET_TIP_Y = 168;
const PICKET_SHOULDER_Y = 182;
/** Two rails behind the pickets (rig y, height px). */
const UPPER_RAIL_Y = 214;
const LOWER_RAIL_Y = 340;
const RAIL_HEIGHT_PX = 11;
const OUTLINE_PX = 2.5;

/** The house next door, far behind the fence: its wall top, roof and a small window (rig px). */
const HOUSE = { left: 300, right: 560, wallTop: 112, roofPeakY: 30, roofOverhangPx: 22 } as const;
const HOUSE_COLORS = { wall: '#F2E3C6', wallEdge: '#C9B48E', roof: '#C9674F', roofEdge: '#9C4A37', glass: '#FFE7A8', frame: '#8A6A4A' } as const;
const WINDOW = { x: 396, y: 126, width: 64, height: 40 } as const;
const HOUSE_OUTLINE_PX = 3;

function picketXs(): number[] {
  const xs: number[] = [];
  for (let x = FENCE_START_X; x <= FENCE_END_X; x += PICKET_SPACING_PX) xs.push(x);
  return xs;
}

const PICKETS = picketXs();

function picketPath(x: number): string {
  const half = PICKET_WIDTH_PX / 2;
  return `M${x} ${FLOOR_Y} L${x} ${PICKET_SHOULDER_Y} L${x + half} ${PICKET_TIP_Y} L${x + PICKET_WIDTH_PX} ${PICKET_SHOULDER_Y} L${x + PICKET_WIDTH_PX} ${FLOOR_Y} Z`;
}

const NeighborHouse: React.FC = () => {
  const roof = `M${HOUSE.left - HOUSE.roofOverhangPx} ${HOUSE.wallTop} L${(HOUSE.left + HOUSE.right) / 2} ${HOUSE.roofPeakY} L${HOUSE.right + HOUSE.roofOverhangPx} ${HOUSE.wallTop} Z`;
  return (
    <g>
      <rect x={HOUSE.left} y={HOUSE.wallTop} width={HOUSE.right - HOUSE.left} height={FLOOR_Y - HOUSE.wallTop} fill={HOUSE_COLORS.wall} stroke={HOUSE_COLORS.wallEdge} strokeWidth={HOUSE_OUTLINE_PX} />
      <rect x={WINDOW.x} y={WINDOW.y} width={WINDOW.width} height={WINDOW.height} rx={4} fill={HOUSE_COLORS.glass} stroke={HOUSE_COLORS.frame} strokeWidth={HOUSE_OUTLINE_PX} />
      <path d={`M${WINDOW.x + WINDOW.width / 2} ${WINDOW.y} V${WINDOW.y + WINDOW.height}`} stroke={HOUSE_COLORS.frame} strokeWidth={HOUSE_OUTLINE_PX} />
      <path d={roof} fill={HOUSE_COLORS.roof} stroke={HOUSE_COLORS.roofEdge} strokeWidth={HOUSE_OUTLINE_PX} strokeLinejoin="round" />
    </g>
  );
};

const Rail: React.FC<{ y: number }> = ({ y }) => (
  <rect x={FENCE_START_X} y={y} width={FENCE_END_X - FENCE_START_X + PICKET_WIDTH_PX} height={RAIL_HEIGHT_PX} fill={WOOD.rail} stroke={WOOD.edge} strokeWidth={OUTLINE_PX} />
);

/** The house next door behind a tall picket fence, standing still while the child rises on tiptoe. */
export const NeighborFence: React.FC = () => (
  <g>
    <NeighborHouse />
    <Rail y={UPPER_RAIL_Y} />
    <Rail y={LOWER_RAIL_Y} />
    {PICKETS.map((x) => (
      <path key={x} d={picketPath(x)} fill={WOOD.plank} stroke={WOOD.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    ))}
  </g>
);
