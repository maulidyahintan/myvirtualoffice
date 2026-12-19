import { describe, expect, it } from 'vitest';
import { facebookConnectionFileName, facebookState, isLiveOnFacebook, lastFacebookFailure, publishedPlatforms, youtubeTokenFileName } from './facebook.ts';

const entry = (message: string) => ({ time: '2026-11-14T03:00:00.000Z', by: 'channel-manager', message });

describe('lastFacebookFailure', () => {
  it('gives the reason when the last try failed', () => {
    const log = [entry('Mengirim ke Page Facebook sebagai video'), entry('Gagal mengirim ke Facebook: Facebook: HTTP 413')];
    expect(lastFacebookFailure({ log })).toBe('Facebook: HTTP 413');
  });

  it('is undefined once the video is on Facebook', () => {
    const log = [entry('Gagal mengirim ke Facebook: Facebook: HTTP 413')];
    expect(lastFacebookFailure({ log, facebook: { videoId: 'v', url: 'u', kind: 'video', pageId: 'p' } })).toBeUndefined();
  });

  it('is undefined while a new try is running or when never tried', () => {
    expect(lastFacebookFailure({ log: [entry('Gagal mengirim ke Facebook: x'), entry('Mengirim ke Page Facebook sebagai video')] })).toBeUndefined();
    expect(lastFacebookFailure({ log: [entry('Upload ke YouTube')] })).toBeUndefined();
  });
});

describe('publishedPlatforms', () => {
  const youtube = { videoId: 'yt1', url: 'https://youtu.be/yt1' };
  const facebook = { videoId: 'fb1', url: 'https://facebook.com/fb1', kind: 'video' as const, pageId: 'p' };

  it('tells which platforms have the episode', () => {
    expect(publishedPlatforms({ youtube, facebook })).toEqual({ youtube: true, facebook: true });
    expect(publishedPlatforms({ youtube })).toEqual({ youtube: true, facebook: false });
    expect(publishedPlatforms({})).toEqual({ youtube: false, facebook: false });
  });
});

const post = { videoId: '1', url: 'https://www.facebook.com/p/videos/1', kind: 'video' as const, pageId: 'p' };

describe('facebookState', () => {
  it('is none, posted, then reposted once the owner posts it again', () => {
    expect(facebookState({})).toBe('none');
    expect(facebookState({ facebook: post })).toBe('posted');
    expect(facebookState({ facebook: post, facebookReposts: [{ videoId: '2', url: 'u', kind: 'video', at: '2026-11-26T10:00:00Z' }] })).toBe('reposted');
  });
});

describe('isLiveOnFacebook', () => {
  const now = new Date('2026-11-26T10:00:00Z');

  it('is live once posted right away or once its scheduled time has passed', () => {
    expect(isLiveOnFacebook({ facebook: post }, now)).toBe(true);
    expect(isLiveOnFacebook({ facebook: { ...post, publishTime: '2026-11-25T09:00:00Z' } }, now)).toBe(true);
  });

  it('is not live while still scheduled, or never posted', () => {
    expect(isLiveOnFacebook({ facebook: { ...post, publishTime: '2026-11-27T09:00:00Z' } }, now)).toBe(false);
    expect(isLiveOnFacebook({}, now)).toBe(false);
  });
});

describe('separate accounts per brand', () => {
  it('keeps the journey logins apart from the children channel', () => {
    expect(youtubeTokenFileName('kids')).toBe('youtube-token.json');
    expect(youtubeTokenFileName('journey')).toBe('youtube-journey-token.json');
    expect(facebookConnectionFileName('kids')).toBe('facebook.json');
    expect(facebookConnectionFileName('journey')).toBe('facebook-journey.json');
  });
});
