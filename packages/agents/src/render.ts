// Video Creator bagian "mesin": render video & thumbnail dengan Remotion (gratis, di laptop).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { memorizationShortHook } from '@kantor/shared/shortsHook';
import { chapterStartsWithBridges, compilationBridges, COMPILATION_BRIDGE_SECONDS } from '@kantor/shared/compilationBridge';
import { SILENCE_FILTER, parseSilences } from './speechPauses.ts';
import { preparePaintedBackgrounds } from './paintBackgrounds.ts';
import {
  ensureDir,
  memorizationFilter,
  pitchFilter,
  FPS,
  introOutroFrames,
  sceneFrames,
  memorizationFrames,
  loadConfig,
  paths,
  memorizationSegments,
  sceneVoiceFilter,
  visualStyle,
  thumbnailPlan,
  updateEpisode,
  getEpisode,
  type CompilationItem,
  type Episode,
  type EpisodeVideoProps,
  type KnownKeys,
  type Format,
  type AppConfig,
  type VideoMusic,
  faceStyleOf,
  isPaintedBackgroundsOn,
  videoBackgrounds,
  type ThumbnailProps,
  type SpeechAlignment,
} from '@kantor/shared';

function jalankan(args: string[], onLine?: (s: string) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn('npx', ['--no-install', 'remotion', ...args], {
      cwd: paths.videoPkg(),
      shell: process.platform === 'win32',
      env: process.env,
    });
    const handle = (b: Buffer) => b.toString().split(/\r?\n/).filter(Boolean).forEach((l) => onLine?.(l));
    p.stdout.on('data', handle);
    p.stderr.on('data', handle);
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Remotion keluar dengan kode ${code}`))));
  });
}

/** Jalankan ffmpeg bawaan Remotion dan kembalikan seluruh output (stderr berisi hasil analisis). */
export function ffmpeg(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn('npx', ['--no-install', 'remotion', 'ffmpeg', ...args], {
      cwd: paths.videoPkg(),
      shell: process.platform === 'win32',
      env: process.env,
    });
    let out = '';
    p.stdout.on('data', (b: Buffer) => (out += b.toString()));
    p.stderr.on('data', (b: Buffer) => (out += b.toString()));
    p.on('error', reject);
    p.on('close', () => resolve(out));
  });
}

/**
 * Cari waktu mulai tiap bacaan di rekaman hafalan dengan mendeteksi jeda (hening).
 * Jeda terpanjang dianggap batas antar bacaan. Kembalikan undefined kalau jedanya
 * kurang dari jumlah bacaan (video lalu dibagi rata sesuai panjang ayat).
 */
export async function deteksiSegmen(fileAudio: string, jumlahSegmen: number): Promise<number[] | undefined> {
  if (jumlahSegmen <= 1) return [0];
  const out = await ffmpeg(['-hide_banner', '-i', fileAudio, '-af', 'silencedetect=noise=-35dB:d=0.35', '-f', 'null', '-']);
  const durasiM = out.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const durasi = durasiM ? Number(durasiM[1]) * 3600 + Number(durasiM[2]) * 60 + Number(durasiM[3]) : Infinity;
  const jeda: { mulai: number; akhir: number }[] = [];
  let mulai: number | undefined;
  for (const baris of out.split('\n')) {
    const s = baris.match(/silence_start: ([\d.]+)/);
    if (s) mulai = Number(s[1]);
    const e = baris.match(/silence_end: ([\d.]+)/);
    if (e && mulai !== undefined) {
      jeda.push({ mulai, akhir: Number(e[1]) });
      mulai = undefined;
    }
  }
  // abaikan hening di awal & akhir rekaman
  const tengah = jeda.filter((j) => j.mulai > 0.3 && j.akhir < durasi - 0.3);
  if (tengah.length < jumlahSegmen - 1) return undefined;
  const batas = tengah
    .sort((a, b) => b.akhir - b.mulai - (a.akhir - a.mulai))
    .slice(0, jumlahSegmen - 1)
    .map((j) => j.akhir - 0.15) // mulai tampil sesaat sebelum suara berikutnya
    .sort((a, b) => a - b);
  return [0, ...batas];
}

/** Jeda hening yang disisipkan setelah tiap rekaman per adegan, supaya adegan tidak terasa terburu-buru. */
const JEDA_PER_ADEGAN = 0.6;

function durasiDariOutput(out: string): number {
  const m = out.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

/**
 * Lama audio (detik). Rekaman browser (webm) sering tanpa info durasi di header,
 * jadi kalau kosong file dibaca sampai habis.
 */
export async function durasiAudio(lokasi: string): Promise<number> {
  const dariHeader = durasiDariOutput(await ffmpeg(['-hide_banner', '-i', lokasi]));
  if (dariHeader > 0) return dariHeader;
  const waktu = [...(await ffmpeg(['-hide_banner', '-i', lokasi, '-f', 'null', '-'])).matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1);
  return waktu ? Number(waktu[1]) * 3600 + Number(waktu[2]) * 60 + Number(waktu[3]) : 0;
}

/** Lama audio (detik) dari path relatif ke packages/video/public. */
function durasiFile(rel: string): Promise<number> {
  return durasiAudio(path.join(paths.videoPkg(), 'public', rel));
}

/** Recording processed with voice filter → new file `audio/<id>-<name>.wav` (original recording unchanged). */
async function processAudio(id: string, audioFile: string, filter: string, name: string): Promise<string> {
  const pub = path.join(paths.videoPkg(), 'public');
  const outputPath = `audio/${id}-${name}.wav`;
  fs.rmSync(path.join(pub, outputPath), { force: true });
  const out = await ffmpeg(['-hide_banner', '-y', '-i', path.join(pub, audioFile), '-af', filter, path.join(pub, outputPath)]);
  if (!fs.existsSync(path.join(pub, outputPath))) throw new Error(`Gagal mengolah suara:\n${out.slice(-600)}`);
  return outputPath;
}

/** Recording with shifted pitch (new file, original recording unchanged). */
async function shiftPitch(id: string, audioFile: string, semitones: number, onLine?: (s: string) => void): Promise<string> {
  const filter = pitchFilter(semitones);
  if (!filter) return audioFile;
  const outputPath = await processAudio(id, audioFile, filter, 'nada');
  onLine?.(`Nada suara digeser ${semitones > 0 ? '+' : ''}${semitones} semiton`);
  return outputPath;
}

/**
 * Detik mulai & lama tiap adegan (memorization: tiap ayat) di video, dihitung dengan rumus
 * yang sama seperti calculateMetadata komposisi Episode.
 */
export async function waktuScene(props: EpisodeVideoProps): Promise<NonNullable<NonNullable<Episode['render']>['scenes']>> {
  const durasiAudio = props.audioFile ? await durasiFile(props.audioFile) : undefined;
  const { intro } = introOutroFrames(
    props.format,
    props.music?.intro ? await durasiFile(props.music.intro) : undefined,
    props.music?.outro ? await durasiFile(props.music.outro) : undefined,
  );
  let frames: number[];
  if (props.memorization) {
    const h = props.memorization;
    const perSegmen = memorizationFrames(h.verses, h.repetitions, durasiAudio, h.segmentStarts);
    frames = h.verses.map(() => 0);
    memorizationSegments(h.verses, h.repetitions).forEach((s, i) => (frames[s.verse] += perSegmen[i] ?? 0));
  } else {
    frames = sceneFrames(props.scenes, durasiAudio, props.sceneStarts);
  }
  let f = intro;
  return frames.map((n) => {
    const w = { start: f / FPS, duration: n / FPS };
    f += n;
    return w;
  });
}

/**
 * Potongan rekaman yang berisi suara: hening di awal (sisakan 0,2 dtk) & akhir
 * (sisakan 0,4 dtk, supaya ujung kata yang lirih tidak terpotong) dibuang. Kembalikan filter atrim, atau undefined kalau tidak perlu.
 */
async function filterRapikan(lokasi: string): Promise<string | undefined> {
  const durasi = await durasiAudio(lokasi);
  const out = await ffmpeg(['-hide_banner', '-i', lokasi, '-af', 'silencedetect=noise=-50dB:d=0.3', '-f', 'null', '-']);
  const hening: { mulai: number; akhir: number }[] = [];
  for (const m of out.matchAll(/silence_start: ([\d.]+)|silence_end: ([\d.]+)/g)) {
    if (m[1] !== undefined) hening.push({ mulai: Number(m[1]), akhir: durasi });
    else if (hening.length) hening[hening.length - 1].akhir = Number(m[2]);
  }
  const awal = hening[0] && hening[0].mulai < 0.05 ? hening[0].akhir : 0;
  const ujung = hening.at(-1);
  const akhir = ujung && ujung.akhir > durasi - 0.05 && ujung.mulai > awal ? ujung.mulai : durasi;
  const dari = Math.max(0, awal - 0.2);
  const sampai = Math.min(durasi, akhir + 0.4);
  if (dari < 0.05 && sampai > durasi - 0.05) return undefined;
  return `atrim=start=${dari.toFixed(3)}:end=${sampai.toFixed(3)},asetpts=PTS-STARTPTS`;
}

/**
 * Gabungkan beberapa rekaman jadi satu file wav, berurutan. Tiap file diseragamkan dulu
 * (bisa beda HP/aplikasi), opsional dirapikan heningnya, lalu diberi jeda hening setelahnya.
 * Kembalikan file hasil, detik mulai & lama tiap rekaman (setelah dirapikan).
 */
export async function gabungAudio(
  id: string,
  files: string[],
  opsi: { jeda?: number[]; rapikan?: boolean; efek?: (string | undefined)[]; mulaiDari?: (number | null | undefined)[] } = {},
  onLine?: (s: string) => void,
): Promise<{ file: string; mulai: number[]; durasi: number[]; olahan: string[] }> {
  const pub = path.join(paths.videoPkg(), 'public');
  for (const f of files) if (!fs.existsSync(path.join(pub, f))) throw new Error(`Rekaman ${f} tidak ditemukan`);

  const olahan = files.map((_, i) => `audio/${id}-olah-${i + 1}.wav`);
  for (const [i, f] of files.entries()) {
    let sumber = path.join(pub, f);
    // rekaman Studio: buang bagian hitung mundur (sisakan 0,3 dtk kalau keburu bicara)
    const dari = Math.max(0, (opsi.mulaiDari?.[i] ?? 0) - 0.3);
    if (dari > 0.05) {
      const pra = path.join(pub, `audio/${id}-pra-${i + 1}.wav`);
      await ffmpeg(['-hide_banner', '-y', '-i', sumber, '-af', `atrim=start=${dari.toFixed(3)},asetpts=PTS-STARTPTS`, pra]);
      if (fs.existsSync(pra)) sumber = pra;
    }
    const potong = opsi.rapikan ? await filterRapikan(sumber) : undefined;
    const filter = [potong, opsi.efek?.[i], 'aresample=48000,aformat=sample_fmts=s16:channel_layouts=stereo'].filter(Boolean).join(',');
    const out = await ffmpeg(['-hide_banner', '-y', '-i', sumber, '-af', filter, path.join(pub, olahan[i])]);
    if (sumber !== path.join(pub, f)) fs.rmSync(sumber, { force: true });
    if (!fs.existsSync(path.join(pub, olahan[i]))) throw new Error(`Gagal mengolah rekaman ${f}:\n${out.slice(-600)}`);
  }
  const durasi = await Promise.all(olahan.map(durasiFile));
  const jeda = files.map((_, i) => opsi.jeda?.[i] ?? 0);
  const mulai = durasi.map((_, i) => durasi.slice(0, i).reduce((s, d, k) => s + d + jeda[k], 0));

  const result = `audio/${id}-gabung.wav`;
  fs.rmSync(path.join(pub, result), { force: true });
  const beriJeda = olahan.map((_, i) => `[${i}:a]${jeda[i] ? `apad=pad_dur=${jeda[i]}` : 'anull'}[a${i}]`).join(';');
  const sambung = `${olahan.map((_, i) => `[a${i}]`).join('')}concat=n=${olahan.length}:v=0:a=1[out]`;
  const out = await ffmpeg([
    '-hide_banner',
    '-y',
    ...olahan.flatMap((f) => ['-i', path.join(pub, f)]),
    '-filter_complex',
    `${beriJeda};${sambung}`,
    '-map',
    '[out]',
    path.join(pub, result),
  ]);
  if (!fs.existsSync(path.join(pub, result))) throw new Error(`Gagal menggabungkan rekaman:\n${out.slice(-600)}`);
  onLine?.(`${files.length} rekaman digabung`);
  return { file: result, mulai, durasi, olahan };
}

function hapusOlahan(olahan: string[]) {
  for (const f of olahan) fs.rmSync(path.join(paths.videoPkg(), 'public', f), { force: true });
}

/** Jeda berpikir untuk anak setelah adegan pertanyaan (rekaman per adegan tidak perlu menunggu). */
const JEDA_PERTANYAAN = 3;

/** Rekaman per adegan/ayat → satu file + detik mulai tiap adegan (memorization: tiap bacaan). */
async function siapkanAudioPerScene(ep: Episode, onLine?: (s: string) => void) {
  const hafal = ep.idea.type === 'memorization' ? ep.memorization : undefined;
  const jumlah = hafal ? hafal.verses.length : (ep.scenes?.length ?? 0);
  const per = ep.audioPerScene ?? [];
  const kosong = Array.from({ length: jumlah }, (_, i) => i).filter((i) => !per[i]);
  if (kosong.length) {
    throw new Error(`Rekaman ${hafal ? 'ayat' : 'adegan'} ke-${kosong.map((i) => i + 1).join(', ')} belum diupload`);
  }
  const files = per.slice(0, jumlah) as string[];
  const jeda = files.map((_, i) => JEDA_PER_ADEGAN + (!hafal && ep.scenes?.[i]?.type === 'question' ? JEDA_PERTANYAAN : 0));
  // story: each speaker's voice, Arabic recitations the memorization voice; memorization: that voice for every verse
  const cfg = loadConfig();
  const memorizationEffect = memorizationFilter(ep, cfg);
  const efek = files.map((_, i) => (hafal ? memorizationEffect : sceneVoiceFilter(ep, i, cfg)));
  const { file, mulai, durasi, olahan } = await gabungAudio(ep.id, files, { jeda, rapikan: true, efek, mulaiDari: ep.sceneOffsets }, onLine);
  ep.audioFile = file;

  let mulaiSegmen: number[] | undefined;
  if (hafal && (!hafal.segmentStarts || (hafal.segmentEffect ?? '') !== (memorizationEffect ?? ''))) {
    // tiap file ayat bisa berisi beberapa bacaan ulang → cari jedanya di dalam file itu
    const segmen = memorizationSegments(hafal.verses, ep.idea.memorization?.repetitions ?? 1);
    mulaiSegmen = [];
    for (const [i, f] of olahan.entries()) {
      const n = segmen.filter((s) => s.verse === i).length;
      // jeda tidak jelas → bacaan dibagi rata dalam file ayat itu
      const dalam =
        n > 1
          ? ((await deteksiSegmen(path.join(paths.videoPkg(), 'public', f), n)) ?? Array.from({ length: n }, (_, k) => (k * durasi[i]) / n))
          : [0];
      mulaiSegmen.push(...dalam.map((t) => mulai[i] + t));
    }
    hafal.segmentStarts = mulaiSegmen;
  }
  // where each scene's voice pauses, so actions and subtitles land on its words (story scenes only)
  const alignment = hafal ? undefined : await Promise.all(olahan.map((f, i) => speechAlignmentOf(f, durasi[i])));
  hapusOlahan(olahan);
  updateEpisode(ep.id, (e) => {
    e.audioFile = file;
    if (mulaiSegmen && e.memorization) {
      e.memorization.segmentStarts = mulaiSegmen;
      e.memorization.segmentEffect = memorizationEffect;
    }
  });
  return hafal ? undefined : { mulai, alignment };
}

/** The pauses of one processed scene recording (in packages/video/public) and its length. */
async function speechAlignmentOf(file: string, seconds: number): Promise<SpeechAlignment> {
  const out = await ffmpeg(['-hide_banner', '-i', path.join(paths.videoPkg(), 'public', file), '-af', SILENCE_FILTER, '-f', 'null', '-']);
  return { pauses: parseSilences(out), seconds };
}

/** Musik pembuka/penutup dari pengaturan; file yang hilang dilewati. */
function musikVideo(cfg: AppConfig, format: Format): VideoMusic | undefined {
  const m = cfg.music;
  if (!m || (format === 'short' && !m.inShorts)) return undefined;
  const ada = (f?: string) => (f && fs.existsSync(path.join(paths.videoPkg(), 'public', f)) ? f : undefined);
  const result = { intro: ada(m.intro), outro: ada(m.outro), volume: m.volume };
  return result.intro || result.outro ? result : undefined;
}

export async function renderEpisode(ep: Episode, onLine?: (s: string) => void): Promise<Omit<NonNullable<Episode['render']>, 'time'>> {
  if (!ep.scenes?.length) throw new Error('Episode belum punya adegan dari Sutradara');
  const cfg = loadConfig();
  const dir = ensureDir(paths.renders());

  let mulaiScene: number[] | undefined;
  let alignment: SpeechAlignment[] | undefined;
  if (ep.recordingMode === 'per-scene') {
    const prepared = await siapkanAudioPerScene(ep, onLine);
    mulaiScene = prepared?.mulai;
    alignment = prepared?.alignment;
  } else if ((ep.audioParts?.length ?? 0) > 1) {
    const { file, olahan } = await gabungAudio(ep.id, ep.audioParts!, {}, onLine);
    hapusOlahan(olahan);
    ep.audioFile = file;
    updateEpisode(ep.id, (e) => {
      e.audioFile = file;
    });
  }

  if (ep.audioFile && !fs.existsSync(path.join(paths.videoPkg(), 'public', ep.audioFile))) {
    throw new Error(`File audio ${ep.audioFile} tidak ditemukan`);
  }

  // hafalan berurutan: efek suara anak-anak diterapkan ke seluruh rekaman sebelum jeda dideteksi
  // (tempo lebih pelan menggeser waktu tiap bacaan); per ayat sudah diolah di siapkanAudioPerScene
  const memorizationEffect = memorizationFilter(ep, cfg);
  let audioRender = ep.audioFile;
  if (audioRender && memorizationEffect && ep.recordingMode !== 'per-scene') {
    audioRender = await processAudio(ep.id, audioRender, memorizationEffect, 'memorization');
    onLine?.('Efek suara hafalan diterapkan (nada naik, tempo lebih pelan)');
  }

  let memorization: EpisodeVideoProps['memorization'];
  if (ep.idea.type === 'memorization' && ep.memorization) {
    const reps = ep.idea.memorization?.repetitions ?? 1;
    let starts = ep.memorization.segmentStarts;
    const segmentCount = memorizationSegments(ep.memorization.verses, reps).length;
    const effectChanged = (ep.memorization.segmentEffect ?? '') !== (memorizationEffect ?? '');
    if (audioRender && (!starts || starts.length !== segmentCount || effectChanged)) {
      starts = await deteksiSegmen(path.join(paths.videoPkg(), 'public', audioRender), segmentCount);
      onLine?.(starts ? `Jeda antar bacaan terdeteksi (${segmentCount} bacaan)` : 'Jeda antar bacaan tidak cukup jelas — durasi dibagi sesuai panjang ayat');
      updateEpisode(ep.id, (e) => {
        if (e.memorization) {
          e.memorization.segmentStarts = starts;
          e.memorization.segmentEffect = memorizationEffect;
        }
      });
    }
    memorization = { surahName: ep.memorization.surahName, surahMeaning: ep.memorization.surahMeaning, verses: ep.memorization.verses, repetitions: reps, segmentStarts: starts };
  }

  // efek karakter / efek hafalan sudah mengatur nada → nada episode tidak ditumpuk lagi
  const pakaiEfek = ep.characterEffects !== false && (ep.idea.type === 'memorization' || ep.recordingMode === 'per-scene');
  const nada = pakaiEfek ? 0 : (ep.voicePitch ?? 0);
  const cover = thumbnailPlan(ep, ep.metadata?.thumbnailText ?? ep.script?.title ?? ep.idea.title, cfg);
  // painted Motlab backgrounds behind the same characters: the scenes of story videos, the opening and closing
  // cards and the cover (a failed painting keeps the drawn one)
  const backgroundVideos = isPaintedBackgroundsOn(cfg)
    ? await preparePaintedBackgrounds(videoBackgrounds(ep.scenes.map((scene) => scene.background), cover.background, ep.idea.type === 'memorization'), onLine)
    : undefined;
  const props: KnownKeys<EpisodeVideoProps> = {
    channelName: cfg.channelName,
    title: ep.script?.title ?? ep.idea.title,
    seriesName: cfg.series.find((s) => s.id === ep.idea.series)?.name ?? '',
    // AI pictures only in the 'ai-illustration' style; a picture not drawn yet keeps the animation
    scenes: (visualStyle(ep, cfg) === 'ai-illustration' ? ep.scenes : ep.scenes.map(({ illustration: _, ...scene }) => scene)).map((scene, i) =>
      alignment?.[i] ? { ...scene, speechAlignment: alignment[i] } : scene,
    ),
    audioFile: audioRender && nada ? await shiftPitch(ep.id, audioRender, nada, onLine) : audioRender,
    sceneStarts: mulaiScene,
    format: ep.idea.format ?? 'standard',
    memorization,
    hook: memorizationShortHook(ep),
    music: musikVideo(cfg, ep.idea.format ?? 'standard'),
    characterLooks: cfg.characterLooks,
    faceStyle: faceStyleOf(cfg),
    backgroundVideos,
  };
  const propsFile = path.join(dir, `${ep.id}.props.json`);
  fs.writeFileSync(propsFile, JSON.stringify(props));

  // each playlist has its own look and episodes vary within it (see thumbnailPlan)
  const thumbProps: KnownKeys<ThumbnailProps> = {
    ...cover,
    characterLooks: cfg.characterLooks,
    faceStyle: faceStyleOf(cfg),
    backgroundVideo: backgroundVideos?.[cover.background],
  };
  const thumbPropsFile = path.join(dir, `${ep.id}.thumb.json`);
  fs.writeFileSync(thumbPropsFile, JSON.stringify(thumbProps));

  // Ukuran video (16:9 atau 9:16) diatur otomatis oleh komposisi dari props.format
  const video = `${ep.id}.mp4`;
  await jalankan(['render', 'src/index.ts', 'Episode', path.join(dir, video), `--props=${propsFile}`], onLine);
  // Shorts tidak memakai thumbnail kustom (YouTube memilih frame dari video)
  // keep each scene's measured pauses with its timing, for the subtitle editor on the dashboard
  const scenes = (await waktuScene(props)).map((timing, i) => {
    const speechAlignment = props.scenes[i]?.speechAlignment;
    return speechAlignment ? { ...timing, speechAlignment } : timing;
  });
  if (props.format === 'short') return { video, thumbnail: undefined, scenes };
  const thumbnail = `${ep.id}.png`;
  await jalankan(['still', 'src/index.ts', 'Thumbnail', path.join(dir, thumbnail), `--props=${thumbPropsFile}`], onLine);
  return { video, thumbnail, scenes };
}

/**
 * Quick preview of one scene after it was revised: reuses the props of the last full render (audio and
 * timing already prepared), swaps in the episode's current version of that scene and renders only its
 * frames. Returns the file name in data/renders, or undefined when there is no matching full render yet.
 */
export async function renderScenePreview(ep: Episode, index: number, onLine?: (s: string) => void): Promise<string | undefined> {
  const propsFile = path.join(paths.renders(), `${ep.id}.props.json`);
  if (!fs.existsSync(propsFile) || !ep.scenes?.[index]) return undefined;
  const props = JSON.parse(fs.readFileSync(propsFile, 'utf8')) as EpisodeVideoProps;
  // the scene list changed since the last render (e.g. a script revision): timing no longer matches
  if (props.scenes.length !== ep.scenes.length) return undefined;
  const cfg = loadConfig();
  const { illustration, ...scene } = ep.scenes[index];
  // the recording did not change, so its measured pauses still hold (unless the narration was rewritten)
  const previous = props.scenes[index];
  const speechAlignment = previous.narration === scene.narration ? previous.speechAlignment : undefined;
  const revised = { ...scene, ...(speechAlignment ? { speechAlignment } : {}) };
  props.scenes[index] = visualStyle(ep, cfg) === 'ai-illustration' && illustration ? { ...revised, illustration } : revised;
  props.characterLooks = cfg.characterLooks;

  const timing = (await waktuScene(props))[index];
  const first = Math.round(timing.start * FPS);
  const last = Math.round((timing.start + timing.duration) * FPS) - 1;
  const previewProps = path.join(paths.renders(), `${ep.id}.preview.json`);
  fs.writeFileSync(previewProps, JSON.stringify(props));
  const file = `${ep.id}-adegan-${index + 1}.mp4`;
  await jalankan(['render', 'src/index.ts', 'Episode', path.join(paths.renders(), file), `--props=${previewProps}`, `--frames=${first}-${last}`], onLine);
  fs.rmSync(previewProps, { force: true });
  return file;
}

/** Render the "Setelah ini" cards of a compilation (silent audio track, so every part joins the same way). */
async function renderCompilationBridges(episodeId: string, titles: string[], onLine?: (s: string) => void): Promise<string[]> {
  const dir = ensureDir(paths.renders());
  const files: string[] = [];
  for (const [i, bridge] of compilationBridges(titles).entries()) {
    const propsFile = path.join(dir, `${episodeId}.jembatan-${i + 1}.json`);
    const file = path.join(dir, `${episodeId}.jembatan-${i + 1}.mp4`);
    fs.writeFileSync(propsFile, JSON.stringify(bridge));
    try {
      await jalankan(['render', 'src/index.ts', 'Jembatan', file, `--props=${propsFile}`, '--enforce-audio-track'], onLine);
    } finally {
      fs.rmSync(propsFile, { force: true });
    }
    files.push(file);
  }
  return files;
}

/**
 * Compilation: join the finished videos of other episodes, in order, into one long video. The sources are
 * re-encoded together (robust against small differences between renders); nothing is re-rendered. Returns
 * the video file and where each source starts, for the chapter list.
 */
export async function renderCompilationVideo(ep: Episode, onLine?: (s: string) => void): Promise<{ video: string; items: CompilationItem[] }> {
  const items = ep.compilation?.items ?? [];
  if (items.length < 2) throw new Error('Kompilasi butuh minimal 2 video');
  const dir = ensureDir(paths.renders());
  const files = items.map((x) => {
    let src: Episode;
    try {
      src = getEpisode(x.id);
    } catch {
      throw new Error(`Video "${x.title}" (${x.id}) sudah tidak ada`);
    }
    const file = src.render?.video ? path.join(dir, src.render.video) : '';
    if (!file || !fs.existsSync(file)) throw new Error(`Video "${x.title}" belum dirender atau filenya hilang`);
    return file;
  });

  // where each video starts in the compilation: every video after the first opens with its "Setelah ini" card
  const durations: number[] = [];
  for (const f of files) durations.push(await durasiAudio(f));
  const starts = chapterStartsWithBridges(durations);
  const placed: CompilationItem[] = items.map((item, i) => ({ ...item, start: starts[i] }));
  const t = durations.reduce((a, b) => a + b, 0) + (files.length - 1) * COMPILATION_BRIDGE_SECONDS;

  const bridges = await renderCompilationBridges(ep.id, items.map((x) => x.title), onLine);
  const parts = files.flatMap((f, i) => (i === 0 ? [f] : [bridges[i - 1], f]));
  const list = path.join(dir, `${ep.id}.concat.txt`);
  fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const video = `${ep.id}.mp4`;
  const out = path.join(dir, video);
  fs.rmSync(out, { force: true });
  onLine?.(`Menggabungkan ${files.length} video (±${Math.round(t / 60)} menit)`);
  const log = await ffmpeg([
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'concat', '-safe', '0', '-i', list,
    // same size & frame rate for every part, in case an older render differs (Remotion's ffmpeg has no
    // pad/fps filters; all sources are 16:9 already, so a plain scale doesn't distort)
    '-vf', 'scale=w=1920:h=1080', '-r', '30',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart',
    out,
  ]);
  fs.rmSync(list, { force: true });
  for (const b of bridges) fs.rmSync(b, { force: true });
  if (!fs.existsSync(out)) throw new Error(`Gagal menggabungkan video: ${log.trim().split("\n").slice(-4).join(" | ")}`);
  return { video, items: placed };
}

/** Thumbnail of a video (compilations too) from its metadata text, in its playlist cover style. */
export async function renderThumbnail(ep: Episode, onLine?: (s: string) => void): Promise<string> {
  const cfg = loadConfig();
  const dir = ensureDir(paths.renders());
  const cover = thumbnailPlan(ep, ep.metadata?.thumbnailText ?? ep.idea.title, cfg);
  const backgroundVideos = isPaintedBackgroundsOn(cfg) ? await preparePaintedBackgrounds([cover.background], onLine) : undefined;
  const thumbProps: KnownKeys<ThumbnailProps> = {
    ...cover,
    characterLooks: cfg.characterLooks,
    faceStyle: faceStyleOf(cfg),
    backgroundVideo: backgroundVideos?.[cover.background],
  };
  const thumbPropsFile = path.join(dir, `${ep.id}.thumb.json`);
  fs.writeFileSync(thumbPropsFile, JSON.stringify(thumbProps));
  const thumbnail = `${ep.id}.png`;
  await jalankan(['still', 'src/index.ts', 'Thumbnail', path.join(dir, thumbnail), `--props=${thumbPropsFile}`], onLine);
  return thumbnail;
}
