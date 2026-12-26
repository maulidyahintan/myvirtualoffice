'use server';

import fs from 'node:fs';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  addLog,
  FACE_STYLES,
  chosenVoiceTone,
  type FaceStyle,
  markNotificationsRead,
  parseSceneSelection,
  selectionProblem,
  getActionRequest,
  evidenceBlockers,
  evidenceHeldNote,
  updateActionRequest,
  actionsToBuild,
  episodeActionQueueMarker,
  listActionRequests,
  moveSubtitleLine,
  withEditedScene,
  alignedLineStarts,
  subtitleLines,
  subtitleStarts,
  SPEECH_BREATH_SECONDS,
  SUBTITLE_MAX_WORDS,
  connectFacebook,
  disconnectFacebook,
  createEpisodeFromIdea,
  getEpisode,
  loadConfig,
  paths,
  saveConfig,
  setStatus,
  updateEpisode,
  MUSIC_TYPES,
  MAX_PITCH,
  clampSpeakingTempo,
  CHARACTER_PITCH_LIMITS,
  SPEAKERS,
  SHORTS_LIMIT_SECONDS,
  contentDuration,
  FORMATS,
  FORMAT_LABEL,
  autoShortsCount,
  MIN_SCHEDULE_GAP_MINUTES,
  FORMAT_CHOICES,
  publishPlan,
  weekPlan,
  DAY_CONTENT_LABEL,
  type DayContent,
  type PublishSlot,
  AGE_GROUPS,
  type FormatChoice,
  type MusicType,
  type RecordingMode,
  type Script,
  type AgeGroup,
  BUSY_STATUSES,
  NO_DRAFT_STATUSES,
  BACKGROUNDS,
  CHARACTERS,
  aiJobMarker,
  QARIS,
  isQariId,
  cleanVoiceTone,
  qariInProgress,
  qariUnavailableReason,
  setQariProgress,
  suggestedQari,
  versesWithoutRecording,
  aiVoiceInProgress,
  needsHumanVoice,
  setAiVoiceProgress,
  setSceneRevisionProgress,
  sceneRevisionInProgress,
  isBusy,
  markStarting,
  shortsSplitMarker,
  deleteBlockers,
  deleteEpisode,
  compilationSources,
  DEFAULT_CHARACTER_LOOKS,
  DEFAULT_CHARACTER_PROFILES,
  BACKGROUND_LABEL,
  EDITABLE_PROMPTS,
  type Background,
  type CharacterLooks,
  PRODUCT_TYPES,
  MARKETPLACES,
  DEFAULT_DAILY_PRODUCT,
  getProduct,
  updateProduct,
  statusAfterListing,
  isLiveOnFacebook,
  metricsMarker,
  type SocialAccount,
} from '@kantor/shared';
import { runOfficeCommand, localToIso } from '@/lib/runner';

const teks = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

function segarkan(id?: string) {
  revalidatePath('/');
  revalidatePath('/board');
  if (id) revalidatePath(`/episode/${id}`);
}

export async function startResearch(form: FormData) {
  const arahan = teks(form, 'arahan');
  runOfficeCommand(arahan ? ['riset', arahan] : ['riset']);
  segarkan();
}

export async function requestReport() {
  runOfficeCommand(['laporan']);
  revalidatePath('/reports');
}

function bacaFormat(form: FormData): FormatChoice {
  const f = teks(form, 'format') as FormatChoice;
  return FORMAT_CHOICES.includes(f) ? f : 'standard';
}

/**
 * Terapkan pilihan format ke episode. 'both' → episode ini jadi video biasa dan
 * dibuatkan kembaran Shorts dari ide yang sama; keduanya saling tertaut.
 * Kembalikan id semua episode yang perlu dikerjakan.
 */
function terapkanFormat(id: string, pilihan: FormatChoice): string[] {
  if (pilihan !== 'both') {
    updateEpisode(id, (e) => {
      e.idea.format = pilihan;
    });
    return [id];
  }
  const ep = getEpisode(id);
  const short = createEpisodeFromIdea({ ...ep.idea, format: 'short' }, 'pemilik');
  updateEpisode(short.id, (e) => {
    e.twin = id;
    e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: `Kembaran Shorts dari episode ${id}` });
  });
  updateEpisode(id, (e) => {
    e.idea.format = 'standard';
    e.twin = short.id;
    e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: `Dibuat juga versi Shorts: ${short.id}` });
  });
  return [id, short.id];
}

/** Mulai pekerjaan pertama: ambil teks surat (memorization) atau tugaskan penulis (story). */
function mulaiTulis(id: string, oleh: string) {
  if (getEpisode(id).idea.type === 'memorization') {
    setStatus(id, 'writing', oleh, 'Mengambil teks surat');
    runOfficeCommand(['memorization', id], id);
  } else {
    setStatus(id, 'writing', oleh, 'Penulis mulai bekerja');
    runOfficeCommand(['tulis', id], id);
  }
}

