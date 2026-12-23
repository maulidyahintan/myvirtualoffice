// Pictures for Ali slipping a folded paper under a front door (action 'slipping-paper-under-door'), in the standing
// child's rig (240×400, feet at y 392): the house's front door at his right with the gap under it, the little folded
// paper and the umbrella he holds over his head.
import React, { useId } from 'react';
import { paperState } from './slippingPaper';

/** The door leaf: a little further back than the child, so its foot is higher on screen than his feet (rig px). */
const DOOR = { left: 184, right: 334, top: -140, bottom: 364 };
const DOOR_WIDTH_PX = DOOR.right - DOOR.left;
const DOOR_HEIGHT_PX = DOOR.bottom - DOOR.top;
/** The painted frame around the leaf (rig px). */
const FRAME_PX = 12;
/** The dark gap under the leaf and the stone step in front of it (rig px). */
const GAP_PX = 5;
const STEP_PX = 6;
const STEP_OVERHANG_PX = 16;
/** Inset panels on the leaf (rig px). */
const PANEL_INSET_PX = 20;
const PANEL_GAP_PX = 24;
const PANEL_SPLIT_Y = 140;
const PANEL_CORNER_PX = 6;
/** The round knob on the side next to the child (rig px). */
const KNOB = { x: DOOR.left + 22, y: 250, r: 9 };

/** The folded paper (rig px): its width and its height when seen upright. */
const PAPER_WIDTH_PX = 30;
const PAPER_HEIGHT_PX = 22;
/** The pencil lines peeking on its face (share of the paper's size). */
const LINE_INSET_SHARE = 0.2;
const LINE_ROWS = [0.35, 0.6] as const;

/** The umbrella (rig px, from the gripping fist): handle hook, shaft, and the canopy over the head. */
const SHAFT_PX = 196;
const HOOK_DROP_PX = 12;
const HOOK_WIDTH_PX = 12;
const CANOPY_HALF_WIDTH_PX = 96;
const CANOPY_HEIGHT_PX = 58;
const SCALLOPS = 4;
const SCALLOP_DIP_PX = 12;
const TIP_PX = 10;

const DoorPanels: React.FC = () => {
  const panelWidth = DOOR_WIDTH_PX - 2 * PANEL_INSET_PX;
  const panels = [
    { y: DOOR.top + PANEL_INSET_PX, height: PANEL_SPLIT_Y - DOOR.top - PANEL_INSET_PX - PANEL_GAP_PX / 2 },
    { y: PANEL_SPLIT_Y + PANEL_GAP_PX / 2, height: DOOR.bottom - PANEL_SPLIT_Y - PANEL_INSET_PX - PANEL_GAP_PX / 2 },
  ];
  return (
    <>
      {panels.map((p) => (
        <rect key={p.y} x={DOOR.left + PANEL_INSET_PX} y={p.y} width={panelWidth} height={p.height} rx={PANEL_CORNER_PX} fill="#9C6440" stroke="#6E4227" strokeWidth={3} />
      ))}
    </>
  );
};

/** The house's closed front door at the child's right, with the narrow dark gap under it and a stone step. */
export const FrontDoor: React.FC = () => (
  <g>
    <rect x={DOOR.left - FRAME_PX} y={DOOR.top - FRAME_PX} width={DOOR_WIDTH_PX + 2 * FRAME_PX} height={DOOR_HEIGHT_PX + FRAME_PX + GAP_PX} fill="#EFE3CF" stroke="#C9B494" strokeWidth={3} />
    <rect x={DOOR.left} y={DOOR.bottom} width={DOOR_WIDTH_PX} height={GAP_PX} fill="#2E2420" />
    <rect x={DOOR.left} y={DOOR.top} width={DOOR_WIDTH_PX} height={DOOR_HEIGHT_PX} fill="#B07A52" stroke="#6E4227" strokeWidth={3} />
    <DoorPanels />
    <circle cx={KNOB.x} cy={KNOB.y} r={KNOB.r} fill="#E5C25A" stroke="#B08D2E" strokeWidth={2} />
    <circle cx={KNOB.x - 3} cy={KNOB.y - 3} r={KNOB.r / 3} fill="#FFF3C4" />
    <rect x={DOOR.left - STEP_OVERHANG_PX} y={DOOR.bottom + GAP_PX} width={DOOR_WIDTH_PX + 2 * STEP_OVERHANG_PX} height={STEP_PX} rx={2} fill="#B9B4AA" stroke="#8D877C" strokeWidth={2} />
  </g>
);

