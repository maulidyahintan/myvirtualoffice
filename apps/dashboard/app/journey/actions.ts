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
  JOURNEY_REEL_PLATFORMS,
  MAX_JOURNEY_PER_DAY,
  applyScriptEdits,
  canRecordJourney,
  isLongJourney,
  nextLongVideoSlot,
  nextCarouselTime,
  nextReelSlot,
  asbabIndex,
  createAsbabPost,
  createJourneyIdeaPost,
  createLongJourneyPost,
  canBecomeLongVideo,
  longVideoOf,
  createJourneyCompilation,
  isEditableScriptField,
  scriptChanged,
  isJourneyAutoPlatform,
  isYoutubeConnected,
  journeyUploadMarker,
  deleteJourneyPost,
  getJourneyPost,
  isBusy,
  isoToLocal,
  journeyDriveMarker,
  journeyPostTimes,
  journeyRetryCommand,
  listJourneyPosts,
  loadConfig,
  manualJourneyIdea,
  markStarting,
  approvalSlot,
  paths,
  postedChecklist,
  evidenceBlockers,
  evidenceHeldNote,
  scriptSources,
  tickedUploads,
  JOURNEY_CAROUSEL_PLATFORMS,
  saveConfig,
  setJourneyStatus,
  updateJourneyPost,
  JOURNEY_SHEET_MARKER,
  JOURNEY_SHEET_PROBLEM_FILE,
  JOURNEY_SHEET_STATE_FILE,
} from '@kantor/shared';
import { runOfficeCommand } from '@/lib/runner';
import { orderedSelection } from '@/lib/compilationView';

/** The checklist sheet: its link once made, why the last sync failed, and whether a sync is running. */
export async function journeySheetInfo(): Promise<{ url?: string; problem?: string; busy: boolean }> {
  const read = (file: string) => {
    const location = path.join(paths.data(), file);
    return fs.existsSync(location) ? fs.readFileSync(location, 'utf8') : undefined;
  };
  const state = read(JOURNEY_SHEET_STATE_FILE);
  const url = state ? (JSON.parse(state) as { url?: string }).url : undefined;
  return { url, problem: read(JOURNEY_SHEET_PROBLEM_FILE)?.trim(), busy: isBusy(JOURNEY_SHEET_MARKER) };
}

/** Sync the checklist sheet in the background (makes it the first time). */
function startSheetSync(): void {
  if (isBusy(JOURNEY_SHEET_MARKER)) return;
  markStarting(JOURNEY_SHEET_MARKER);
  runOfficeCommand(['journey-sheet'], JOURNEY_SHEET_MARKER);
}

/** The owner asked to sync (or make) the checklist sheet now. */
export async function syncJourneySheetNow() {
  if (!(await isDriveConnected())) return;
  startSheetSync();
  revalidatePath('/journey/jadwal');
}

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

/** A Google job of a post (Drive upload, then its calendar events) in the background, under the post's Drive marker. */
function startGoogleJob(command: 'journey-drive' | 'journey-calendar', id: string): boolean {
  const marker = journeyDriveMarker(id);
  if (isBusy(marker)) return false;
  markStarting(marker);
  runOfficeCommand([command, id], marker);
  return true;
}

/** Upload a post's ready files to Drive; its calendar events follow. */
const startDriveUpload = (id: string) => startGoogleJob('journey-drive', id);

