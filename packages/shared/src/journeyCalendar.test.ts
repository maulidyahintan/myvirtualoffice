import { describe, expect, it } from 'vitest';
import {
  calendarGuests,
  dayPlanFor,
  eventColorId,
  CAROUSEL_COLOR_ID,
  REEL_COLOR_ID,
  LONG_COLOR_ID,
  journeyCalendarEvents,
  lastCalendarProblem,
  nextCarouselTime,
  nextReelSlot,
  planNameOf,
  plannedPostingTime,
  planTimesOf,
  requeueSocialPosting,
  JOURNEY_DAY_PLAN,
} from './journeyCalendar.ts';
import type { JourneyPost, JourneyScript } from './journey.ts';

const TIMES = ['05:00', '10:30', '18:00'];
const x = { at: 'x' };

const script: JourneyScript = {
  title: 'Lelah Ingin Menyerah',
  beats: [],
  evidences: [],
  slides: [],
  caption: 'Untuk kamu yang sedang capek.',
  hashtags: ['renungan'],
  shortTitle: 'Saat capek banget',
};

const post = (over: Partial<JourneyPost> = {}) => ({
  id: 'journey-lelah-actf',
  script,
  scheduledFor: '2026-12-19T10:30',
  files: { reel: 'reel.mp4', slides: ['slide-01.jpg'] },
  drive: { folderId: 'F1', url: 'https://drive.google.com/drive/folders/F1', uploadedAt: 'x', files: { 'reel.mp4': 'R1' } },
  ...over,
});

const plan = (tasks: readonly { key: string; time: string; platforms: readonly string[]; dayOffset: number }[]) => tasks.map((t) => [t.key, t.time, t.platforms.join(','), t.dayOffset]);

describe('dayPlanFor', () => {
  it('takes the plan of the slot by its order in the day', () => {
    expect(dayPlanFor('2026-12-19T05:00', TIMES)).toBe(JOURNEY_DAY_PLAN[0]);
    expect(dayPlanFor('2026-12-19T10:30', TIMES)).toBe(JOURNEY_DAY_PLAN[1]);
    expect(dayPlanFor('2026-12-19T18:00', TIMES)).toBe(JOURNEY_DAY_PLAN[2]);
  });

  it('posts each platform at its own busiest time: Facebook after Subuh, then Instagram, then TikTok', () => {
    expect(plan(JOURNEY_DAY_PLAN[0])).toEqual([
      ['reel-facebook', '05:30', 'facebook', 0],
      ['reel', '06:30', 'instagram', 0],
      ['reel-tiktok', '07:00', 'tiktok', 0],
      ['carousel', '09:00', 'instagram,facebook,tiktok,threads,youtube', 0],
    ]);
    expect(plan(JOURNEY_DAY_PLAN[2])).toEqual([
      ['reel', '19:30', 'instagram,facebook', 0],
      ['reel-tiktok', '20:30', 'tiktok', 0],
      ['carousel', '21:30', 'instagram,facebook,tiktok,threads,youtube', 0],
    ]);
  });

  it('uses the last plan for later slots', () => {
    expect(dayPlanFor('2026-12-19T21:30', [...TIMES, '21:30'])).toBe(JOURNEY_DAY_PLAN[2]);
  });

  it('follows the plan set on the post, for posts on slots older than the current ones', () => {
    expect(dayPlanFor('2026-12-21T11:00', TIMES, 'morning')).toBe(JOURNEY_DAY_PLAN[0]);
    expect(dayPlanFor('2026-12-21T20:00', TIMES, 'evening')).toBe(JOURNEY_DAY_PLAN[2]);
    expect(dayPlanFor('2026-12-21T10:30', TIMES, 'extra')[0]).toMatchObject({ time: '11:00' });
  });

  it('plans an extra post: reels half an hour after YouTube, the carousel the next morning', () => {
    expect(dayPlanFor('2026-12-19T20:00', TIMES).map((t) => [t.key, t.time, t.dayOffset])).toEqual([
      ['reel', '20:30', 0],
      ['carousel', '10:30', 1],
    ]);
    expect(dayPlanFor('2026-12-19T23:45', TIMES)[0]).toMatchObject({ time: '00:15', dayOffset: 1 });
  });
});

