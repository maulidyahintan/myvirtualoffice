import { describe, expect, it } from 'vitest';
import { MAX_SCENE_NARRATION_CHARS, cleanNarration, withEditedScene } from './scriptEdit.ts';
import type { Script } from './types.ts';

const script: Script = {
  title: 'Rebutan ayunan',
  summary: 'Mamas belajar bergantian',
  evidences: [],
  scenes: [
    { type: 'story', speaker: 'narrator', narration: 'Sore itu Mamas ke taman.', visualDirection: 'taman bermain' },
    { type: 'story', speaker: 'mamas', narration: 'Aku duluan!', visualDirection: 'Mamas memegang tali' },
  ],
};

describe('cleanNarration', () => {
  it('joins lines and collapses spaces', () => {
    expect(cleanNarration('  Aku   duluan!\nAku yang pegang  ')).toBe('Aku duluan! Aku yang pegang');
  });
});

describe('withEditedScene', () => {
  it("changes only that scene's narration", () => {
    const edited = withEditedScene(script, 1, 'Aku duluan, Ali!');
    expect(edited?.scenes[1].narration).toBe('Aku duluan, Ali!');
    expect(edited?.scenes[0]).toBe(script.scenes[0]);
    expect(script.scenes[1].narration).toBe('Aku duluan!');
  });

  it('can change the visual direction too, keeping the old one when left empty', () => {
    expect(withEditedScene(script, 0, 'Sore itu Mamas ke taman.', 'taman, sore')?.scenes[0].visualDirection).toBe('taman, sore');
    expect(withEditedScene(script, 0, 'Sore itu Mamas dan Ali ke taman.', '  ')?.scenes[0].visualDirection).toBe('taman bermain');
  });

  it('sets, keeps or clears the AI voice tone', () => {
    const toned = withEditedScene(script, 1, 'Aku duluan!', undefined, '  ketakutan   dan gemetar ');
    expect(toned?.scenes[1].voiceTone).toBe('ketakutan dan gemetar');
    expect(withEditedScene(toned!, 1, 'Aku duluan, Ali!')?.scenes[1].voiceTone).toBe('ketakutan dan gemetar');
    expect(withEditedScene(toned!, 1, 'Aku duluan!', undefined, '')?.scenes[1].voiceTone).toBeUndefined();
    expect(withEditedScene(toned!, 1, 'Aku duluan!', undefined, 'ketakutan dan gemetar')).toBeUndefined();
  });

  it('refuses an empty or overly long narration, a missing scene, or no change at all', () => {
    expect(withEditedScene(script, 0, '   ')).toBeUndefined();
    expect(withEditedScene(script, 0, 'x'.repeat(MAX_SCENE_NARRATION_CHARS + 1))).toBeUndefined();
    expect(withEditedScene(script, 5, 'Halo')).toBeUndefined();
    expect(withEditedScene(script, 1, ' Aku duluan! ')).toBeUndefined();
  });
});
