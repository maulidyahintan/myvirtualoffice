import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-voice-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ maxAutoRevisions: 2, timeZone: 'Asia/Jakarta' }));

const speakJourney = vi.fn();
vi.mock('./tts.ts', async (original) => ({ ...(await original<typeof import('./tts.ts')>()), speakJourney: (...args: unknown[]) => speakJourney(...args) }));

const { voiceJourney } = await import('./journeyVoice.ts');
const { AiVoiceUnavailable, wav } = await import('./tts.ts');
const { getJourneyPost, saveJourneyPost } = await import('@kantor/shared');
type JourneyPost = import('@kantor/shared').JourneyPost;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

/** One second of silence as Gemini returns it (24 kHz, 16-bit mono). */
const SAMPLES_PER_SECOND = 24_000;
const BYTES_PER_SAMPLE = 2;
const oneSecond = () => wav(Buffer.alloc(SAMPLES_PER_SECOND * BYTES_PER_SAMPLE));

function post(id: string, beats = 3): JourneyPost {
  return {
    id,
    status: 'needs_script_approval',
    created: '2026-12-16T01:00:00Z',
    updated: '2026-12-16T01:00:00Z',
    idea: { theme: 'lelah', feeling: 'capek', angle: 'Maryam', evidence: 'QS. Maryam: 23' },
    script: {
      title: 'Lelah',
      beats: Array.from({ length: beats }, (_, i) => ({ kind: 'story' as const, narration: `kalimat ${i + 1}`, onScreen: `layar ${i + 1}` })),
      evidences: [{ text: 'Maryam', source: 'QS. Maryam: 23' }],
      slides: [],
      caption: '',
      hashtags: [],
      shortTitle: '',
    },
    log: [],
  };
}

beforeEach(() => speakJourney.mockReset());

describe('voiceJourney', () => {
  it('voices every beat, records its length and the model, then goes on to rendering', async () => {
    saveJourneyPost(post('journey-v1'));
    speakJourney.mockResolvedValue({ audio: oneSecond(), model: 'gemini-x' });

    const done = await voiceJourney('journey-v1');

    expect(done.status).toBe('rendering');
    expect(done.audioSeconds).toEqual([1, 1, 1]);
    expect(done.voiceModel).toBe('gemini-x');
    expect(speakJourney.mock.calls.map(([text]) => text)).toEqual(['kalimat 1', 'kalimat 2', 'kalimat 3']);
    for (const file of done.audio!) expect(fs.existsSync(path.join(root, 'data', 'journey', 'journey-v1', file!))).toBe(true);
  });

  it('stops with the reason when the quota runs out and keeps the beats already voiced', async () => {
    saveJourneyPost(post('journey-v2'));
    speakJourney.mockResolvedValueOnce({ audio: oneSecond(), model: 'gemini-x' }).mockRejectedValueOnce(new AiVoiceUnavailable('Jatah habis'));

    const stopped = await voiceJourney('journey-v2');

    expect(stopped.status).toBe('failed');
    expect(stopped.note).toBe('Suara berhenti di beat 2: Jatah habis');
    expect(stopped.audio?.[0]).toBeTruthy();
    expect(stopped.audio?.[1]).toBeNull();
  });

  it('continues where it stopped, in the same voice model', async () => {
    saveJourneyPost(post('journey-v3'));
    speakJourney.mockResolvedValueOnce({ audio: oneSecond(), model: 'gemini-x' }).mockRejectedValueOnce(new Error('jaringan putus'));
    expect((await voiceJourney('journey-v3')).note).toContain('beat 2 gagal: jaringan putus');

    speakJourney.mockReset();
    speakJourney.mockResolvedValue({ audio: oneSecond(), model: 'gemini-x' });
    const done = await voiceJourney('journey-v3');

    expect(done.status).toBe('rendering');
    expect(speakJourney.mock.calls).toEqual([
      ['kalimat 2', 'gemini-x', 'female'],
      ['kalimat 3', 'gemini-x', 'female'],
    ]);
    expect(getJourneyPost('journey-v3')?.audio?.every(Boolean)).toBe(true);
  });

  it("speaks in the man's voice when the script chose it", async () => {
    const base = post('journey-v5');
    saveJourneyPost({ ...base, script: { ...base.script!, voice: 'male' } });
    speakJourney.mockReset();
    speakJourney.mockResolvedValue({ audio: oneSecond(), model: 'gemini-x' });

    await voiceJourney('journey-v5');

    expect(speakJourney.mock.calls.every((call) => call[2] === 'male')).toBe(true);
  });

  it('refuses a post without a script', async () => {
    saveJourneyPost({ ...post('journey-v4'), script: undefined });
    await expect(voiceJourney('journey-v4')).rejects.toThrow('belum punya naskah');
  });
});
