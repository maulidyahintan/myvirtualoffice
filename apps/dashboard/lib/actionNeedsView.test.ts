import { describe, expect, it } from 'vitest';
import { actionStepSummary, orderEpisodeCards } from './actionNeedsView';

describe('orderEpisodeCards', () => {
  it('puts episodes with open actions first, nearest air time on top and unknown times last', () => {
    const cards = [
      { id: 'done-soon', airTime: '2026-12-23T09:00', open: 0 },
      { id: 'open-later', airTime: '2026-12-30T09:00', open: 2 },
      { id: 'open-unscheduled', open: 1 },
      { id: 'open-soon', airTime: '2026-12-24T09:00', open: 1 },
    ];
    expect(orderEpisodeCards(cards).map((c) => c.id)).toEqual(['open-soon', 'open-later', 'open-unscheduled', 'done-soon']);
  });
});

describe('actionStepSummary', () => {
  it('names the open steps, or says every action is in place', () => {
    expect(actionStepSummary([{ step: 'build' }, { step: 'build' }, { step: 'apply' }, { step: 'done' }])).toBe('2 belum dibuat · 1 belum dipasang di adegan');
    expect(actionStepSummary([{ step: 'done' }, { step: 'done' }])).toBe('Semua 2 aksi baru sudah dipakai');
  });
});
