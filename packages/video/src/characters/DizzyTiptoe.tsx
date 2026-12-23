// Pictures for a child tiptoeing to the door and getting dizzy (action 'tiptoeing-dizzy'): the closed door at his
// right, the legs bending under him as he sinks to the floor, and the little stars circling over his head.
import React from 'react';
import type { ChildPalette } from './Mamas';
import { STAR_COUNT, dizzyShare, sinkPx, sinkingLegs, starAngle } from './tiptoeingDizzy';

/** The closed door he creeps towards, standing on the floor at his right, taller than him (rig px). */
const DOOR = { left: 236, right: 356, top: -130, bottom: 392 };
const DOOR_FRAME_PX = 12;
const PANEL_INSET_PX = 18;
const PANEL_SPLIT_Y = 160;
const PANEL_GAP_PX = 22;
const PANEL_CORNER_PX = 6;
const KNOB = { x: DOOR.left + 20, y: 270, r: 9 };

/** Thickness of the trousers and their outline (rig px). */
const LEG_PX = 26;
const LEG_OUTLINE_PX = 3;

/** The stars' orbit over the cap (head drawing coordinates), their size (rig px) and the 5-point star shape. */
const ORBIT = { x: 120, y: 34, rx: 58, ry: 14 };
const STAR_RADIUS_PX = 9;
const STAR_INNER_SHARE = 0.45;
const STAR_POINTS = 5;
/** Stars behind the cap (on the far side of the orbit) are drawn a little smaller and fainter. */
const FAR_SCALE = 0.75;
const FAR_OPACITY = 0.6;

export const ClosedDoor: React.FC = () => {
  const width = DOOR.right - DOOR.left;
  const panelWidth = width - 2 * PANEL_INSET_PX;
  const panels = [
    { y: DOOR.top + PANEL_INSET_PX, height: PANEL_SPLIT_Y - DOOR.top - PANEL_INSET_PX - PANEL_GAP_PX / 2 },
    { y: PANEL_SPLIT_Y + PANEL_GAP_PX / 2, height: DOOR.bottom - PANEL_SPLIT_Y - PANEL_INSET_PX - PANEL_GAP_PX / 2 },
  ];
  return (
    <g>
      <rect x={DOOR.left - DOOR_FRAME_PX} y={DOOR.top - DOOR_FRAME_PX} width={width + 2 * DOOR_FRAME_PX} height={DOOR.bottom - DOOR.top + DOOR_FRAME_PX} fill="#F1E6D4" stroke="#CDBB9E" strokeWidth={3} />
      <rect x={DOOR.left} y={DOOR.top} width={width} height={DOOR.bottom - DOOR.top} fill="#C99467" stroke="#93613C" strokeWidth={3} />
      {panels.map((p) => (
        <rect key={p.y} x={DOOR.left + PANEL_INSET_PX} y={p.y} width={panelWidth} height={p.height} rx={PANEL_CORNER_PX} fill="#B9845A" stroke="#93613C" strokeWidth={3} />
      ))}
      <circle cx={KNOB.x} cy={KNOB.y} r={KNOB.r} fill="#E5C25A" stroke="#B08D2E" strokeWidth={2} />
      <circle cx={KNOB.x - 3} cy={KNOB.y - 3} r={KNOB.r / 3} fill="#FFF3C4" />
    </g>
  );
};

/** Both legs bending under him as he sinks, the shoes flat on the floor (drawn inside the body, undoing the sink). */
export const DizzyLegs: React.FC<{ k: ChildPalette; elapsed: number }> = ({ k, elapsed }) => (
  <g transform={`translate(0 ${-sinkPx(elapsed)})`}>
    {sinkingLegs(elapsed).map(({ hip, knee, ankle }, i) => {
      const d = `M${hip.x} ${hip.y} L${knee.x} ${knee.y} L${ankle.x} ${ankle.y}`;
      return (
        <g key={hip.x}>
          <path d={d} stroke={k.garis} strokeWidth={LEG_PX + LEG_OUTLINE_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} stroke={i === 0 ? k.celana : k.celanaTerang} strokeWidth={LEG_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${80 + i * 40} 388 Q${78 + i * 40} 368 ${100 + i * 40} 366 Q${122 + i * 40} 368 ${122 + i * 40} 388 Z`} fill={k.sandal} />
          <rect x={78 + i * 40} y={384} width={46} height={7} rx={3.5} fill="#D9D9D5" />
        </g>
      );
    })}
  </g>
);

/** A five-pointed star centred on (0, 0). */
function starPath(radius: number): string {
  const points = Array.from({ length: STAR_POINTS * 2 }, (_, i) => {
    const r = i % 2 === 0 ? radius : radius * STAR_INNER_SHARE;
    const a = (Math.PI * i) / STAR_POINTS - Math.PI / 2;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join(' L')} Z`;
}

/** Little yellow stars slowly circling over the cap, fading in with the dizziness (drawn inside the head). */
export const DizzyStars: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const opacity = dizzyShare(elapsed);
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      {Array.from({ length: STAR_COUNT }, (_, i) => {
        const angle = starAngle(elapsed, i);
        const isFar = Math.sin(angle) < 0;
        const scale = isFar ? FAR_SCALE : 1;
        return (
          <path
            key={i}
            d={starPath(STAR_RADIUS_PX * scale)}
            transform={`translate(${ORBIT.x + ORBIT.rx * Math.cos(angle)} ${ORBIT.y + ORBIT.ry * Math.sin(angle)})`}
            fill="#FFD84A"
            stroke="#D9A520"
            strokeWidth={1.5}
            strokeLinejoin="round"
            opacity={isFar ? FAR_OPACITY : 1}
          />
        );
      })}
    </g>
  );
};
