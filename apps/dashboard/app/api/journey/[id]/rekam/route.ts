import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  JOURNEY_RECORDING_EXTENSIONS,
  JOURNEY_RECORDING_MAX_BYTES,
  JOURNEY_RECORDING_MIN_SECONDS,
  canRecordJourney,
  getJourneyPost,
  isBusy,
  isJourneyRecordingName,
  journeyFilesDir,
  journeyRecordingDecodeArgs,
  journeyRecordingFile,
  journeyRecordingFinishArgs,
  setBeatRecording,
  speechWindow,
  updateJourneyPost,
  wavDurationSeconds,
} from '@kantor/shared';
import { runFfmpeg } from '@/lib/ffmpeg';

const BYTES_PER_MB = 1_000_000;

const refuse = (error: string, status = 400) => Response.json({ error }, { status });

/** A unique path in the system's temporary folder. */
const tempPath = (suffix: string) => path.join(os.tmpdir(), `kantor-journey-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${suffix}`);

/**
 * Turn the owner's take into the reel's voice format (see journeyRecording): decode, find the words, trim the
 * silence around them and even the loudness. Answers the finished WAV, or why the take cannot be used.
 */
async function finishTake(take: File): Promise<{ wav: Buffer } | { error: string }> {
  const input = tempPath(path.extname(take.name).toLowerCase());
  const raw = tempPath('-raw.wav');
  const output = tempPath('.wav');
  try {
    fs.writeFileSync(input, Buffer.from(await take.arrayBuffer()));
    const silenceLog = await runFfmpeg(journeyRecordingDecodeArgs(input, raw));
    const words = speechWindow(silenceLog, wavDurationSeconds(fs.readFileSync(raw)));
    if (!words || words.end - words.start < JOURNEY_RECORDING_MIN_SECONDS) {
      return { error: 'Rekamannya hening (mikrofon tidak menangkap suara). Cek mikrofon, lalu rekam ulang.' };
    }
    await runFfmpeg(journeyRecordingFinishArgs(raw, output, words));
    return { wav: fs.readFileSync(output) };
  } finally {
    for (const file of [input, raw, output]) fs.rmSync(file, { force: true });
  }
}

/** Why the upload cannot be taken for this post and beat, or the take itself. */
function checkUpload(form: FormData, beats: number): { take: File; index: number } | { error: string } {
  const index = Number(form.get('beat'));
  if (!Number.isInteger(index) || index < 0 || index >= beats) return { error: 'Nomor beat tidak valid' };
  const take = form.get('audio');
  if (!(take instanceof File) || !take.size) return { error: 'File rekaman kosong' };
  if (take.size > JOURNEY_RECORDING_MAX_BYTES) return { error: `Rekaman terlalu besar (maks. ${JOURNEY_RECORDING_MAX_BYTES / BYTES_PER_MB} MB untuk satu beat)` };
  if (!isJourneyRecordingName(take.name)) return { error: `${take.name}: format harus salah satu dari ${JOURNEY_RECORDING_EXTENSIONS.join(', ')}` };
  return { take, index };
}

// The owner's own voice for one beat of a tasnie.journey post (form: beat = 0-based index, audio = the take). Saved
// as the beat's voice in place of the AI voice, so a post can be made when the AI voice quota has run out.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const post = getJourneyPost(id);
  if (!post) return refuse('Postingan tidak ditemukan', 404);
  if (!canRecordJourney(post, isBusy(`journey-${id}`))) return refuse('Postingan ini sedang dikerjakan atau belum bisa direkam', 409);

  const upload = checkUpload(await req.formData(), post.script!.beats.length);
  if ('error' in upload) return refuse(upload.error);

  let finished: Awaited<ReturnType<typeof finishTake>>;
  try {
    finished = await finishTake(upload.take);
  } catch (error) {
    console.error(`Rekaman journey ${id} beat ${upload.index + 1} gagal diolah:`, error);
    return refuse('Rekaman tidak bisa diolah. Coba rekam ulang atau pakai format lain.', 500);
  }
  if ('error' in finished) return refuse(finished.error);

  const dir = journeyFilesDir(id);
  const file = journeyRecordingFile(upload.index, Date.now());
  fs.writeFileSync(path.join(dir, file), finished.wav);
  const seconds = wavDurationSeconds(finished.wav);
  let replaced: string | undefined;
  updateJourneyPost(id, (p) => {
    replaced = setBeatRecording(p, upload.index, file, seconds);
    p.log.push({ time: new Date().toISOString(), by: 'pemilik', message: `Suara beat ${upload.index + 1} direkam sendiri (${seconds.toFixed(1)} dtk)` });
  });
  if (replaced) fs.rmSync(path.join(dir, path.basename(replaced)), { force: true });
  return Response.json({ ok: true, file, seconds });
}