/** Ganti format selama naskah belum ditulis. */
export async function createMemorization(form: FormData) {
  const nomor = Number(teks(form, 'surat'));
  if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) throw new Error('Nomor surat harus 1–114');
  const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`);
  if (!res.ok) throw new Error('Gagal mengambil info surat dari equran.id');
  const s = (await res.json()).data as { namaLatin: string; arti: string; jumlahAyat: number };
  const dari = Math.min(s.jumlahAyat, Math.max(1, Number(teks(form, 'ayatDari')) || 1));
  const sampai = Math.min(s.jumlahAyat, Math.max(dari, Number(teks(form, 'ayatSampai')) || s.jumlahAyat));
  const ulang = Math.min(10, Math.max(1, Number(teks(form, 'ulang')) || 1));
  const usia = teks(form, 'usia') as AgeGroup;
  const rentang = dari === 1 && sampai === s.jumlahAyat ? '' : ` ayat ${dari}–${sampai}`;
  const ep = createEpisodeFromIdea(
    {
      title: `Hafalan Surat ${s.namaLatin}${rentang}`,
      series: 'memorization',
      age: AGE_GROUPS.includes(usia) ? usia : '1-10',
      moralMessage: `Menghafal Surat ${s.namaLatin} (${s.arti})${ulang > 1 ? `, tiap ayat diulang ${ulang}x` : ''}`,
      type: 'memorization',
      memorization: { surah: nomor, surahName: s.namaLatin, verseFrom: dari, verseTo: sampai, repetitions: ulang, basmalah: form.get('basmalah') === 'on' },
      reason: 'Ide hafalan dari pemilik channel',
      references: [],
    },
    'pemilik',
  );
  for (const id of terapkanFormat(ep.id, bacaFormat(form))) mulaiTulis(id, 'pemilik');
  segarkan();
  redirect(`/episode/${ep.id}`);
}

/** Buat kompilasi dari video-video yang dipilih (urut sesuai pilihan), lalu langsung digabung. */
export async function createCompilation(form: FormData) {
  const judul = teks(form, 'judul').slice(0, 100);
  const usia = teks(form, 'usia') as AgeGroup;
  const boleh = new Map(compilationSources().map((e) => [e.id, e]));
  const dipilih = [...new Set(form.getAll('video').map(String))].filter((id) => boleh.has(id));
  if (!judul) throw new Error('Isi judul kompilasi dulu');
  if (dipilih.length < 2) throw new Error('Pilih minimal 2 video untuk kompilasi');
  const ep = createEpisodeFromIdea(
    {
      title: judul,
      series: 'kompilasi',
      age: AGE_GROUPS.includes(usia) ? usia : '1-10',
      moralMessage: `Kumpulan ${dipilih.length} video`,
      format: 'standard',
      type: 'compilation',
      reason: 'Kompilasi dari pemilik channel',
      references: [],
    },
    'pemilik',
  );
  updateEpisode(ep.id, (e) => {
    e.compilation = {
      items: dipilih.map((id) => {
        const src = boleh.get(id)!;
        return { id, title: src.metadata?.title ?? src.script?.title ?? src.idea.title };
      }),
    };
  });
  setStatus(ep.id, 'rendering', 'pemilik', `Kompilasi ${dipilih.length} video dibuat; menggabungkan video`);
  runOfficeCommand(['render', ep.id], ep.id);
  segarkan();
  redirect(`/episode/${ep.id}`);
}

/** Simpan waktu mulai tiap bacaan hafalan (koreksi manual) lalu render ulang. */
export async function saveMemorizationTiming(form: FormData) {
  const id = teks(form, 'id');
  const angka = teks(form, 'waktu')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
  if (angka.some((n) => !Number.isFinite(n) || n < 0)) throw new Error('Isi waktu dalam detik, dipisah koma');
  updateEpisode(id, (e) => {
    if (e.memorization) e.memorization.segmentStarts = angka.length ? [...angka].sort((a, b) => a - b) : undefined;
  });
  setStatus(id, 'rendering', 'pemilik', angka.length ? 'Waktu bacaan dikoreksi manual' : 'Deteksi jeda otomatis diulang');
  runOfficeCommand(['render', id], id);
  segarkan(id);
}

export async function createManualIdea(form: FormData) {
  const usia = teks(form, 'usia') as AgeGroup;
  const ep = createEpisodeFromIdea(
    {
      title: teks(form, 'judul'),
      series: teks(form, 'seri'),
      age: AGE_GROUPS.includes(usia) ? usia : '4-6',
      moralMessage: teks(form, 'pesanMoral'),
      reason: 'Ide dari pemilik channel',
      references: [],
    },
    'pemilik',
  );
  terapkanFormat(ep.id, bacaFormat(form));
  segarkan();
  redirect(`/episode/${ep.id}`);
}

export async function writeScript(form: FormData) {
  const id = teks(form, 'id');
  const ids = form.has('format') ? terapkanFormat(id, bacaFormat(form)) : [id];
  for (const i of ids) mulaiTulis(i, 'dashboard');
  segarkan(id);
}

export async function requestRevision(form: FormData) {
  const id = teks(form, 'id');
  const feedback = teks(form, 'feedback');
  if (!feedback) return;
  updateEpisode(id, (e) => {
    e.humanFeedback = feedback;
    // the narration will change: per-scene recordings are kept aside and reused later for scenes whose
    // narration stays the same; a single sequential recording can't be split, so it is released
    // (files stay on disk either way)
    if (e.recordingMode === 'per-scene' && e.audioPerScene?.some(Boolean) && e.scenes) {
      e.previousRecordings = e.scenes.map((s, i) => ({
        narration: s.narration,
        file: e.audioPerScene?.[i] ?? null,
        offset: e.sceneOffsets?.[i] ?? null,
        ai: e.aiVoiceScenes?.[i] || undefined,
      }));
      e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: 'Rekaman per adegan disimpan; adegan yang narasinya tidak berubah akan memakai rekaman lama' });
    } else if (e.audioFile || e.audioParts?.length) {
      e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: 'Rekaman lama dilepas karena naskah direvisi (perlu rekam ulang)' });
    }
    if (e.audioFile || e.audioParts?.length || e.audioPerScene?.some(Boolean)) {
      e.audioFile = undefined;
      e.audioParts = undefined;
      e.audioPerScene = undefined;
      e.sceneOffsets = undefined;
      e.aiVoiceScenes = undefined;
    }
  });
  setStatus(id, 'writing', 'pemilik', `Minta revisi: ${feedback.slice(0, 80)}`);
  runOfficeCommand(['tulis', id], id);
  segarkan(id);
}

export async function saveManualScript(form: FormData) {
  const id = teks(form, 'id');
  const naskah = JSON.parse(teks(form, 'naskah')) as Script;
  if (!Array.isArray(naskah.scenes) || !Array.isArray(naskah.evidences)) throw new Error('Format naskah tidak valid');
  updateEpisode(id, (e) => {
    e.script = naskah;
    e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: 'Naskah diedit manual' });
  });
  segarkan(id);
}

/** Tahap di mana pemilik boleh menghapus adegan sendiri (sebelum video diupload, tanpa pekerjaan AI berjalan). */
const TAHAP_HAPUS_ADEGAN = ['needs_script_approval', 'needs_audio', 'needs_video_approval', 'error'];

/**
 * Hapus satu adegan langsung, tanpa meminta revisi ke Penulis: dari naskah, adegan Sutradara, dan rekaman
 * per adegannya, supaya semua urutan tetap sejajar. Video yang sudah dirender jadi tidak cocok lagi, jadi
 * episode kembali ke tahap rekam untuk dirender ulang. Rekaman satu file (berurutan) tidak bisa dipotong
 * per adegan, jadi penghapusan ditolak selama rekaman itu ada.
 */
export async function deleteScriptScene(form: FormData) {
  const id = teks(form, 'id');
  const i = Number(teks(form, 'adegan')) - 1;
  if (form.get('yakin') !== 'on') return;
  const ep = getEpisode(id);
  const jumlah = ep.script?.scenes.length ?? 0;
  if (!TAHAP_HAPUS_ADEGAN.includes(ep.status) || ep.idea.type === 'memorization' || !(i >= 0 && i < jumlah) || jumlah <= 1) return;
  if (isBusy(aiJobMarker(id)) || aiVoiceInProgress(id) !== undefined) return;
  if (ep.status !== 'needs_script_approval' && (ep.audioFile || ep.audioParts?.length)) return;
  const narasi = ep.script!.scenes[i].narration;
  const adaRender = Boolean(ep.render);
  updateEpisode(id, (e) => {
    e.script!.scenes.splice(i, 1);
    if (e.scenes?.length === jumlah) e.scenes.splice(i, 1);
    if (e.audioPerScene?.length === jumlah) e.audioPerScene.splice(i, 1);
    if (e.sceneOffsets?.length === jumlah) e.sceneOffsets.splice(i, 1);
    if (e.aiVoiceScenes?.length === jumlah) e.aiVoiceScenes.splice(i, 1);
    if (e.scenePreviews) {
      // pratinjau per adegan memakai nomor urut: buang yang dihapus, geser yang sesudahnya
      const geser: Record<string, string> = {};
      for (const [k, f] of Object.entries(e.scenePreviews)) {
        const n = Number(k);
        if (n < i) geser[n] = f;
        else if (n > i) geser[n - 1] = f;
      }
      e.scenePreviews = Object.keys(geser).length ? geser : undefined;
    }
  });
  addLog(id, 'pemilik', `Adegan ${i + 1} dihapus: "${narasi.slice(0, 80)}${narasi.length > 80 ? '…' : ''}"`);
  if (adaRender && ['needs_video_approval', 'error'].includes(ep.status)) {
    setStatus(id, 'needs_audio', 'pemilik', `Adegan ${i + 1} dihapus; render ulang videonya`);
  }
  segarkan(id);
}

export async function approveScript(form: FormData) {
  const id = teks(form, 'id');
  if (form.get('dalilDicek') !== 'on') throw new Error('Centang konfirmasi pengecekan dalil dulu');
  const { script, review } = getEpisode(id);
  const held = evidenceBlockers((script?.evidences ?? []).map((e) => e.source), review);
  if (held.length) throw new Error(evidenceHeldNote(held));
  setStatus(id, 'directing', 'pemilik', 'Naskah disetujui (dalil sudah dicek pemilik)');
  runOfficeCommand(['sutradara', id], id);
  segarkan(id);
}

export async function renderVideo(form: FormData) {
  const id = teks(form, 'id');
  setStatus(id, 'rendering', 'pemilik', 'Mulai render');
  runOfficeCommand(['render', id], id);
  segarkan(id);
}

export async function approveVideo(form: FormData) {
  const id = teks(form, 'id');
  const jadwal = teks(form, 'jadwal');
  const args = ['upload', id];
  let iso: string | undefined;
  if (jadwal) {
    iso = localToIso(jadwal, loadConfig().timeZone);
    // too soon (e.g. the page was open for a while and the suggested time has passed): back to the
    // episode with a clear warning instead of crashing the page
    if (new Date(iso).getTime() < Date.now() + MIN_SCHEDULE_GAP_MINUTES * 60_000) {
      redirect(`/episode/${id}?jadwal=terlalu-dekat`);
    }
    args.push(iso);
  }
  // tahan slot ini selama upload berjalan, supaya rekomendasi video berikutnya tidak bentrok
  updateEpisode(id, (e) => {
    e.selectedSchedule = iso;
    // approving for upload means it's no longer parked
    e.draftedAt = undefined;
  });
  setStatus(id, 'uploading', 'pemilik', iso ? `Video disetujui, tayang ${jadwal.replace('T', ' ')}` : 'Video disetujui');
  runOfficeCommand(args, id);
  segarkan(id);
}

export async function reject(form: FormData) {
  const id = teks(form, 'id');
  setStatus(id, 'rejected', 'pemilik', teks(form, 'alasan') || 'Ditolak pemilik');
  segarkan(id);
}

/**
 * Edit ulang episode yang sudah terjadwal/tayang. Upload lama dipindah ke `youtubeHistory`
 * (versi baru nanti diupload sebagai video baru, karena YouTube tidak bisa mengganti file video).
 * tujuan=video  → kembali ke persetujuan video (rekam ulang / render ulang)
 * tujuan=naskah → penulis merevisi naskah sesuai catatan
 * tarik=on      → video lama langsung dijadikan private (jadwal tayang batal); kalau tidak,
 *                 ditarik otomatis setelah versi baru diupload.
 */
export async function reopenForEdit(form: FormData) {
  const id = teks(form, 'id');
  const naskah = teks(form, 'tujuan') === 'naskah';
  const feedback = teks(form, 'feedback');
  if (naskah && !feedback) throw new Error('Tulis dulu apa yang perlu direvisi');
  const lama = getEpisode(id).youtube;
  updateEpisode(id, (e) => {
    if (e.youtube) e.youtubeHistory = [...(e.youtubeHistory ?? []), e.youtube];
    e.youtube = undefined;
    if (naskah) e.humanFeedback = feedback;
  });
  if (naskah) {
    setStatus(id, 'writing', 'pemilik', `Edit ulang, minta revisi naskah: ${feedback.slice(0, 80)}`);
    runOfficeCommand(['tulis', id], id);
  } else {
    setStatus(id, 'needs_video_approval', 'pemilik', 'Edit ulang video');
  }
  if (lama && form.get('tarik') === 'on') runOfficeCommand(['tarik', id], `${id}-tarik`);
  segarkan(id);
}

/**
 * Buat versi format lain (Shorts ↔ video biasa) dari episode yang sudah jadi: naskah, scenes,
 * metadata, dan rekaman yang sama, langsung dirender. File rekaman disalin supaya episode
 * kembaran bisa direkam ulang/dihapus tanpa mengganggu aslinya.
 */
export async function createAlternateFormat(form: FormData) {
  const id = teks(form, 'id');
  const ep = getEpisode(id);
  if (!ep.scenes || !ep.render) throw new Error('Episode belum punya video yang jadi');
  const format = (ep.idea.format ?? 'standard') === 'short' ? 'standard' : 'short';
  // video panjang tidak disalin utuh jadi Shorts (tidak akan dianggap Shorts oleh YouTube):
  // cerita dipecah jadi beberapa Shorts dari scenes intinya
  const isi = contentDuration(ep);
  if (format === 'short' && isi !== undefined && isi > SHORTS_LIMIT_SECONDS) {
    if (ep.idea.type === 'memorization') throw new Error('Video hafalan ini terlalu panjang untuk Shorts (lebih dari 3 menit)');
    return mulaiPecahShorts(id, autoShortsCount(isi));
  }
  const baru = createEpisodeFromIdea({ ...ep.idea, format }, 'pemilik');

  const pub = path.join(paths.videoPkg(), 'public');
  const salinan = new Map<string, string>();
  const salin = (rel: string | null | undefined) => {
    if (!rel) return rel ?? undefined;
    if (!salinan.has(rel)) {
      const nama = path.basename(rel);
      const tujuan = `${path.dirname(rel)}/${nama.startsWith(id) ? baru.id + nama.slice(id.length) : `${baru.id}-${nama}`}`;
      if (fs.existsSync(path.join(pub, rel))) fs.copyFileSync(path.join(pub, rel), path.join(pub, tujuan));
      salinan.set(rel, tujuan);
    }
    return salinan.get(rel);
  };

  updateEpisode(baru.id, (e) => {
    const asal = structuredClone(ep);
    e.twin = id;
    e.script = asal.script;
    e.review = asal.review;
    e.scenes = asal.scenes;
    // metadata TIDAK disalin: Shorts & video biasa beda judul/deskripsi/tagar (dibuat ulang sebelum render)
    e.memorization = asal.memorization;
    e.recordingMode = asal.recordingMode;
    e.audioFile = salin(asal.audioFile);
    e.audioParts = asal.audioParts?.map((f) => salin(f)!);
    e.audioPerScene = asal.audioPerScene?.map((f) => salin(f) ?? null);
    e.sceneOffsets = asal.sceneOffsets;
    e.voicePitch = asal.voicePitch;
    e.characterEffects = asal.characterEffects;
    e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: `Versi ${FORMAT_LABEL[format]} dari episode ${id} (materi & rekaman sama)` });
  });
  updateEpisode(id, (e) => {
    e.twin = baru.id;
    e.log.push({ time: new Date().toISOString(), by: 'pemilik', message: `Dibuat versi ${FORMAT_LABEL[format]}: ${baru.id}` });
  });
  setStatus(baru.id, 'rendering', 'pemilik', `Metadata & render versi ${FORMAT_LABEL[format]}`);
  runOfficeCommand(['metadata', baru.id, 'render'], baru.id);
  segarkan(id);
  redirect(`/episode/${baru.id}`);
}

/** Pecah video biasa yang sudah jadi menjadi beberapa Shorts dari scenes pentingnya. */
export async function splitIntoShorts(form: FormData) {
  const id = teks(form, 'id');
  // 'otomatis' (atau kosong) = sesuai panjang video
  const jumlah = Math.min(5, Math.max(1, Number(teks(form, 'jumlah')) || autoShortsCount(contentDuration(getEpisode(id)))));
  mulaiPecahShorts(id, jumlah, teks(form, 'arahan'));
}

/** One Short from the scenes the owner ticked; the Director only writes its title and description. */
export async function shortFromPickedScenes(form: FormData) {
  const id = teks(form, 'id');
  const ep = getEpisode(id);
  const picked = parseSceneSelection(form.getAll('adegan').map(String), ep.scenes?.length ?? 0);
  const seconds = ep.render?.scenes?.map((s) => s.duration) ?? [];
  if (selectionProblem(seconds, picked) || isBusy(shortsSplitMarker(id))) return;
  const arahan = teks(form, 'arahan');
  addLog(id, 'pemilik', `Minta Shorts dari adegan ${picked.join(', ')}${arahan ? `: ${arahan.slice(0, 80)}` : ''}`);
  markStarting(shortsSplitMarker(id));
  runOfficeCommand(['shorts-pilih', id, picked.join(','), ...(arahan ? [arahan] : [])], `${id}-shorts`);
  segarkan(id);
  redirect('/board');
}

function mulaiPecahShorts(id: string, jumlah: number, arahan = '') {
  if (isBusy(shortsSplitMarker(id))) return;
  addLog(id, 'pemilik', `Minta ${jumlah} Shorts dari inti video${arahan ? `: ${arahan.slice(0, 80)}` : ''}`);
  // shown as in progress right away, before the worker process is up
  markStarting(shortsSplitMarker(id));
  runOfficeCommand(['shorts', id, String(jumlah), ...(arahan ? [arahan] : [])], `${id}-shorts`);
  segarkan(id);
  // the new Shorts appear on the work board one by one, so follow the progress there
  redirect('/board');
}

/** Channel Manager membuat ulang judul, deskripsi & tags sesuai format episode. */
export async function regenerateMetadata(form: FormData) {
  const id = teks(form, 'id');
  if (isBusy(`${id}-metadata`)) return;
  const arahan = teks(form, 'arahan');
  if (arahan) addLog(id, 'pemilik', `Minta judul & SEO diubah: ${arahan.slice(0, 120)}`);
  // shown as busy right away, before the worker is up
  markStarting(`${id}-metadata`);
  runOfficeCommand(['metadata', id, '-', ...(arahan ? [arahan] : [])], `${id}-metadata`);
  segarkan(id);
}

/** Minta Channel Manager menyusun rencana jadwal tayang. */
export async function requestPublishPlan(form: FormData) {
  const arahan = teks(form, 'arahan');
  runOfficeCommand(arahan ? ['rencana', arahan] : ['rencana']);
  revalidatePath('/schedule');
}

/** Pemilik mengubah rencana jadwal tayang secara manual. */
export async function savePublishPlan(form: FormData) {
  const cfg = loadConfig();
  const lama = publishPlan(cfg);
  const slot = form
    .getAll('jam')
    .map((j, i) => ({ time: String(j).trim(), format: String(form.getAll('formatSlot')[i] ?? 'all') }))
    .filter((s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s.time) && ['all', ...FORMATS].includes(s.format)) as PublishSlot[];
  const hari = form
    .getAll('hari')
    .map(Number)
    .filter((h) => h >= 0 && h <= 6);
  if (!slot.length) throw new Error('Isi minimal satu jam tayang');
  if (!hari.length) throw new Error('Pilih minimal satu hari tayang');
  cfg.publishPlan = {
    videosPerDay: Math.min(6, Math.max(1, Number(teks(form, 'videoPerHari')) || 1)),
    days: hari.sort(),
    slots: [...new Map(slot.map((s) => [`${s.time}-${s.format}`, s])).values()].sort((a, b) => a.time.localeCompare(b.time)),
    // isi slot video biasa per hari (Minggu–Sabtu): cerita / hafalan / kompilasi / bebas
    weekPlan: Array.from({ length: 7 }, (_, h) => {
      const v = teks(form, `isiHari-${h}`) as DayContent;
      return v in DAY_CONTENT_LABEL ? v : weekPlan(lama)[h];
    }),
    reason: lama.reason,
    by: 'owner',
    modified: new Date().toISOString(),
  };
  saveConfig(cfg);
  revalidatePath('/schedule');
  revalidatePath('/episode/[id]', 'page');
}

/** Nama playlist tujuan per seri (kosong = bawaan). */
export async function savePlaylists(form: FormData) {
  const cfg = loadConfig();
  cfg.series = cfg.series.map((s) => {
    const nama = teks(form, `playlist-${s.id}`);
    const { playlist: _, ...lain } = s;
    return nama ? { ...lain, playlist: nama } : lain;
  });
  saveConfig(cfg);
  revalidatePath('/settings');
}

/** Masukkan video yang sudah diupload tapi belum masuk playlist. */
/**
 * Hubungkan Page Facebook: App ID & App Secret dari aplikasi Meta + token pengguna dari Graph API Explorer.
 * App Secret hanya dipakai untuk menukar token, tidak disimpan. Hasil/galat ditampilkan di Pengaturan.
 */
export async function connectFacebookPage(form: FormData) {
  let pesan: string;
  try {
    const conn = await connectFacebook({ appId: teks(form, 'appId'), appSecret: teks(form, 'appSecret'), userToken: teks(form, 'token'), page: teks(form, 'page') });
    pesan = `ok:Terhubung ke Page "${conn.pageName}"`;
  } catch (e) {
    pesan = `gagal:${(e as Error).message}`;
  }
  revalidatePath('/settings');
  redirect(`/settings?facebook=${encodeURIComponent(pesan)}#facebook`);
}

