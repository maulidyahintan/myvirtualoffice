import { describe, expect, it } from 'vitest';
import { DEFAULT_JOURNEY_PLATFORM_TIMES, isJourneyAutoPlatform, journeyPlatformTimes, platformPostTime, platformPostTimes, journeyPublishAt, journeyUploadMarker, journeyYoutubeSnippet, withPlatformPosted } from './journeyPublish.ts';

const script = {
  caption: 'Untuk kamu yang sedang lelah.',
  hashtags: ['renungan', '#Tawakal', 'renungan'],
  shortTitle: 'Saat kamu lelah',
} as never;

describe('journeyPublishAt', () => {
  it('turns a planned local time ahead into an ISO instant', () => {
    expect(journeyPublishAt('2026-12-18T19:00', 'Asia/Jakarta', '2026-12-17T00:00:00Z')).toBe('2026-12-18T12:00:00.000Z');
  });

  it('publishes right away when the planned time has passed or is missing', () => {
    expect(journeyPublishAt('2026-12-16T19:00', 'Asia/Jakarta', '2026-12-17T00:00:00Z')).toBeUndefined();
    expect(journeyPublishAt(undefined, 'Asia/Jakarta', '2026-12-17T00:00:00Z')).toBeUndefined();
  });
});

describe('journeyYoutubeSnippet', () => {
  it('uses the Shorts title, the YouTube caption and plain tags without repeats', () => {
    expect(journeyYoutubeSnippet(script)).toEqual({
      title: 'Saat kamu lelah #Shorts',
      description: 'Untuk kamu yang sedang lelah.\n\n#Renungan #Tawakal',
      tags: ['renungan', 'Tawakal'],
    });
  });
});

describe('withPlatformPosted', () => {
  it('records the platform with its link and stays ready while others are missing', () => {
    expect(withPlatformPosted({ instagram: { at: 'a' } }, 'youtube', 'b', 'https://youtu.be/x')).toEqual({
      posted: { instagram: { at: 'a' }, youtube: { at: 'b', url: 'https://youtu.be/x' } },
      status: 'ready',
    });
  });

  it('is posted once every platform has it', () => {
    const previous = { instagram: { at: 'a' }, tiktok: { at: 'a' }, youtube: { at: 'a' }, threads: { at: 'a' } };
    expect(withPlatformPosted(previous, 'facebook', 'b', 'https://fb.com/r').status).toBe('posted');
  });
});

describe('platform helpers', () => {
  it('knows which platforms upload by themselves', () => {
    expect(isJourneyAutoPlatform('youtube')).toBe(true);
    for (const manual of ['facebook', 'instagram', 'tiktok', 'threads']) expect(isJourneyAutoPlatform(manual)).toBe(false);
  });

  it('gives each upload its own busy marker', () => {
    expect(journeyUploadMarker('p1', 'youtube')).toBe('journey-upload-youtube-p1');
  });
});

describe('journeyPlatformTimes', () => {
  it('keeps the saved valid times in their order and fills the rest with defaults', () => {
    const times = journeyPlatformTimes({ tiktok: ['21:00', '7:5', ' 18:30 '], youtube: [] });
    expect(times.tiktok).toEqual(['21:00', '18:30']);
    expect(times.youtube).toEqual([...DEFAULT_JOURNEY_PLATFORM_TIMES.youtube]);
    expect(Object.keys(times)).toEqual(['instagram', 'tiktok', 'youtube', 'facebook', 'threads']);
  });
});

describe('platformPostTime', () => {
  const times = journeyPlatformTimes(undefined);

  it('posts on the post\'s day at the platform\'s own time', () => {
    expect(platformPostTime('2026-12-18T19:30', ['19:30'], times, 'tiktok')).toBe('2026-12-18T20:30');
    expect(platformPostTime('2026-12-18T19:30', ['19:30'], times, 'youtube')).toBe('2026-12-18T16:00');
  });

  it('uses the platform\'s time for the post\'s slot of the day', () => {
    expect(platformPostTime('2026-12-18T12:00', ['12:00', '19:30'], times, 'threads')).toBe('2026-12-18T21:30');
    expect(platformPostTime('2026-12-18T19:30', ['12:00', '19:30'], times, 'threads')).toBe('2026-12-18T06:30');
  });

  it('falls back to the last time when there are more slots than times, and to nothing without a day', () => {
    expect(platformPostTime('2026-12-18T21:00', ['08:00', '12:00', '21:00'], { ...times, instagram: ['19:30'] }, 'instagram')).toBe('2026-12-18T19:30');
    expect(platformPostTime(undefined, ['19:30'], times, 'instagram')).toBeUndefined();
  });
});

describe('platformPostTimes', () => {
  it('gives every platform its time on the post\'s day', () => {
    expect(platformPostTimes('2026-12-18T19:30', { times: ['19:30'] })).toEqual({
      instagram: '2026-12-18T19:30',
      tiktok: '2026-12-18T20:30',
      youtube: '2026-12-18T16:00',
      facebook: '2026-12-18T12:15',
      threads: '2026-12-18T21:30',
    });
    expect(platformPostTimes(undefined, undefined)).toEqual({});
  });
});
