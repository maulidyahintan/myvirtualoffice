// The daily tasnie.journey job: once a day after the set time, research the day's ideas. They wait in the Ide
// column; the owner picks which ones to have written, and checks every source before anything is voiced.
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_DAILY_JOURNEY,
  MAX_JOURNEY_PER_DAY,
  getJourneyPost,
  isBusy,
  isDailyJourneyDue,
  isLongJourney,
  isoToLocal,
  journeyRetryCommand,
  listJourneyPosts,
  longVideosToStart,
  loadConfig,
  markBusy,
  markDone,
  paths,
  postsToRetryAfterLimit,
  setJourneyStatus,
  writeJsonAtomic,
} from '@kantor/shared';
import { completeJourneyQuotes } from './journeyQuotes.ts';
import { makeLongJourneyVideos, researchJourney } from './journey.ts';
import { writePost } from './journeyAsbab.ts';
import { writeJourneyCaptions } from './journeyCaptions.ts';
import { renderJourney } from './journeyRender.ts';
import { voiceJourney } from './journeyVoice.ts';
import { refreshReelViews } from './journeyViews.ts';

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
 * The long YouTube videos: while the daily job is on, LONG_VIDEO_QUEUE_SIZE are kept in the making, so once one is
 * posted the next is written, from the reel most viewed on YouTube. The views are read only when a video is due;
 * when YouTube cannot be read, the views read last time order them.
 */
export async function runLongVideoQueue(refreshViews: () => Promise<number> = refreshReelViews): Promise<void> {
  const settings = loadConfig().dailyJourney ?? DEFAULT_DAILY_JOURNEY;
  if (!settings.active) return console.log('Video panjang: job harian journey nonaktif');
  if (!longVideosToStart(listJourneyPosts())) return console.log('Video panjang: antrean sudah penuh');
  try {
    console.log(`Tayangan YouTube: ${await refreshViews()} reel diperbarui`);
  } catch (error) {
    console.warn('Tayangan YouTube tidak terbaca, memakai data terakhir:', error instanceof Error ? error.message : error);
  }
  const written = await makeLongJourneyVideos();
  console.log(written.length ? `✅ Video panjang: ${written.map((p) => `"${p.script?.title}"`).join(', ')} menunggu diperiksa` : 'Video panjang: belum ada reel disetujui yang bisa dibuat versi panjangnya');
}

/**
 * After the owner approves the script: the platform captions (once), every beat voiced, then the render once all
 * are voiced. Captions that fail to come leave the shared caption in place; they never hold the reel back.
 */
export async function produceJourney(id: string): Promise<void> {
  const post = getJourneyPost(id);
  // a long video only goes to YouTube, with the description its writer wrote
  if (!post?.captions && !(post && isLongJourney(post))) {
    await writeJourneyCaptions(id).catch((error: unknown) => console.warn(`Caption per platform untuk ${id} gagal, memakai caption umum:`, error instanceof Error ? error.message : error));
  }
  // scripts written before the quotes were required get their verse and hadith texts before the drawing is made
  await completeJourneyQuotes(id).catch((error: unknown) => console.warn(`Kutipan dalil ${id} belum lengkap:`, error instanceof Error ? error.message : error));
  const voiced = await voiceJourney(id);
  if (voiced.status !== 'rendering') return console.log(`Journey ${id}: ${voiced.note}`);
  await renderJourney(id);
}

/** The step each retry command runs, in process. */
const RETRY_STEP: Record<ReturnType<typeof journeyRetryCommand>, (id: string) => Promise<unknown>> = {
  'journey-tulis': (id) => writePost(id),
  'journey-produksi': produceJourney,
  'journey-render': renderJourney,
};

/**
 * Pick up the posts that stopped only because the Claude usage limit ran out, from their last good step. Run by
 * the half-hourly daily job; a post still limited fails again and waits for the next run.
 */
export async function retryJourneysAfterLimit(nowIso = new Date().toISOString()): Promise<string[]> {
  const ids = postsToRetryAfterLimit(listJourneyPosts(), nowIso).filter((id) => !isBusy(`journey-${id}`));
  for (const id of ids) {
    const post = getJourneyPost(id)!;
    setJourneyStatus(id, 'failed', 'orchestrator', `Dicoba lagi otomatis setelah batas Claude terisi: ${post.note ?? ''}`.slice(0, 300));
    const marker = `journey-${id}`;
    markBusy(marker);
    try {
      await RETRY_STEP[journeyRetryCommand(post)](id);
    } catch (error) {
      // the step already marked the post failed with its reason; go on with the next one
      console.error(`Journey ${id} masih gagal:`, error instanceof Error ? error.message : error);
    } finally {
      markDone(marker);
    }
  }
  return ids;
}