export async function disconnectFacebookPage() {
  disconnectFacebook();
  revalidatePath('/settings');
}

/** Kirim ke Page Facebook: satu episode, atau tanpa id semua video terjadwal yang belum ada di Facebook. */
export async function sendToFacebook(form: FormData) {
  const id = teks(form, 'id');
  runOfficeCommand(id ? ['facebook', id] : ['facebook'], id || undefined);
  revalidatePath('/settings');
  revalidatePath('/published');
  if (id) segarkan(id);
}

/** Post an episode that already aired on Facebook to the Page again, right away. */
export async function repostToFacebookNow(form: FormData) {
  const id = teks(form, 'id');
  const marker = `facebook-ulang-${id}`;
  const ep = getEpisode(id);
  if (!isLiveOnFacebook(ep) || isBusy(marker)) return;
  markStarting(marker);
  addLog(id, 'pemilik', 'Minta unggah ulang ke Facebook sekarang');
  runOfficeCommand(['facebook-ulang', id], id);
  revalidatePath('/published');
  segarkan(id);
}

export async function addAllToPlaylists() {
  runOfficeCommand(['playlist']);
  revalidatePath('/published');
  revalidatePath('/settings');
}

/** The account a monetization form is about: tasnie.journey or (by default) the children's channel. */
const formAccount = (form: FormData): SocialAccount => (form.get('account') === 'journey' ? 'journey' : 'kids');
const MONETIZATION_PATH: Record<SocialAccount, string> = { kids: '/monetization', journey: '/journey/monetisasi' };