describe('planTimesOf', () => {
  it("lists a platform's times in a day: two reel peaks, YouTube's slots, two carousels", () => {
    expect(planTimesOf('reel', 'instagram', TIMES)).toBe('06.30 · 19.30');
    expect(planTimesOf('reel', 'tiktok', TIMES)).toBe('07.00 · 20.30');
    expect(planTimesOf('reel', 'youtube', ['05:00', '18:00'])).toBe('05.00 · 18.00');
    expect(planTimesOf('carousel', 'threads', TIMES)).toBe('12.00 · 21.30');
  });
});

describe('planNameOf', () => {
  it('gives two daily slots the morning and evening plans, three the noon one between', () => {
    expect(['05:00', '18:00'].map((t) => planNameOf(`2026-12-22T${t}`, ['05:00', '18:00']))).toEqual(['morning', 'evening']);
    expect(planNameOf('2026-12-22T10:30', TIMES)).toBe('noon');
    expect(planNameOf('2026-12-22T11:00', TIMES)).toBe('extra');
  });
});

type Queued = Parameters<typeof requeueSocialPosting>[0][number];
const queued = (id: string, over: Partial<Queued> = {}): Queued => ({ id, status: 'ready', ...over });

describe('nextReelSlot', () => {
  it('takes the next free peak, morning then evening, skipping the ones held and the ones passed', () => {
    const posts = [queued('a', { reelSlot: { date: '2026-12-22', plan: 'morning' } }), queued('b', { status: 'rejected', reelSlot: { date: '2026-12-22', plan: 'evening' } })];
    expect(nextReelSlot(posts, '2026-12-22T00:00')).toEqual({ date: '2026-12-22', plan: 'evening' });
    expect(nextReelSlot([], '2026-12-22T19:40')).toEqual({ date: '2026-12-23', plan: 'morning' });
    expect(nextReelSlot(posts, '2026-12-22T00:00', new Set(['a']))).toEqual({ date: '2026-12-22', plan: 'morning' });
  });
});

describe('nextCarouselTime', () => {
  it('queues two carousels a day, at the lunch break and late in the evening', () => {
    expect(nextCarouselTime([], '2026-12-22T00:00')).toBe('2026-12-22T12:00');
    expect(nextCarouselTime([queued('a', { carouselAt: '2026-12-22T12:00' })], '2026-12-22T00:00')).toBe('2026-12-22T21:30');
    expect(nextCarouselTime([], '2026-12-22T22:00')).toBe('2026-12-23T12:00');
  });
});

describe('queued posting', () => {
  it('posts the reels at the queued peak and the carousel at its own time, apart from the YouTube slot', () => {
    const p = post({ scheduledFor: '2026-12-22T10:30', reelSlot: { date: '2026-12-23', plan: 'evening' }, carouselAt: '2026-12-25T12:00' });
    expect(plannedPostingTime(p, TIMES, 'reel', 'youtube')).toBe('2026-12-22T10:30');
    expect(plannedPostingTime(p, TIMES, 'reel', 'instagram')).toBe('2026-12-23T19:30');
    expect(plannedPostingTime(p, TIMES, 'reel', 'tiktok')).toBe('2026-12-23T20:30');
    expect(plannedPostingTime(p, TIMES, 'carousel', 'threads')).toBe('2026-12-25T12:00');
    expect(journeyCalendarEvents(p, TIMES).map((e) => [e.key, e.start])).toEqual([
      ['reel', '2026-12-23T19:30'],
      ['reel-tiktok', '2026-12-23T20:30'],
      ['carousel', '2026-12-25T12:00'],
    ]);
  });
});

