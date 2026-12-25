// Simple file-based JSON storage in data/ folder.
// Intentionally no database to be free, easy to read, and can be committed to git.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { ChatAgent, Episode, EpisodeStatus, Format, Idea, AppConfig, ChatMessage, DailyResearch } from './types.ts';
import { notify } from './notifications.ts';
import { BUSY_STATUSES, voiceFilter, clampSpeakingTempo, DEFAULT_MEMORIZATION_VOICE, DEFAULT_CHARACTER_VOICE, type SPEAKERS } from './constants.ts';

let rootCache: string | undefined;

/** Find project root folder (containing kantor.config.json). */
export function rootDir(): string {
  if (rootCache) return rootCache;
  if (process.env.KANTOR_ROOT) return (rootCache = process.env.KANTOR_ROOT);
  let dir = process.cwd();
  for (;;) {
    if (fs.existsSync(path.join(dir, 'kantor.config.json'))) return (rootCache = dir);
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error('kantor.config.json tidak ditemukan. Jalankan dari dalam folder proyek.');
    dir = parent;
  }
}

export const paths = {
  data: () => path.join(rootDir(), 'data'),
  episodes: () => path.join(rootDir(), 'data', 'episodes'),
  riset: () => path.join(rootDir(), 'data', 'riset'),
  laporan: () => path.join(rootDir(), 'data', 'laporan'),
  renders: () => path.join(rootDir(), 'data', 'renders'),
  logs: () => path.join(rootDir(), 'data', 'logs'),
  chat: () => path.join(rootDir(), 'data', 'chat'),
  secrets: () => path.join(rootDir(), 'data', 'secrets'),
  metrics: () => path.join(rootDir(), 'data', 'metrics'),
  videoPkg: () => path.join(rootDir(), 'packages', 'video'),
  audio: () => path.join(rootDir(), 'packages', 'video', 'public', 'audio'),
  musik: () => path.join(rootDir(), 'packages', 'video', 'public', 'musik'),
  prompts: () => path.join(rootDir(), 'packages', 'agents', 'prompts'),
  /** The doodle library and example scenes of tasnie.journey's Motlab animations. */
  doodle: () => path.join(rootDir(), 'packages', 'agents', 'motlab', 'doodle'),
};