/** Catat ulang angka YouTube & Facebook hari ini (menu Monetisasi). */
export async function refreshMetrics(form: FormData) {
  const account = formAccount(form);
  runOfficeCommand(account === 'kids' ? ['metrik'] : ['metrik', account], metricsMarker(account));
  revalidatePath(MONETIZATION_PATH[account]);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Target tanggal monetisasi per platform; kosong = tanpa target. */
export async function saveMonetizationGoals(form: FormData) {
  const cfg = loadConfig();
  const date = (key: string) => (ISO_DATE.test(teks(form, key)) ? teks(form, key) : undefined);
  const goals = { youtube: date('youtube'), facebook: date('facebook') };
  const kept = goals.youtube || goals.facebook ? goals : undefined;
  const account = formAccount(form);
  if (account === 'kids') cfg.monetizationGoals = kept;
  else cfg.journeyMonetizationGoals = kept;
  saveConfig(cfg);
  revalidatePath(MONETIZATION_PATH[account]);
}

/** Pengaturan riset harian otomatis + pasang/lepas penjadwal macOS. */
export async function saveDailyResearch(form: FormData) {
  const cfg = loadConfig();
  const aktif = form.get('aktif') === 'on';
  const jam = /^([01]\d|2[0-3]):[0-5]\d$/.test(teks(form, 'jam')) ? teks(form, 'jam') : '07:00';
  const jumlahIde = Math.min(8, Math.max(1, Number(teks(form, 'jumlahIde')) || 4));
  cfg.dailyResearch = { active: aktif, time: jam, ideaCount: jumlahIde };
  saveConfig(cfg);
  // penjadwal ikut dipasang/dilepas, supaya cukup satu tombol
  runOfficeCommand([aktif || cfg.dailyProduct?.active !== false ? 'harian-pasang' : 'harian-lepas']);
  revalidatePath('/settings');
}

/** Revisi adegan & visual video yang sudah dirender; narasi & rekaman tetap, lalu dirender ulang. */
export async function requestVideoRevision(form: FormData) {
  const id = teks(form, 'id');
  const feedback = teks(form, 'feedback');
  if (!feedback) return;
  updateEpisode(id, (e) => {
    e.directionFeedback = feedback;
  });
  setStatus(id, 'directing', 'pemilik', `Minta revisi video: ${feedback.slice(0, 80)}`);
  runOfficeCommand(['revisi-video', id], id);
  segarkan(id);
}

/** Simpan episode ke Draft: tidak akan ditayangkan dulu; statusnya disimpan supaya bisa dilanjutkan. */
export async function moveToDraft(form: FormData) {
  const id = teks(form, 'id');
  const ep = getEpisode(id);
  if (BUSY_STATUSES.includes(ep.status)) throw new Error('Episode sedang dikerjakan agen; tunggu sampai selesai dulu');
  if (NO_DRAFT_STATUSES.includes(ep.status)) throw new Error('Episode sudah diupload ke YouTube; tidak bisa dipindah ke Draft');
  updateEpisode(id, (e) => {
    e.draftedAt = new Date().toISOString();
  });
  addLog(id, 'pemilik', 'Dipindah ke Draft (tidak ditayangkan dulu)');
  segarkan(id);
}

/** Keluarkan episode dari Draft: lanjut dari langkah terakhirnya. */
export async function restoreFromDraft(form: FormData) {
  const id = teks(form, 'id');
  updateEpisode(id, (e) => {
    e.draftedAt = undefined;
  });
  addLog(id, 'pemilik', 'Dikeluarkan dari Draft');
  segarkan(id);
}

/** Pulihkan episode yang error / ditolak ke langkah yang masuk akal. */
export async function recover(form: FormData) {
  const id = teks(form, 'id');
  const ep = getEpisode(id);
  if (ep.idea.type === 'compilation' && !ep.render) {
    // a compilation has no script or recording: just join the videos again
    setStatus(id, 'rendering', 'pemilik', 'Dipulihkan; menggabungkan video lagi');
    runOfficeCommand(['render', id], id);
    segarkan(id);
    return;
  }
  const status = ep.render ? 'needs_video_approval' : ep.scenes ? 'needs_audio' : ep.script ? 'needs_script_approval' : 'idea';
  setStatus(id, status, 'pemilik', 'Dipulihkan');
  segarkan(id);
}

export async function saveMusicSettings(form: FormData) {
  const cfg = loadConfig();
  const volume = Math.min(100, Math.max(0, Number(teks(form, 'volume')) || 0)) / 100;
  cfg.music = { ...cfg.music, volume, inShorts: form.get('diShorts') === 'on' };
  saveConfig(cfg);
  revalidatePath('/settings');
}

export async function deleteMusic(form: FormData) {
  const jenis = teks(form, 'jenis') as MusicType;
  const cfg = loadConfig();
  const file = MUSIC_TYPES.includes(jenis) ? cfg.music?.[jenis] : undefined;
  if (!cfg.music || !file) return;
  fs.rmSync(path.join(paths.videoPkg(), 'public', file), { force: true });
  delete cfg.music[jenis];
  saveConfig(cfg);
  revalidatePath('/settings');
}

export async function savePitch(id: string, semiton: number) {
  updateEpisode(id, (e) => {
    e.voicePitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.round(semiton * 2) / 2)) || undefined;
  });
  segarkan(id);
}

