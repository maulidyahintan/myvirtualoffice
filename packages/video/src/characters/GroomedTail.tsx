import React from 'react';
import { lickStroke, pawPosition, tailJoints, tailPath } from './groomingTail';

interface FurColors {
  fur: string;
  stripe: string;
}

/** Mochi's tail pulled round to the front of its body, held up by a front paw (action 'grooming-tail'). */
export const GroomedTail: React.FC<{ elapsed: number; colors: FurColors }> = ({ elapsed, colors }) => {
  const d = tailPath(tailJoints(elapsed));
  const [pawX, pawY] = pawPosition(elapsed);
  return (
    <g>
      <path d={d} stroke={colors.stripe} strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={colors.fur} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={pawX} cy={pawY} rx={18} ry={11} fill={colors.fur} stroke={colors.stripe} strokeWidth={3} />
    </g>
  );
};

/** Little pink tongue slowly stroking out over the tail. */
export const GroomingTongue: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const out = lickStroke(elapsed);
  return <ellipse cx={120} cy={264 + out * 6} rx={7} ry={2 + out * 8} fill="#F28C9A" stroke="#C0605A" strokeWidth={1.5} opacity={out > 0 ? 1 : 0} />;
};
