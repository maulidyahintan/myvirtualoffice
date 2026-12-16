'use server';

// Server actions of the tasnie.journey pages. Agent work runs in the background through the office CLI under a
// busy marker ("journey" for new posts, "journey-<id>" for one post), so the page can show it as running.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  DEFAULT_DAILY_JOURNEY,
  JOURNEY_BUSY_STATUSES,
  JOURNEY_PLATFORMS,
  MAX_JOURNEY_PER_DAY,
  deleteJourneyPost,
  getJourneyPost,
  isBusy,
  journeyRetryCommand,
  loadConfig,
  markStarting,
  saveConfig,
  setJourneyStatus,
  statusAfterPosting,
  updateJourneyPost,
} from '@kantor/shared';
import { runOfficeCommand } from '@/lib/runner';

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_FEEDBACK_CHARS = 2000;

function refresh(id?: string) {
  revalidatePath('/journey');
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

/** The post when it exists and no agent is working on it. */
function idlePost(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  return post && !JOURNEY_BUSY_STATUSES.includes(post.status) ? post : undefined;
}

/** Research and write new posts now. */
export async function makeJourneyNow(form: FormData) {
  if (isBusy('journey')) return;
  const count = Math.min(MAX_JOURNEY_PER_DAY, Math.max(1, Number(text(form, 'jumlah')) || 1));
  markStarting('journey');
  runOfficeCommand(['journey', String(count)], 'journey');
  refresh();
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
  setJourneyStatus(post.id, 'ready', 'pemilik', 'Disetujui; posting manual ke tiap platform lalu tandai sudah diposting');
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

/** Mark the post as posted on one platform, with the link to it when given. */
export async function markJourneyPosted(form: FormData) {
  const post = getJourneyPost(text(form, 'id'));
  const platform = JOURNEY_PLATFORMS.find((p) => p === text(form, 'platform'));
  if (!post || !platform || (post.status !== 'ready' && post.status !== 'posted')) return;
  const url = text(form, 'url');
  const posted = { ...post.posted, [platform]: { at: new Date().toISOString(), ...(/^https?:\/\//.test(url) ? { url } : {}) } };
  updateJourneyPost(post.id, (p) => {
    p.posted = posted;
    p.status = statusAfterPosting(posted);
  });
  refresh(post.id);
}

/** Daily journey setting; the scheduler stays installed while any daily job is on. */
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
