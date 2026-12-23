'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { nextBeatToRecord } from '@kantor/shared/journeyRecording';
import { renderJourneyRecordings } from '@/app/journey/actions';
import { pickRecordingFormat } from '@/lib/browserRecording';
import { voiceSummary } from '@/lib/journeyView';
import { SubmitButton } from './SubmitButton';

/** One beat as the studio shows it. */
export interface RecorderBeat {
  label: string;
  narration: string;
  onScreen: string;
  arabic?: string;
  /** Address of its current voice, when it has one. */
  voiceUrl?: string;
  /** Whether that voice is the owner's own recording (else the AI voice). */
  isOwn: boolean;
}

interface Take {
  blob: Blob;
  url: string;
  ext: string;
  seconds: number;
}

type Stage = 'idle' | 'recording' | 'saving';

const MS_PER_SECOND = 1000;
const TIMER_TICK_MS = 200;

/** The microphone, kept open between takes and released when the page closes. */
function useMicrophone() {
  const stream = useRef<MediaStream | null>(null);
  useEffect(() => () => stream.current?.getTracks().forEach((track) => track.stop()), []);
  return async () => {
    stream.current ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    return stream.current;
  };
}

/** Record a take: start() opens the microphone and records until stop(); the take comes back through onTake. */
function useTakeRecorder(onTake: (take: Take) => void, onError: (message: string) => void) {
  const openMicrophone = useMicrophone();
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => () => clearInterval(timer.current), []);

  async function start(): Promise<boolean> {
    let stream: MediaStream;
    try {
      stream = await openMicrophone();
    } catch (error) {
      console.warn('Mikrofon tidak bisa dibuka:', error);
      onError('Mikrofon tidak bisa dibuka. Izinkan akses mikrofon untuk localhost di browser.');
      return false;
    }
    const { mime, ext } = pickRecordingFormat((type) => MediaRecorder.isTypeSupported(type));
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    const startedAt = performance.now();
    rec.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    rec.onstop = () => {
      clearInterval(timer.current);
      const blob = new Blob(chunks, { type: rec.mimeType || mime });
      onTake({ blob, url: URL.createObjectURL(blob), ext, seconds: (performance.now() - startedAt) / MS_PER_SECOND });
    };
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    timer.current = window.setInterval(() => setSeconds((performance.now() - startedAt) / MS_PER_SECOND), TIMER_TICK_MS);
    return true;
  }

  function stop() {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }

  return { start, stop, seconds };
}

/** Send a take (recorded or picked from a file) as one beat's voice; answers why it failed, or nothing. */
async function saveTake(postId: string, beat: number, audio: Blob, name: string): Promise<string | undefined> {
  const form = new FormData();
  form.append('beat', String(beat));
  form.append('audio', audio, name);
  const response = await fetch(`/api/journey/${postId}/rekam`, { method: 'POST', body: form });
  if (response.ok) return undefined;
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  return body.error ?? `Gagal menyimpan (${response.status})`;
}