function ensure(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function loadConfig(): AppConfig {
  const file = path.join(rootDir(), 'kantor.config.json');
  const text = fs.readFileSync(file, 'utf8');
  try {
    return JSON.parse(text);
  } catch (e) {
    const conflict = text.includes('<<<<<<<') ? ' File berisi penanda konflik git (<<<<<<<); selesaikan dulu konfliknya.' : '';
    throw new Error(`kantor.config.json tidak bisa dibaca (JSON tidak valid): ${(e as Error).message}.${conflict}`);
  }
}

/** Voice settings for one speaker: from kantor.config.json, or default. */
export function speakerVoice(speaker: string, cfg: AppConfig = loadConfig()): { pitch: number; tempo: number } {
  const p = speaker as (typeof SPEAKERS)[number];
  const def = DEFAULT_CHARACTER_VOICE[p] ?? DEFAULT_CHARACTER_VOICE.narrator;
  const voice = { pitch: def.pitch, tempo: def.tempo, ...cfg.characterVoices?.[p] };
  // settings saved before speech was capped may still speed a voice up
  return { ...voice, tempo: clampSpeakingTempo(voice.tempo) };
}

/** Voice settings for memorization recitation: from kantor.config.json, or default. */
export function memorizationVoice(cfg: AppConfig = loadConfig()): { pitch: number; tempo: number } {
  return { pitch: DEFAULT_MEMORIZATION_VOICE.pitch, tempo: DEFAULT_MEMORIZATION_VOICE.tempo, ...cfg.memorizationVoice };
}

/** Voice effect filter for entire memorization video recording (undefined = original voice). */
export function memorizationFilter(ep: Episode, cfg: AppConfig = loadConfig()): string | undefined {
  return ep.idea.type === 'memorization' && ep.characterEffects !== false ? voiceFilter(memorizationVoice(cfg)) : undefined;
}

export const DEFAULT_DAILY_RESEARCH: DailyResearch = { active: true, time: '07:00', ideaCount: 4 };

export function dailyResearchSettings(cfg: AppConfig = loadConfig()): DailyResearch {
  return { ...DEFAULT_DAILY_RESEARCH, ...cfg.dailyResearch };
}

/** Last automation research note (data/otomatis.json). */
export interface AutomationState {
  /** Local date "YYYY-MM-DD" of last daily research attempt */
  date?: string;
  attempts?: number;
  result?: 'running' | 'ok' | 'failed';
  message?: string;
  time?: string;
}

/** Launchd scheduler file (macOS) for daily research. */
export const dailySchedulerFile = () => path.join(os.homedir(), 'Library', 'LaunchAgents', 'com.tasnie.kantor.riset-harian.plist');

const automationFile = () => path.join(paths.data(), 'otomatis.json');

export function readAutomationState(): AutomationState {
  try {
    return JSON.parse(fs.readFileSync(automationFile(), 'utf8'));
  } catch {
    return {};
  }
}

export function saveAutomationState(c: AutomationState) {
  writeJsonAtomic(automationFile(), c);
}

/** Vertical video length limit to still be considered Shorts by YouTube (3 minutes, with buffer). */
export const SHORTS_LIMIT_SECONDS = 170;

/** Content duration (scenes, without intro/outro) from render result, in seconds. */
export function contentDuration(ep: Episode): number | undefined {
  const a = ep.render?.scenes;
  if (!a?.length) return undefined;
  return a.at(-1)!.start + a.at(-1)!.duration - a[0].start;
}

/** Default number of Shorts from long video: ±1 per 3 minutes, 1–3 Shorts (8 min → 3, 5 min → 2). */
export function autoShortsCount(seconds: number | undefined): number {
  return Math.min(3, Math.max(1, Math.round((seconds ?? 180) / 180)));
}

/** Default playlists: memorization → "Hafalan", Asbabun Nuzul → "Asbabun Nuzul", other series → "Obrolan Islami Anak". */
export const DEFAULT_PLAYLISTS = ['Hafalan', 'Asbabun Nuzul', 'Obrolan Islami Anak'] as const;

/**
 * Finished videos that can go into a compilation: regular (16:9) videos rendered with sound, not
 * compilations themselves, oldest first.
 */
export function compilationSources(all: Episode[] = listEpisodes()): Episode[] {
  return all
    .filter(
      (e) =>
        e.idea.type !== 'compilation' &&
        (e.idea.format ?? 'standard') === 'standard' &&
        Boolean(e.audioFile) &&
        Boolean(e.render?.video) &&
        fs.existsSync(path.join(paths.renders(), e.render!.video)),
    )
    .sort((a, b) => a.created.localeCompare(b.created));
}

/** Playlist for compilations (several videos joined into one long video). */
export const COMPILATION_PLAYLIST = 'Kompilasi';

/** Shorts get a playlist of their own next to the regular videos: "Hafalan" → "Hafalan Shorts". */
export function formatPlaylist(base: string, format: Format | undefined): string {
  return format === 'short' ? `${base} Shorts` : base;
}

/** Series playlist of an episode, regardless of format (memorization always goes to the memorization series). */
export function basePlaylistName(ep: Episode, cfg: AppConfig = loadConfig()): string {
  if (ep.idea.type === 'compilation') return COMPILATION_PLAYLIST;
  if (ep.idea.type === 'memorization' && ep.idea.series !== 'hafalan') return seriesPlaylist('hafalan', cfg);
  return seriesPlaylist(ep.idea.series, cfg);
}

/** YouTube playlist name destination for an episode: its series playlist, with Shorts in a separate one. */
export function playlistName(ep: Episode, cfg: AppConfig = loadConfig()): string {
  return formatPlaylist(basePlaylistName(ep, cfg), ep.idea.format);
}

/** Uploaded video that is not in a playlist yet, or still sits in the wrong one (e.g. a Short in the video playlist). */
export function needsPlaylist(ep: Episode, cfg: AppConfig = loadConfig()): boolean {
  return Boolean(ep.youtube) && ep.youtube!.playlist?.name !== playlistName(ep, cfg);
}

/** Playlist name for one series: configured in Settings, or default. */
export function seriesPlaylist(series: string, cfg: AppConfig = loadConfig()): string {
  const custom = cfg.series.find((s) => s.id === series)?.playlist?.trim();
  if (custom) return custom;
  if (series === 'hafalan') return 'Hafalan';
  if (series === 'asbabun-nuzul') return 'Asbabun Nuzul';
  return 'Obrolan Islami Anak';
}

export function saveConfig(cfg: AppConfig) {
  writeJsonAtomic(path.join(rootDir(), 'kantor.config.json'), cfg);
}

/**
 * Write JSON via a temp file + rename, so a process reading at the same moment (the dashboard while
 * an agent saves, or vice versa) never sees a half-written file. The temp name is per-process so
 * concurrent writers don't clobber each other's temp file.
 */
export function writeJsonAtomic(file: string, data: unknown) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, file);
}

