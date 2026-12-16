import { describe, expect, it } from 'vitest';
import { AI_VOICES, BACKGROUNDS, BACKGROUND_LABEL, HELD_ITEMS } from './constants.ts';

describe('backgrounds', () => {
  it('include the stormy bedroom and the stormy night', () => {
    expect(BACKGROUNDS).toContain('bedroom-storm');
    expect(BACKGROUNDS).toContain('night-storm');
  });

  it('all have an Indonesian label for the owner', () => {
    for (const background of BACKGROUNDS) expect(BACKGROUND_LABEL[background]?.trim()).toBeTruthy();
  });
});

describe('school backgrounds', () => {
  it('cover arriving, the yard and the canteen besides the classroom', () => {
    for (const background of ['school', 'school-gate', 'school-yard', 'school-canteen'] as const) expect(BACKGROUNDS).toContain(background);
  });

  it('has the bee garden and the honeycomb for stories about the bee', () => {
    expect(BACKGROUNDS).toEqual(expect.arrayContaining(['bee-garden', 'honeycomb']));
    expect(HELD_ITEMS).toContain('honey-jar');
  });

  it('has a rainy window for stories about heavy rain', () => {
    expect(BACKGROUNDS).toContain('rainy-window');
    expect(BACKGROUND_LABEL['rainy-window']).toBe('dekat jendela saat hujan deras');
  });

  it('has an evening yard for seeing the new moon', () => {
    expect(BACKGROUNDS).toContain('yard-evening');
    expect(BACKGROUND_LABEL['yard-evening']).toBe('halaman rumah senja');
  });
});

describe('house front', () => {
  it('is a background with an Indonesian label', () => {
    expect(BACKGROUNDS).toContain('house-front');
    expect(BACKGROUND_LABEL['house-front']).toContain('pintu');
  });
});

describe('AI voices', () => {
  it('gives Mother the warm voice and the narrator the former voice of Mother', () => {
    expect(AI_VOICES.mother.voice).toBe('Sulafat');
    expect(AI_VOICES.narrator.voice).toBe('Vindemiatrix');
  });

  it('keeps the speaking style of each role', () => {
    expect(AI_VOICES.narrator.style).toMatch(/mendongeng/);
    expect(AI_VOICES.mother.style).toMatch(/seorang ibu/);
  });
});