/** Make or update the post's posting events in Google Calendar. */
export async function syncJourneyCalendarNow(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  if (!post || !['ready', 'posted'].includes(post.status) || !(await isDriveConnected())) return;
  startGoogleJob('journey-calendar', post.id);
  refresh(post.id);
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

/**
 * The owner wants a long YouTube video from this reel: have its script written, and open its page. A reel that
 * already has one opens that one instead, so a double click never makes two.
 */
export async function makeLongVideoFromReel(form: FormData) {
  const reel = getJourneyPost(text(form, 'id'));
  if (!reel || !canBecomeLongVideo(reel)) return;
  const existing = longVideoOf(reel.id, listJourneyPosts());
  if (existing) redirect(`/journey/${existing.id}`);
  const video = createLongJourneyPost(reel, 'pemilik');
  setJourneyStatus(video.id, 'writing', 'pemilik', 'Diminta dari halaman reel; mulai ditulis');
  startForPost(video.id, 'journey-tulis');
  refresh(reel.id);
  redirect(`/journey/${video.id}`);
}

/**
 * The owner wants a surah's asbabun nuzul: its story is researched, then the reel and the long video are written.
 * Nothing starts while an episode of that surah is still being made, so a double click never makes two.
 */
export async function createAsbabEpisode(form: FormData) {
  const surah = asbabIndex(listJourneyPosts()).find((s) => s.surah.number === Number(text(form, 'surat')));
  if (!surah || surah.state === 'making') return;
  const post = createAsbabPost(surah.surah.number, 'pemilik');
  setJourneyStatus(post.id, 'writing', 'pemilik', 'Diminta dari daftar surat; mencari riwayatnya');
  startForPost(post.id, 'journey-tulis');
  refresh(post.id);
}

/** The owner checked the script and its sources: voice and render it. */
export async function approveJourneyScript(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'needs_script_approval' || !post.script) return;
  const held = evidenceBlockers(scriptSources(post.script), post.review);
  if (held.length) {
    setJourneyStatus(post.id, 'failed', 'reviewer', evidenceHeldNote(held));
    return refresh(post.id);
  }
  setJourneyStatus(post.id, 'voicing', 'pemilik', 'Naskah disetujui; mengisi suara AI');
  startForPost(post.id, 'journey-produksi');
  refresh(post.id);
}

/**
 * One field of the script typed in place by the owner while checking it. Answers why it was not saved, or nothing.
 */
