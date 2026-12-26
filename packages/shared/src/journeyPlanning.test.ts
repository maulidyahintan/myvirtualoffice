import { describe, expect, it } from 'vitest';
import type { JourneyPost } from './journey.ts';
import * as planning from './journeyPlanning.ts';
import {
  DEFAULT_JOURNEY_POST_TIMES,
  addLocalDays,
  isLocalTime,
  journeyGallery,
  journeyPostTimes,
  journeyReport,
  ideaHeadline,
  manualJourneyIdea,
  monthWeeks,
  approvalSlot,
  nextJourneySlot,
  postedChecklist,
  tickedUploads,
  postedOn,
  postsByDate,
  shiftMonth,
} from './journeyPlanning.ts';

function post(id: string, extra: Partial<JourneyPost> = {}): JourneyPost {
  return {
    id,
    status: 'ready',
    created: '2026-12-10T01:00:00Z',
    updated: '2026-12-10T01:00:00Z',
    idea: { theme: 'lelah', feeling: 'capek', angle: 'a', evidence: 'e' },
    log: [],
    ...extra,
  };
}

describe('journeyPostTimes', () => {
  it('keeps valid times, sorted and without repeats', () => {
    expect(journeyPostTimes(['21:00', ' 07:15', 'besok', '21:00', '25:00'])).toEqual(['07:15', '21:00']);
  });

  it('falls back to the evening default when none is valid', () => {
    expect(journeyPostTimes([])).toEqual([...DEFAULT_JOURNEY_POST_TIMES]);
    expect(journeyPostTimes(undefined)).toEqual([...DEFAULT_JOURNEY_POST_TIMES]);
  });
});

describe('approvalSlot', () => {
  const times = ['11:00', '16:00'];

  it('gives the first approved reel the 11:00 slot and the second the 16:00 slot', () => {
    const first = approvalSlot(post('a'), [], times, '2026-12-17T20:00');
    expect(first).toBe('2026-12-18T11:00');
    expect(approvalSlot(post('b'), [post('a', { scheduledFor: first })], times, '2026-12-17T20:00')).toBe('2026-12-18T16:00');
  });

  it('keeps a slot the post still holds, and moves one that passed or another post took', () => {
    expect(approvalSlot(post('a', { scheduledFor: '2026-12-18T16:00' }), [], times, '2026-12-17T20:00')).toBe('2026-12-18T16:00');
    expect(approvalSlot(post('a', { scheduledFor: '2026-12-17T11:00' }), [], times, '2026-12-17T20:00')).toBe('2026-12-18T11:00');
    expect(approvalSlot(post('a', { scheduledFor: '2026-12-18T11:00' }), [post('b', { scheduledFor: '2026-12-18T11:00' })], times, '2026-12-17T20:00')).toBe('2026-12-18T16:00');
  });
});

describe('nextJourneySlot', () => {
  const times = ['07:00', '19:30'];

  it('takes the next time today when it is still ahead', () => {
    expect(nextJourneySlot([], times, '2026-12-16T12:00')).toBe('2026-12-16T19:30');
  });

  it('moves to tomorrow once today’s times have passed', () => {
    expect(nextJourneySlot([], times, '2026-12-16T20:00')).toBe('2026-12-17T07:00');
  });

  it('skips slots other posts hold, but not rejected posts or the post itself', () => {
    const posts = [post('a', { scheduledFor: '2026-12-16T19:30' }), post('b', { scheduledFor: '2026-12-17T07:00', status: 'rejected' }), post('c', { scheduledFor: '2026-12-17T07:00' })];
    expect(nextJourneySlot(posts, times, '2026-12-16T12:00')).toBe('2026-12-17T19:30');
    expect(nextJourneySlot(posts, times, '2026-12-16T12:00', 'a')).toBe('2026-12-16T19:30');
  });
});

describe('tickedUploads', () => {
  it('records the carousel on the ticked platforms only, keeping the first time and an earlier link', () => {
    const previous = { instagram: { at: 'pertama', url: 'https://ig/p/1' } };
    expect(tickedUploads(['instagram', 'facebook'], previous, ['instagram', 'facebook', 'tiktok'], 'sekarang', { facebook: 'https://fb.com/p/2' })).toEqual({
      instagram: { at: 'pertama', url: 'https://ig/p/1' },
      facebook: { at: 'sekarang', url: 'https://fb.com/p/2' },
    });
  });

  it('drops a platform that is no longer ticked', () => {
    expect(tickedUploads(['instagram', 'facebook'], { facebook: { at: 'x' } }, [], 'now')).toEqual({});
  });
});