/** The little folded paper with its near edge at (0, 0), standing up to the given height. */
const FoldedPaper: React.FC<{ heightPx: number }> = ({ heightPx }) => {
  const half = PAPER_WIDTH_PX / 2;
  const inset = PAPER_WIDTH_PX * LINE_INSET_SHARE;
  return (
    <g>
      <rect x={-half} y={-heightPx} width={PAPER_WIDTH_PX} height={heightPx} rx={2} fill="#FFFDF4" stroke="#B8AE96" strokeWidth={2} />
      <path d={`M${-half} ${-heightPx / 2} L${half} ${-heightPx / 2}`} stroke="#D9CFB6" strokeWidth={1.5} />
      {LINE_ROWS.map((row) => (
        <path key={row} d={`M${-half + inset} ${-heightPx * row} L${half - inset} ${-heightPx * row}`} stroke="#8FA8C8" strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />
      ))}
    </g>
  );
};

/** The paper in the hand, then on the floor at the door; under the door its hidden part is clipped by the leaf. */
export const SlippedPaper: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const clipId = `under-door-${useId().replace(/:/g, '')}`;
  const { at, heightScale, atDoor } = paperState(elapsed);
  return (
    <g clipPath={atDoor ? `url(#${clipId})` : undefined}>
      <defs>
        <clipPath id={clipId}>
          <rect x={DOOR.left - FRAME_PX - STEP_OVERHANG_PX} y={DOOR.bottom} width={DOOR_WIDTH_PX + 2 * (FRAME_PX + STEP_OVERHANG_PX)} height={2 * PAPER_HEIGHT_PX + GAP_PX + STEP_PX} />
        </clipPath>
      </defs>
      <g transform={`translate(${at.x} ${at.y})`}>
        <FoldedPaper heightPx={PAPER_HEIGHT_PX * heightScale} />
      </g>
    </g>
  );
};

/** The scalloped lower rim of the canopy, from its left end to its right end. */
function canopyRim(): string {
  const width = (2 * CANOPY_HALF_WIDTH_PX) / SCALLOPS;
  const rimY = -SHAFT_PX;
  return Array.from({ length: SCALLOPS }, (_, i) => {
    const x0 = CANOPY_HALF_WIDTH_PX - i * width;
    return `Q${x0 - width / 2} ${rimY - SCALLOP_DIP_PX} ${x0 - width} ${rimY}`;
  }).join(' ');
}

/** A yellow umbrella held up by its hooked handle; (0, 0) is the fist, the canopy high over the head. */
export const HeldUmbrella: React.FC = () => {
  const rimY = -SHAFT_PX;
  const topY = rimY - CANOPY_HEIGHT_PX;
  const half = CANOPY_HALF_WIDTH_PX;
  const ribs = Array.from({ length: SCALLOPS - 1 }, (_, i) => -half + ((i + 1) * 2 * half) / SCALLOPS);
  return (
    <g>
      <path d={`M0 0 L0 ${HOOK_DROP_PX} Q0 ${HOOK_DROP_PX + HOOK_WIDTH_PX} ${-HOOK_WIDTH_PX} ${HOOK_DROP_PX + HOOK_WIDTH_PX / 2}`} stroke="#7A4A2A" strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d={`M0 0 L0 ${rimY}`} stroke="#6B6B6B" strokeWidth={4} strokeLinecap="round" />
      <path d={`M${-half} ${rimY} Q${-half} ${topY} 0 ${topY} Q${half} ${topY} ${half} ${rimY} ${canopyRim()} Z`} fill="#F4B942" stroke="#C98E1E" strokeWidth={3} strokeLinejoin="round" />
      {ribs.map((x) => (
        <path key={x} d={`M0 ${topY} Q${x * 0.7} ${topY + CANOPY_HEIGHT_PX * 0.3} ${x} ${rimY}`} stroke="#C98E1E" strokeWidth={2} fill="none" />
      ))}
      <path d={`M${-half * 0.6} ${topY + CANOPY_HEIGHT_PX * 0.35} Q${-half * 0.4} ${topY + 8} 0 ${topY + 6}`} stroke="#FFFFFF" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.35} />
      <path d={`M0 ${topY} L0 ${topY - TIP_PX}`} stroke="#6B6B6B" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};
