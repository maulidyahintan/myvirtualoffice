import { describe, expect, it } from 'vitest';
import type { Scene } from '@kantor/shared/types';
import { actionLeader, actionShown, drawOrder, mochiLeavesRow, rowAtStart, stageInteractions } from './staging';

const scene = (characters: Scene['characters'], actions: Scene['actions'] = []): Pick<Scene, 'characters' | 'actions'> => ({ characters, actions });

describe('stageInteractions', () => {
  it('puts a child hugging its knees on the bed only when there is a bed', () => {
    const s = scene(['mamas'], [{ character: 'mamas', action: 'hugging-knees' }]);
    expect(stageInteractions(s, { hasBed: true }).sitterOnBed).toBe('mamas');
    expect(stageInteractions(s, { hasBed: false }).sitterOnBed).toBeUndefined();
  });

  it('puts a child hiding under the blanket on the bed', () => {
    const s = scene(['mother', 'mamas'], [{ character: 'mamas', action: 'hiding-under-blanket' }]);
    expect(stageInteractions(s, { hasBed: true }).sitterOnBed).toBe('mamas');
    expect(stageInteractions(s, { hasBed: false }).sitterOnBed).toBeUndefined();
  });

  it('lays a sleeping Mamas on the bed in a bedroom', () => {
    const s = scene(['mamas'], [{ character: 'mamas', action: 'sleeping-in-bed' }]);
    expect(stageInteractions(s, { hasBed: true }).sitterOnBed).toBe('mamas');
  });

  it('lays Mamas falling asleep on the bed in a bedroom', () => {
    const s = scene(['mamas'], [{ character: 'mamas', action: 'falling-asleep' }]);
    expect(stageInteractions(s, { hasBed: true }).sitterOnBed).toBe('mamas');
  });

  it('lays Mamas lying on his right side on the bed in a bedroom', () => {
    const s = scene(['mamas'], [{ character: 'mamas', action: 'lying-on-right-side' }]);
  });

  it('lays Mamas rolling restlessly on the bed in a bedroom', () => {
    const s = scene(['mamas'], [{ character: 'mamas', action: 'rolling-in-bed' }]);
    expect(stageInteractions(s, { hasBed: true }).sitterOnBed).toBe('mamas');
  });

  it('sits Mamas yawning wide on the bed in a bedroom', () => {
    const s = scene(['mamas'], [{ character: 'mamas', action: 'yawning-wide' }]);
    expect(stageInteractions(s, { hasBed: true }).sitterOnBed).toBe('mamas');
    expect(stageInteractions(s, { hasBed: false }).sitterOnBed).toBeUndefined();
  });

  it('lets Mochi walk up to the child on the bed first', () => {
    const s = scene(['mother', 'mamas', 'mochi'], [
      { character: 'mamas', action: 'hugging-knees' },
      { character: 'mochi', action: 'approaching' },
    ]);
    expect(stageInteractions(s, { hasBed: true })).toMatchObject({ sitterOnBed: 'mamas', approachTarget: 'mamas' });
  });

  it('walks Mochi up to Mother when no child is there', () => {
    expect(stageInteractions(scene(['mother', 'mochi'], [{ character: 'mochi', action: 'approaching' }]), { hasBed: false }).approachTarget).toBe('mother');
  });

  it('has the carrying child hold Mochi, licking when Mochi licks', () => {
    const calm = scene(['mamas', 'mochi'], [{ character: 'mamas', action: 'carrying-cat' }]);
    expect(stageInteractions(calm, { hasBed: false })).toMatchObject({ carrier: 'mamas', carriedCat: 'calm' });
    const licking = scene(['friend', 'mamas', 'mochi'], [{ character: 'mochi', action: 'licking' }]);
    expect(stageInteractions(licking, { hasBed: false })).toMatchObject({ carrier: 'mamas', carriedCat: 'licking' });
  });

  it('lets Mother hug a child at her side', () => {
    expect(stageInteractions(scene(['mother', 'mamas'], [{ character: 'mother', action: 'hugging' }]), { hasBed: false }).hugged).toBe('mamas');
    expect(stageInteractions(scene(['mother'], [{ character: 'mother', action: 'hugging' }]), { hasBed: false }).hugged).toBeUndefined();
  });

  it('picks Mamas as the child whose face Mother dries, else the friend, and nobody without a child', () => {
    const drying = [{ character: 'mother' as const, action: 'drying-face-with-towel' as const }];
    expect(stageInteractions(scene(['friend', 'mother', 'mamas'], drying), { hasBed: false }).dried).toBe('mamas');
    expect(stageInteractions(scene(['mother', 'friend'], drying), { hasBed: false }).dried).toBe('friend');
    expect(stageInteractions(scene(['mother'], drying), { hasBed: false }).dried).toBeUndefined();
    expect(stageInteractions(scene(['mother', 'mamas']), { hasBed: false }).dried).toBeUndefined();
  });

  it('lets the friend take the hand Mamas holds out to shake, but only when the friend is free', () => {
    const shaking = [{ character: 'mamas' as const, action: 'shaking-hands' as const }];
    expect(stageInteractions(scene(['mamas', 'friend'], shaking), { hasBed: false })).toMatchObject({ handshakeGiver: 'mamas', handshakePartner: 'friend' });
    expect(stageInteractions(scene(['mamas'], shaking), { hasBed: false }).handshakePartner).toBeUndefined();
    const busy = [...shaking, { character: 'friend' as const, action: 'carrying-cat' as const }];
    expect(stageInteractions(scene(['mamas', 'friend'], busy), { hasBed: false }).handshakePartner).toBeUndefined();
    expect(stageInteractions(scene(['mamas', 'friend']), { hasBed: false }).handshakeGiver).toBeUndefined();
  });

  it('picks Mamas as the child whose shoulders Mother holds, else the friend, and nobody without a child', () => {
    const holding = [{ character: 'mother' as const, action: 'holding-shoulders' as const }];
    expect(stageInteractions(scene(['friend', 'mother', 'mamas'], holding), { hasBed: false }).heldByShoulders).toBe('mamas');
    expect(stageInteractions(scene(['mother', 'friend'], holding), { hasBed: false }).heldByShoulders).toBe('friend');
    expect(stageInteractions(scene(['mother'], holding), { hasBed: false }).heldByShoulders).toBeUndefined();
    expect(stageInteractions(scene(['mother', 'mamas']), { hasBed: false }).heldByShoulders).toBeUndefined();
  });

  it('picks Mamas as the child whose hands Mother checks, else the friend, and nobody without a child', () => {
    const checking = [{ character: 'mother' as const, action: 'checking-child-hands' as const }];
    expect(stageInteractions(scene(['friend', 'mother', 'mamas'], checking), { hasBed: false }).handsChecked).toBe('mamas');
    expect(stageInteractions(scene(['mother', 'friend'], checking), { hasBed: false }).handsChecked).toBe('friend');
    expect(stageInteractions(scene(['mother'], checking), { hasBed: false }).handsChecked).toBeUndefined();
    expect(stageInteractions(scene(['mother', 'mamas']), { hasBed: false }).handsChecked).toBeUndefined();
  });

  it('picks Mamas as the child whose forehead Mother feels, else the friend, and nobody without a child', () => {
    const checking = [{ character: 'mother' as const, action: 'checking-forehead' as const }];
    expect(stageInteractions(scene(['friend', 'mother', 'mamas'], checking), { hasBed: false }).foreheadChecked).toBe('mamas');
    expect(stageInteractions(scene(['mother', 'friend'], checking), { hasBed: false }).foreheadChecked).toBe('friend');
    expect(stageInteractions(scene(['mother'], checking), { hasBed: false }).foreheadChecked).toBeUndefined();
    expect(stageInteractions(scene(['mother', 'mamas']), { hasBed: false }).foreheadChecked).toBeUndefined();
  });

  it('does not let the child whose forehead Mother feels take a handshake', () => {
    const actions = [
      { character: 'mother' as const, action: 'checking-forehead' as const },
      { character: 'friend' as const, action: 'shaking-hands' as const },
    ];
    expect(stageInteractions(scene(['mother', 'mamas', 'friend'], actions), { hasBed: false }).handshakePartner).toBeUndefined();
  });

  it('picks Mamas as the child Mother gives medicine to, else the friend, and nobody without a child', () => {
    const medicine = [{ character: 'mother' as const, action: 'giving-medicine-spoon' as const }];
    expect(stageInteractions(scene(['friend', 'mother', 'mamas'], medicine), { hasBed: false }).givenMedicine).toBe('mamas');
    expect(stageInteractions(scene(['mother', 'friend'], medicine), { hasBed: false }).givenMedicine).toBe('friend');
    expect(stageInteractions(scene(['mother'], medicine), { hasBed: false }).givenMedicine).toBeUndefined();
    expect(stageInteractions(scene(['mother', 'mamas']), { hasBed: false }).givenMedicine).toBeUndefined();
  });

  it('picks Mamas as the child Mother hands the washed toothbrush to, else the friend, and nobody without a child', () => {
    const washing = [{ character: 'mother' as const, action: 'washing-toothbrush' as const }];
    expect(stageInteractions(scene(['friend', 'mother', 'mamas'], washing), { hasBed: false }).toothbrushReceiver).toBe('mamas');
    expect(stageInteractions(scene(['mother', 'friend'], washing), { hasBed: false }).toothbrushReceiver).toBe('friend');
    expect(stageInteractions(scene(['mother'], washing), { hasBed: false }).toothbrushReceiver).toBeUndefined();
  });

  it('ignores actions of characters that are not in the scene', () => {
    const s = scene(['mamas'], [{ character: 'mochi', action: 'licking' }]);
    expect(stageInteractions(s, { hasBed: false }).carrier).toBeUndefined();
  });
});