export async function saveJourneyScriptField(id: string, field: string, value: string): Promise<string | undefined> {
  const post = getJourneyPost(id);
  if (!post?.script || post.status !== 'needs_script_approval' || isBusy(`journey-${post.id}`)) return 'Naskah ini sudah tidak bisa diedit';
  if (!isEditableScriptField(field)) return 'Bagian ini tidak bisa diedit';
  const result = applyScriptEdits(post.script, (name) => (name === field ? value : undefined));
  if (!result.script) return result.problems.join('; ');
  if (scriptChanged(post.script, result.script)) {
    updateJourneyPost(post.id, (p) => {
      p.script = result.script;
      p.log.push({ time: new Date().toISOString(), by: 'pemilik', message: 'Naskah diedit sendiri' });
    });
    refresh(post.id);
  }
  return undefined;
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

/**
 * The owner recorded every beat (or kept some AI voices): approve the script if it still waited, then write the
 * captions if missing and render with these voices. Voicing skips the beats that already have a voice.
 */
export async function renderJourneyRecordings(form: FormData) {
  const post = idlePost(form);
  if (!post || !canRecordJourney(post, isBusy(`journey-${post.id}`)) || !post.script) return;
  const beats = post.script.beats.length;
  if (post.audio?.length !== beats || !post.audio.every(Boolean)) return;
  setJourneyStatus(post.id, 'rendering', 'pemilik', 'Render dengan rekaman suara sendiri');
  startForPost(post.id, 'journey-produksi');
  refresh(post.id);
  redirect(`/journey/${post.id}`);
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
/** A watched long video takes the next free daily long-video slot and goes up to YouTube by itself. */
async function approveLongVideo(id: string, slot: string | undefined) {
  updateJourneyPost(id, (p) => {
    p.scheduledFor = slot;
  });
  setJourneyStatus(id, 'ready', 'pemilik', `Video panjang disetujui${slot ? `; tayang di YouTube ${slot.replace('T', ' ')}` : ''}`);
  if (await isDriveConnected()) startDriveUpload(id);
  if (isYoutubeConnected('journey')) startYoutubeUpload(id);
  refresh(id);
}

export async function approveJourneyReel(form: FormData) {
  const post = idlePost(form);
  if (post?.status !== 'needs_review') return;
  const cfg = loadConfig();
  const now = isoToLocal(new Date().toISOString(), cfg.timeZone).slice(0, 16);
  const posts = listJourneyPosts();
  if (isLongJourney(post)) return approveLongVideo(post.id, nextLongVideoSlot(posts, now, post.id));
  const slot = approvalSlot(post, posts, journeyPostTimes(cfg.journeySchedule?.times), now);
  // Instagram, Facebook and TikTok take the next free reel peak, the carousel the next free carousel time (two a day each)
  const reelSlot = nextReelSlot(posts, now, new Set([post.id]));
  const carouselAt = nextCarouselTime(posts, now, new Set([post.id]));
  updateJourneyPost(post.id, (p) => {
    p.scheduledFor = slot;
    p.reelSlot = reelSlot;
    p.carouselAt = carouselAt;
  });
  const youtube = slot ? `; tayang di YouTube ${slot.replace('T', ' ')}` : '';
  const social = reelSlot ? `; reels sosmed ${reelSlot.date} ${reelSlot.plan === 'morning' ? 'pagi' : 'malam'}` : '';
  const carousel = carouselAt ? `; carousel ${carouselAt.replace('T', ' ')}` : '';
  setJourneyStatus(post.id, 'ready', 'pemilik', `Disetujui${youtube}${social}${carousel}. Diposting manual sesuai jadwal lalu dicentang`);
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
  const links = Object.fromEntries(JOURNEY_REEL_PLATFORMS.map((p) => [p, text(form, `url-${p}`)]));
  const now = new Date().toISOString();
  const carouselLinks = Object.fromEntries(JOURNEY_CAROUSEL_PLATFORMS.map((p) => [p, text(form, `carousel-url-${p}`)]));
  const carouselPosted = tickedUploads(JOURNEY_CAROUSEL_PLATFORMS, post.carouselPosted, form.getAll('carousel').map(String), now, carouselLinks);
  const { posted, status } = postedChecklist(post.posted, ticked, now, links, carouselPosted, post.format);
  const { facebookStory } = tickedUploads(['facebookStory'], { facebookStory: post.facebookStory }, ticked, now, { facebookStory: text(form, 'url-facebookStory') });
  updateJourneyPost(post.id, (p) => {
    p.posted = posted;
    p.facebookStory = facebookStory;
    p.carouselPosted = carouselPosted;
    p.status = status;
    const carousels = Object.keys(carouselPosted).join(', ') || 'belum ada';
    const reels = [...Object.keys(posted), ...(facebookStory ? ['story facebook'] : [])].join(', ') || 'belum ada';
    p.log.push({ time: now, by: 'pemilik', message: isLongJourney(p) ? `Video panjang sudah diupload: ${reels}` : `Sudah diupload: reel ${reels}; carousel ${carousels}` });
  });
  // posted platforms drop out of the calendar, and the ticks go to the checklist sheet
  if (post.calendar && (await isDriveConnected())) startGoogleJob('journey-calendar', post.id);
  if (await isDriveConnected()) startSheetSync();
  refresh(post.id);
}

/** The daily YouTube slots approved reels are scheduled into. */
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

/**
 * Join the chosen finished reels (in the order they are listed) into one long YouTube video that reuses their own
 * voices and doodle scenes, then render it in the background; back to the picker with the reasons when it can't.
 */
export async function createJourneyCompilationAction(form: FormData) {
  const ids = orderedSelection(form);
  let id: string;
  try {
    id = createJourneyCompilation(ids, text(form, 'judul')).id;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    redirect(`/journey/kompilasi?galat=${encodeURIComponent(message)}`);
  }
  startForPost(id, 'journey-render');
  refresh(id);
  redirect(`/journey/${id}`);
}
