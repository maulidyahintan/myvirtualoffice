import { describe, expect, it } from 'vitest';
import { actionStepSummary, openActionNeeds, orderEpisodeCards } from './actionNeedsView';

describe('orderEpisodeCards', () => {
  it('puts the newest episode on top', () => {
    const cards = [
      { id: 'old', created: '2026-12-01T00:00:00Z' },
      { id: 'newest', created: '2026-12-22T00:00:00Z' },
      { id: 'middle', created: '2026-12-10T00:00:00Z' },
    ];
    expect(orderEpisodeCards(cards).map((c) => c.id)).toEqual(['newest', 'middle', 'old']);
  });
});

describe('openActionNeeds', () => {
  it('keeps only the actions that still need work', () => {
    const needs = [{ step: 'build' as const }, { step: 'done' as const }, { step: 'review' as const }, { step: 'apply' as const }];
    expect(openActionNeeds(needs).map((n) => n.step)).toEqual(['build', 'review', 'apply']);
  });
});

describe('actionStepSummary', () => {
  it('names the open steps, or says every action is in place', () => {
    expect(actionStepSummary([{ step: 'build' }, { step: 'build' }, { step: 'apply' }, { step: 'done' }])).toBe('2 belum dibuat · 1 menunggu dipasang otomatis');
    expect(actionStepSummary([{ step: 'done' }, { step: 'done' }])).toBe('Semua 2 aksi baru sudah dipakai');
  });
});