describe('long videos in the calendar', () => {
  const SHEET = 'https://docs.google.com/spreadsheets/d/S1/edit?gid=0#gid=0';
  const long = (over: Partial<JourneyPost> = {}) => post({ format: 'long', scheduledFor: '2026-12-27T16:00', posted: { youtube: { at: 'x', url: 'https://youtu.be/v' } }, ...over });

  it('makes one event half an hour after YouTube: the video for Facebook, the stories with their link, the checklist', () => {
    const events = journeyCalendarEvents(long(), TIMES, SHEET);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ key: 'long', start: '2026-12-27T16:30', end: '2026-12-27T16:45', isDone: false });
    expect(events[0].title).toBe('Min, 27 Des 16.00 · 🎞️ [VID] Saat capek banget');
    expect(events[0].description).toContain('🎬 Video panjang: https://drive.google.com/file/d/R1/view');
    expect(events[0].description).toContain('=== Story Instagram (cuplikan) ===');
    expect(events[0].description).toContain('stiker Link: https://youtu.be/v');
    expect(events[0].description).toContain('=== Facebook (video panjang) ===\nJudul: Saat capek banget\nUntuk kamu');
    expect(events[0].description).toContain(`Centang setelah diposting: ${SHEET}`);
    expect(eventColorId(events[0])).toBe(LONG_COLOR_ID);
  });

  it('keeps it as a done record once shared everywhere, and makes none without a slot', () => {
    const [event] = journeyCalendarEvents(long({ posted: { youtube: x, facebook: x, instagram: x, tiktok: x }, facebookStory: x }), TIMES);
    expect(event).toMatchObject({ isDone: true, title: expect.stringMatching(/^✅/) });
    expect(journeyCalendarEvents(long({ scheduledFor: undefined }), TIMES)).toEqual([]);
  });

  it('plans YouTube at its slot, the rest at the moment of sharing, and no carousel', () => {
    expect(plannedPostingTime(long(), TIMES, 'reel', 'youtube')).toBe('2026-12-27T16:00');
    expect(plannedPostingTime(long(), TIMES, 'reel', 'tiktok')).toBe('2026-12-27T16:30');
    expect(plannedPostingTime(long(), TIMES, 'carousel', 'facebook')).toBeUndefined();
  });
});

describe('requeueSocialPosting', () => {
  const all = { instagram: x, facebook: x, tiktok: x, youtube: x };
  const carouselsDone = { instagram: x, facebook: x, tiktok: x, threads: x, youtube: x };
  it('moves the reels from that day and every carousel not posted onto two-a-day queues, in YouTube order', () => {
    const posts = [
      queued('done', { status: 'posted', scheduledFor: '2026-12-19T20:00', posted: all, carouselPosted: carouselsDone }),
      queued('late-carousel', { scheduledFor: '2026-12-20T11:00', postingPlan: 'noon', posted: all }),
      queued('tonight', { scheduledFor: '2026-12-21T20:00', postingPlan: 'evening', posted: { youtube: x } }),
      queued('b', { scheduledFor: '2026-12-22T10:30', posted: { youtube: x } }),
      queued('a', { scheduledFor: '2026-12-22T05:00', posted: { youtube: x } }),
      queued('c', { scheduledFor: '2026-12-22T18:00', posted: { youtube: x } }),
    ];
    const changes = requeueSocialPosting(posts, TIMES, '2026-12-22');
    expect(changes.get('done')).toEqual({ postingPlan: 'extra' });
    expect(changes.get('tonight')).toEqual({ carouselAt: '2026-12-22T21:30' });
    expect(changes.get('late-carousel')).toEqual({ carouselAt: '2026-12-22T12:00' });
    expect(changes.get('a')).toEqual({ postingPlan: 'morning', reelSlot: { date: '2026-12-22', plan: 'morning' }, carouselAt: '2026-12-23T12:00' });
    expect(changes.get('b')).toEqual({ postingPlan: 'noon', reelSlot: { date: '2026-12-22', plan: 'evening' }, carouselAt: '2026-12-23T21:30' });
    expect(changes.get('c')?.reelSlot).toEqual({ date: '2026-12-23', plan: 'morning' });
    expect(changes.get('c')?.carouselAt).toBe('2026-12-24T12:00');
  });
});

