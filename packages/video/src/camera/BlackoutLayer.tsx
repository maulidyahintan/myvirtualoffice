// The room in a power cut: a dark veil over the scene, with a warm hole of light where a flashlight shines.
import React from 'react';
import { AbsoluteFill } from 'remotion';

const NIGHT = '8, 10, 30';
const WARM = '255, 214, 140';
/** Radius of the flashlight's light pool on the stage (px, before the camera zoom). */
const LIGHT_RADIUS = 430;

export const BlackoutLayer: React.FC<{ darkness: number; pool: number; light?: { x: number; y: number }; zoom: number }> = ({
  darkness,
  pool,
  light,
  zoom,
}) => {
  if (darkness <= 0) return null;
  const radius = LIGHT_RADIUS * zoom * pool;
  const veil =
    light && pool > 0
      ? `radial-gradient(circle at ${light.x}px ${light.y}px, rgba(${NIGHT},0) 0px, rgba(${NIGHT},${darkness * 0.25}) ${radius * 0.55}px, rgba(${NIGHT},${darkness}) ${radius}px)`
      : `rgba(${NIGHT},${darkness})`;
  return (
    <>
      <AbsoluteFill style={{ background: veil, pointerEvents: 'none' }} />
      {light && pool > 0 ? (
        <AbsoluteFill
          style={{ background: `radial-gradient(circle at ${light.x}px ${light.y}px, rgba(${WARM},${0.22 * pool}) 0px, rgba(${WARM},0) ${radius * 0.8}px)`, pointerEvents: 'none' }}
        />
      ) : null}
    </>
  );
};