export async function saveCharacterEffects(id: string, aktif: boolean) {
  updateEpisode(id, (e) => {
    e.characterEffects = aktif ? undefined : false;
  });
  segarkan(id);
}

export async function saveCharacterVoices(form: FormData) {
  const cfg = loadConfig();
  const baca = (p: string) =>
    form.get(`${p}-reset`) === 'on'
      ? undefined
      : {
          pitch: Math.max(CHARACTER_PITCH_LIMITS.min, Math.min(CHARACTER_PITCH_LIMITS.max, Number(teks(form, `${p}-nada`)) || 0)),
          // children's education: speech may be slowed down, never sped up
          tempo: clampSpeakingTempo((Number(teks(form, `${p}-tempo`)) || 100) / 100),
        };
  const suara: NonNullable<typeof cfg.characterVoices> = {};
  for (const p of SPEAKERS) {
    const s = baca(p);
    if (s) suara[p] = s;
  }
  cfg.characterVoices = suara;
  cfg.memorizationVoice = baca('memorization');
  saveConfig(cfg);
  revalidatePath('/settings');
}

/** Isi SATU adegan yang belum direkam dengan suara AI gratis (bacaan Arab tetap rekam sendiri). */
export async function fillAiVoices(form: FormData) {
  const id = teks(form, 'id');
  // with a scene number: only that scene; without: every empty scene, one after another
  const adegan = teks(form, 'adegan') ? Number(teks(form, 'adegan')) : undefined;
  if (adegan !== undefined && (!Number.isInteger(adegan) || adegan < 1)) return;
  // one AI job per episode at a time; the progress mark is written right now (before the worker starts)
  // so a second click in between is refused and the scene shows its loading state immediately
  if (isBusy(aiJobMarker(id)) || aiVoiceInProgress(id) !== undefined) return;
  const ep = getEpisode(id);
  const pertama = adegan
    ? adegan - 1
    : (ep.scenes ?? []).findIndex((s, i) => !ep.audioPerScene?.[i] && !needsHumanVoice(s));
  if (pertama < 0) return;
  setAiVoiceProgress(id, pertama);
  addLog(id, 'pemilik', adegan ? `Minta adegan ${adegan} diisi suara AI` : 'Minta semua adegan kosong diisi suara AI satu per satu');
  runOfficeCommand(adegan ? ['suara-ai', id, String(adegan)] : ['suara-ai', id], id);
  segarkan(id);
}

