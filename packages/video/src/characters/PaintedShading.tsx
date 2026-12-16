// Painted volume on a whole character: the outline lit like a soft cushion from the scene's light, the edges
// turned away from it in the room's shade colour and a thin warm rim on the side facing it, so the flat drawing gets the same light as the painted rooms.
// It works on the drawing's outline (an SVG filter), so every pose and action gets it without redrawing them.
import React, { createContext, useContext, useId } from 'react';
import type { CharacterLight } from './characterLight';

/** The light of the scene; without it characters are drawn flat as before. */
export const CharacterLightContext = createContext<CharacterLight | undefined>(undefined);

/** Blur of the outline that makes the shading soft (character units: the figure is 240 × 400). */
const SOFTNESS = 10;
/** Height of the cushion the outline is puffed into: higher reads rounder. */
const VOLUME_DEPTH = 5;
const LIGHT_ELEVATION_DEG = 50;
const LIGHT_AZIMUTH: Record<string, number> = { '-1': -130, '0': -90, '1': -50 };
/** How far the outline shifts to leave a shaded band and a lit rim. */
const SHADE_SHIFT = 14;
const RIM_SHIFT = 1.6;

export const PaintedShading: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const light = useContext(CharacterLightContext);
  const id = `cat-${useId().replace(/:/g, '')}`;
  if (!light) return <>{children}</>;
  // light from upper right is azimuth -50° (SVG y points down), from the upper left -130°, from the front straight above
  const azimuth = LIGHT_AZIMUTH[String(light.side)];
  const rimDx = light.side === 0 ? 0 : -light.side * RIM_SHIFT;
  return (
    <>
      <defs>
        <filter id={id} x="-15%" y="-10%" width="130%" height="120%" colorInterpolationFilters="sRGB">
          {/* the outline puffed up into a soft cushion, lit from the scene's light: rounded volume */}
          <feGaussianBlur in="SourceAlpha" stdDeviation={SOFTNESS} result="soft" />
          <feDiffuseLighting in="soft" surfaceScale={VOLUME_DEPTH} diffuseConstant={1} lightingColor="#FFFFFF" result="lightMap">
            <feDistantLight azimuth={azimuth} elevation={LIGHT_ELEVATION_DEG} />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="lightMap" operator="arithmetic" k1={1 / Math.sin((LIGHT_ELEVATION_DEG * Math.PI) / 180)} k2={0} k3={0} k4={0} result="lit" />
          <feComposite in="lit" in2="SourceGraphic" operator="arithmetic" k1={0} k2={light.strength} k3={1 - light.strength} k4={0} result="mixed" />
          <feComposite in="mixed" in2="SourceAlpha" operator="in" result="volume" />
          {/* the far side takes the room's shade colour */}
          <feOffset in="soft" dx={light.side * SHADE_SHIFT} dy={-SHADE_SHIFT * 0.5} result="towardLight" />
          <feComposite in="SourceAlpha" in2="towardLight" operator="out" result="farSide" />
          <feFlood floodColor={light.shade} floodOpacity={0.2 * light.strength} />
          <feComposite in2="farSide" operator="in" result="shadeBand" />
          {/* a thin warm rim where the light touches the edge */}
          <feGaussianBlur in="SourceAlpha" stdDeviation={0.8} result="crisp" />
          <feOffset in="crisp" dx={rimDx} dy={RIM_SHIFT * 0.6} result="awayFromLight" />
          <feComposite in="SourceAlpha" in2="awayFromLight" operator="out" result="litEdge" />
          <feFlood floodColor={light.highlight} floodOpacity={0.16 + 0.2 * light.strength} />
          <feComposite in2="litEdge" operator="in" result="rim" />
          <feMerge>
            <feMergeNode in="volume" />
            <feMergeNode in="shadeBand" />
            <feMergeNode in="rim" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id})`}>{children}</g>
    </>
  );
};

/** A contact shadow under the feet: dark close to the body, fading out, tinted by the scene's shade colour. */
export const ContactShadow: React.FC<{ rx: number; lifted: number }> = ({ rx, lifted }) => {
  const light = useContext(CharacterLightContext);
  const id = `contact-${useId().replace(/:/g, '')}`;
  if (!light) return <ellipse cx={120} cy={392} rx={rx} ry={10} fill="rgba(0,0,0,0.15)" />;
  const away = light.side === 0 ? 0 : -light.side * 14;
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={light.shade} stopOpacity={0.5 * (1 - lifted)} />
          <stop offset="55%" stopColor={light.shade} stopOpacity={0.22 * (1 - lifted)} />
          <stop offset="100%" stopColor={light.shade} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={120 + away} cy={393} rx={rx * 1.25} ry={15} fill={`url(#${id})`} />
    </>
  );
};
