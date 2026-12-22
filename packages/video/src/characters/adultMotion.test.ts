import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER_LOOKS } from '@kantor/shared/constants';
import { BOOK_ARM, adultPalette, adultPose } from './adultMotion';
import type { RigProps } from './motion';

const rig = (over: Partial<RigProps> = {}): RigProps => ({
  expression: 'calm',
  bicara: false,
  lambai: false,
  f: 0,
  tutup: 0,
  mulut: { buka: 0, bulat: 0 },
  lihatX: 0,
  seed: 1,
  jalan: null,
  ...over,
});

describe('adultPalette', () => {
  it('paints the man with his peci and trousers, the women with their hijab and skirt', () => {
    const man = adultPalette('man', DEFAULT_CHARACTER_LOOKS.man);
    expect([man.head, man.lower]).toEqual([DEFAULT_CHARACTER_LOOKS.man.cap, DEFAULT_CHARACTER_LOOKS.man.pants]);
    const teacher = adultPalette('teacher', DEFAULT_CHARACTER_LOOKS.teacher);
    expect([teacher.head, teacher.lower]).toEqual([DEFAULT_CHARACTER_LOOKS.teacher.hijab, DEFAULT_CHARACTER_LOOKS.teacher.skirt]);
  });
});

describe('adultPose', () => {
  it('keeps the teacher’s book at her chest while she talks or walks', () => {
    expect(adultPose(rig({ bicara: true }), true).kiri).toEqual(BOOK_ARM);
    expect(adultPose(rig({ jalan: 1 }), true).kiri).toEqual(BOOK_ARM);
  });

  it('raises the right hand to wave and both hands in du’a', () => {
    expect(adultPose(rig({ action: 'waving-goodbye' }), false).kanan.bahu).toBeGreaterThan(100);
    const dua = adultPose(rig({ action: 'praying' }), false);
    expect(dua.kiri).toEqual(dua.kanan);
    expect(dua.kiri.siku).toBeLessThan(-100);
  });

  it('holds the item out in the right hand', () => {
    expect(adultPose(rig({ action: 'holding', heldItem: 'apple' }), false).kanan.siku).toBe(-88);
  });
});
