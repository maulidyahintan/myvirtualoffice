import { describe, expect, it } from 'vitest';
import { isJourneyAutoPlatform, journeyPublishAt, journeyUploadMarker, journeyYoutubeSnippet, withPlatformPosted } from './journeyPublish.ts';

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

  it('drops the #Shorts tag from a long video title', () => {
    expect(journeyYoutubeSnippet(script, undefined, 'long').title).toBe('Saat kamu lelah');
  });
});

describe('withPlatformPosted', () => {
  it('records the platform with its link and stays ready while others are missing', () => {
    expect(withPlatformPosted({ instagram: { at: 'a' } }, 'youtube', 'b', 'https://youtu.be/x')).toEqual({
      posted: { instagram: { at: 'a' }, youtube: { at: 'b', url: 'https://youtu.be/x' } },
      status: 'ready',
    });
  });

  it('is posted once the last reel is in and every carousel was ticked', () => {
    const previous = { instagram: { at: 'a' }, tiktok: { at: 'a' }, facebook: { at: 'a' } };
    const carousels = { instagram: { at: 'a' }, facebook: { at: 'a' }, tiktok: { at: 'a' }, threads: { at: 'a' }, youtube: { at: 'a' } };
    expect(withPlatformPosted(previous, 'youtube', 'b', 'https://youtu.be/r').status).toBe('ready');
    expect(withPlatformPosted(previous, 'youtube', 'b', 'https://youtu.be/r', carousels).status).toBe('posted');
  });

  it('is posted once a long video is on YouTube, the only place it goes', () => {
    expect(withPlatformPosted(undefined, 'youtube', 'b', 'https://youtu.be/l', undefined, 'long').status).toBe('posted');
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
