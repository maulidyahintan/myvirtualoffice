import React from 'react';
import type { ChildPalette } from './Mamas';
import { CrossedLegs } from './BlockPlay';
import { PAPER, visibleSchedule } from './writingSchedule';

const CRAYON_LINE_PX = 2.2;
const PAPER_SHADOW_OFFSET = 'translate(2 3)';

const PAPER_PATH = `M${PAPER.topLeftX} ${PAPER.topY} L${PAPER.topRightX} ${PAPER.topY} L${PAPER.bottomRightX} ${PAPER.bottomY} L${PAPER.bottomLeftX} ${PAPER.bottomY} Z`;

const toPath = (points: readonly { x: number; y: number }[]): string =>
  points.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');

/**
 * The crossed legs and the big sheet of paper on the carpet with the schedule drawn so far (a television, a ball,
 * a broom and the Qur'an, each in its own crayon colour), `elapsed` frames after the action started.
 */
export const ScheduleDrawing: React.FC<{ k: ChildPalette; elapsed: number }> = ({ k, elapsed }) => (
  <g>
    <CrossedLegs k={k} />
    <path d={PAPER_PATH} fill="#000000" opacity={0.12} transform={PAPER_SHADOW_OFFSET} />
    <path d={PAPER_PATH} fill="#FFFDF6" stroke="#E2DACB" strokeWidth={1.5} strokeLinejoin="round" />
    {visibleSchedule(elapsed).map((item) =>
      item.lines.map((points, i) => (
        <path
          key={`${item.color}-${i}`}
          d={toPath(points)}
          fill="none"
          stroke={item.color}
          strokeWidth={CRAYON_LINE_PX}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />
      )),
    )}
  </g>
);
