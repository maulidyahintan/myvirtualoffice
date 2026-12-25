import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-tts-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const { speak, speakJourney, AiVoiceUnavailable } = await import('./tts.ts');
const { JOURNEY_VOICES } = await import('@kantor/shared');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const PCM_BYTES = 480;
const audioAnswer = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { data: Buffer.alloc(PCM_BYTES).toString('base64') } }] } }] }));
const usage = (file: string) => JSON.parse(fs.readFileSync(path.join(root, 'data', file), 'utf8'));
const fetchMock = vi.fn();
const { aiVoiceUsage, aiVoiceKeyEnv, MAX_AI_VOICE_KEYS } = await import('@kantor/shared');
const usage0 = () => aiVoiceUsage(new Date(), 'journey');

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset().mockImplementation(async () => audioAnswer());
  vi.stubEnv('GEMINI_API_KEY', 'channel-key');
  vi.stubEnv('GEMINI_API_KEY_JOURNEY', 'journey-key');
  vi.stubEnv('GEMINI_TTS_MODEL', '');
  // keep the owner's real backup keys out of the tests
  for (let slot = 2; slot <= MAX_AI_VOICE_KEYS; slot++) {
    vi.stubEnv(aiVoiceKeyEnv('journey', slot), '');
    vi.stubEnv(aiVoiceKeyEnv('channel', slot), '');
  }
  fs.rmSync(path.join(root, 'data'), { recursive: true, force: true });
  fs.mkdirSync(path.join(root, 'data'));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('speakJourney', () => {
  it("speaks with the journey's own key and voice, and counts on the journey's own quota", async () => {
    const spoken = await speakJourney('Kalau hari ini kamu lelah');

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['x-goog-api-key']).toBe('journey-key');
    expect(JSON.parse(init.body).generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName).toBe(JOURNEY_VOICES.female.name);
    expect(spoken.audio.length).toBe(44 + PCM_BYTES);
    expect(usage('suara-ai-journey.json').requests).toBe(1);
    expect(fs.existsSync(path.join(root, 'data', 'suara-ai.json'))).toBe(false);
  });

  it("speaks in the man's voice when the post asks for it", async () => {
    await speakJourney('teks', undefined, 'male');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName).toBe(JOURNEY_VOICES.male.name);
  });

  it('tries the model the owner chose the voice on first', async () => {
    const spoken = await speakJourney('teks');
    expect(fetchMock.mock.calls[0][0]).toContain('gemini-2.5-flash-preview-tts');
    expect(spoken.model).toBe('gemini-2.5-flash-preview-tts');
  });

  it('asks for the journey key when it is not set', async () => {
    vi.stubEnv('GEMINI_API_KEY_JOURNEY', '');
    await expect(speakJourney('teks')).rejects.toThrow(new AiVoiceUnavailable('GEMINI_API_KEY_JOURNEY belum diisi di .env'));
  });
});

describe("a journey key that repeats the children's key", () => {
  it("is refused instead of using the children's quota", async () => {
    vi.stubEnv('GEMINI_API_KEY_JOURNEY', 'channel-key');
    await expect(speakJourney('teks')).rejects.toThrow('GEMINI_API_KEY_JOURNEY di .env isinya sama dengan GEMINI_API_KEY');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('backup journey keys', () => {
  const dailyLimit = () => new Response(JSON.stringify({ error: { message: 'Quota exceeded for quota metric GenerateRequestsPerDayPerProjectPerModel-FreeTier' } }), { status: 429 });
  const keyOf = (call: unknown[]) => (call[1] as { headers: Record<string, string> }).headers['x-goog-api-key'];

  beforeEach(() => vi.stubEnv('GEMINI_API_KEY_JOURNEY_2', 'backup-key'));

  it('speaks with the backup key when the main key runs out today, counting on the backup quota', async () => {
    fetchMock.mockImplementation(async (_url: string, init: { headers: Record<string, string> }) => (init.headers['x-goog-api-key'] === 'journey-key' ? dailyLimit() : audioAnswer()));

    const spoken = await speakJourney('teks');

    expect(spoken.audio.length).toBe(44 + PCM_BYTES);
    expect(keyOf(fetchMock.mock.calls.at(-1)!)).toBe('backup-key');
    expect(usage('suara-ai-journey.json').exhaustedAt).toBeTruthy();
    expect(usage('suara-ai-journey-2.json').requests).toBe(1);
  });

  it('goes straight to the backup key once the main key is known to be used up', async () => {
    fs.writeFileSync(path.join(root, 'data', 'suara-ai-journey.json'), JSON.stringify({ ...usage0(), exhaustedAt: new Date().toISOString() }));

    await speakJourney('teks');

    expect(fetchMock.mock.calls.map(keyOf)).toEqual(['backup-key']);
  });

  it('says every key is used up when the backups run out too', async () => {
    fetchMock.mockImplementation(async () => dailyLimit());
    await expect(speakJourney('teks')).rejects.toThrow(/Semua 2 kunci Gemini sudah habis jatahnya/);
  });

  it('says an empty reply is not the quota, with Google\'s reason, after trying again', async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'OTHER', content: { parts: [] } }] })));

    await expect(speakJourney('Cukuplah Allah bagiku')).rejects.toThrow('bukan karena jatah habis');
    await expect(speakJourney('Cukuplah Allah bagiku')).rejects.toThrow('alasan dari Google: OTHER');
    expect(usage0().requests).toBe(0);
  });

  it('passes over a key whose project has no free tier', async () => {
    const noFreeTier = () => new Response(JSON.stringify({ error: { message: 'The Gemini API free tier is not available for this project.' } }), { status: 400 });
    fetchMock.mockImplementation(async (_url: string, init: { headers: Record<string, string> }) => (init.headers['x-goog-api-key'] === 'journey-key' ? noFreeTier() : audioAnswer()));

    await speakJourney('teks');

    expect(fetchMock.mock.calls.map(keyOf)).toEqual(['journey-key', 'backup-key']);
  });

  it('does not switch keys for a refusal that is not about quota', async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ error: { message: 'bad text' } }), { status: 400 }));
    await expect(speakJourney('teks')).rejects.toThrow('Suara AI ditolak Google: bad text');
    expect(fetchMock.mock.calls.map(keyOf)).toEqual(['journey-key']);
  });
});

describe('speak', () => {
  it("keeps the children's channel on its own key and quota", async () => {
    await speak('Halo adik-adik', 'narrator');

    expect(fetchMock.mock.calls[0][1].headers['x-goog-api-key']).toBe('channel-key');
    expect(usage('suara-ai.json').requests).toBe(1);
    expect(fs.existsSync(path.join(root, 'data', 'suara-ai-journey.json'))).toBe(false);
  });
});
