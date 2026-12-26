import { describe, expect, it } from 'vitest';
import type { JourneyPost } from './journey.ts';
import { canBecomeLongVideo, longVersionState, longVideoOf, LONG_VIDEO_QUEUE_SIZE, longVideoSources, longVideosInMaking, longVideosToStart, nextLongVideoSlot, nextLongVideoSource, projectedLongSlots, withFullVideo, youtubeVideoId } from './journeyLong.ts';

const script = { title: 't', beats: [], evidences: [], slides: [], caption: '', hashtags: [], shortTitle: 's' };
type P = Pick<JourneyPost, 'id' | 'status' | 'scheduledFor' | 'format' | 'sourceId' | 'script' | 'created' | 'youtubeViews' | 'compilation' | 'files'>;
const post = (id: string, over: Partial<P> = {}): P => ({ id, status: 'ready', scheduledFor: '2026-12-22T05:00', script, created: '2026-12-21T01:00:00Z', ...over });

describe('nextLongVideoSlot', () => {
  it('takes one 16:00 slot a day, skipping the days held by other long videos and a slot already passed', () => {
    expect(nextLongVideoSlot([], '2026-12-22T09:00')).toBe('2026-12-22T16:00');
    expect(nextLongVideoSlot([], '2026-12-22T16:30')).toBe('2026-12-23T16:00');
    const held = [post('a', { format: 'long', scheduledFor: '2026-12-22T16:00' }), post('reel', { scheduledFor: '2026-12-23T16:00' })];
    expect(nextLongVideoSlot(held, '2026-12-22T09:00')).toBe('2026-12-23T16:00');
    expect(nextLongVideoSlot(held, '2026-12-22T09:00', 'a')).toBe('2026-12-22T16:00');
  });
});

describe('projectedLongSlots', () => {
  const long = (id: string, over: Partial<P> = {}) => post(id, { format: 'long', scheduledFor: undefined, status: 'needs_review', ...over });
  const slots = (posts: P[], now = '2026-12-22T09:00') => projectedLongSlots(posts, now).map(({ post: p, slot }) => [p.id, slot]);

  it('gives each long video its own day at 16:00: watchable ones first, then those still being made', () => {
    const posts = [
      long('making', { status: 'rendering', created: '2026-12-20T01:00:00Z' }),
      long('newer', { created: '2026-12-21T02:00:00Z' }),
      long('older', { created: '2026-12-21T01:00:00Z' }),
    ];
    expect(slots(posts)).toEqual([
      ['older', '2026-12-22T16:00'],
      ['newer', '2026-12-23T16:00'],
      ['making', '2026-12-24T16:00'],
    ]);
  });

  it('skips the days held by an approved long video and a slot already passed', () => {
    const posts = [long('approved', { status: 'ready', scheduledFor: '2026-12-23T16:00' }), long('waiting')];
    expect(slots(posts, '2026-12-22T17:00')).toEqual([['waiting', '2026-12-24T16:00']]);
  });

  it('leaves out reels and the long videos that are done or failed', () => {
    const done = (['ready', 'posted', 'rejected', 'failed'] as const).map((status) => long(status, { status, scheduledFor: '2026-12-01T16:00' }));
    expect(slots([...done, post('reel', { status: 'needs_review' })])).toEqual([]);
  });
});

describe('canBecomeLongVideo', () => {
  it('accepts an approved reel with a script only', () => {
    expect(canBecomeLongVideo(post('ready'))).toBe(true);
    expect(canBecomeLongVideo(post('posted', { status: 'posted' }))).toBe(true);
    expect(canBecomeLongVideo(post('waiting', { status: 'needs_review' }))).toBe(false);
    expect(canBecomeLongVideo(post('unwritten', { script: undefined }))).toBe(false);
    expect(canBecomeLongVideo(post('long', { format: 'long' }))).toBe(false);
  });
});

describe('longVideoOf', () => {
  const long = (id: string, over: Partial<P> = {}) => post(id, { format: 'long', sourceId: 'reel', ...over });

  it("finds the reel's long video, a failed one too", () => {
    expect(longVideoOf('reel', [post('reel'), long('other', { sourceId: 'x' }), long('mine', { status: 'failed' })])?.id).toBe('mine');
  });

  it('finds none when it was rejected, so another can be made', () => {
    expect(longVideoOf('reel', [long('mine', { status: 'rejected' })])).toBeUndefined();
  });
});