function BeatList({ beats, active, onPick, locked }: { beats: RecorderBeat[]; active: number; onPick: (index: number) => void; locked: boolean }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      {beats.map((beat, i) => (
        <button key={i} type="button" className={`studio-item${i === active ? ' aktif' : ''}`} onClick={() => onPick(i)} disabled={locked}>
          <span>{beat.voiceUrl ? (beat.isOwn ? '🎙️' : '🤖') : '⬜'}</span>
          <span className="studio-item-isi">
            <b>
              {i + 1}. {beat.label}
            </b>
            <span className="muted">{beat.narration}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function RenderPanel({ postId, beats }: { postId: string; beats: RecorderBeat[] }) {
  const summary = voiceSummary(beats);
  return (
    <form action={renderJourneyRecordings} className="stack" style={{ gap: 6, marginTop: 8 }}>
      <input type="hidden" name="id" value={postId} />
      {summary.isMixed ? (
        <span className="kecil peringatan">⚠️ {summary.ai} beat masih suara AI: suaranya akan berganti di tengah video. Sebaiknya rekam semua beat.</span>
      ) : null}
      <SubmitButton disabled={summary.missing > 0} teksProses="Memulai render…">
        🎬 {summary.missing ? `Render (kurang ${summary.missing} beat)` : 'Render dengan suara ini'}
      </SubmitButton>
      <span className="kecil muted">🎙️ = suaramu · 🤖 = suara AI · ⬜ = belum bersuara</span>
    </form>
  );
}

/**
 * The tasnie.journey recording studio: the owner reads each beat aloud, listens, and saves it as that beat's voice,
 * then renders the reel with them. For days the AI voice quota has run out.
 */
export function JourneyRecorder({ postId, beats }: { postId: string; beats: RecorderBeat[] }) {
  const router = useRouter();
  const voiced = beats.map((beat) => Boolean(beat.voiceUrl));
  const [active, setActive] = useState(() => nextBeatToRecord(voiced, -1));
  const [take, setTake] = useState<Take | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [message, setMessage] = useState('');
  const recorder = useTakeRecorder(
    (next) => {
      setTake(next);
      setStage('idle');
    },
    setMessage,
  );
  const beat = beats[active];

  function discardTake() {
    if (take) URL.revokeObjectURL(take.url);
    setTake(null);
  }

  async function record() {
    setMessage('');
    discardTake();
    if (await recorder.start()) setStage('recording');
  }

  async function save(audio: Blob, name: string) {
    setStage('saving');
    setMessage('');
    const problem = await saveTake(postId, active, audio, name);
    setStage('idle');
    if (problem) return setMessage(problem);
    discardTake();
    setActive(nextBeatToRecord(voiced.map((has, i) => has || i === active), active));
    router.refresh();
  }

  function pick(index: number) {
    discardTake();
    setMessage('');
    setActive(index);
  }

  // Space starts and stops a take, as in the episode studio
  const toggle = useRef<() => void>(() => undefined);
  toggle.current = () => {
    if (stage === 'idle') void record();
    else if (stage === 'recording') recorder.stop();
  };
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.code !== 'Space' || (event.target as HTMLElement).closest('input, textarea, button, select')) return;
      event.preventDefault();
      toggle.current();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="studio">
      <div className="panel stack" style={{ gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>
            {active + 1}. {beat.label}
          </b>
          <span className="kecil muted">
            {active + 1} / {beats.length}
          </span>
        </div>
        <div className="kecil muted">Di layar: {beat.onScreen}</div>
        {beat.arabic ? (
          <div className="kecil muted" dir="rtl" style={{ fontSize: 20 }}>
            {beat.arabic}
          </div>
        ) : null}
        <div className="studio-teks">{beat.narration}</div>
        {stage === 'recording' ? <div className="badge error">● REC {recorder.seconds.toFixed(1)} dtk</div> : null}

        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {stage === 'recording' ? (
            <button type="button" className="bahaya" onClick={recorder.stop}>
              ⏹ Berhenti
            </button>
          ) : (
            <button type="button" onClick={() => void record()} disabled={stage !== 'idle'}>
              ⏺ {take || beat.voiceUrl ? 'Rekam ulang' : 'Rekam'}
            </button>
          )}
          {take ? (
            <button type="button" onClick={() => void save(take.blob, `rekaman${take.ext}`)} disabled={stage !== 'idle'}>
              {stage === 'saving' ? 'Menyimpan…' : '💾 Simpan & lanjut'}
            </button>
          ) : null}
        </div>
        {take ? (
          <label className="kecil stack" style={{ gap: 4 }}>
            Rekaman baru ({take.seconds.toFixed(1)} dtk), belum disimpan:
            <audio controls src={take.url} />
          </label>
        ) : null}
        {beat.voiceUrl ? (
          <label className="kecil stack" style={{ gap: 4 }}>
            Suara tersimpan ({beat.isOwn ? 'suaramu' : 'suara AI'}):
            <audio controls preload="none" src={beat.voiceUrl} />
          </label>
        ) : null}
        <label className="kecil stack" style={{ gap: 4 }}>
          Atau upload rekaman dari HP untuk beat ini:
          <input
            type="file"
            accept="audio/*"
            disabled={stage !== 'idle'}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void save(file, file.name);
            }}
          />
        </label>
        {message ? <div className="peringatan kecil">{message}</div> : null}
        <div className="kecil muted">
          Satu rekaman = satu beat. Bacalah pelan dan tenang (jangan dipercepat). Tekan spasi untuk mulai/berhenti. Hening di awal & akhir dipotong
          otomatis dan volumenya disamakan dengan suara AI. Subtitle mengikuti jeda bicaramu.
        </div>
      </div>

      <div className="panel stack" style={{ gap: 6, alignSelf: 'start' }}>
        <b>
          Beat ({voiced.filter(Boolean).length}/{beats.length})
        </b>
        <BeatList beats={beats} active={active} onPick={pick} locked={stage !== 'idle'} />
        <RenderPanel postId={postId} beats={beats} />
      </div>
    </div>
  );
}
