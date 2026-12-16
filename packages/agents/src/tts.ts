// Suara AI gratis: Gemini TTS lewat API key Google AI Studio. Dipakai dengan proyek TANPA akun penagihan,
// jadi tidak pernah ada biaya — kalau jatah gratis habis, Google menolak (429) dan adegan sisanya
// direkam sendiri oleh pemilik channel.
import { AI_VOICE_MODELS, aiVoiceFor, aiVoicePrompt, aiVoiceModelLabel, aiVoiceModelOrder, aiVoiceUsage, loadConfig, quotaResetText, saveAiVoiceUsage, type Speaker } from '@kantor/shared';

const MODELS = AI_VOICE_MODELS;
const SAMPLE_RATE = 24_000;
const WAV_HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;

/** Free quota used up (for today) or the key is not allowed to use TTS: stop and record by hand. */
export class AiVoiceUnavailable extends Error {}

/** Text as it should be spoken: symbols the voice can't read are written out. */
function spoken(text: string): string {
  return text.replace(/ﷺ/g, "shallallahu 'alaihi wa sallam").replace(/\s+/g, ' ').trim();
}

/** WAV header around raw 16-bit mono PCM (what Gemini TTS returns). */
export function wav(pcm: Buffer): Buffer {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(SAMPLE_RATE, 24);
  h.writeUInt32LE(SAMPLE_RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** Length in seconds of a WAV made by `wav()` (16-bit mono at the Gemini sample rate). */
export function wavSeconds(file: Buffer): number {
  return Math.max(0, file.length - WAV_HEADER_BYTES) / (SAMPLE_RATE * BYTES_PER_SAMPLE);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Google now and then answers without any audio; asked once more it usually works (each try uses quota). */
const NO_AUDIO_RETRIES = 1;

/** A generated voice and the model that spoke it (the pitch to apply depends on it, see aiVoiceFor). */
export interface SpokenVoice {
  audio: Buffer;
  model: string;
}

/**
 * Speak one scene's narration in the speaker's voice as a WAV file. `episodeModel` keeps an episode on the
 * model its other AI voices came from: when that model is used up, it waits instead of switching voice.
 * `tone` is the scene's mood (e.g. "ketakutan") on top of the speaker's usual style.
 */
export async function speak(text: string, speaker: Speaker, episodeModel?: string, tone?: string): Promise<SpokenVoice> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new AiVoiceUnavailable('GEMINI_API_KEY belum diisi di .env');
  const usage = aiVoiceUsage();
  if (usage.exhaustedAt) throw new AiVoiceUnavailable(`Jatah suara AI gratis hari ini sudah habis; terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`);

  const forced = process.env.GEMINI_TTS_MODEL?.trim();
  const models = aiVoiceModelOrder(MODELS, { exhausted: usage.exhaustedModels, forced, episodeModel });
  if (!models.length && episodeModel) {
    throw new AiVoiceUnavailable(
      `Episode ini sudah memakai suara ${aiVoiceModelLabel(episodeModel)}, dan jatahnya habis hari ini; supaya suaranya tidak tercampur, lanjutkan setelah terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`,
    );
  }
  const bodyFor = (model: string) => {
    const { voice, style } = aiVoiceFor(speaker, model);
    return JSON.stringify({
      contents: [{ parts: [{ text: aiVoicePrompt(style, spoken(text), tone) }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    });
  };

  for (const model of models) {
    // per-minute limits are short waits; the daily limit means stop for today
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: bodyFor(model),
      });
      const raw = await res.text();
      if (res.ok) {
        const data = JSON.parse(raw) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
        const b64 = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
        if (!b64) {
          if (attempt < NO_AUDIO_RETRIES) continue;
          throw new AiVoiceUnavailable(`Google tidak mengirim suara (sudah dicoba ${NO_AUDIO_RETRIES + 1} kali); coba lagi sebentar lagi, atau ubah sedikit kalimat adegannya`);
        }
        const now = aiVoiceUsage();
        const modelRequests = { ...now.modelRequests, [model]: (now.modelRequests?.[model] ?? 0) + 1 };
        saveAiVoiceUsage({ ...now, model, modelRequests, requests: now.requests + 1, characters: now.characters + text.length });
        return { audio: wav(Buffer.from(b64, 'base64')), model };
      }
      if (res.status === 404) break; // model not available for this key → try the next one
      if (res.status === 429) {
        const perDay = /PerDay|per day|daily/i.test(raw);
        const wait = Number(raw.match(/"retryDelay":\s*"(\d+)s"/)?.[1] ?? 30);
        if (!perDay && attempt < 3 && wait <= 90) {
          await sleep((wait + 1) * 1000);
          continue;
        }
        if (perDay) {
          // this model is done for today; the next (older) model has its own free quota
          const now = aiVoiceUsage();
          saveAiVoiceUsage({ ...now, exhaustedModels: [...(now.exhaustedModels ?? []), model] });
          break;
        }
        throw new AiVoiceUnavailable('Suara AI sedang dibatasi Google (terlalu banyak permintaan per menit); coba lagi sebentar lagi');
      }
      if (res.status === 400 || res.status === 403) {
        const msg = (raw.match(/"message":\s*"([^"]+)"/)?.[1] ?? raw).slice(0, 200);
        throw new AiVoiceUnavailable(`Suara AI ditolak Google: ${msg}`);
      }
      throw new Error(`Suara AI gagal (${res.status}): ${raw.slice(0, 200)}`);
    }
  }
  const exhausted = aiVoiceUsage().exhaustedModels ?? [];
  if (episodeModel && exhausted.includes(episodeModel)) {
    throw new AiVoiceUnavailable(`Jatah suara ${aiVoiceModelLabel(episodeModel)} habis hari ini; supaya suara episode ini tidak tercampur, lanjutkan setelah terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`);
  }
  // only when every model is used up is the whole day done (one used-up model still leaves the other)
  if (MODELS.every((model) => exhausted.includes(model))) {
    saveAiVoiceUsage({ ...aiVoiceUsage(), exhaustedAt: new Date().toISOString() });
    throw new AiVoiceUnavailable(`Jatah suara AI gratis hari ini sudah habis (±10 adegan per model per hari); terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`);
  }
  throw new AiVoiceUnavailable('Model suara AI tidak tersedia untuk API key ini');
}
