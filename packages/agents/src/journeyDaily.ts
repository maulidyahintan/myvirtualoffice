// The daily tasnie.journey job: once a day after the set time, research the day's ideas. They wait in the Ide
// column; the owner picks which ones to have written, and checks every source before anything is voiced.
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_DAILY_JOURNEY, MAX_JOURNEY_PER_DAY, getJourneyPost, isDailyJourneyDue, isoToLocal, loadConfig, paths, writeJsonAtomic } from '@kantor/shared';
import { researchJourney } from './journey.ts';
import { writeJourneyCaptions } from './journeyCaptions.ts';
import { renderJourney } from './journeyRender.ts';
import { voiceJourney } from './journeyVoice.ts';

export interface DailyJourneyState {
  date: string;
  result: 'running' | 'ok' | 'failed';
  postIds?: string[];
  message?: string;
}

export const dailyJourneyStateFile = () => path.join(paths.data(), 'journey-harian.json');

export function readDailyJourneyState(): DailyJourneyState | undefined {
  try {
    return JSON.parse(fs.readFileSync(dailyJourneyStateFile(), 'utf8')) as DailyJourneyState;
  } catch {
    return undefined; // never ran yet
  }
}

/** Ideas per day the owner set, kept within what the free quotas can carry. */
export function postsPerDay(perDay: number | undefined): number {
  const count = Math.round(perDay ?? DEFAULT_DAILY_JOURNEY.perDay);
  return Math.min(MAX_JOURNEY_PER_DAY, Math.max(1, Number.isFinite(count) ? count : DEFAULT_DAILY_JOURNEY.perDay));
}

/** Propose today's ideas once, after the configured time (called by the daily scheduler). */
export async function runDailyJourneyIfDue(): Promise<void> {
  const cfg = loadConfig();
  const settings = cfg.dailyJourney ?? DEFAULT_DAILY_JOURNEY;
  const [date, time] = isoToLocal(new Date().toISOString(), cfg.timeZone).split('T');
  // one attempt per day: a failure is told on the journey page and tried again tomorrow
  if (!isDailyJourneyDue(settings, date, time, readDailyJourneyState()?.date)) return console.log('Journey harian: belum waktunya, nonaktif, atau sudah dibuat hari ini');
  writeJsonAtomic(dailyJourneyStateFile(), { date, result: 'running' } satisfies DailyJourneyState);
  try {
    const posts = await researchJourney(postsPerDay(settings.perDay));
    writeJsonAtomic(dailyJourneyStateFile(), { date, result: 'ok', postIds: posts.map((p) => p.id) } satisfies DailyJourneyState);
    console.log(`✅ Journey harian: ${posts.length} ide baru menunggu dipilih`);
  } catch (error) {
    writeJsonAtomic(dailyJourneyStateFile(), { date, result: 'failed', message: error instanceof Error ? error.message : String(error) } satisfies DailyJourneyState);
    throw error;
  }
}

/**
 * After the owner approves the script: the platform captions (once), every beat voiced, then the render once all
 * are voiced. Captions that fail to come leave the shared caption in place; they never hold the reel back.
 */
export async function produceJourney(id: string): Promise<void> {
  if (!getJourneyPost(id)?.captions) {
    await writeJourneyCaptions(id).catch((error: unknown) => console.warn(`Caption per platform untuk ${id} gagal, memakai caption umum:`, error instanceof Error ? error.message : error));
  }
  const voiced = await voiceJourney(id);
  if (voiced.status !== 'rendering') return console.log(`Journey ${id}: ${voiced.note}`);
  await renderJourney(id);
}
