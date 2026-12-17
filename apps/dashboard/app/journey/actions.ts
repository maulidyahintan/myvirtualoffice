'use server';

// Server actions of the tasnie.journey pages. Agent work runs in the background through the office CLI under a
// busy marker ("journey" for new posts, "journey-<id>" for one post), so the page can show it as running.
import fs from 'node:fs';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  DEFAULT_DAILY_JOURNEY,
  DRIVE_TOKEN_FILE,
  JOURNEY_BUSY_STATUSES,
  JOURNEY_PLATFORMS,
  MAX_JOURNEY_PER_DAY,
  createJourneyIdeaPost,
  isJourneyAutoPlatform,
  isYoutubeConnected,
  journeyPlatformTimes,
  journeyUploadMarker,
  deleteJourneyPost,
  getJourneyPost,
  isBusy,
  isLocalTime,
  isoToLocal,
  journeyDriveMarker,
  journeyPostTimes,
  journeyRetryCommand,
  listJourneyPosts,
  loadConfig,
  manualJourneyIdea,
  markStarting,
  nextJourneySlot,
  paths,
  postedChecklist,
  saveConfig,
  setJourneyStatus,
  updateJourneyPost,
} from '@kantor/shared';
import { runOfficeCommand } from '@/lib/runner';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_FEEDBACK_CHARS = 2000;

/** Every journey page shows posts (board, schedule, gallery, report), so all of them are refreshed. */
function refresh(id?: string) {
  revalidatePath('/journey', 'layout');
  if (id) revalidatePath(`/journey/${id}`);
}

/** Run an office command for one post, unless something already runs for it. */
function startForPost(id: string, command: string): boolean {
  const marker = `journey-${id}`;
  if (isBusy(marker)) return false;
  markStarting(marker);
  runOfficeCommand([command, id], marker);
  return true;
}

/** Whether the owner connected Google Drive (npm run auth:drive). */
export async function isDriveConnected(): Promise<boolean> {
  return fs.existsSync(path.join(paths.secrets(), DRIVE_TOKEN_FILE));
}

/** Upload a post's ready files to Drive in the background, under its own marker. */
function startDriveUpload(id: string): boolean {
  const marker = journeyDriveMarker(id);
  if (isBusy(marker)) return false;
  markStarting(marker);
  runOfficeCommand(['journey-drive', id], marker);
  return true;
}

/** The post when it exists and no agent is working on it. */
function idlePost(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  return post && !JOURNEY_BUSY_STATUSES.includes(post.status) ? post : undefined;
}

/** Have the research propose new ideas now; they wait in the Ide column. */
export async function proposeJourneyIdeas(form: FormData) {
  if (isBusy('journey')) return;
  const count = Math.min(MAX_JOURNEY_PER_DAY, Math.max(1, Number(text(form, 'jumlah')) || DEFAULT_DAILY_JOURNEY.perDay));
  markStarting('journey');
  runOfficeCommand(['journey-ide', String(count)], 'journey');
  refresh();
}

/** Save an idea the owner typed in; written right away when asked. */
export async function createJourneyIdea(form: FormData) {
  const { idea, problems } = manualJourneyIdea({ theme: text(form, 'tema'), notes: text(form, 'isi'), evidence: text(form, 'dalil') });
  if (!idea) redirect(`/journey/ide?galat=${encodeURIComponent(problems.join('; '))}`);
  const post = createJourneyIdeaPost(idea, 'pemilik');
  if (form.get('tulis') === 'on') {
    setJourneyStatus(post.id, 'writing', 'pemilik', 'Ide dari pemilik; langsung ditulis');
    startForPost(post.id, 'journey-tulis');
  }
  refresh(post.id);
  redirect(`/journey/${post.id}`);
}

/** The owner picked an idea: have the writer and reviewer make its script. */
export async function writeJourneyIdea(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'idea') return;
  setJourneyStatus(post.id, 'writing', 'pemilik', 'Ide dipilih; mulai ditulis');
  startForPost(post.id, 'journey-tulis');
  refresh(post.id);
}

