import { describe, expect, it } from 'vitest';
import { WORKSPACES, workspaceInfo, workspaceOf } from './workspace';

describe('workspaceOf', () => {
  it('opens Journey for every page under /journey', () => {
    expect(workspaceOf('/journey')).toBe('journey');
    expect(workspaceOf('/journey/jadwal')).toBe('journey');
    expect(workspaceOf('/journey/journey-lelah-abc')).toBe('journey');
  });

  it('opens Kids for every other page, also ones that only start alike', () => {
    expect(workspaceOf('/')).toBe('kids');
    expect(workspaceOf('/board')).toBe('kids');
    expect(workspaceOf('/journeys')).toBe('kids');
  });
});

describe('workspaceInfo', () => {
  it('gives each workspace its home page', () => {
    expect(workspaceInfo('journey').home).toBe('/journey');
    expect(workspaceInfo('kids').home).toBe('/');
    expect(WORKSPACES.map((w) => w.key)).toEqual(['kids', 'journey']);
  });
});