function fileOf(id: string) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`ID episode tidak valid: ${id}`);
  return path.join(ensure(paths.episodes()), `${id}.json`);
}

export function listEpisodes(): Episode[] {
  const dir = ensure(paths.episodes());
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Episode)
    .sort((a, b) => b.modified.localeCompare(a.modified));
}

export function getEpisode(id: string): Episode {
  const f = fileOf(id);
  if (!fs.existsSync(f)) throw new Error(`Episode ${id} tidak ditemukan`);
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

/** Statuses shown in the board's Archive column; only these episodes may be deleted. */
export const ARCHIVE_STATUSES: EpisodeStatus[] = ['rejected', 'error'];

/** Why this archived or drafted episode can't be deleted (empty = it can). */
export function deleteBlockers(ep: Episode, all: Episode[] = listEpisodes()): string[] {
  const why: string[] = [];
  if (!ARCHIVE_STATUSES.includes(ep.status) && !ep.draftedAt) why.push('hanya episode di Draft atau Arsip (ditolak / error) yang bisa dihapus');
  if (BUSY_STATUSES.includes(ep.status)) why.push('episode sedang dikerjakan; tunggu sampai selesai');
  if (ep.youtube?.videoId) why.push('videonya pernah diupload ke YouTube, jadi datanya tetap disimpan');
  const shorts = all.filter((e) => e.source?.id === ep.id);
  if (shorts.length) why.push(`masih punya ${shorts.length} Shorts turunan; hapus Shorts-nya dulu`);
  return why;
}

/**
 * Permanently delete an archived or drafted episode with its recordings, renders, illustrations and logs, and drop
 * links to it from other episodes (twin, Shorts list of its source). Throws when deleteBlockers() says no.
 */
export function deleteEpisode(id: string): number {
  const ep = getEpisode(id);
  const all = listEpisodes();
  const why = deleteBlockers(ep, all);
  if (why.length) throw new Error(`Episode tidak bisa dihapus: ${why.join('; ')}`);

  for (const other of all) {
    if (other.id === id || (other.twin !== id && !other.derivatives?.includes(id))) continue;
    updateEpisode(other.id, (e) => {
      if (e.twin === id) e.twin = undefined;
      if (e.derivatives) e.derivatives = e.derivatives.filter((d) => d !== id);
    });
  }
  // files named after the episode: <id>.json/.mp4/.png/.log…, <id>-adegan-…, <id>-ai.running …
  const mine = (f: string) => f.startsWith(`${id}.`) || f.startsWith(`${id}-`);
  const dirs = [paths.renders(), paths.audio(), path.join(paths.videoPkg(), 'public', 'ilustrasi'), paths.logs()];
  let removed = 0;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(mine)) {
      fs.rmSync(path.join(dir, f), { force: true });
      removed++;
    }
  }
  fs.rmSync(fileOf(id));
  return removed + 1;
}

export function saveEpisode(ep: Episode): Episode {
  ep.modified = new Date().toISOString();
  writeJsonAtomic(fileOf(ep.id), ep);
  return ep;
}

export function updateEpisode(id: string, fn: (ep: Episode) => void): Episode {
  const ep = getEpisode(id);
  fn(ep);
  return saveEpisode(ep);
}