/** Isi ayat hafalan yang belum direkam dengan bacaan qari; efek suara anak tetap dipasang saat render. */
export async function fillQariRecitations(form: FormData) {
  const id = teks(form, 'id');
  if (isBusy(aiJobMarker(id)) || qariInProgress(id) !== undefined) return;
  const ep = getEpisode(id);
  const [firstEmpty] = versesWithoutRecording(ep);
  const chosen = teks(form, 'qari');
  const qari = isQariId(chosen) ? chosen : suggestedQari(ep, loadConfig());
  if (qariUnavailableReason(ep) || firstEmpty === undefined) return;
  // written before the worker starts, so the page shows the progress from the click on
  setQariProgress(id, firstEmpty);
  addLog(id, 'pemilik', `Minta ayat yang kosong diisi bacaan ${QARIS[qari].name}`);
  runOfficeCommand(['suara-qari', id, qari], id);
  segarkan(id);
}

/**
 * Pemilik memutuskan adegan berbacaan Arab (misal ajakan mengulang doa dalam huruf Latin) boleh dibacakan
 * suara AI, atau membatalkannya supaya kembali direkam sendiri. Rekaman yang sudah ada tidak diubah.
 */
export async function setSceneAiVoiceAllowed(form: FormData) {
  const id = teks(form, 'id');
  const i = Number(teks(form, 'adegan')) - 1;
  const boleh = teks(form, 'boleh') === 'ya';
  const ep = getEpisode(id);
  if (!ep.scenes?.[i] || ep.idea.type === 'memorization' || Boolean(ep.scenes[i].aiVoiceAllowed) === boleh) return;
  updateEpisode(id, (e) => {
    e.scenes![i].aiVoiceAllowed = boleh || undefined;
  });
  addLog(id, 'pemilik', boleh ? `Adegan ${i + 1} boleh memakai suara AI (walau ada bacaan Arab)` : `Adegan ${i + 1} kembali direkam sendiri (bacaan Arab)`);
  segarkan(id);
}

/** Hapus permanen episode di Draft atau Arsip (ditolak / error), setelah pemilik mencentang konfirmasi. */
export async function deleteArchivedEpisode(form: FormData) {
  const id = teks(form, 'id');
  if (form.get('yakin') !== 'on') return;
  const ep = getEpisode(id);
  if (deleteBlockers(ep).length || isBusy(aiJobMarker(id))) return;
  deleteEpisode(id);
  revalidatePath('/board');
  // back to the board as it was (filters, open columns) when deleted from a card
  const kembali = teks(form, 'kembali');
  redirect(kembali.startsWith('/board') ? kembali : `/board?open=${ep.draftedAt ? 'draft' : 'arsip'}`);
}

/**
 * Ubah sendiri narasi (dan teks layar) satu adegan. Untuk adegan doa, kartu doa bisa dimatikan supaya
 * adegan jadi cerita biasa tanpa teks Arab. Rekaman lama adegan itu tidak cocok lagi, jadi dilepas
 * (file tidak dihapus) dan episode kembali ke tahap rekam bila perlu.
 */
/** The owner edits one scene of the script (narration, visual direction) before approving it. */
export async function editScriptScene(form: FormData) {
  const id = teks(form, 'id');
  const index = Number(teks(form, 'adegan')) - 1;
  const ep = getEpisode(id);
  if (ep.status !== 'needs_script_approval' || !ep.script) return;
  const script = withEditedScene(ep.script, index, String(form.get('narasi') ?? ''), String(form.get('arahan') ?? ''), chosenVoiceTone(teks(form, 'nadaPilih'), teks(form, 'nadaKetik')));
  if (!script) return;
  updateEpisode(id, (e) => {
    e.script = script;
  });
  addLog(id, 'pemilik', `Adegan ${index + 1} diubah sebelum naskah disetujui`);
  segarkan(id);
}

export async function editSceneText(form: FormData) {
  const id = teks(form, 'id');
  const i = Number(teks(form, 'adegan')) - 1;
  const narasi = String(form.get('narasi') ?? '').replace(/\s+/g, ' ').trim();
  if (!narasi) return;
  const ep = getEpisode(id);
  const scene = ep.scenes?.[i];
  if (!scene || !ep.script?.scenes[i]) return;
  const tanpaKartu = Boolean(scene.prayer) && form.get('kartuDoa') !== 'on';
  const teksLayar = teks(form, 'teksLayar');
  const nadaSuara = chosenVoiceTone(teks(form, 'nadaPilih'), teks(form, 'nadaKetik'));
  const narasiBerubah = narasi !== scene.narration;
  const nadaBerubah = nadaSuara !== (cleanVoiceTone(scene.voiceTone) ?? '');
  // a new tone only matters for an AI voice: the owner's own recording is kept
  const suaraAiUlang = nadaBerubah && !narasiBerubah && ep.recordingMode === 'per-scene' && Boolean(ep.aiVoiceScenes?.[i] && ep.audioPerScene?.[i]);
  if (!narasiBerubah && !nadaBerubah && !tanpaKartu && teksLayar === (scene.screenText ?? '')) return;

  let lepasRekaman = false;
  updateEpisode(id, (e) => {
    const s = e.scenes![i];
    s.narration = narasi;
    e.script!.scenes[i].narration = narasi;
    s.screenText = teksLayar || undefined;
    s.voiceTone = nadaSuara || undefined;
    // kept on the script too, so a later re-direction by the Director keeps the owner's tone
    e.script!.scenes[i].voiceTone = nadaSuara || undefined;
    if (suaraAiUlang) {
      e.audioPerScene![i] = null;
      if (e.sceneOffsets) e.sceneOffsets[i] = null;
      e.aiVoiceScenes![i] = false;
      lepasRekaman = true;
    }
    if (tanpaKartu) {
      // prayer card off → an ordinary story scene (no Arabic on screen)
      s.prayer = undefined;
      s.type = 'story';
      e.script!.scenes[i].type = 'story';
    }
    if (narasiBerubah) {
      if (e.recordingMode === 'per-scene' && e.audioPerScene?.[i]) {
        e.audioPerScene[i] = null;
        if (e.sceneOffsets) e.sceneOffsets[i] = null;
        if (e.aiVoiceScenes) e.aiVoiceScenes[i] = false;
        lepasRekaman = true;
      } else if (e.recordingMode !== 'per-scene' && (e.audioFile || e.audioParts?.length)) {
        // one recording for the whole episode no longer matches the script
        e.audioFile = undefined;
        e.audioParts = undefined;
        lepasRekaman = true;
      }
      if (e.scenePreviews?.[i]) delete e.scenePreviews[i];
    }
  });
  addLog(
    id,
    'pemilik',
    suaraAiUlang
      ? `Nada suara AI adegan ${i + 1} diubah ke "${nadaSuara || 'biasa'}"; suara AI-nya perlu dibuat ulang`
      : `Narasi adegan ${i + 1} diubah${tanpaKartu ? ' (kartu doa dimatikan)' : ''}${lepasRekaman ? '; rekamannya perlu direkam ulang' : ''}`,
  );
  if (lepasRekaman && ['needs_video_approval', 'error'].includes(ep.status)) {
    setStatus(
      id,
      'needs_audio',
      'pemilik',
      suaraAiUlang ? `Suara AI adegan ${i + 1} perlu dibuat ulang dengan nada baru` : `Adegan ${i + 1} perlu direkam ulang setelah narasinya diubah`,
    );
  }
  segarkan(id);
}

