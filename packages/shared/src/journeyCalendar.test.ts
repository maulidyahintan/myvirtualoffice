import { describe, expect, it } from 'vitest';
import { calendarGuests, dayPlanFor, journeyCalendarEvents, lastCalendarProblem, JOURNEY_DAY_PLAN } from './journeyCalendar.ts';
import type { JourneyPost, JourneyScript } from './journey.ts';

const TIMES = ['11:00', '16:00'];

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
  scheduledFor: '2026-12-19T11:00',
  files: { reel: 'reel.mp4', slides: ['slide-01.jpg'] },
  drive: { folderId: 'F1', url: 'https://drive.google.com/drive/folders/F1', uploadedAt: 'x', files: { 'reel.mp4': 'R1' } },
  ...over,
});

describe('dayPlanFor', () => {
  it('takes the plan of the slot by its order in the day', () => {
    expect(dayPlanFor('2026-12-19T11:00', TIMES)).toBe(JOURNEY_DAY_PLAN[0]);
    expect(dayPlanFor('2026-12-19T16:00', TIMES)).toBe(JOURNEY_DAY_PLAN[1]);
    expect(dayPlanFor('2026-12-19T20:00', ['11:00', '16:00', '20:00'])).toBe(JOURNEY_DAY_PLAN[2]);
  });

  it('posts the evening slot\'s reels after Isya and its carousel the next mid-morning', () => {
    expect(JOURNEY_DAY_PLAN[2].map((t) => [t.key, t.time, t.dayOffset])).toEqual([
      ['reel', '21:00', 0],
      ['carousel', '09:30', 1],
    ]);
  });

  it('uses the last plan for later slots', () => {
    expect(dayPlanFor('2026-12-19T21:30', ['11:00', '16:00', '20:00', '21:30'])).toBe(JOURNEY_DAY_PLAN[2]);
  });

  it('plans an extra post: reels half an hour after YouTube, the carousel the next morning', () => {
    expect(dayPlanFor('2026-12-19T20:00', TIMES).map((t) => [t.key, t.time, t.dayOffset])).toEqual([
      ['reel', '20:30', 0],
      ['carousel', '10:30', 1],
    ]);
    expect(dayPlanFor('2026-12-19T23:45', TIMES)[0]).toMatchObject({ time: '00:15', dayOffset: 1 });
  });
});

describe('journeyCalendarEvents', () => {
  it('plans the first reel of the day: reels after Dzuhur, then the carousel everywhere after Isya', () => {
    const events = journeyCalendarEvents(post(), TIMES);
    expect(events.map((e) => [e.key, e.start, e.end])).toEqual([
      ['reel', '2026-12-19T12:30', '2026-12-19T12:45'],
      ['carousel', '2026-12-19T19:45', '2026-12-19T20:00'],
    ]);
    expect(events[1].title).toBe('🖼️ Carousel · Instagram, Facebook, TikTok, Threads, YouTube (tab Postingan) · Lelah Ingin Menyerah');
    expect(events[1].description).toContain('=== TikTok Photo Mode ===\nJudul: Saat capek banget');
  });

  it("moves the second reel's carousel to the next morning, across the month's end", () => {
    const carousel = journeyCalendarEvents(post({ scheduledFor: '2026-12-31T16:00' }), TIMES).find((e) => e.key === 'carousel');
    expect(carousel?.start).toBe('2027-01-01T07:30');
  });

  it('puts the Drive links and each platform caption in the event', () => {
    const reel = journeyCalendarEvents(post(), TIMES)[0];
    expect(reel.title).toBe('🎬 Reel · Instagram, Facebook, TikTok · Lelah Ingin Menyerah');
    expect(reel.description).toContain('https://drive.google.com/drive/folders/F1');
    expect(reel.description).toContain('https://drive.google.com/file/d/R1/view');
    expect(reel.description).toContain('=== Instagram ===');
    expect(reel.description).toContain('=== TikTok ===');
    expect(reel.description).toContain('http://localhost:3000/journey/journey-lelah-actf');
  });

  it('leaves out platforms already ticked, and keeps a task posted everywhere as a done record', () => {
    const events = journeyCalendarEvents(
      post({
        posted: { instagram: { at: 'x' }, facebook: { at: 'x' } },
        carouselPosted: Object.fromEntries(['instagram', 'facebook', 'tiktok', 'threads', 'youtube'].map((p) => [p, { at: 'x' }])),
      }),
      TIMES,
    );
    expect(events.find((e) => e.key === 'reel')?.title).toBe('🎬 Reel · TikTok · Lelah Ingin Menyerah');
    const carousel = events.find((e) => e.key === 'carousel')!;
    expect(carousel.isDone).toBe(true);
    expect(carousel.title).toBe('✅ 🖼️ Carousel · Instagram, Facebook, TikTok, Threads, YouTube (tab Postingan) · Lelah Ingin Menyerah');
    expect(events.find((e) => e.key === 'reel')!.isDone).toBe(false);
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