describe('journeyCalendarEvents', () => {
  it('plans the noon slot: Instagram and Facebook at the lunch break, TikTok after, the carousel after Ashar', () => {
    const events = journeyCalendarEvents(post(), TIMES);
    expect(events.map((e) => [e.key, e.start, e.end])).toEqual([
      ['reel', '2026-12-19T12:00', '2026-12-19T12:15'],
      ['reel-tiktok', '2026-12-19T12:30', '2026-12-19T12:45'],
      ['carousel', '2026-12-19T15:30', '2026-12-19T15:45'],
    ]);
    expect(events[2].title).toBe('🖼️ Carousel · Instagram, Facebook, TikTok, Threads, YouTube (tab Postingan) · Lelah Ingin Menyerah');
    expect(events[2].description).toContain('=== TikTok Photo Mode ===\nJudul: Saat capek banget');
  });

  it("moves an extra post's carousel to the next morning, across the month's end", () => {
    const carousel = journeyCalendarEvents(post({ scheduledFor: '2026-12-31T20:00' }), TIMES).find((e) => e.key === 'carousel');
    expect(carousel?.start).toBe('2027-01-01T10:30');
  });

  it('puts the Drive links and each platform caption in the event', () => {
    const reel = journeyCalendarEvents(post(), TIMES)[0];
    expect(reel.title).toBe('🎬 Reel · Instagram, Facebook · Lelah Ingin Menyerah');
    expect(reel.description).toContain('https://drive.google.com/drive/folders/F1');
    expect(reel.description).toContain('https://drive.google.com/file/d/R1/view');
    expect(reel.description).toContain('=== Instagram ===');
    expect(reel.description).toContain('=== Facebook ===');
    expect(reel.description).toContain('http://localhost:3000/journey/journey-lelah-actf');
  });

  it('links the checklist sheet to tick instead of the dashboard, which only opens on the laptop', () => {
    for (const event of journeyCalendarEvents(post(), TIMES, 'https://sheet')) {
      expect(event.description).toContain('Centang setelah diposting: https://sheet');
      expect(event.description).not.toContain('localhost');
    }
  });

  it('leaves out platforms already ticked, and keeps a task posted everywhere as a done record', () => {
    const events = journeyCalendarEvents(
      post({
        posted: { instagram: { at: 'x' } },
        carouselPosted: Object.fromEntries(['instagram', 'facebook', 'tiktok', 'threads', 'youtube'].map((p) => [p, { at: 'x' }])),
      }),
      TIMES,
    );
    expect(events.find((e) => e.key === 'reel')?.title).toBe('🎬 Reel · Facebook · Lelah Ingin Menyerah');
    const carousel = events.find((e) => e.key === 'carousel')!;
    expect(carousel.isDone).toBe(true);
    expect(carousel.title).toBe('✅ 🖼️ Carousel · Instagram, Facebook, TikTok, Threads, YouTube (tab Postingan) · Lelah Ingin Menyerah');
    expect(events.find((e) => e.key === 'reel')!.isDone).toBe(false);
  });
});

describe('eventColorId', () => {
  it('colours reels and the carousels still to post apart, and lets a posted carousel take the calendar colour', () => {
    expect(eventColorId({ kind: 'reel', isDone: false })).toBe(REEL_COLOR_ID);
    expect(eventColorId({ kind: 'carousel', isDone: false })).toBe(CAROUSEL_COLOR_ID);
    expect(eventColorId({ kind: 'carousel', isDone: true })).toBeUndefined();
    expect(CAROUSEL_COLOR_ID).not.toBe(REEL_COLOR_ID);
  });
});

describe('calendarGuests', () => {
  it('keeps valid addresses once, in lower case', () => {
    expect(calendarGuests([' Teman@Gmail.com ', 'teman@gmail.com', 'bukan-email', ''])).toEqual(['teman@gmail.com']);
    expect(calendarGuests(undefined)).toEqual([]);
  });

  it('works without Drive, still linking the dashboard', () => {
    const [reel] = journeyCalendarEvents(post({ drive: undefined }), TIMES);
    expect(reel.description).not.toContain('drive.google.com');
    expect(reel.description).toContain('Centang setelah diposting');
  });

  it('makes nothing before the post has a slot or a script', () => {
    expect(journeyCalendarEvents(post({ scheduledFor: undefined }), TIMES)).toEqual([]);
    expect(journeyCalendarEvents(post({ script: undefined }), TIMES)).toEqual([]);
  });
});

describe('lastCalendarProblem', () => {
  const entry = (message: string) => ({ time: 'x', by: 'kalender', message });

  it('shows the last failure until a later sync works', () => {
    expect(lastCalendarProblem({ log: [entry('Jadwal posting di Google Kalender: 4 acara'), entry('Izin Google Kalender belum ada')] })).toBe('Izin Google Kalender belum ada');
    expect(lastCalendarProblem({ log: [entry('Gagal'), entry('Jadwal posting di Google Kalender: 3 acara')] })).toBeUndefined();
    expect(lastCalendarProblem({ log: [] })).toBeUndefined();
  });
});