/** The owner checked the script and its sources: voice and render it. */
export async function approveJourneyScript(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'needs_script_approval' || !post.script) return;
  setJourneyStatus(post.id, 'voicing', 'pemilik', 'Naskah disetujui; mengisi suara AI');
  startForPost(post.id, 'journey-produksi');
  refresh(post.id);
}

/** Rewrite the script following the owner's notes. */
export async function reviseJourneyScript(form: FormData) {
  const post = idlePost(form);
  const feedback = text(form, 'catatan').slice(0, MAX_FEEDBACK_CHARS);
  if (!post || !feedback) return;
  // a new script means new voices and a new render
  updateJourneyPost(post.id, (p) => {
    p.feedback = feedback;
    p.audio = undefined;
    p.audioSeconds = undefined;
    p.voiceModel = undefined;
    p.files = undefined;
  });
  setJourneyStatus(post.id, 'writing', 'pemilik', `Minta revisi: ${feedback.slice(0, 120)}`);
  startForPost(post.id, 'journey-tulis');
  refresh(post.id);
}

/** Pick a failed post up again from its last good step (write, voice, or render). */
export async function retryJourney(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'failed') return;
  const command = journeyRetryCommand(post);
  setJourneyStatus(post.id, command === 'journey-tulis' ? 'writing' : 'voicing', 'pemilik', 'Dilanjutkan dari langkah terakhir');
  startForPost(post.id, command);
  refresh(post.id);
}

/** Render the reel and carousel again from the same voices. */
export async function rerenderJourney(form: FormData) {
  const post = idlePost(form);
  if (!post?.audio?.every(Boolean)) return;
  setJourneyStatus(post.id, 'rendering', 'pemilik', 'Render ulang');
  startForPost(post.id, 'journey-render');
  refresh(post.id);
}

/** The owner wants new doodle scenes: the animator writes them again, then the reel is rendered. */
export async function reanimateJourney(form: FormData) {
  const post = idlePost(form);
  if (!post?.audio?.every(Boolean)) return;
  setJourneyStatus(post.id, 'rendering', 'pemilik', 'Animasi doodle dibuat ulang');
  startForPost(post.id, 'journey-animasi');
  refresh(post.id);
}

/** The owner watched the reel and checked the slides: ready to post by hand. */
export async function approveJourneyReel(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'needs_review') return;
  const cfg = loadConfig();
  const now = isoToLocal(new Date().toISOString(), cfg.timeZone).slice(0, 16);
  const slot = post.scheduledFor ?? nextJourneySlot(listJourneyPosts(), journeyPostTimes(cfg.journeySchedule?.times), now, post.id);
  updateJourneyPost(post.id, (p) => {
    p.scheduledFor = slot;
  });
  setJourneyStatus(post.id, 'ready', 'pemilik', `Disetujui${slot ? `; dijadwalkan ${slot.replace('T', ' ')}` : ''}. YouTube diupload otomatis; platform lain diposting manual lalu dicentang`);
  // the approved files go to the owner's Google Drive, and the Short to YouTube, by themselves once connected
  if (await isDriveConnected()) startDriveUpload(post.id);
  if (isYoutubeConnected('journey')) startYoutubeUpload(post.id);
  refresh(post.id);
}

/** Upload (again) to Google Drive, e.g. after a failed upload or a re-render. */
export async function uploadJourneyDrive(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  if (!post?.files?.reel || !['ready', 'posted'].includes(post.status) || !(await isDriveConnected())) return;
  startDriveUpload(post.id);
  refresh(post.id);
}

export async function rejectJourney(form: FormData) {
  const post = idlePost(form);
  if (!post) return;
  setJourneyStatus(post.id, 'rejected', 'pemilik', 'Ditolak pemilik');
  refresh(post.id);
}