/** Perbaiki satu adegan sesuai arahan pemilik (narasi tetap), lalu render pratinjau adegan itu saja. */
export async function reviseOneScene(form: FormData) {
  const id = teks(form, 'id');
  // one AI helper job per episode at a time (repeated clicks would spend the free quota twice)
  if (isBusy(aiJobMarker(id)) || sceneRevisionInProgress(id) !== undefined) return;
  const adegan = teks(form, 'adegan');
  const arahan = teks(form, 'arahan');
  if (!arahan) return;
  // marked before the worker starts, so the page shows the scene as being fixed right away
  setSceneRevisionProgress(id, Number(adegan) - 1);
  addLog(id, 'pemilik', `Minta adegan ${adegan} diperbaiki: ${arahan.slice(0, 80)}`);
  runOfficeCommand(['revisi-adegan', id, adegan, arahan], id);
  segarkan(id);
}

/** Buat ilustrasi AI untuk adegan penting (atau gambar ulang satu adegan). */
export async function generateIllustrations(form: FormData) {
  const id = teks(form, 'id');
  // one AI helper job per episode at a time (repeated clicks would spend the free quota twice)
  if (isBusy(aiJobMarker(id))) return;
  const adegan = teks(form, 'adegan');
  addLog(id, 'pemilik', adegan ? `Minta ilustrasi adegan ${adegan} digambar ulang` : 'Minta ilustrasi AI untuk adegan penting');
  runOfficeCommand(adegan ? ['ilustrasi', id, adegan] : ['ilustrasi', id], id);
  segarkan(id);
}

/** Hapus ilustrasi satu adegan: adegan itu kembali memakai animasi biasa. */
export async function removeIllustration(form: FormData) {
  const id = teks(form, 'id');
  const i = Number(teks(form, 'adegan')) - 1;
  updateEpisode(id, (e) => {
    const ill = e.scenes?.[i]?.illustration;
    if (!ill) return;
    if (ill.image) fs.rmSync(path.join(paths.videoPkg(), 'public', ill.image), { force: true });
    delete e.scenes![i].illustration;
  });
  addLog(id, 'pemilik', `Ilustrasi adegan ${i + 1} dihapus (kembali ke animasi)`);
  segarkan(id);
}

/** Gaya visual episode: animasi karakter saja, atau ditambah ilustrasi AI. */
export async function setEpisodeVisualStyle(form: FormData) {
  const id = teks(form, 'id');
  const gaya = teks(form, 'gaya');
  updateEpisode(id, (e) => {
    e.visualStyle = gaya === 'ai-illustration' || gaya === 'animation' ? gaya : undefined;
  });
  segarkan(id);
}

/** Gaya visual bawaan channel. */
export async function saveVisualStyle(form: FormData) {
  const cfg = loadConfig();
  cfg.visualStyle = teks(form, 'gaya') === 'ai-illustration' ? 'ai-illustration' : undefined;
  // painted backgrounds are on unless switched off, so only "off" is written
  cfg.paintedBackgrounds = form.get('lukisan') === 'on' ? undefined : false;
  saveConfig(cfg);
  revalidatePath('/settings');
}

/** Simpan instruksi agen (pedoman/niche channel atau instruksi satu pegawai) ke file prompt-nya. */
export async function saveAgentPrompt(form: FormData) {
  const name = teks(form, 'nama');
  const content = String(form.get('isi') ?? '').replace(/\r\n/g, '\n').trim();
  // only known prompt files can be written, and never emptied
  if (!(name in EDITABLE_PROMPTS) || content.length < 20) return;
  fs.writeFileSync(path.join(paths.prompts(), `${name}.md`), `${content}\n`);
  revalidatePath('/settings');
}

/** Nama & sifat tiap tokoh, warna tokoh yang digambar. */
export async function saveCharacters(form: FormData) {
  const cfg = loadConfig();
  const profiles: NonNullable<typeof cfg.characters> = {};
  for (const id of SPEAKERS) {
    const name = teks(form, `${id}-nama`);
    const description = teks(form, `${id}-sifat`);
    const def = DEFAULT_CHARACTER_PROFILES[id];
    // only store what differs from the defaults, so later default improvements still apply
    if ((name && name !== def.name) || (description && description !== def.description)) profiles[id] = { name, description };
  }
  const hex = (v: string) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : undefined);
  const looks: CharacterLooks = {};
  for (const id of CHARACTERS) {
    const own: Record<string, string> = {};
    for (const [part, def] of Object.entries(DEFAULT_CHARACTER_LOOKS[id])) {
      const v = form.get(`${id}-reset`) === 'on' ? undefined : hex(teks(form, `${id}-${part}`));
      // only store colors that differ from the original artwork
      if (v && v !== def.toUpperCase()) own[part] = v;
    }
    if (Object.keys(own).length) (looks as Record<string, Record<string, string>>)[id] = own;
  }
  cfg.characters = Object.keys(profiles).length ? profiles : undefined;
  cfg.characterLooks = Object.keys(looks).length ? looks : undefined;
  saveConfig(cfg);
  revalidatePath('/settings');
}

/** Latar yang boleh dipakai Sutradara + nama tampilannya. */
export async function saveBackgrounds(form: FormData) {
  const cfg = loadConfig();
  const off = BACKGROUNDS.filter((b) => form.get(`aktif-${b}`) !== 'on');
  const labels: Partial<Record<Background, string>> = {};
  for (const b of BACKGROUNDS) {
    const label = teks(form, `nama-${b}`);
    if (label && label !== BACKGROUND_LABEL[b]) labels[b] = label;
  }
  // at least one background must stay usable
  cfg.disabledBackgrounds = off.length && off.length < BACKGROUNDS.length ? off : undefined;
  cfg.backgroundLabels = Object.keys(labels).length ? labels : undefined;
  saveConfig(cfg);
  revalidatePath('/settings');
}

export async function changeRecordingMode(form: FormData) {
  const id = teks(form, 'id');
  const mode: RecordingMode = teks(form, 'mode') === 'per-scene' ? 'per-scene' : 'sequential';
  updateEpisode(id, (e) => {
    e.recordingMode = mode;
    // file gabungan lama tidak berlaku lagi; dibuat ulang saat render
    e.audioFile = mode === 'sequential' && e.audioParts?.length === 1 ? e.audioParts[0] : undefined;
    if (e.memorization) e.memorization.segmentStarts = undefined;
  });
  segarkan(id);
}

export async function deleteRecordings(form: FormData) {
  const id = teks(form, 'id');
  const ep = getEpisode(id);
  const pub = path.join(paths.videoPkg(), 'public');
  for (const f of [...(ep.audioParts ?? []), ...(ep.audioPerScene ?? []), ep.audioFile]) if (f) fs.rmSync(path.join(pub, f), { force: true });
  updateEpisode(id, (e) => {
    e.audioParts = undefined;
    e.audioPerScene = undefined;
    e.sceneOffsets = undefined;
    e.audioFile = undefined;
    if (e.memorization) e.memorization.segmentStarts = undefined;
  });
  segarkan(id);
}

/**
 * Move one subtitle line of a rendered scene: a little earlier/later (`geser` seconds), or to the moment the
 * owner marked while watching (`waktu` = seconds into the video). Takes effect at the next render.
 */
