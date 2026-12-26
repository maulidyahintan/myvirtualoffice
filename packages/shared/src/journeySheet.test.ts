import { describe, expect, it } from 'vitest';
import { cellTick, isAllTicked, mergeTicks, overdueTicks, postTicks, postsFromTicks, sheetEpisodeLabel, sheetHeader, SHEET_TICK_COLUMNS } from './journeySheet.ts';

const x = { at: 'x' };

describe('sheetHeader', () => {
  it('lays out No, Episode, Reels over 4 platforms and Carousel over 5, as the owner drew it', () => {
    const [top, bottom] = sheetHeader(['05:00', '10:30', '18:00']);
    expect(top.slice(0, 3)).toEqual(['No', 'Episode', 'Reels']);
    expect(top[6]).toBe('Carousel');
    expect(bottom.slice(2, 11).map((cell) => cell.split('\n')[0])).toEqual(['IG', 'TIKTOK', 'YT', 'FB', 'IG', 'TIKTOK', 'YT', 'FB', 'Threads']);
    expect(top).toHaveLength(2 + SHEET_TICK_COLUMNS.length + 1);
  });

  it('writes under each platform when it is posted across the day', () => {
    const [, bottom] = sheetHeader(['05:00', '18:00']);
    expect(bottom[2]).toBe('IG\n06.30 · 19.30');
    expect(bottom[4]).toBe('YT\n05.00 · 18.00');
    expect(bottom[5]).toBe('FB\n05.30 · 19.30');
    expect(bottom[10]).toBe('Threads\n12.00 · 21.30');
  });
});

describe('postTicks', () => {
  it('reads the reel and carousel ticks in column order', () => {
    expect(postTicks({ posted: { youtube: x }, carouselPosted: { threads: x } })).toEqual([false, false, true, false, false, false, false, false, true]);
  });
});

describe('mergeTicks', () => {
  const dashboard = [true, false, false];

  it('takes a box the owner changed in the sheet since the last sync', () => {
    expect(mergeTicks(dashboard, [true, true, false], [true, false, false])).toEqual([true, true, false]);
    expect(mergeTicks([false, false, false], [false, false, false], [true, false, false])).toEqual([false, false, false]);
  });

  it('keeps the dashboard where the sheet is unchanged, and for a new row', () => {
    expect(mergeTicks(dashboard, [false, false, false], [false, false, false])).toEqual(dashboard);
    expect(mergeTicks(dashboard, undefined, undefined)).toEqual(dashboard);
  });
});

describe('postsFromTicks', () => {
  it('records the ticked boxes, keeps an earlier time and link, and is posted once all nine are ticked', () => {
    const post = { posted: { youtube: { at: 'kemarin', url: 'https://youtu.be/a' } } };
    const some = postsFromTicks(post, [true, false, true, false, false, false, false, false, true], 'sekarang');
    expect(some.posted).toEqual({ instagram: { at: 'sekarang' }, youtube: { at: 'kemarin', url: 'https://youtu.be/a' } });
    expect(some.carouselPosted).toEqual({ threads: { at: 'sekarang' } });
    expect(some.status).toBe('ready');
    expect(postsFromTicks(post, Array(9).fill(true), 'now').status).toBe('posted');
  });
});

describe('sheetEpisodeLabel', () => {
  it('starts with when it goes live on YouTube', () => {
    expect(sheetEpisodeLabel({ scheduledFor: '2026-12-19T20:00', script: { title: 'Omongan Orang' } as never, idea: { theme: 't' } as never })).toBe('Sab, 19 Des 20.00 · Omongan Orang');
  });
});

describe('a long video row', () => {
  const long = { format: 'long' as const, scheduledFor: '2026-12-27T16:00' };
  const reelTicks = SHEET_TICK_COLUMNS.map((c) => c.kind === 'reel');

  it('has the same short label as its event and file', () => {
    expect(sheetEpisodeLabel({ ...long, script: { title: 'Lebah, revisi', shortTitle: 'Lebah' } as never, idea: { theme: 't' } as never })).toBe('Min, 27 Des 16.00 · 🎞️ [VID] Lebah');
  });

  it('is complete with the four video boxes, and takes no carousel tick', () => {
    expect(isAllTicked(long, reelTicks)).toBe(true);
    expect(isAllTicked({}, reelTicks)).toBe(false);
    const { carouselPosted, status } = postsFromTicks(long, SHEET_TICK_COLUMNS.map((c) => c.platform === 'youtube'), 'now');
    expect(carouselPosted).toEqual({});
    expect(status).toBe('posted');
  });

  it('has one Facebook box for the video and its story, and never loses the half that is posted', () => {
    const facebook = SHEET_TICK_COLUMNS.findIndex((c) => c.platform === 'facebook');
    const video = { ...long, posted: { facebook: { at: 'x' } } };
    const both = { ...video, facebookStory: { at: 'y' } };
    expect(postTicks(video)[facebook]).toBe(false);
    expect(postTicks(both)[facebook]).toBe(true);
    expect(postsFromTicks(video, postTicks(video), 'now')).toMatchObject({ posted: { facebook: { at: 'x' } }, facebookStory: undefined });
    expect(postsFromTicks(long, reelTicks, 'now')).toMatchObject({ posted: { facebook: { at: 'now' } }, facebookStory: { at: 'now' } });
    const cleared = postsFromTicks(both, SHEET_TICK_COLUMNS.map(() => false), 'now');
    expect([cleared.posted.facebook, cleared.facebookStory]).toEqual([undefined, undefined]);
  });

  it('is overdue on Facebook and the stories half an hour after YouTube', () => {
    const none = SHEET_TICK_COLUMNS.map(() => false);
    expect(overdueTicks(long, none, undefined, '2026-12-27T16:20').filter(Boolean)).toHaveLength(1);
    expect(overdueTicks(long, none, undefined, '2026-12-27T17:00').filter(Boolean)).toHaveLength(4);
  });
});

describe('cellTick', () => {
  it('reads Google booleans and their text', () => {
    expect([true, 'TRUE', false, 'FALSE', '', undefined].map(cellTick)).toEqual([true, true, false, false, false, false]);
  });
});

describe('overdueTicks', () => {
  const times = ['05:00', '10:30', '18:00'];
  const post = { scheduledFor: '2026-12-21T10:30' };

  it('marks the clear boxes whose planned time has passed', () => {
    // noon slot: IG & FB reels 12:00, TikTok 12:30, YouTube 10:30, carousels 15:30
    const ticks = SHEET_TICK_COLUMNS.map((c) => c.kind === 'reel' && c.platform === 'youtube');
    const overdue = overdueTicks(post, ticks, times, '2026-12-21T12:15');
    expect(SHEET_TICK_COLUMNS.filter((_, i) => overdue[i]).map((c) => `${c.kind}:${c.platform}`)).toEqual(['reel:instagram', 'reel:facebook']);
  });

  it('marks nothing before the time, and never a ticked box', () => {
    expect(overdueTicks(post, SHEET_TICK_COLUMNS.map(() => false), times, '2026-12-21T09:00').some(Boolean)).toBe(false);
    expect(overdueTicks(post, SHEET_TICK_COLUMNS.map(() => true), times, '2026-12-22T09:00').some(Boolean)).toBe(false);
  });
});