/** Delete a rejected post with its files, after the owner ticked the confirmation. */
export async function deleteJourney(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'rejected' || form.get('yakin') !== 'on') return;
  deleteJourneyPost(post.id);
  refresh();
  redirect('/journey');
}

/** The owner ticked the platforms the post is uploaded on (with links when typed). */
export async function saveJourneyPosted(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  if (!post || (post.status !== 'ready' && post.status !== 'posted')) return;
  const ticked = form.getAll('platform').map(String);
  const links = Object.fromEntries(JOURNEY_PLATFORMS.map((p) => [p, text(form, `url-${p}`)]));
  const { posted, status } = postedChecklist(post.posted, ticked, new Date().toISOString(), links);
  updateJourneyPost(post.id, (p) => {
    p.posted = posted;
    p.status = status;
    p.log.push({ time: new Date().toISOString(), by: 'pemilik', message: `Sudah diupload: ${Object.keys(posted).join(', ') || 'belum ada'}` });
  });
  refresh(post.id);
}

/** Set or clear when the owner plans to post it. */
export async function scheduleJourney(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  const when = text(form, 'jadwal');
  if (!post || (when && !isLocalTime(when))) return;
  updateJourneyPost(post.id, (p) => {
    p.scheduledFor = when || undefined;
  });
  refresh(post.id);
}

/** The posting times approved posts are scheduled into. */
export async function saveJourneyPostTimes(form: FormData) {
  const cfg = loadConfig();
  cfg.journeySchedule = { ...cfg.journeySchedule, times: journeyPostTimes(form.getAll('jam').map(String)) };
  saveConfig(cfg);
  refresh();
}

/** Daily ideas setting; the scheduler stays installed while any daily job is on. */
export async function saveDailyJourney(form: FormData) {
  const cfg = loadConfig();
  const active = form.get('aktif') === 'on';
  const time = TIME_PATTERN.test(text(form, 'jam')) ? text(form, 'jam') : DEFAULT_DAILY_JOURNEY.time;
  const perDay = Math.min(MAX_JOURNEY_PER_DAY, Math.max(1, Number(text(form, 'jumlah')) || DEFAULT_DAILY_JOURNEY.perDay));
  cfg.dailyJourney = { active, time, perDay };
  saveConfig(cfg);
  const anyDailyJob = active || cfg.dailyResearch?.active || cfg.dailyProduct?.active !== false;
  runOfficeCommand([anyDailyJob ? 'harian-pasang' : 'harian-lepas']);
  refresh();
}

/** Upload a post's reel to the tasnie.journey YouTube channel in the background, unless it runs already. */
function startYoutubeUpload(id: string): boolean {
  const marker = journeyUploadMarker(id, 'youtube');
  if (isBusy(marker)) return false;
  markStarting(marker);
  runOfficeCommand(['journey-upload', id, 'youtube'], marker);
  return true;
}

/** Upload (again) to an automatic platform, e.g. after a failed upload or once the channel is connected. */
export async function uploadJourneyTo(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  const platform = text(form, 'platform');
  if (!post || !isJourneyAutoPlatform(platform) || post.posted?.[platform] || !['ready', 'posted'].includes(post.status)) return;
  startYoutubeUpload(post.id);
  refresh(post.id);
}

/** Have the caption specialist write each platform's caption again. */
export async function rewriteJourneyCaptions(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  if (!post?.script) return;
  startForPost(post.id, 'journey-caption');
  refresh(post.id);
}

/** Each platform's posting time(s), first for the day's first post. */
export async function saveJourneyPlatformTimes(form: FormData) {
  const cfg = loadConfig();
  const platformTimes = Object.fromEntries(JOURNEY_PLATFORMS.map((platform) => [platform, form.getAll(`jam-${platform}`).map(String).filter(Boolean)]));
  cfg.journeySchedule = { times: journeyPostTimes(cfg.journeySchedule?.times), platformTimes: journeyPlatformTimes(platformTimes) };
  saveConfig(cfg);
  refresh();
}