describe('postedChecklist', () => {
  it('records newly ticked platforms and keeps the first time of those already posted', () => {
    const { posted, status } = postedChecklist({ instagram: { at: 'pertama', url: 'https://ig/p/1' } }, ['instagram', 'tiktok'], 'sekarang');
    expect(posted).toEqual({ instagram: { at: 'pertama', url: 'https://ig/p/1' }, tiktok: { at: 'sekarang' } });
    expect(status).toBe('ready');
  });

  it('keeps a long video posted once it is on YouTube, whatever else is ticked', () => {
    expect(postedChecklist(undefined, ['youtube', 'facebook'], 'now', {}, undefined, 'long').status).toBe('posted');
  });

  it('removes unticked platforms and ignores unknown ones, and Threads (it gets the carousel only)', () => {
    expect(postedChecklist({ facebook: { at: 'x' } }, ['myspace', 'threads'], 'now').posted).toEqual({});
  });

  it('takes a typed web link and ignores anything else', () => {
    const { posted } = postedChecklist({ youtube: { at: 'x', url: 'https://youtu.be/lama' } }, ['youtube', 'tiktok'], 'now', { youtube: 'bukan link', tiktok: ' https://tiktok.com/@t/1 ' });
    expect(posted).toEqual({ youtube: { at: 'x', url: 'https://youtu.be/lama' }, tiktok: { at: 'now', url: 'https://tiktok.com/@t/1' } });
  });

  it('is posted once every reel and carousel is ticked', () => {
    const reels = ['instagram', 'tiktok', 'youtube', 'facebook'];
    const carousels = { instagram: { at: 'x' }, facebook: { at: 'x' }, tiktok: { at: 'x' }, threads: { at: 'x' }, youtube: { at: 'x' } };
    expect(postedChecklist(undefined, reels, 'now').status).toBe('ready');
    expect(postedChecklist(undefined, reels, 'now', {}, carousels).status).toBe('posted');
  });
});

describe('postedOn', () => {
  it('lights a platform once its reel and its carousel are both on it', () => {
    const x = { at: 'x' };
    expect(postedOn({ posted: { youtube: x, instagram: x }, carouselPosted: { youtube: x, threads: x } })).toEqual({
      instagram: false,
      tiktok: false,
      youtube: true,
      facebook: false,
      threads: true,
    });
  });
});

