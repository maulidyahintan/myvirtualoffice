// Soft painted light and shadow on one part of a drawing (a hijab, a shirt, a cat's head): the strokes are blurred
// into gentle gradients and kept inside the part's outline, so they read as light on cloth or fur, not as lines.
import React, { useId } from 'react';

/** Blur of the painted strokes (rig units: a character is 240 × 400). */
export const PAINT_SOFTNESS = 4;

export const PaintedLayer: React.FC<{
  /** the part's outline, as the clip shape */
  clip: React.ReactNode;
  softness?: number;
  children: React.ReactNode;
}> = ({ clip, softness = PAINT_SOFTNESS, children }) => {
  const id = useId().replace(/:/g, '');
  return (
    <g clipPath={`url(#bagian-${id})`}>
      <defs>
        <clipPath id={`bagian-${id}`}>{clip}</clipPath>
        <filter id={`lembut-${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={softness} />
        </filter>
      </defs>
      <g filter={`url(#lembut-${id})`}>{children}</g>
    </g>
  );
};

/** A soft stroke for painted folds: a dark valley or a lit ridge. */
export const Fold: React.FC<{ d: string; color: string; width: number; opacity: number }> = ({ d, color, width, opacity }) => (
  <path d={d} stroke={color} strokeWidth={width} fill="none" opacity={opacity} strokeLinecap="round" />
);
