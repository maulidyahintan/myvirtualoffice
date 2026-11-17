// Little "z"s floating softly up above a child who has just fallen asleep (action 'falling-asleep').
import React from 'react';
import { sleepyZs } from './fallingAsleep';

const Z_COLOR = { fill: '#EAF2FF', outline: '#7C8FB8' } as const;
const Z_OUTLINE_PX = 3;

export const SleepyZs: React.FC<{ f: number; elapsed: number }> = ({ f, elapsed }) => (
  <g>
    {sleepyZs(f, elapsed).map((z, i) => (
      <text
        key={i}
        x={z.x}
        y={z.y}
        fontSize={z.size}
        fontFamily="sans-serif"
        fontWeight={800}
        fill={Z_COLOR.fill}
        stroke={Z_COLOR.outline}
        strokeWidth={Z_OUTLINE_PX}
        paintOrder="stroke"
        opacity={z.opacity}
      >
        z
      </text>
    ))}
  </g>
);