export function setStatus(id: string, status: EpisodeStatus, by: string, message?: string): Episode {
  const ep = updateEpisode(id, (e) => {
    e.status = status;
    e.statusNote = message;
    e.log.push({ time: new Date().toISOString(), by, message: message ?? `Status → ${status}` });
  });
  // a job that failed shows up in the dashboard's notifications
  if (status === 'error') notify({ title: `Gagal: ${episodeTitle(ep)}`, message: message ?? 'Proses berhenti dengan error', link: `/episode/${id}` });
  return ep;
}

/** The title an episode is known by: its YouTube title, else its script's, else the idea's. */
export function episodeTitle(ep: Episode): string {
  return ep.metadata?.title ?? ep.script?.title ?? ep.idea.title;
}

export function addLog(id: string, by: string, message: string) {
  updateEpisode(id, (ep) => {
    ep.log.push({ time: new Date().toISOString(), by, message });
  });
}

function slug(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/**
 * YouTube chapter list ("0:00 Title" per line) for a rendered compilation, or undefined when YouTube would
 * not show chapters (needs at least 3, the first at 0:00, each at least 10 seconds long).
 */
export function compilationChapters(ep: Episode): string | undefined {
  const items = ep.compilation?.items ?? [];
  if (items.length < 3 || items.some((x) => x.start === undefined) || items[0].start !== 0) return undefined;
  if (items.some((x, i) => i > 0 && x.start! - items[i - 1].start! < 10)) return undefined;
  const time = (s: number) => {
    const t = Math.floor(s);
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const sec = String(t % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  };
  return items.map((x) => `${time(x.start!)} ${x.title}`).join('\n');
}

/** Description with the chapter list placed after the first paragraph (replacing an older list). */
export function withChapters(description: string, chapters: string | undefined): string {
  const marker = 'Daftar isi:';
  const paragraphs = description
    .trim()
    .split(/\n\s*\n/)
    .filter((p) => !p.trim().startsWith(marker));
  if (chapters) paragraphs.splice(1, 0, `${marker}\n${chapters}`);
  return paragraphs.join('\n\n');
}

export function createEpisodeFromIdea(idea: Idea, by = 'riset'): Episode {
  const now = new Date().toISOString();
  const id = `${slug(idea.title) || 'episode'}-${crypto.randomBytes(2).toString('hex')}`;
  return saveEpisode({
    id,
    created: now,
    modified: now,
    status: 'idea',
    idea,
    revisionCount: 0,
    log: [{ time: now, by, message: 'Ide dibuat' }],
  });
}

export function writeDated(dir: string, prefix: string, content: string): string {
  ensure(dir);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  const f = path.join(dir, `${prefix}-${stamp}.md`);
  fs.writeFileSync(f, content);
  return f;
}

export function latestFile(dir: string): { file: string; isi: string } | undefined {
  if (!fs.existsSync(dir)) return undefined;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  const last = files.at(-1);
  if (!last) return undefined;
  const file = path.join(dir, last);
  return { file, isi: fs.readFileSync(file, 'utf8') };
}

export { ensure as ensureDir };

// ---- Busy markers for non-episode work (research/reports) that is running ----
const markerFile = (name: string) => path.join(ensure(paths.logs()), `${name}.running`);

export function markBusy(name: string) {
  fs.writeFileSync(markerFile(name), String(process.pid));
}

/** Marker of the job splitting a video into Shorts. */
export const shortsSplitMarker = (episodeId: string) => `shorts-${episodeId}`;

/** Marker for an episode's optional AI helper job (AI voice, illustrations, fixing one scene): one at a time. */
export const aiJobMarker = (episodeId: string) => `${episodeId}-ai`;

/** AI helper jobs that work on one scene at a time and show which one on the episode page. */
export type SceneJob = 'suara-ai' | 'revisi-adegan' | 'bacaan-qari';
/** A progress file without a running worker (crashed, or not started yet) counts for at most this long. */
const SCENE_JOB_GRACE_MS = 60_000;

/** Which scene (0-based) a job is working on for an episode; written when the button is clicked. */
const sceneJobFile = (episodeId: string, job: SceneJob) => path.join(ensure(paths.logs()), `${episodeId}-${job}.json`);

export function setSceneJobProgress(episodeId: string, job: SceneJob, scene: number | null) {
  if (scene === null) fs.rmSync(sceneJobFile(episodeId, job), { force: true });
  else fs.writeFileSync(sceneJobFile(episodeId, job), JSON.stringify({ scene, at: Date.now() }));
}

/**
 * Scene a job is working on right now, or undefined. The file is written by the dashboard the moment the
 * button is clicked (before the worker has started), so it also counts for a short while without a running
 * worker; a stale file left by a crashed worker is ignored after a minute.
 */
export function sceneJobInProgress(episodeId: string, job: SceneJob): number | undefined {
  const file = sceneJobFile(episodeId, job);
  if (!fs.existsSync(file)) return undefined;
  let progress: { scene: number; at: number };
  try {
    progress = JSON.parse(fs.readFileSync(file, 'utf8')) as { scene: number; at: number };
  } catch (error) {
    // read while being written: treat as no job this time, the page refreshes again in a few seconds
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
  return isBusy(aiJobMarker(episodeId)) || Date.now() - progress.at < SCENE_JOB_GRACE_MS ? progress.scene : undefined;
}

export const setAiVoiceProgress = (episodeId: string, scene: number | null) => setSceneJobProgress(episodeId, 'suara-ai', scene);
export const aiVoiceInProgress = (episodeId: string) => sceneJobInProgress(episodeId, 'suara-ai');
/** Verse (0-based slot) being filled with the qari's reading, from the click until the last verse is stored. */
export const setQariProgress = (episodeId: string, verse: number | null) => setSceneJobProgress(episodeId, 'bacaan-qari', verse);
export const qariInProgress = (episodeId: string) => sceneJobInProgress(episodeId, 'bacaan-qari');
/** Scene (0-based) the Director is fixing at the owner's request, until its preview is rendered. */
export const setSceneRevisionProgress = (episodeId: string, scene: number | null) => setSceneJobProgress(episodeId, 'revisi-adegan', scene);
export const sceneRevisionInProgress = (episodeId: string) => sceneJobInProgress(episodeId, 'revisi-adegan');

export function markDone(name: string) {
  fs.rmSync(markerFile(name), { force: true });
}

/** A job marked by the dashboard counts as running this long before its worker has taken over the marker. */
const STARTING_GRACE_MS = 60_000;
const STARTING_PREFIX = 'starting:';

/**
 * Mark a job as running the moment the owner starts it, before its worker process is up (which then
 * overwrites the marker with its own pid). If the worker never starts, the marker expires after a minute.
 */
export function markStarting(name: string) {
  fs.writeFileSync(markerFile(name), `${STARTING_PREFIX}${Date.now()}`);
}

export function isBusy(name: string): boolean {
  const f = markerFile(name);
  if (!fs.existsSync(f)) return false;
  const content = fs.readFileSync(f, 'utf8');
  if (content.startsWith(STARTING_PREFIX)) {
    if (Date.now() - Number(content.slice(STARTING_PREFIX.length)) < STARTING_GRACE_MS) return true;
    fs.rmSync(f, { force: true });
    return false;
  }
  const pid = Number(content);
  try {
    process.kill(pid, 0); // Check if process still alive
    return true;
  } catch {
    fs.rmSync(f, { force: true });
    return false;
  }
}

// ---- Channel owner conversation with each agent (data/chat/<agent>.json) ----
const chatFile = (agent: ChatAgent) => path.join(ensure(paths.chat()), `${agent}.json`);

export function readChat(agent: ChatAgent): ChatMessage[] {
  const f = chatFile(agent);
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as ChatMessage[]) : [];
}

export function addChatMessage(agent: ChatAgent, message: Omit<ChatMessage, 'time'>): ChatMessage {
  const newMsg = { time: new Date().toISOString(), ...message };
  writeJsonAtomic(chatFile(agent), [...readChat(agent), newMsg]);
  return newMsg;
}

export function deleteChat(agent: ChatAgent) {
  fs.rmSync(chatFile(agent), { force: true });
}
