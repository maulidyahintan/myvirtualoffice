import { describe, expect, it } from 'vitest';
import type { JourneyPost } from './journey.ts';
import { longVideoMadeOn, nextLongVideoSlot, nextLongVideoSource } from './journeyLong.ts';

const script = { title: 't', beats: [], evidences: [], slides: [], caption: '', hashtags: [], shortTitle: 's' };
type P = Pick<JourneyPost, 'id' | 'status' | 'scheduledFor' | 'format' | 'sourceId' | 'script' | 'created'>;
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

describe('nextLongVideoSource', () => {
  it('picks the earliest approved reel that has no long video yet', () => {
    const posts = [
      post('later', { scheduledFor: '2026-12-23T05:00' }),
      post('used', { scheduledFor: '2026-12-19T05:00' }),
      post('long-of-used', { format: 'long', sourceId: 'used', status: 'rejected' }),
      post('waiting', { status: 'needs_review', scheduledFor: '2026-12-18T05:00' }),
      post('first', { status: 'posted', scheduledFor: '2026-12-20T11:00' }),
    ];
    expect(nextLongVideoSource(posts)?.id).toBe('first');
    expect(nextLongVideoSource(posts.filter((p) => p.id !== 'first'))?.id).toBe('later');
  });
});

describe('longVideoMadeOn', () => {
  it('tells whether a long video was started on that local day', () => {
    const toLocal = (iso: string) => iso.slice(0, 10);
    expect(longVideoMadeOn([post('a', { format: 'long' })], '2026-12-21', toLocal)).toBe(true);
    expect(longVideoMadeOn([post('a')], '2026-12-21', toLocal)).toBe(false);
  });

  it("does not count a compilation, made by hand on top of the day's long video", () => {
    const compilation = { ...post('k', { format: 'long' }), compilation: [{ id: 'a', title: 'A', beatCount: 3 }] };
    expect(longVideoMadeOn([compilation], '2026-12-21', (iso) => iso.slice(0, 10))).toBe(false);
  });
});