describe('calendar helpers', () => {
  it('lists whole weeks from Monday covering the month', () => {
    const weeks = monthWeeks('2026-12');
    expect(weeks[0][0]).toBe('2026-11-30');
    expect(weeks.at(-1)!.at(-1)).toBe('2027-01-03');
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('moves between months and days across the year', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(addLocalDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('groups scheduled posts by date, earliest first', () => {
    const byDate = postsByDate([post('b', { scheduledFor: '2026-12-16T19:30' }), post('a', { scheduledFor: '2026-12-16T07:00' }), post('c')]);
    expect([...byDate.keys()]).toEqual(['2026-12-16']);
    expect(byDate.get('2026-12-16')!.map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('checks local times', () => {
    expect(isLocalTime('2026-12-16T19:30')).toBe(true);
    expect(isLocalTime('2026-12-16 19:30')).toBe(false);
  });
});

describe('journeyGallery', () => {
  it('shows posts with files, newest first, without rejected ones', () => {
    const gallery = journeyGallery([
      post('old', { files: { reel: 'reel.mp4' }, updated: '2026-12-01' }),
      post('none'),
      post('new', { files: { slides: ['slide-01.jpg'] }, updated: '2026-12-15' }),
      post('gone', { files: { reel: 'reel.mp4' }, status: 'rejected' }),
    ]);
    expect(gallery.map((p) => p.id)).toEqual(['new', 'old']);
  });
});

describe('journeyReport', () => {
  it('counts statuses, platforms, the last week and themes', () => {
    const report = journeyReport(
      [
        post('a', { status: 'posted', posted: { instagram: { at: '2026-12-15T10:00:00Z' }, tiktok: { at: '2026-12-15T10:00:00Z' }, youtube: { at: '2026-12-15T10:00:00Z' }, facebook: { at: '2026-12-15T10:00:00Z' } }, carouselPosted: Object.fromEntries(['instagram', 'facebook', 'tiktok', 'threads', 'youtube'].map((p) => [p, { at: '2026-12-15T10:00:00Z' }])) }),
        post('b', { status: 'ready', posted: { instagram: { at: '2026-11-01T10:00:00Z' } } }),
        post('c', { status: 'idea', idea: { theme: 'cemas', feeling: 'f', angle: '', evidence: '' } }),
        post('d', { status: 'rejected' }),
      ],
      '2026-12-16T00:00:00Z',
    );
    expect(report.total).toBe(4);
    expect(report.byStatus).toEqual(expect.arrayContaining([{ status: 'ready', label: expect.any(String), count: 1 }]));
    // b has only its Instagram reel, without the carousel: not fully on Instagram yet
    expect(report.postedPerPlatform).toEqual({ instagram: 1, tiktok: 1, youtube: 1, facebook: 1, threads: 1 });
    expect(report.postedEverywhere).toBe(1);
    expect(report.readyToPost).toBe(1);
    expect(report.postedLast7Days).toBe(1);
    expect(report.themes[0]).toEqual({ theme: 'lelah', count: 3 });
    expect(report.ideaToReel).toBeCloseTo(2 / 3);
  });

  it('is empty without posts', () => {
    expect(journeyReport([], '2026-12-16T00:00:00Z')).toMatchObject({ total: 0, ideaToReel: 0, themes: [] });
  });
});

describe('manualJourneyIdea', () => {
  it('keeps the owner’s own words and labels the idea with them', () => {
    expect(manualJourneyIdea({ theme: ' cemas ', notes: ' sering kepikiran rezeki\nsolusinya tawakal ', evidence: 'QS. Ath-Thalaq: 3' })).toEqual({
      idea: { theme: 'cemas', feeling: 'sering kepikiran rezeki', angle: '', evidence: 'QS. Ath-Thalaq: 3', ownerNotes: 'sering kepikiran rezeki\nsolusinya tawakal' },
      problems: [],
    });
  });

  it('needs a theme and the owner’s words, and refuses very long fields', () => {
    expect(manualJourneyIdea({ evidence: 'x'.repeat(401) }).problems).toEqual(['Tema wajib diisi', 'Isi wajib diisi', 'Dalil / sumber terlalu panjang (maks 400 huruf)']);
    expect(manualJourneyIdea({ theme: 't', notes: 'x'.repeat(3001) }).problems).toEqual(['Isi terlalu panjang (maks 3000 huruf)']);
  });
});

describe('ideaHeadline', () => {
  it('uses a short first line as it is', () => {
    expect(ideaHeadline('  takut masa depan \n detail lain')).toBe('takut masa depan');
  });

  it('cuts a long line at a word and marks the cut', () => {
    expect(ideaHeadline('aku sering cemas soal uang, anak, dan masa depan', 20)).toBe('aku sering cemas…');
  });

  it('cuts a single long word at the limit', () => {
    expect(ideaHeadline('x'.repeat(30), 10)).toBe(`${'x'.repeat(10)}…`);
  });
});

describe('projectedSlots', () => {
  const times = ['11:00', '16:00'];
  const now = '2026-12-19T09:00';
  const post = (id: string, status: JourneyPost['status'], created: string, scheduledFor?: string) => ({ id, status, created, scheduledFor });

  it('places the reels waiting for review in the free slots after the scheduled ones, oldest first', () => {
    const posts = [
      post('a', 'ready', '2026-12-10', '2026-12-19T11:00'),
      post('b', 'ready', '2026-12-10', '2026-12-19T16:00'),
      post('newer', 'needs_review', '2026-12-18'),
      post('older', 'needs_review', '2026-12-17'),
      post('draft', 'needs_script_approval', '2026-12-16'),
    ];
    expect(planning.projectedSlots(posts, times, now).map((p) => [p.post.id, p.slot])).toEqual([
      ['older', '2026-12-20T11:00'],
      ['newer', '2026-12-20T16:00'],
    ]);
  });
});

describe('scheduledPosts', () => {
  it('keeps only approved and posted posts, not one being revised with its old time', () => {
    const posts = (['ready', 'posted', 'needs_review', 'writing', 'failed'] as const).map((status) => ({ status }));
    expect(planning.scheduledPosts(posts).map((p) => p.status)).toEqual(['ready', 'posted']);
  });
});

describe('stockLastsUntil', () => {
  it('gives the last day ahead with a post', () => {
    expect(planning.stockLastsUntil(['2026-12-18T11:00', '2026-12-21T16:00', undefined, '2026-12-20T11:00'], '2026-12-19T09:00')).toBe('2026-12-21');
    expect(planning.stockLastsUntil(['2026-12-18T11:00'], '2026-12-19T09:00')).toBeUndefined();
  });
});

describe('nextJourneySlot with a full day', () => {
  it('skips a day that already holds as many posts as there are slots, even at other times', () => {
    const posts = ['11:00', '16:00', '20:00'].map((time, i) => ({ id: `old-${i}`, status: 'ready' as const, scheduledFor: `2026-12-20T${time}` }));
    expect(planning.nextJourneySlot(posts, ['05:00', '10:30', '18:00'], '2026-12-20T15:00')).toBe('2026-12-21T05:00');
  });

  it('still fills the free slots of a day that is not full', () => {
    const posts = [{ id: 'a', status: 'ready' as const, scheduledFor: '2026-12-20T11:00' }];
    expect(planning.nextJourneySlot(posts, ['05:00', '10:30', '18:00'], '2026-12-20T15:00')).toBe('2026-12-20T18:00');
  });
});
