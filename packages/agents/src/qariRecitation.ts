// Fill a memorization video's empty verse slots with the qari's recording (EveryAyah). The files are stored like
// the owner's uploads, so the render still gives them the children's voice effect.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  QARIS,
  QARI_STARTED_PREFIX,
  QARI_STOPPED_PREFIX,
  addLog,
  ensureDir,
  getEpisode,
  loadConfig,
  paths,
  qariFileMarker,
  qariRepeatFilter,
  qariUnavailableReason,
  qariVerseUrl,
  setQariProgress,
  suggestedQari,
  updateEpisode,
  versesWithoutRecording,
  type QariId,
} from '@kantor/shared';
import { ffmpeg } from './render.ts';

const LOG_AUTHOR = 'pengisi-suara';
const DOWNLOAD_TIMEOUT_MS = 30_000;

/** Download one verse's MP3; throws with the verse in the message when the server refuses. */
export async function downloadQariVerse(surah: number, verse: number, qari: QariId): Promise<Buffer> {
  const url = qariVerseUrl(surah, verse, qari);
  const res = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Bacaan ${surah}:${verse} gagal diunduh (HTTP ${res.status})`);
  const audio = Buffer.from(await res.arrayBuffer());
  if (!audio.length) throw new Error(`Bacaan ${surah}:${verse} kosong`);
  return audio;
}

/** The reading repeated `times` times with a gap after each, as WAV; the MP3 itself when read once. */
async function repeatedReading(mp3: Buffer, times: number): Promise<{ audio: Buffer; extension: string }> {
  const filter = qariRepeatFilter(times);
  if (!filter) return { audio: mp3, extension: '.mp3' };
  const tag = `qari-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const input = path.join(os.tmpdir(), `${tag}.mp3`);
  const output = path.join(os.tmpdir(), `${tag}.wav`);
  fs.writeFileSync(input, mp3);
  try {
    const inputs = Array.from({ length: times }, () => ['-i', input]).flat();
    const out = await ffmpeg(['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '[out]', output]);
    // Remotion's ffmpeg wrapper does not fail on errors, so the output file is the proof
    if (!fs.existsSync(output)) throw new Error(`Bacaan gagal diulang ${times}x: ${out.slice(0, 200)}`);
    return { audio: fs.readFileSync(output), extension: '.wav' };
  } finally {
    fs.rmSync(input, { force: true });
    fs.rmSync(output, { force: true });
  }
}

/**
 * Put the qari's reading in every verse slot of a memorization episode that has no recording yet. Recordings
 * already there (the owner's own) are kept. Stops at the first failure and says so in the episode's log.
 * Without a qari the one already heard in the episode, or else the configured one, is used.
 * The page shows which verse is being fetched until this ends, however it ends.
 */
export async function fillQariRecitations(id: string, qari?: QariId): Promise<void> {
  try {
    await fillEmptyVerses(id, qari ?? suggestedQari(getEpisode(id), loadConfig()));
  } finally {
    setQariProgress(id, null);
  }
}

async function fillEmptyVerses(id: string, qari: QariId): Promise<void> {
  const ep = getEpisode(id);
  const say = (message: string) => addLog(id, LOG_AUTHOR, message);
  const reason = qariUnavailableReason(ep);
  if (reason) {
    say(`Bacaan qari tidak dipakai: ${reason}`);
    return;
  }
  const info = ep.idea.memorization!;
  const verses = ep.memorization!.verses;
  const targets = versesWithoutRecording(ep);
  if (!targets.length) {
    say('Semua ayat sudah ada suaranya');
    return;
  }
  say(`${QARI_STARTED_PREFIX} ${QARIS[qari].name} untuk ${targets.length} ayat`);
  const dir = ensureDir(paths.audio());
  let filled = 0;
  for (const i of targets) {
    setQariProgress(id, i);
    const number = verses[i].number;
    // the video shows the basmalah once, however often the verses are repeated
    const times = number === 0 ? 1 : info.repetitions;
    let reading: { audio: Buffer; extension: string };
    try {
      reading = await repeatedReading(await downloadQariVerse(info.surah, number, qari), times);
    } catch (error) {
      say(`${QARI_STOPPED_PREFIX} di ${number === 0 ? 'basmalah' : `ayat ${number}`}: ${error instanceof Error ? error.message : String(error)}`);
      break;
    }
    const name = `${id}-adegan-${i + 1}${qariFileMarker(qari)}${Date.now().toString(36)}${reading.extension}`;
    updateEpisode(id, (e) => {
      const count = e.memorization?.verses.length ?? 0;
      // an upload made meanwhile wins over the qari
      if (e.audioPerScene?.[i]) return;
      fs.writeFileSync(path.join(dir, name), reading.audio);
      e.audioPerScene = Array.from({ length: count }, (_, k) => e.audioPerScene?.[k] ?? null);
      e.audioPerScene[i] = `audio/${name}`;
      e.sceneOffsets = Array.from({ length: count }, (_, k) => e.sceneOffsets?.[k] ?? null);
      e.recordingMode = 'per-scene';
      // reading times are measured again at the next render
      if (e.memorization) e.memorization.segmentStarts = undefined;
    });
    filled++;
  }
  say(`${filled} ayat diisi bacaan ${QARIS[qari].name}; efek suara anak dipasang saat render`);
}
