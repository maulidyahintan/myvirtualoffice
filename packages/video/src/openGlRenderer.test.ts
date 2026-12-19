import { describe, expect, it } from 'vitest';
import { DEFAULT_OPEN_GL_RENDERER, openGlRenderer } from './openGlRenderer';

describe('openGlRenderer', () => {
  it('uses the GPU back end when nothing is set', () => {
    expect(openGlRenderer(undefined)).toBe('angle');
    expect(DEFAULT_OPEN_GL_RENDERER).toBe('angle');
  });

  it('accepts a known renderer, ignoring case and spaces', () => {
    expect(openGlRenderer(' SwANGLE ')).toBe('swangle');
  });

  it('falls back to the default for an unknown name', () => {
    expect(openGlRenderer('metal')).toBe('angle');
  });
});
