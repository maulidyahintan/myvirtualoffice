/** OpenGL back ends Chrome can render with in Remotion. */
export const OPEN_GL_RENDERERS = ['angle', 'swangle', 'egl', 'swiftshader', 'vulkan', 'angle-egl'] as const;
export type OpenGlRenderer = (typeof OPEN_GL_RENDERERS)[number];

/**
 * The GPU back end ('angle') draws the characters' SVG light filters about three times faster than
 * Chrome's default software path, with the same picture; REMOTION_GL can pick another on a machine
 * whose GPU misbehaves.
 */
export const DEFAULT_OPEN_GL_RENDERER: OpenGlRenderer = 'angle';

/** The renderer named in `value` when it is a known one, else the default. */
export function openGlRenderer(value: string | undefined): OpenGlRenderer {
  const wanted = value?.trim().toLowerCase();
  return OPEN_GL_RENDERERS.find((renderer) => renderer === wanted) ?? DEFAULT_OPEN_GL_RENDERER;
}
