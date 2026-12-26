import { describe, expect, it } from 'vitest';
import type { JourneyPost, JourneyScript } from './journey.ts';
import { freeLongShareTime, longFacebookCaption, longShareBlock, longShareTime, longStoryText, longVideoTitle, airingState } from './journeyLongShare.ts';

const script = (over: Partial<JourneyScript> = {}): JourneyScript => ({
  title: 'Versi panjang',
  beats: [],
  evidences: [],
  slides: [],
  caption: 'Pusing mikirin besok harus gimana? Pelan-pelan dulu, ya.',
  hashtags: ['tawakal'],
  shortTitle: 'Pusing Mikirin Besok? Belajar dari Lebah | QS. An-Nahl 68',
  ...over,
});
const URL = 'https://www.youtube.com/watch?v=abcdefghijk';
const long = (id: string, over: Partial<JourneyPost> = {}) => ({ id, status: 'posted' as const, format: 'long' as const, scheduledFor: '2026-12-27T16:00', ...over });

describe('longShareTime', () => {
  it('is half an hour after YouTube, unless another moment was set', () => {
    expect(longShareTime(long('a'))).toBe('2026-12-27T16:30');
    expect(longShareTime(long('a', { longShareAt: '2026-12-30T16:30' }))).toBe('2026-12-30T16:30');
    expect(longShareTime({})).toBeUndefined();
  });
});

describe('airingState', () => {
  const x = { at: 'x' };

  it('is scheduled before the YouTube time, even when already uploaded', () => {
    expect(airingState(long('a', { posted: { youtube: x } }), '2026-12-27T15:59')).toBe('scheduled');
    expect(airingState({}, '2026-12-27T15:59')).toBe('scheduled');
  });

  it('tells reels and long videos apart from their YouTube time on, whatever is posted by hand', () => {
    expect(airingState(long('a'), '2026-12-27T16:00')).toBe('airedLong');
    expect(airingState({ scheduledFor: '2026-12-27T05:00' }, '2026-12-27T05:00')).toBe('airedReel');
  });
});

describe('freeLongShareTime', () => {
  const now = '2026-12-26T17:00';

  it("keeps the video's own day while it is ahead and free", () => {
    expect(freeLongShareTime(long('a'), [long('a')], now)).toBe('2026-12-27T16:30');
  });

  it('moves a video whose day has passed to the next day no other long video is shared on', () => {
    const late = long('late', { scheduledFor: '2026-12-24T16:00' });
    const reel = { ...long('reel', { scheduledFor: '2026-12-28T16:00' }), format: undefined };
    expect(freeLongShareTime(late, [late, long('a'), reel], now)).toBe('2026-12-28T16:30');
  });

  it('gives none before the video has a slot', () => {
    expect(freeLongShareTime(long('a', { scheduledFor: undefined }), [], now)).toBeUndefined();
  });
});

describe('texts to paste', () => {
  it('titles the video without the Shorts tag', () => {
    expect(longVideoTitle({ script: script(), captions: { youtube: { title: 'Belajar Tawakal #Shorts', caption: 'c', hashtags: [] } } as never })).toBe('Belajar Tawakal');
  });

  it('gives Facebook the whole caption without sending viewers to a longer version', () => {
    const caption = longFacebookCaption({ script: script() })!;
    expect(caption.text).toContain('Pelan-pelan dulu, ya.');
    expect(caption.text).toContain('#Tawakal');
    expect(caption.text).not.toContain('YouTube');
  });

  it('opens a story with the first sentence, then the title without repeating it, then how to find the full video', () => {
    expect(longStoryText({ script: script() }, 'tiktok')).toBe(
      'Pusing mikirin besok harus gimana?\n\nBelajar dari Lebah\n\n▶️ Tonton video lengkapnya di YouTube, cari: Tasnie Journey',
    );
  });

  it('keeps the whole title when it opens differently, or when nothing would be left of it', () => {
    expect(longStoryText({ script: script({ caption: 'Jam dua pagi, kamu masih menghitung gaji.' }) }, 'tiktok')).toContain('\n\nPusing Mikirin Besok? Belajar dari Lebah\n\n');
    expect(longStoryText({ script: script({ shortTitle: 'Pusing Mikirin Besok?' }) }, 'tiktok')).toContain('\n\nPusing Mikirin Besok?\n\n');
  });

  it('drops an unfinished quote mark, and an opening too short or too long for a story', () => {
    expect(longStoryText({ script: script({ caption: '"Kok dia sinis ya ke aku? Aku nggak salah apa-apa."' }) }, 'instagram')).toMatch(/^Kok dia sinis ya ke aku\?\n/);
    expect(longStoryText({ script: script({ caption: 'Capek? Sini dulu.' }) }, 'instagram')).toMatch(/^Pusing Mikirin Besok\?/);
    expect(longStoryText({ script: script({ caption: `${'a'.repeat(200)}.` }) }, 'instagram')).toMatch(/^Pusing Mikirin Besok\?/);
    expect(longStoryText({}, 'instagram')).toBe('');
  });

  it('adds the YouTube link to a story, or says it is still to come', () => {
    expect(longShareBlock({ script: script(), posted: { youtube: { at: 'x', url: URL } } }, 'instagram')).toContain(`stiker Link: ${URL}`);
    expect(longShareBlock({ script: script(), posted: { youtube: { at: 'x', url: URL } } }, 'tiktok')).toContain(`YouTube: ${URL}`);
    expect(longShareBlock({ script: script() }, 'tiktok')).toContain('menyusul');
    expect(longShareBlock({ script: script() }, 'facebook')).toMatch(/^Judul: Pusing Mikirin Besok\?/);
    expect(longShareBlock({}, 'facebook')).toBe('');
  });
});
