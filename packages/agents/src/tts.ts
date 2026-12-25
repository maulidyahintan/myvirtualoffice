// Suara AI gratis: Gemini TTS lewat API key Google AI Studio. Dipakai dengan proyek TANPA akun penagihan,
// jadi tidak pernah ada biaya — kalau jatah gratis habis, Google menolak (429) dan adegan sisanya
// direkam sendiri oleh pemilik channel.
import {
  AI_VOICE_KEY_ENV,
  AI_VOICE_MODELS,
  aiVoiceKeys,
  DEFAULT_JOURNEY_VOICE,
  JOURNEY_VOICES,
  JOURNEY_AI_VOICE_MODELS,
  aiVoiceFor,
  aiVoicePrompt,
  aiVoiceModelLabel,
  aiVoiceModelOrder,
  aiVoiceUsage,
  duplicateAiVoiceKeys,
  loadConfig,
  quotaResetText,
  saveAiVoiceUsage,
  type AiVoiceAccount,
  type AiVoiceKey,
  type JourneyVoiceGender,
  type Speaker,
} from '@kantor/shared';

const MODELS = AI_VOICE_MODELS;
const SAMPLE_RATE = 24_000;
const WAV_HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;

/** Free quota used up (for today) or the key is not allowed to use TTS: stop and record by hand. */
export class AiVoiceUnavailable extends Error {}

/**
 * Why a reply came without sound, for the owner: not the daily quota (that has its own message with the refill
 * time), but Google's model answering empty; usually fine on a later try or with slightly changed words.
 */
export function noAudioMessage(finishReason?: string): string {
  const reason = finishReason && finishReason !== 'STOP' ? ` (alasan dari Google: ${finishReason})` : '';
  return `Google membalas tanpa suara, sudah dicoba ${NO_AUDIO_RETRIES + 1} kali${reason}. Ini bukan karena jatah habis; biasanya berhasil kalau dicoba lagi beberapa menit kemudian, atau ubah sedikit kalimat adegannya`;
}

/** This key has no free quota (left) today: a backup key, if any, takes over. */
class AiVoiceKeyUsedUp extends AiVoiceUnavailable {}

/** Google's refusal of a project that may only use the paid tier. */
const NO_FREE_TIER = /free tier is not available/i;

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

/** Who speaks: the Gemini voice on each model and the way of speaking. */
export interface VoiceSpec {
  voiceFor: (model: string) => string;
  style: string;
}

interface SpeakOptions {
  /** Keeps a video on the model its other AI voices came from (see `speak`). */
  episodeModel?: string;
  /** A mood on top of the usual style. */
  tone?: string;
  /** Which Google AI Studio key (and its own daily quota) speaks. */
  account?: AiVoiceAccount;
  /** The free models to try, preferred first (default: the newest first). */
  models?: readonly string[];
}

/**
 * Speak one scene's narration in the speaker's voice as a WAV file. `episodeModel` keeps an episode on the
 * model its other AI voices came from: when that model is used up, it waits instead of switching voice.
 * `tone` is the scene's mood (e.g. "ketakutan") on top of the speaker's usual style.
 */
export async function speak(text: string, speaker: Speaker, episodeModel?: string, tone?: string): Promise<SpokenVoice> {
  const voice: VoiceSpec = { voiceFor: (model) => aiVoiceFor(speaker, model).voice, style: aiVoiceFor(speaker, AI_VOICE_MODELS[0]).style };
  return speakAs(text, voice, { episodeModel, tone, account: 'channel' });
}

/** One tasnie.journey beat in the post's calm adult voice (a woman's or a man's), on the journey's own key and quota. */
export async function speakJourney(text: string, postModel?: string, gender: JourneyVoiceGender = DEFAULT_JOURNEY_VOICE): Promise<SpokenVoice> {
  const { name, style } = JOURNEY_VOICES[gender];
  return speakAs(text, { voiceFor: () => name, style }, { episodeModel: postModel, account: 'journey', models: JOURNEY_AI_VOICE_MODELS });
}

/**
 * Speak `text` with `voice` on the account's keys: the main key first, and when its free quota is used up for
 * today, the backup keys in order. The voice stays the same across keys (same model, same Gemini voice).
 */
export async function speakAs(text: string, voice: VoiceSpec, options: SpeakOptions = {}): Promise<SpokenVoice> {
  const account = options.account ?? 'channel';
  const keys = aiVoiceKeys(account);
  if (!keys.length) throw new AiVoiceUnavailable(noKeyMessage(account));
  let usedUp: AiVoiceKeyUsedUp | undefined;
  for (const key of keys) {
    try {
      return await speakWithKey(text, voice, key, { ...options, account });
    } catch (error) {
      if (!(error instanceof AiVoiceKeyUsedUp)) throw error;
      usedUp = error;
    }
  }
  const tried = keys.length > 1 ? `Semua ${keys.length} kunci Gemini sudah habis jatahnya. ` : '';
  throw new AiVoiceUnavailable(`${tried}${usedUp?.message ?? ''}`);
}