describe('actionShown', () => {
  it('draws the child whose hands Mother checks doing her action, in step with her', () => {
    expect(actionShown(false, true, undefined)).toBe('checking-child-hands');
    expect(actionShown(false, true, 'holding')).toBe('checking-child-hands');
    expect(actionLeader('mamas', true)).toBe('mother');
  });

  it('keeps the handshake partner and everyone else as before', () => {
    expect(actionShown(true, false, undefined)).toBe('shaking-hands');
    expect(actionShown(false, false, 'holding')).toBe('holding');
    expect(actionLeader('friend', false)).toBe('friend');
  });
});

describe('mochiLeavesRow', () => {
  it('takes Mochi out of the row when carried or walking up', () => {
    expect(mochiLeavesRow({ carrier: 'mamas' })).toBe(true);
    expect(mochiLeavesRow({ approachTarget: 'mamas' })).toBe(true);
    expect(mochiLeavesRow({})).toBe(false);
  });
});

describe('drawOrder', () => {
  it('draws the front character right after the one behind it', () => {
    expect(drawOrder(3, 2, 0)).toEqual([1, 2, 0]);
    expect(drawOrder(3, 0, 1)).toEqual([0, 1, 2]);
  });

  it('keeps the row order without a pair', () => {
    expect(drawOrder(3, -1, 0)).toEqual([0, 1, 2]);
    expect(drawOrder(2, 1, -1)).toEqual([0, 1]);
  });
});

describe('rowAtStart', () => {
  it('keeps everyone standing at the start in the row', () => {
    expect(rowAtStart(['mamas', 'mochi'], [{ character: 'mamas', action: 'shouting' }], { hasBed: true })).toEqual(['mamas', 'mochi']);
  });

  it('leaves out a child already on the bed and a sleeping Mochi', () => {
    const start = [
      { character: 'mamas', action: 'hiding-under-blanket' },
      { character: 'mochi', action: 'sleeping' },
    ] as const;
    expect(rowAtStart(['mother', 'mamas', 'mochi'], start, { hasBed: true })).toEqual(['mother']);
    expect(rowAtStart(['mother', 'mamas'], start, { hasBed: false })).toEqual(['mother', 'mamas']);
  });
});
