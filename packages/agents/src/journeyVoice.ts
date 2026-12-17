// tasnie.journey voices: every beat is spoken by the post's calm AI voice (a woman's or a man's) on the journey's own Gemini key, one WAV per
// beat in the post's folder. Beats already voiced are kept, so a run stopped by the daily quota simply continues
// the next day.
import fs from 'node:fs';
import path from 'node:path';
import { getJourneyPost, journeyFilesDir, journeyVoiceGender, setJourneyStatus, updateJourneyPost, type JourneyPost } from '@kantor/shared';
import { AiVoiceUnavailable, speakJourney, wavSeconds } from './tts.ts';

/** The voice file of one beat (0-based), relative to the post's folder. */
export const beatVoiceFile = (index: number, now: number) => `suara-${index + 1}-${now.toString(36)}.wav`;

/**
 * Voice every beat that has no voice yet. Returns the post; its status is `rendering` when every beat is voiced,
 * or `failed` with the reason (e.g. the quota ran out) when some are left.
 */
export async function voiceJourney(id: string): Promise<JourneyPost> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Postingan journey ${id} belum punya naskah`);
  const beats = post.script.beats;
  const dir = journeyFilesDir(id);
  setJourneyStatus(id, 'voicing', 'pengisi-suara', 'Mengisi suara AI');

  for (const [i, beat] of beats.entries()) {
    const current = getJourneyPost(id)!;
    if (current.audio?.[i]) continue;
    let spoken;
    try {
      spoken = await speakJourney(beat.narration, current.voiceModel, journeyVoiceGender(post.script));
    } catch (error) {
      const reason = error instanceof AiVoiceUnavailable ? error.message : `beat ${i + 1} gagal: ${error instanceof Error ? error.message : String(error)}`;
      return setJourneyStatus(id, 'failed', 'pengisi-suara', `Suara berhenti di beat ${i + 1}: ${reason}`);
    }
    const file = beatVoiceFile(i, Date.now());
    fs.writeFileSync(path.join(dir, file), spoken.audio);
    updateJourneyPost(id, (p) => {
      p.audio = beats.map((_, k) => p.audio?.[k] ?? null);
      p.audioSeconds = beats.map((_, k) => p.audioSeconds?.[k] ?? null);
      p.audio[i] = file;
      p.audioSeconds[i] = wavSeconds(spoken.audio);
      p.voiceModel ??= spoken.model;
    });
  }
  return setJourneyStatus(id, 'rendering', 'pengisi-suara', `${beats.length} beat sudah bersuara`);
}
