// Put an approved tasnie.journey post's posting plan in the owner's Google Calendar: one event per moment of the
// day plan, with the captions and Drive links, and a reminder right at that time. A second sync updates the same
// events, adds new ones and removes those no longer needed (a platform ticked as posted).
import type { calendar_v3 } from 'googleapis';
import { calendarGuests, eventColorId, getJourneyPost, isLongJourney, isoToLocal, journeyCalendarEvents, listJourneyPosts, loadConfig, updateJourneyPost, withFullVideo, type JourneyCalendarEvent } from '@kantor/shared';
import { calendarClient } from '../drive/client.ts';

/** Calendar asked to do the work, so tests can hand in a fake one. */
export type CalendarApi = Pick<calendar_v3.Calendar, 'events'>;

const CALENDAR_ID = 'primary';
/** The event's own popup at its start, so the phone rings when it is time to post. */
const REMINDER_MINUTES = 0;

/**
 * Guests see the event in their own calendar; no e-mail goes out for each of the many events and their updates.
 */
const SEND_UPDATES = 'none';

export function eventBody(event: JourneyCalendarEvent, timeZone: string, guests: readonly string[] = []): calendar_v3.Schema$Event {
  return {
    summary: event.title,
    description: event.description,
    start: { dateTime: `${event.start}:00`, timeZone },
    end: { dateTime: `${event.end}:00`, timeZone },
    // a done post is only a record: nothing to be reminded of
    reminders: { useDefault: false, overrides: event.isDone ? [] : [{ method: 'popup', minutes: REMINDER_MINUTES }] },
    attendees: guests.map((email) => ({ email })),
    // null clears a colour set before (a carousel once to post, now done)
    colorId: eventColorId(event) ?? null,
  };
}

/** Whether Google answered that the event is not there anymore (deleted by hand). */
function isGone(error: unknown): boolean {
  const status = (error as { code?: number; status?: number })?.code ?? (error as { status?: number })?.status;
  return status === 404 || status === 410;
}

/** Update the event made last time, or make it (again, when it was deleted by hand). */
async function putEvent(api: CalendarApi, body: calendar_v3.Schema$Event, previousId?: string): Promise<string> {
  if (previousId) {
    try {
      await api.events.update({ calendarId: CALENDAR_ID, eventId: previousId, requestBody: body, sendUpdates: SEND_UPDATES });
      return previousId;
    } catch (error) {
      if (!isGone(error)) throw error;
      console.warn(`Acara kalender ${previousId} sudah dihapus; dibuat lagi`);
    }
  }
  const made = await api.events.insert({ calendarId: CALENDAR_ID, requestBody: body, sendUpdates: SEND_UPDATES });
  return made.data.id!;
}

/** Remove an event no longer in the plan; one already deleted by hand is fine. */
async function removeEvent(api: CalendarApi, eventId: string): Promise<void> {
  try {
    await api.events.delete({ calendarId: CALENDAR_ID, eventId, sendUpdates: SEND_UPDATES });
  } catch (error) {
    if (!isGone(error)) throw error;
  }
}

/** Make or update the post's posting events and remember them on the post (none for a long video). Returns how many there are. */
export async function syncJourneyCalendar(id: string, api: CalendarApi | undefined = calendarClient()): Promise<number> {
  if (!api) throw new Error('Google Kalender belum terhubung. Jalankan sekali: npm run auth:drive');
  const post = getJourneyPost(id);
  if (!post) throw new Error(`Postingan journey ${id} tidak ditemukan`);
  // a long video goes to YouTube by itself: it never has posting events, nor a note about them
  if (isLongJourney(post)) return 0;
  const cfg = loadConfig();
  const events = journeyCalendarEvents(withFullVideo(post, listJourneyPosts(), isoToLocal(new Date().toISOString(), cfg.timeZone)), cfg.journeySchedule?.times);
  const before = post.calendar?.events ?? {};
  const made: Record<string, string> = {};
  const guests = calendarGuests(cfg.journeyCalendarGuests);
  for (const event of events) made[event.key] = await putEvent(api, eventBody(event, cfg.timeZone, guests), before[event.key]);
  for (const [key, eventId] of Object.entries(before)) {
    if (!made[key]) await removeEvent(api, eventId);
  }
  updateJourneyPost(id, (p) => {
    p.calendar = { events: made, syncedAt: new Date().toISOString() };
    p.log.push({ time: new Date().toISOString(), by: 'kalender', message: `Jadwal posting di Google Kalender: ${events.length} acara` });
  });
  return events.length;
}

/** Google refused for lack of the calendar permission: the Drive login is older than the calendar feature. */
function needsNewLogin(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /insufficient|scope|403/i.test(message);
}

/** Google refused because the Calendar API is off in the Google Cloud project of the app's login. */
function apiDisabledLink(error: unknown): string | undefined {
  const message = error instanceof Error ? error.message : String(error);
  const project = /has not been used in project (\d+)|is disabled/.test(message) ? /project (\d+)/.exec(message)?.[1] : undefined;
  return project ? `https://console.developers.google.com/apis/api/calendar-json.googleapis.com/overview?project=${project}` : undefined;
}

/** What the owner reads when the sync failed. */
function calendarFailure(error: unknown): string {
  const enableAt = apiDisabledLink(error);
  if (enableAt) return `Google Calendar API belum diaktifkan. Buka ${enableAt}, klik "Aktifkan" (Enable), tunggu ±1 menit, lalu klik "Kirim ke Google Kalender"`;
  if (needsNewLogin(error)) return 'Izin Google Kalender belum ada. Jalankan ulang sekali: npm run auth:drive, lalu klik "Kirim ke Google Kalender"';
  return `Gagal membuat jadwal di Google Kalender: ${(error instanceof Error ? error.message : String(error)).slice(0, 300)}`;
}

/** Sync, and note a failure on the post instead of failing the Drive upload that started it. */
export async function syncJourneyCalendarLogged(id: string, api: CalendarApi | undefined = calendarClient()): Promise<void> {
  try {
    console.log(`Google Kalender: ${await syncJourneyCalendar(id, api)} acara`);
  } catch (error) {
    const message = calendarFailure(error);
    console.error(message);
    updateJourneyPost(id, (p) => {
      p.log.push({ time: new Date().toISOString(), by: 'kalender', message });
    });
  }
}