describe('longVersionState', () => {
  const long = (over: Partial<P> = {}) => post('mine', { format: 'long', sourceId: 'reel', ...over });

  it('is done once the long video is rendered, and in the making before that', () => {
    expect(longVersionState('reel', [long({ files: { reel: 'video-panjang.mp4' } })])).toBe('done');
    expect(longVersionState('reel', [long({ status: 'needs_script_approval' })])).toBe('making');
  });

  it('is none without a long video or when it was rejected', () => {
    expect(longVersionState('reel', [post('reel')])).toBe('none');
    expect(longVersionState('reel', [long({ status: 'rejected', files: { reel: 'video-panjang.mp4' } })])).toBe('none');
  });
});

describe('withFullVideo', () => {
  const url = 'https://www.youtube.com/watch?v=QYO_X1gI3eM';
  const video = { format: 'long' as const, sourceId: 'reel', scheduledFor: '2026-12-26T16:00', posted: { youtube: { at: 'x', url } } };

  it("carries the long video's link once it is live, not while it is only scheduled", () => {
    expect(withFullVideo({ id: 'reel' }, [video], '2026-12-26T16:00').fullVideoUrl).toBe(url);
    expect(withFullVideo({ id: 'reel' }, [video], '2026-12-26T15:59').fullVideoUrl).toBeUndefined();
  });

  it('carries nothing for another reel or a video not uploaded yet', () => {
    expect(withFullVideo({ id: 'other' }, [video], '2026-12-27T00:00').fullVideoUrl).toBeUndefined();
    expect(withFullVideo({ id: 'reel' }, [{ ...video, posted: undefined }], '2026-12-27T00:00').fullVideoUrl).toBeUndefined();
  });
});

const views = (count: number) => ({ count, at: '2026-12-23T00:00:00Z' });

describe('longVideoSources', () => {
  it('picks approved reels without a long video, the most viewed on YouTube first', () => {
    const posts = [
      post('early-few', { status: 'posted', scheduledFor: '2026-12-18T05:00', youtubeViews: views(40) }),
      post('popular', { status: 'posted', scheduledFor: '2026-12-21T05:00', youtubeViews: views(900) }),
      post('used', { status: 'posted', youtubeViews: views(5000) }),
      post('long-of-used', { format: 'long', sourceId: 'used', status: 'failed' }),
      post('waiting', { status: 'needs_review', youtubeViews: views(800) }),
      post('second', { scheduledFor: '2026-12-20T05:00', youtubeViews: views(300) }),
    ];
    expect(longVideoSources(posts, 2).map((p) => p.id)).toEqual(['popular', 'second']);
    expect(longVideoSources(posts, 0)).toEqual([]);
  });

  it('takes the earliest on YouTube among reels with the same views (none read yet)', () => {
    const posts = [post('later', { scheduledFor: '2026-12-23T05:00' }), post('first', { scheduledFor: '2026-12-20T11:00' })];
    expect(longVideoSources(posts, 2).map((p) => p.id)).toEqual(['first', 'later']);
    expect(nextLongVideoSource(posts)?.id).toBe('first');
  });
});

describe('long videos in the making', () => {
  it('keeps two in the making: starts the missing ones once a long video is posted', () => {
    const making = [post('a', { format: 'long', status: 'needs_script_approval' }), post('b', { format: 'long', status: 'ready' })];
    expect(LONG_VIDEO_QUEUE_SIZE).toBe(2);
    expect(longVideosToStart(making)).toBe(0);
    const firstPosted = [{ ...making[0], status: 'posted' as const }, making[1]];
    expect(longVideosToStart(firstPosted)).toBe(1);
    expect(longVideosToStart([])).toBe(2);
  });

  it('counts a failed long video as in the making, and leaves out rejected ones, compilations and reels', () => {
    const posts = [
      post('failed', { format: 'long', status: 'failed' }),
      post('rejected', { format: 'long', status: 'rejected' }),
      post('compilation', { format: 'long', status: 'needs_review', compilation: [{ id: 'r', title: 'R', beatCount: 3 }] }),
      post('reel', { status: 'needs_review' }),
    ];
    expect(longVideosInMaking(posts)).toBe(1);
  });
});

describe('youtubeVideoId', () => {
  it('reads the id from Shorts, watch and short links', () => {
    expect(youtubeVideoId('https://www.youtube.com/shorts/v15i36yJSfE')).toBe('v15i36yJSfE');
    expect(youtubeVideoId('https://www.youtube.com/watch?v=v15i36yJSfE&t=3')).toBe('v15i36yJSfE');
    expect(youtubeVideoId('https://youtu.be/v15i36yJSfE')).toBe('v15i36yJSfE');
    expect(youtubeVideoId('https://www.instagram.com/reel/abc')).toBeUndefined();
    expect(youtubeVideoId(undefined)).toBeUndefined();
  });
});
