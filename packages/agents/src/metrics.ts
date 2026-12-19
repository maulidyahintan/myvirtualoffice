// Collect today's YouTube and Facebook numbers into a snapshot (data/metrics/<date>.json).
import {
  facebookConnection,
  isYoutubeConnected,
  isoToLocal,
  latestMetrics,
  loadConfig,
  saveMetricsSnapshot,
  type MetricsSnapshot,
  type SocialAccount,
} from '@kantor/shared';
import { facebookMetrics } from './facebookStats.ts';
import { youtubeMetrics } from './youtube/data.ts';
import { updateSceneRetention } from './youtube/retention.ts';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Today's date in the channel's time zone (YYYY-MM-DD). */
export function localToday(now = new Date()): string {
  return isoToLocal(now.toISOString(), loadConfig().timeZone).slice(0, 10);
}

/** Take and save a snapshot of an account; one platform failing does not stop the other. */
export async function collectMetrics(account: SocialAccount = 'kids'): Promise<MetricsSnapshot> {
  const snapshot: MetricsSnapshot = { date: localToday(), takenAt: new Date().toISOString() };
  const [youtube, facebook] = await Promise.allSettled([
    youtubeMetrics(account),
    facebookConnection(account) ? facebookMetrics(account) : Promise.reject(new Error('Page Facebook belum dihubungkan')),
  ]);
  if (youtube.status === 'fulfilled') snapshot.youtube = youtube.value;
  else snapshot.youtubeError = message(youtube.reason);
  if (facebook.status === 'fulfilled') snapshot.facebook = facebook.value;
  else snapshot.facebookError = message(facebook.reason);
  saveMetricsSnapshot(snapshot, account);
  console.log(`✅ Metrik ${account} ${snapshot.date}: YouTube ${snapshot.youtubeError ?? 'ok'}, Facebook ${snapshot.facebookError ?? 'ok'}`);
  return snapshot;
}

/** Collect once a day (called by the daily scheduler every 30 minutes), with the scene retention of aired videos. */
export async function collectMetricsIfDue(): Promise<void> {
  if (latestMetrics()?.date === localToday()) return collectJourneyMetricsIfDue();
  try {
    await collectMetrics();
  } catch (e) {
    // the daily research must still run when the metrics fail
    console.error(`Metrik harian gagal: ${message(e)}`);
  }
  try {
    // before the daily research, so the Researcher sees where viewers left
    await updateSceneRetention();
  } catch (e) {
    console.error(`Retensi per adegan gagal: ${message(e)}`);
  }
  await collectJourneyMetricsIfDue();
}

/** tasnie.journey's daily snapshot, once its YouTube channel or Facebook Page is connected. */
async function collectJourneyMetricsIfDue(): Promise<void> {
  const connected = isYoutubeConnected('journey') || Boolean(facebookConnection('journey'));
  if (!connected || latestMetrics('journey')?.date === localToday()) return;
  try {
    await collectMetrics('journey');
  } catch (e) {
    console.error(`Metrik harian journey gagal: ${message(e)}`);
  }
}
