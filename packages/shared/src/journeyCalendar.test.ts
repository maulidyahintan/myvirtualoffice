import { describe, expect, it } from 'vitest';
import { calendarGuests, dayPlanFor, eventColorId, CAROUSEL_COLOR_ID, REEL_COLOR_ID, journeyCalendarEvents, lastCalendarProblem, planTimesOf, JOURNEY_DAY_PLAN } from './journeyCalendar.ts';
import type { JourneyPost, JourneyScript } from './journey.ts';

const TIMES = ['05:00', '10:30', '18:00'];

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
  it("lists a platform's times across the day's slots", () => {
    expect(planTimesOf('reel', 'instagram', TIMES)).toBe('06.30 · 12.00 · 19.30');
    expect(planTimesOf('reel', 'youtube', TIMES)).toBe('05.00 · 10.30 · 18.00');
    expect(planTimesOf('carousel', 'threads', TIMES)).toBe('09.00 · 15.30 · 21.30');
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
