import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-calendar-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta', journeySchedule: { times: ['11:00', '16:00'] } }));

const shared = await import('@kantor/shared');
const { syncJourneyCalendar, syncJourneyCalendarLogged } = await import('./journeyCalendar.ts');
type CalendarApi = import('./journeyCalendar.ts').CalendarApi;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const ID = 'journey-uji';

/** A calendar in memory: enough of events.insert/update/delete for the sync. */
function fakeCalendar() {
  const events = new Map<string, { summary?: string; start?: { dateTime?: string; timeZone?: string } }>();
  let next = 0;
  const gone = () => Object.assign(new Error('Not Found'), { code: 404 });
  const api = {
    insert: vi.fn(async ({ requestBody }: { requestBody: object }) => {
      const id = `ev-${++next}`;
      events.set(id, { ...requestBody });
      return { data: { id } };
    }),
    update: vi.fn(async ({ eventId, requestBody }: { eventId: string; requestBody: object }) => {
      if (!events.has(eventId)) throw gone();
      events.set(eventId, { ...requestBody });
      return { data: {} };
    }),
    delete: vi.fn(async ({ eventId }: { eventId: string }) => {
      if (!events.delete(eventId)) throw gone();
      return { data: {} };
    }),
  };
  return { calendar: { events: api } as unknown as CalendarApi, events, api };
}

beforeEach(() => {
  fs.rmSync(path.join(root, 'data'), { recursive: true, force: true });
  const post = shared.createJourneyIdeaPost({ theme: 'lelah', feeling: 'capek', angle: '', evidence: '' } as never, 'uji');
  shared.saveJourneyPost({
    ...post,
    id: ID,
    status: 'ready',
    scheduledFor: '2026-12-19T11:00',
    script: { title: 'Maryam', beats: [], evidences: [], slides: [], caption: 'Simpan ini.', hashtags: ['renungan'], shortTitle: 'Capek' },
    files: { reel: 'reel.mp4', slides: ['slide-01.jpg'] },
  });
});

describe('syncJourneyCalendar', () => {
  it('makes one event per moment of the day, at local time with a popup at the start', async () => {
    const { calendar, events } = fakeCalendar();
    expect(await syncJourneyCalendar(ID, calendar)).toBe(4);
    const reel = [...events.values()].find((e) => e.summary?.startsWith('🎬'))!;
    expect(reel).toMatchObject({ start: { dateTime: '2026-12-19T05:30:00', timeZone: 'Asia/Jakarta' }, reminders: { overrides: [{ method: 'popup', minutes: 0 }] } });
    expect(Object.keys(shared.getJourneyPost(ID)!.calendar!.events)).toEqual(['reel-facebook', 'reel', 'reel-tiktok', 'carousel']);
  });

  it('keeps a moment posted everywhere as a done record without a reminder', async () => {
    const { calendar, events, api } = fakeCalendar();
    await syncJourneyCalendar(ID, calendar);
    shared.updateJourneyPost(ID, (p) => {
      p.carouselPosted = Object.fromEntries(shared.JOURNEY_CAROUSEL_PLATFORMS.map((platform) => [platform, { at: 'x' }]));
    });
    expect(await syncJourneyCalendar(ID, calendar)).toBe(4);
    expect(api.insert).toHaveBeenCalledTimes(4);
    const carousel = events.get(shared.getJourneyPost(ID)!.calendar!.events.carousel)!;
    expect(carousel).toMatchObject({ summary: expect.stringMatching(/^✅/), reminders: { overrides: [] } });
  });

  it('removes the events of a post that lost its slot', async () => {
    const { calendar, events } = fakeCalendar();
    await syncJourneyCalendar(ID, calendar);
    shared.updateJourneyPost(ID, (p) => {
      p.scheduledFor = undefined;
    });
    expect(await syncJourneyCalendar(ID, calendar)).toBe(0);
    expect(events.size).toBe(0);
  });

  it('shares every event with the guests from the settings, without e-mails', async () => {
    const { calendar, api } = fakeCalendar();
    const config = path.join(root, 'kantor.config.json');
    const before = fs.readFileSync(config, 'utf8');
    fs.writeFileSync(config, JSON.stringify({ ...JSON.parse(before), journeyCalendarGuests: ['Tim@Example.com'] }));
    try {
      await syncJourneyCalendar(ID, calendar);
    } finally {
      fs.writeFileSync(config, before);
    }
    expect(api.insert).toHaveBeenCalledWith(expect.objectContaining({ sendUpdates: 'none', requestBody: expect.objectContaining({ attendees: [{ email: 'tim@example.com' }] }) }));
  });

  it('makes an event again when the owner deleted it by hand', async () => {
    const { calendar, events, api } = fakeCalendar();
    await syncJourneyCalendar(ID, calendar);
    events.delete(shared.getJourneyPost(ID)!.calendar!.events.reel);
    await syncJourneyCalendar(ID, calendar);
    expect(api.insert).toHaveBeenCalledTimes(5);
    expect(events.size).toBe(4);
  });

  it('gives a long video whose day has passed one event on a day ahead, and keeps that day from then on', async () => {
    const { calendar, events, api } = fakeCalendar();
    shared.updateJourneyPost(ID, (p) => {
      p.format = 'long';
      p.scheduledFor = '2020-01-01T16:00';
    });
    expect(await syncJourneyCalendar(ID, calendar)).toBe(1);
    const at = shared.getJourneyPost(ID)!.longShareAt!;
    expect(at > '2020-01-02').toBe(true);
    expect([...events.values()][0].start?.dateTime).toBe(`${at}:00`);

    await syncJourneyCalendar(ID, calendar);
    expect(shared.getJourneyPost(ID)!.longShareAt).toBe(at);
    expect(api.insert).toHaveBeenCalledTimes(1);
  });

  it('leaves the YouTube day of a long video still ahead as it is', async () => {
    const { calendar, events } = fakeCalendar();
    shared.updateJourneyPost(ID, (p) => {
      p.format = 'long';
      p.scheduledFor = '2099-01-01T16:00';
    });
    await syncJourneyCalendar(ID, calendar);
    expect(shared.getJourneyPost(ID)!.longShareAt).toBeUndefined();
    expect([...events.values()][0].start?.dateTime).toBe('2099-01-01T16:30:00');
  });

    it('asks to connect Google first', async () => {
    await expect(syncJourneyCalendar(ID, undefined)).rejects.toThrow('npm run auth:drive');
  });
});

describe('syncJourneyCalendarLogged', () => {
  it('tells the owner to log in again when the calendar permission is missing', async () => {
    const { calendar, api } = fakeCalendar();
    api.insert.mockRejectedValueOnce(new Error('Request had insufficient authentication scopes.'));
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await syncJourneyCalendarLogged(ID, calendar);
    error.mockRestore();
    expect(shared.getJourneyPost(ID)!.log.at(-1)!.message).toContain('npm run auth:drive');
  });

  it('links the switch to turn the Calendar API on when it is off', async () => {
    const { calendar, api } = fakeCalendar();
    api.insert.mockRejectedValueOnce(new Error('Google Calendar API has not been used in project 123 before or it is disabled.'));
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await syncJourneyCalendarLogged(ID, calendar);
    error.mockRestore();
    expect(shared.getJourneyPost(ID)!.log.at(-1)!.message).toContain('calendar-json.googleapis.com/overview?project=123');
  });
});