export async function moveSubtitle(form: FormData) {
  const id = teks(form, 'id');
  const sceneIndex = Number(teks(form, 'adegan')) - 1;
  const line = Number(teks(form, 'baris'));
  const nudge = Number(teks(form, 'geser'));
  const markedAt = Number(teks(form, 'waktu'));
  const ep = getEpisode(id);
  const scene = ep.scenes?.[sceneIndex];
  const rendered = ep.render?.scenes?.[sceneIndex];
  if (!scene || !rendered || !Number.isInteger(line) || line < 0) return;
  const lines = subtitleLines(scene.narration, SUBTITLE_MAX_WORDS[ep.idea.format === 'short' ? 'short' : 'standard']);
  if (line >= lines.length) return;
  const speech = Math.max(1, rendered.duration - SPEECH_BREATH_SECONDS);
  const shifts = scene.subtitleShifts ?? [];
  // the video starts each line where the recording says it, when its pauses were measured at render
  const aligned = rendered.speechAlignment ? alignedLineStarts(scene.narration, lines, rendered.speechAlignment) : undefined;
  const current = subtitleStarts(lines, speech, shifts, aligned)[line];
  const wanted = teks(form, 'waktu') && Number.isFinite(markedAt) ? markedAt - rendered.start : current + (Number.isFinite(nudge) ? nudge : 0);
  updateEpisode(id, (e) => {
    const s = e.scenes?.[sceneIndex];
    if (s) s.subtitleShifts = moveSubtitleLine(lines, speech, shifts, line, wanted, aligned);
  });
  segarkan(id);
}

/** Have the action builder write an action the Director asked for (on its own branch, with a sample clip). */
export async function buildAction(form: FormData) {
  await startActionJob(form, 'aksi-baru', { status: 'building', note: 'Menyiapkan salinan proyek untuk Pembuat Aksi…' });
}

/**
 * Build, one after another, every new action an episode still needs, so none is missed before it is rendered.
 * Each queued request shows as waiting its turn until the builder gets to it.
 */
export async function buildEpisodeActions(form: FormData) {
  const id = teks(form, 'id');
  const marker = episodeActionQueueMarker(id);
  const names = actionsToBuild(listActionRequests(), id).filter((name) => !isBusy(`aksi-${name}`));
  if (!names.length || isBusy(marker)) return;
  markStarting(marker);
  for (const name of names) updateActionRequest(name, { status: 'building', note: 'Menunggu giliran Pembuat Aksi…' });
  runOfficeCommand(['aksi-baru-episode', id, ...names], marker);
}

/** Merge a built action into the project after the owner watched its sample. */
export async function approveAction(form: FormData) {
  await startActionJob(form, 'aksi-setujui', { note: 'Menggabungkan aksi ke proyek…', problem: undefined });
}

/** Drop a built action (or a request the owner does not want). */
export async function rejectAction(form: FormData) {
  await startActionJob(form, 'aksi-tolak', { note: 'Membuang aksi ini…' });
}

async function startActionJob(form: FormData, command: string, change: Parameters<typeof updateActionRequest>[1]) {
  const name = teks(form, 'nama');
  const marker = `aksi-${name}`;
  if (!getActionRequest(name) || isBusy(marker)) return;
  markStarting(marker);
  updateActionRequest(name, change);
  runOfficeCommand([command, name], marker);
  // No revalidatePath here: a revalidating action re-renders the page as a navigation that scrolls to the top.
  // The page's StayInPlaceForm refreshes it with router.refresh(), which keeps the owner's scroll position.
}

/** Let the Director redo a scene with an action that was just built for it. */
export async function applyNewAction(form: FormData) {
  const name = teks(form, 'nama');
  const id = teks(form, 'id');
  const scene = Number(teks(form, 'adegan'));
  const request = getActionRequest(name);
  if (!request || request.status !== 'approved' || !Number.isInteger(scene) || scene < 1) return;
  if (isBusy(aiJobMarker(id)) || sceneRevisionInProgress(id) !== undefined) return;
  setSceneRevisionProgress(id, scene - 1);
  const arahan = `Pakai aksi baru "${name}" di adegan ini: ${request.description}`;
  addLog(id, 'pemilik', `Minta adegan ${scene} memakai aksi baru "${name}"`);
  runOfficeCommand(['revisi-adegan', id, String(scene), arahan], id);
  segarkan(id);
  redirect(`/episode/${id}`);
}

/** Mark one notification read (the owner opened it). */
export async function markNotificationRead(id: string) {
  markNotificationsRead(id);
  revalidatePath('/', 'layout');
}

/** Mark every notification read. */
export async function markAllNotificationsRead() {
  markNotificationsRead();
  revalidatePath('/', 'layout');
}

/** How every character's face is drawn in videos rendered from now on (faceless or with faces). */
export async function saveFaceStyle(form: FormData) {
  const chosen = teks(form, 'gayaWajah');
  if (!(FACE_STYLES as readonly string[]).includes(chosen)) return;
  const cfg = loadConfig();
  cfg.faceStyle = chosen as FaceStyle;
  saveConfig(cfg);
  revalidatePath('/settings');
}

/** Qari proposed for verses that are not recorded yet. */
export async function saveQari(form: FormData) {
  const chosen = teks(form, 'qari');
  if (!isQariId(chosen)) return;
  const cfg = loadConfig();
  cfg.qari = chosen;
  saveConfig(cfg);
  revalidatePath('/settings');
}

// ---------------------------------------------------------------- products

/** Make one product now (type and episode chosen automatically when left empty). */
export async function makeProductNow(form: FormData) {
  if (isBusy('produk')) return;
  const type = PRODUCT_TYPES.find((t) => t === teks(form, 'jenis'));
  const episode = teks(form, 'episode');
  // an empty type lets the maker choose; the episode is optional
  const args = ['produk', type ?? ''];
  if (episode) args.push(episode);
  markStarting('produk');
  runOfficeCommand(args, 'produk');
  revalidatePath('/products');
}

/** Draw a product's pages again from its saved content (after the page drawings changed). */
export async function redrawProductNow(form: FormData) {
  const id = teks(form, 'id');
  if (!getProduct(id) || isBusy(`produk-${id}`)) return;
  markStarting(`produk-${id}`);
  updateProduct(id, { status: 'making', note: 'Menggambar ulang halaman…' });
  runOfficeCommand(['produk-gambar-ulang', id], `produk-${id}`);
  revalidatePath('/products');
}

/** The owner checked the content and its sources: ready to upload by hand. */
export async function approveProduct(form: FormData) {
  updateProduct(teks(form, 'id'), { status: 'ready', note: 'Disetujui: unggah ke lynk.id dan Shopee, lalu tandai sudah diunggah.' });
  revalidatePath('/products');
}

export async function rejectProduct(form: FormData) {
  updateProduct(teks(form, 'id'), { status: 'rejected', note: 'Ditolak pemilik channel.' });
  revalidatePath('/products');
}

/** Mark a product uploaded on one marketplace, with the link to its listing when given. */
export async function markProductListed(form: FormData) {
  const product = getProduct(teks(form, 'id'));
  const market = MARKETPLACES.find((m) => m === teks(form, 'pasar'));
  if (!product || !market) return;
  const url = teks(form, 'url');
  const listed = { ...product.listed, [market]: { at: new Date().toISOString(), ...(/^https?:\/\//.test(url) ? { url } : {}) } };
  updateProduct(product.id, { listed, status: statusAfterListing(listed) });
  revalidatePath('/products');
}

/** Daily product setting; the scheduler stays installed while daily research or daily products are on. */
export async function saveDailyProduct(form: FormData) {
  const cfg = loadConfig();
  const active = form.get('aktif') === 'on';
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(teks(form, 'jam')) ? teks(form, 'jam') : DEFAULT_DAILY_PRODUCT.time;
  cfg.dailyProduct = { active, time };
  saveConfig(cfg);
  runOfficeCommand([active || cfg.dailyResearch?.active ? 'harian-pasang' : 'harian-lepas']);
  revalidatePath('/products');
}