/** Why an account has no key to speak with: none filled in, or only one that belongs to another account. */
function noKeyMessage(account: AiVoiceAccount): string {
  const duplicate = duplicateAiVoiceKeys().find((key) => key.account === account);
  if (duplicate) return `${duplicate.env} di .env isinya sama dengan ${duplicate.sameAs}; isi dengan kunci dari proyek Google AI Studio lain`;
  return `${AI_VOICE_KEY_ENV[account]} belum diisi di .env`;
}

/** Speak on one key, trying the free models best first; throws AiVoiceKeyUsedUp when this key is done for today. */
async function speakWithKey(text: string, voice: VoiceSpec, { key, slot, env }: AiVoiceKey, { episodeModel, tone, account = 'channel', models: modelOrder = MODELS }: SpeakOptions): Promise<SpokenVoice> {
  const usage = aiVoiceUsage(new Date(), account, slot);
  if (usage.exhaustedAt) throw new AiVoiceKeyUsedUp(`Jatah suara AI gratis hari ini sudah habis; terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`);

  const forced = process.env.GEMINI_TTS_MODEL?.trim();
  const models = aiVoiceModelOrder(modelOrder, { exhausted: usage.exhaustedModels, forced, episodeModel });
  if (!models.length && episodeModel) {
    throw new AiVoiceKeyUsedUp(
      `Episode ini sudah memakai suara ${aiVoiceModelLabel(episodeModel)}, dan jatahnya habis hari ini; supaya suaranya tidak tercampur, lanjutkan setelah terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`,
    );
  }
  const bodyFor = (model: string) =>
    JSON.stringify({
      contents: [{ parts: [{ text: aiVoicePrompt(voice.style, spoken(text), tone) }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice.voiceFor(model) } } } },
    });
  const usageNow = () => aiVoiceUsage(new Date(), account, slot);
  const saveUsage = (next: Parameters<typeof saveAiVoiceUsage>[0]) => saveAiVoiceUsage(next, account, slot);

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
        const data = JSON.parse(raw) as { candidates?: { finishReason?: string; content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
        const b64 = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
        if (!b64) {
          if (attempt < NO_AUDIO_RETRIES) continue;
          throw new AiVoiceUnavailable(noAudioMessage(data.candidates?.[0]?.finishReason));
        }
        const now = usageNow();
        const modelRequests = { ...now.modelRequests, [model]: (now.modelRequests?.[model] ?? 0) + 1 };
        saveUsage({ ...now, model, modelRequests, requests: now.requests + 1, characters: now.characters + text.length });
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
          const now = usageNow();
          saveUsage({ ...now, exhaustedModels: [...(now.exhaustedModels ?? []), model] });
          break;
        }
        throw new AiVoiceUnavailable('Suara AI sedang dibatasi Google (terlalu banyak permintaan per menit); coba lagi sebentar lagi');
      }
      if (res.status === 400 || res.status === 403) {
        // only this key's project is refused, so another key can still speak
        if (NO_FREE_TIER.test(raw)) throw new AiVoiceKeyUsedUp(`Proyek Google untuk ${env} tidak mendapat jatah gratis; ganti dengan kunci dari proyek lain`);
        const msg = (raw.match(/"message":\s*"([^"]+)"/)?.[1] ?? raw).slice(0, 200);
        throw new AiVoiceUnavailable(`Suara AI ditolak Google: ${msg}`);
      }
      throw new Error(`Suara AI gagal (${res.status}): ${raw.slice(0, 200)}`);
    }
  }
  const exhausted = usageNow().exhaustedModels ?? [];
  if (episodeModel && exhausted.includes(episodeModel)) {
    throw new AiVoiceKeyUsedUp(`Jatah suara ${aiVoiceModelLabel(episodeModel)} habis hari ini; supaya suara episode ini tidak tercampur, lanjutkan setelah terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`);
  }
  // only when every model is used up is the whole day done (one used-up model still leaves the other)
  if (modelOrder.every((model) => exhausted.includes(model))) {
    saveUsage({ ...usageNow(), exhaustedAt: new Date().toISOString() });
    throw new AiVoiceKeyUsedUp(`Jatah suara AI gratis hari ini sudah habis (±10 adegan per model per hari); terisi lagi ${quotaResetText(new Date(), loadConfig().timeZone)}`);
  }
  throw new AiVoiceUnavailable('Model suara AI tidak tersedia untuk API key ini');
}
