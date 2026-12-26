// CLI kantor. Dipakai dashboard (di belakang layar) atau langsung dari terminal:
//   npm run kantor -- riset ["arahan opsional"]
//   npm run kantor -- tulis <id>
//   npm run kantor -- hafalan <id>      (ambil teks surat untuk video hafalan)
//   npm run kantor -- sutradara <id>
//   npm run kantor -- render <id>
//   npm run kantor -- suara-ai <id> [adegan]  (isi adegan yang belum direkam dengan suara AI gratis)
//   npm run kantor -- suara-qari <id> [qari]   (isi ayat hafalan yang belum direkam dengan bacaan qari, mis. husary, alafasy)
//   npm run kantor -- aksi-baru-episode <id> [aksi…]  (buat satu per satu semua aksi baru yang diminta episode ini)
//   npm run kantor -- revisi-adegan <id> <adegan> "arahan"  (perbaiki satu adegan + render pratinjaunya)
//   npm run kantor -- ilustrasi <id> [adegan]  (gambar AI gratis untuk adegan penting; nomor adegan = gambar ulang)
//   npm run kantor -- upload <id> [2026-11-01T16:30:00+07:00]
//   npm run kantor -- shorts <id> [jumlah] ["arahan"]  (pecah video biasa jadi beberapa Shorts)
//   npm run kantor -- shorts-pilih <id> <3,4,7> ["arahan"]  (satu Shorts dari adegan pilihan pemilik)
//   npm run kantor -- metadata <id> [render|-] ["arahan"]  (buat ulang judul/deskripsi/SEO, bisa dengan arahan)
//   npm run kantor -- rencana ["arahan"]  (Channel Manager menyusun rencana jadwal tayang)
//   npm run kantor -- playlist [id]    (masukkan video ke playlist sesuai tipenya; tanpa id: semua yang belum)
//   npm run kantor -- facebook [id]    (kirim video terjadwal ke Page Facebook; tanpa id: semua yang belum)
//   npm run kantor -- metrik           (catat angka YouTube & Facebook hari ini untuk menu Monetisasi)
//   npm run kantor -- tarik <id>        (jadikan private upload lama episode yang diedit ulang)
//   npm run kantor -- chat <agen>       (agen membalas pesan terakhir di kolom chat)
//   npm run kantor -- harian           (riset & produk harian kalau sudah waktunya; dipanggil penjadwal)
//   npm run kantor -- produk [jenis] [episode]  (buat satu produk digital: worksheet|poster|flashcards|storybook|bundle)
//   npm run kantor -- harian-pasang    (pasang penjadwal macOS) | harian-lepas
//   npm run kantor -- journey [jumlah]          (tasnie.journey: riset + tulis naskah renungan sekarang)
//   npm run kantor -- journey-ide [n]          (usulkan n ide journey; menunggu dipilih di kolom Ide)
//   npm run kantor -- journey-tulis <id>        (tulis ulang naskah journey, mengikuti catatan pemilik)
//   npm run kantor -- journey-produksi <id>     (isi suara AI journey lalu render reel & carousel)
//   npm run kantor -- journey-render <id>       (render ulang reel & carousel yang sudah bersuara)
//   npm run kantor -- journey-ilustrasi <id>    (gambar ilustrasi AI per beat untuk latar reel)
//   npm run kantor -- journey-upload <id> youtube  (upload reel journey ke channel YouTube tasnie.journey)
//   npm run kantor -- journey-playlist          (buat playlist asbabun nuzul di YouTube journey & masukkan video yang belum)
//   npm run kantor -- journey-dalil <id>        (lengkapi teks Arab & arti ayat/hadits yang baru disebut sumbernya)
//   npm run kantor -- journey-perbarui-caption  (perbarui caption & link di Drive dan Google Kalender untuk semua yang belum diposting)
//   npm run kantor -- journey-caption <id>      (tulis ulang caption khusus tiap platform)
//   npm run kantor -- journey-animasi <id>      (tulis ulang animasi doodle Motlab lalu render ulang)
//   npm run kantor -- laporan
//   npm run kantor -- status
//   npm run kantor -- aksi-baru <nama> | aksi-setujui <nama> | aksi-tolak <nama>  (Pembuat Aksi: aksi baru yang diminta Sutradara)
//   npm run kantor -- aksi-pasang      (pasang aksi yang sudah disetujui di semua episode yang membutuhkan atau cocok)
import './env.ts';
import { spawn } from 'node:child_process';
import { CHAT_AGENTS, contentDuration, getEpisode, autoShortsCount, listEpisodes, setStatus, STATUS_LABEL, markDone, markBusy, addChatMessage, type ChatAgent, aiJobMarker, isBusy, shortsSplitMarker, parseSceneSelection, PRODUCT_TYPES, getJourneyPost, isLongJourney, setJourneyStatus, journeyDriveMarker, JOURNEY_SHEET_MARKER, metricsMarker, type Background, isJourneyAutoPlatform, JOURNEY_AUTO_PLATFORMS, journeyUploadMarker, QARI_IDS, isQariId } from '@kantor/shared';
import { replyToChat } from './chat.ts';
import { completeJourneyQuotes } from './journeyQuotes.ts';
import { commandErrorMessage } from './commandError.ts';
import { fillQariRecitations } from './qariRecitation.ts';
import { uninstallScheduler, installScheduler, runDailyResearchIfDue } from './automation.ts';
import { makeProduct, redrawProduct, runDailyProductIfDue } from './productMaker.ts';
import { makeJourneyPosts, makeLongJourneyVideo, researchJourney } from './journey.ts';
import { writePost } from './journeyAsbab.ts';
import { postsPerDay, produceJourney, retryJourneysAfterLimit, runDailyJourneyIfDue, runLongVideoQueue } from './journeyDaily.ts';
import { uploadJourneyToDriveLogged } from './drive/journeyDrive.ts';
import { syncJourneyCalendarLogged } from './calendar/journeyCalendar.ts';
import { requeueJourneySocial } from './journeyRequeue.ts';
import { readJourneySheetState } from './sheet/journeySheet.ts';
import { refreshAllPostingTexts, refreshPostingTexts, syncChecklist } from './journeySocialSync.ts';
import { currentKeys, paintBackground, readManifest, readPaintingSources } from './paintBackgrounds.ts';
import { renderJourney, renderJourneyCarousel } from './journeyRender.ts';
import { publishJourney } from './journeyPublish.ts';
import { ensureAsbabPlaylists, fillAsbabPlaylists } from './youtube/journeyPlaylist.ts';
import { writeJourneyCaptions } from './journeyCaptions.ts';
import { illustrateJourney } from './journeyIllustrate.ts';
import { animateJourney } from './journeyAnimate.ts';
import { shortFromScenes, splitIntoShorts } from './shorts.ts';
import {
  regenerateMetadata,
  report,
  addToPlaylists,
  render,
  research,
  prepareMemorization,
  buildPublishPlan,
  direct,
  reviseDirection,
  fillAiVoices,
  illustrateEpisode,
  reviseScene,
  withdrawOldVideos,
  writeScript,
  upload,
  sendToFacebook,
  repostToFacebook,
} from './workflow.ts';
import { PLACE_ACTIONS_MARKER, placeActionsEverywhere, placeActionsIn } from './placeActions.ts';
import { approveActionRequest, buildActionRequest, rejectActionRequest } from './actionBuilder.ts';
import { buildEpisodeActions } from './actionQueue.ts';

import { collectMetrics, collectMetricsIfDue } from './metrics.ts';
import { updateSceneRetention } from './youtube/retention.ts';

const [cmd, arg1, arg2, arg3] = process.argv.slice(2);

/** Run a job under a busy marker, so the dashboard shows it as running until it ends. */
async function runMarked(marker: string, job: () => Promise<unknown>) {
  markBusy(marker);
  try {
    await job();
  } finally {
    markDone(marker);
  }
}

async function main() {
  switch (cmd) {
    // Research - English + Indonesian alias
    case 'research':
    case 'riset':
      markBusy('riset');
      try {
        return void (await research(arg1));
      } finally {
        markDone('riset');
      }
    // Daily research - English + Indonesian alias
    case 'daily':
    case 'harian':
      await collectMetricsIfDue();
      await runDailyResearchIfDue();
      // approved actions an episode was too busy for, or that stopped at the usage limit
      await placeActionsInTurn();
      await runDailyProductIfDue();
      await retryJourneysAfterLimit();
      // ticks made in the sheet (from a phone, say) come to the dashboard every half hour
      if (readJourneySheetState()) await runMarked(JOURNEY_SHEET_MARKER, () => syncChecklist());
      await runDailyJourneyIfDue();
      return runMarked('journey-panjang', () => runLongVideoQueue());
    case 'journey':
      return runMarked('journey', () => makeJourneyPosts(postsPerDay(Number(arg1) || undefined)));
    case 'journey-panjang':
      // one long YouTube video now, from the most viewed approved reel without one (the daily job keeps two in the making)
      return runMarked('journey-panjang', async () => console.log((await makeLongJourneyVideo())?.id ?? 'Belum ada reel disetujui tanpa video panjang'));
    case 'journey-ide':
    case 'journey-ideas':
      return runMarked('journey', () => researchJourney(postsPerDay(Number(arg1) || undefined)));
    case 'journey-tulis':
    case 'journey-write':
      return runMarked(`journey-${need(arg1)}`, () => writePost(arg1!));
    case 'journey-produksi':
    case 'journey-produce':
      return runMarked(`journey-${need(arg1)}`, () => produceJourney(arg1!));
    case 'journey-ilustrasi':
    case 'journey-illustrate':
      return runMarked(`journey-${need(arg1)}`, async () => console.log(`${await illustrateJourney(arg1!)} beat bergambar`));
    case 'journey-animasi':
    case 'journey-animate':
      return runMarked(`journey-${need(arg1)}`, async () => {
        await animateJourney(arg1!, { fresh: true });
        await renderJourney(arg1!);
      });
    case 'latar-motlab':
    case 'paint-backgrounds':
      return paintBackgroundsCommand(process.argv.slice(3));
    case 'journey-drive':
      // the calendar events carry the Drive links, so they follow the upload
      return runMarked(journeyDriveMarker(need(arg1)), async () => {
        await uploadJourneyToDriveLogged(arg1!);
        await syncJourneyCalendarLogged(arg1!);
        await syncChecklist();
      });
    case 'journey-sheet':
      return runMarked(JOURNEY_SHEET_MARKER, () => syncChecklist());
    case 'journey-atur-ulang-sosmed':
      // the reels and carousels not posted yet go two a day from that day on; the calendar and the sheet follow
      return runMarked(JOURNEY_SHEET_MARKER, async () => {
        const moved = requeueJourneySocial(need(arg1));
        for (const id of moved) await syncJourneyCalendarLogged(id);
        await syncChecklist();
        console.log(`Jadwal ${moved.length} postingan diatur ulang`);
      });
    case 'journey-perbarui-caption':
      // today's captions and links in the Drive sheets and calendar events of everything still to be posted
      return runMarked(JOURNEY_SHEET_MARKER, async () => console.log(`${await refreshAllPostingTexts()} postingan diperbarui di Drive dan kalender`));
    case 'journey-calendar':
      return runMarked(journeyDriveMarker(need(arg1)), () => syncJourneyCalendarLogged(arg1!));
    case 'journey-playlist': {
      const playlists = await ensureAsbabPlaylists();
      for (const [name, id] of Object.entries(playlists)) console.log(`${name}: https://www.youtube.com/playlist?list=${id}`);
      return console.log(`${await fillAsbabPlaylists()} video dimasukkan`);
    }
    case 'journey-dalil':
      return runMarked(`journey-${need(arg1)}`, async () => console.log(`${await completeJourneyQuotes(arg1!)} kutipan dilengkapi`));
    case 'journey-caption':
      return runMarked(`journey-${need(arg1)}`, () => writeJourneyCaptions(arg1!));
    case 'journey-upload': {
      const platform = arg2 ?? '';
      if (!isJourneyAutoPlatform(platform)) throw new Error(`Platform "${platform}" tidak bisa diupload otomatis: ${JOURNEY_AUTO_PLATFORMS.join(', ')}`);
      return runMarked(journeyUploadMarker(need(arg1), platform), async () => {
        console.log((await publishJourney(arg1!, platform)).url);
        // the stories of a long video carry its YouTube link, known only now
        const post = getJourneyPost(arg1!);
        if (post && isLongJourney(post) && post.drive) await refreshPostingTexts(post.id);
      });
    }
    case 'journey-render':
      return runMarked(`journey-${need(arg1)}`, () => renderJourney(arg1!));
    case 'journey-carousel-ulang':
      // only the slides drawn again (the reel and its status stay), then Drive and the calendar get them
      return runMarked(`journey-${need(arg1)}`, async () => {
        const post = await renderJourneyCarousel(arg1!);
        // only a post already in Drive (approved) is updated there; a new one goes up when it is approved
        if (!post.drive) return;
        await uploadJourneyToDriveLogged(arg1!);
        await syncJourneyCalendarLogged(arg1!);
      });
    case 'journey-render-ulang':
      // an approved post drawn again from its saved animation (no AI): it keeps its status and slot, and Drive and
      // the calendar get the new files; what is already on YouTube stays as it is
      return runMarked(`journey-${need(arg1)}`, async () => {
        await renderJourney(arg1!, { keepStatus: true });
        await uploadJourneyToDriveLogged(arg1!);
        await syncJourneyCalendarLogged(arg1!);
      });
    case 'produk-gambar-ulang':
    case 'product-redraw':
      return void (await redrawProduct(need(arg1)));
    case 'produk':
    case 'product':
    {
      const type = PRODUCT_TYPES.find((t) => t === arg1);
      if (arg1 && !type) throw new Error(`Jenis produk "${arg1}" tidak dikenal: ${PRODUCT_TYPES.join(', ')}`);
      return void (await makeProduct({ type, episodeId: arg2 || undefined }));
    }
    case 'retention':
    case 'retensi':
      return void (await updateSceneRetention());
    case 'metrics':
    case 'metrik': {
      const account = arg1 === 'journey' ? 'journey' : 'kids';
      return runMarked(metricsMarker(account), () => collectMetrics(account));
    }
    case 'daily-install':
    case 'harian-pasang':
      return installScheduler();
    case 'daily-uninstall':
    case 'harian-lepas':
      return uninstallScheduler();
    // Write script - English + Indonesian alias
    case 'write':
    case 'tulis':
      return writeScript(need(arg1));
    // Memorization - English + Indonesian alias
    case 'memorization':
    case 'hafalan':
      return prepareMemorization(need(arg1));
    // Direct - English + Indonesian alias
    case 'direct':
    case 'sutradara':
      return direct(need(arg1));
    case 'revise-video':
    case 'revisi-video':
      return reviseDirection(need(arg1));
    case 'ai-voice':
    case 'suara-ai':
      return oneAtATime(need(arg1), () => fillAiVoices(arg1, arg2 ? Number(arg2) : undefined));
    case 'suara-qari':
      if (arg2 && !isQariId(arg2)) throw new Error(`Qari "${arg2}" tidak dikenal; pilihannya: ${QARI_IDS.join(', ')}`);
      return oneAtATime(need(arg1), () => fillQariRecitations(arg1, isQariId(arg2) ? arg2 : undefined));
    case 'aksi-baru':
      return runMarked(`aksi-${need(arg1)}`, () => buildActionRequest(arg1));
    case 'aksi-baru-episode': {
      // the dashboard names the actions it queued (they already show as waiting), else every unbuilt one
      const names = process.argv.slice(4);
      return buildEpisodeActions(need(arg1), buildActionRequest, names.length ? names : undefined);
    }
    case 'aksi-setujui':
      await runMarked(`aksi-${need(arg1)}`, () => approveActionRequest(arg1));
      // a new process: this one started before the merge and does not know the action
      return runOwnProcess(['aksi-pasang']);
    case 'aksi-pasang':
      return placeActionsInTurn();
    case 'aksi-tolak':
      return runMarked(`aksi-${need(arg1)}`, () => rejectActionRequest(arg1));
    case 'revise-scene':
    case 'revisi-adegan':
      return oneAtATime(need(arg1), () => reviseScene(arg1, Number(arg2), arg3 ?? ''));
    case 'illustrate':
    case 'ilustrasi':
      return oneAtATime(need(arg1), () => illustrateEpisode(arg1, arg2 ? Number(arg2) : undefined));
    case 'render':
      await placeActionsBeforeRender(need(arg1));
      return render(arg1);
    case 'upload':
      return upload(need(arg1), arg2 ? new Date(arg2).toISOString() : undefined);
    case 'shorts': {
      const id = need(arg1);
      markBusy(shortsSplitMarker(id));
      try {
        const count = Math.min(5, Math.max(1, Number(arg2) || autoShortsCount(contentDuration(getEpisode(id)))));
        return void (await splitIntoShorts(id, count, arg3, render));
      } finally {
        markDone(shortsSplitMarker(id));
      }
    }
    case 'shorts-pilih': {
      // one Short from the scenes the owner picked, e.g. "3,4,7"
      const id = need(arg1);
      markBusy(shortsSplitMarker(id));
      try {
        return void (await shortFromScenes(id, parseSceneSelection(arg2 ?? '', getEpisode(id).scenes?.length ?? 0), arg3, render));
      } finally {
        markDone(shortsSplitMarker(id));
      }
    }
    case 'metadata': {
      const id = need(arg1);
      markBusy(`${id}-metadata`);
      try {
        // metadata <id> [render|-] ["arahan"]
        await regenerateMetadata(id, arg3);
      } finally {
        markDone(`${id}-metadata`);
      }
      return arg2 === 'render' ? render(id) : undefined;
    }
    // Publish plan - English + Indonesian alias
    case 'plan':
    case 'rencana':
      markBusy('rencana');
      try {
        return await buildPublishPlan(arg1);
      } finally {
        markDone('rencana');
      }
    case 'playlist':
      markBusy('playlist');
      try {
        return await addToPlaylists(arg1);
      } finally {
        markDone('playlist');
      }
    case 'facebook-ulang':
    case 'facebook-repost':
      markBusy(`facebook-ulang-${need(arg1)}`);
      try {
        return await repostToFacebook(arg1);
      } finally {
        markDone(`facebook-ulang-${arg1}`);
      }
    case 'facebook':
      markBusy('facebook');
      try {
        return await sendToFacebook(arg1);
      } finally {
        markDone('facebook');
      }
    // Withdraw - English + Indonesian alias
    case 'withdraw':
    case 'tarik':
      return withdrawOldVideos(need(arg1));
    case 'chat': {
      const agent = need(arg1) as ChatAgent;
      if (!CHAT_AGENTS.includes(agent)) throw new Error(`Agen tidak dikenal: ${agent}`);
      markBusy(`chat-${agent}`);
      try {
        return await replyToChat(agent);
      } catch (e) {
        addChatMessage(agent, { from: 'agent', text: `Maaf, ada masalah: ${(e as Error).message}` });
        throw e;
      } finally {
        markDone(`chat-${agent}`);
      }
    }
    // Report - English + Indonesian alias
    case 'report':
    case 'laporan':
      markBusy('laporan');
      try {
        return void (await report());
      } finally {
        markDone('laporan');
      }
    case 'status':
      for (const e of listEpisodes()) {
        console.log(`${e.id.padEnd(48)} ${STATUS_LABEL[e.status]}  — ${e.script?.title ?? e.idea.title}`);
      }
      return;
    default:
      console.log('Commands: research|riset | daily|harian | daily-install|harian-pasang | daily-uninstall|harian-lepas | chat <agent> | write|tulis <id> | memorization|hafalan <id> | direct|sutradara <id> | render <id> | upload <id> [schedule] | shorts <id> [count] | metadata <id> [render] | plan|rencana [guidance] | playlist [id] | facebook [id] | metrics|metrik | retention|retensi | withdraw|tarik <id> | report|laporan | status');
  }
}

/**
 * AI helper jobs on one episode never run side by side (repeated clicks would spend the small free
 * quota twice and write over each other): a second one while the first is running is skipped.
 */
/**
 * Paint Motlab backgrounds: the given ones, or every one that is missing or out of date ("semua" repaints all).
 */
async function paintBackgroundsCommand(ids: string[]) {
  const sources = readPaintingSources();
  const keys = currentKeys(sources);
  const manifest = readManifest();
  const all = Object.keys(keys) as Background[];
  const unknown = ids.filter((id) => id !== 'semua' && !all.includes(id as Background));
  if (unknown.length) throw new Error(`Latar tidak dikenal: ${unknown.join(', ')}. Pilihan: ${all.join(', ')}`);
  const chosen = ids.includes('semua') ? all : ids.length ? (ids as Background[]) : all.filter((id) => manifest[id]?.key !== keys[id]);
  if (!chosen.length) return console.log('Semua latar Motlab sudah terlukis dan terbaru.');
  for (const [i, id] of chosen.entries()) {
    console.log(`(${i + 1}/${chosen.length}) Melukis ${id}…`);
    await paintBackground(id, sources);
  }
  console.log(`${chosen.length} latar selesai dilukis.`);
}

/** Run another office command in a process of its own and wait for it. */
function runOwnProcess(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1], ...args], { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Perintah ${args[0]} berhenti dengan kode ${code}`))));
  });
}

const PLACE_ACTIONS_POLL_MS = 5_000;

/** Put the approved actions in the episodes; when several approvals ask at once, the later ones wait their turn. */
async function placeActionsInTurn(): Promise<void> {
  while (isBusy(PLACE_ACTIONS_MARKER)) await new Promise((resolve) => setTimeout(resolve, PLACE_ACTIONS_POLL_MS));
  await runMarked(PLACE_ACTIONS_MARKER, async () => {
    const placed = await placeActionsEverywhere({ render: renderAgain });
    for (const [id, scenes] of Object.entries(placed)) console.log(`${id}: ${scenes.length ? `aksi dipasang di adegan ${scenes.join(', ')}` : 'tidak ada yang cocok'}`);
  });
}

/** Render an episode again; its own process notes a failure on the episode, the other episodes go on. */
async function renderAgain(id: string): Promise<void> {
  markBusy(id);
  try {
    await runOwnProcess(['render', id]);
  } catch (error) {
    console.error(`Render ulang ${id} gagal: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    markDone(id);
  }
}

/** Nothing the episode asked for is missing from its video; without the Director (usage limit) it renders as it is. */
async function placeActionsBeforeRender(id: string): Promise<void> {
  try {
    await placeActionsIn(id);
  } catch (error) {
    console.error(`Aksi baru belum bisa dipasang sebelum render: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function oneAtATime(id: string, work: () => Promise<void>) {
  const marker = aiJobMarker(id);
  if (isBusy(marker)) {
    console.log(`Pekerjaan AI untuk ${id} masih berjalan, permintaan ini dilewati`);
    return;
  }
  markBusy(marker);
  try {
    await work();
  } finally {
    markDone(marker);
  }
}

function need(id?: string): string {
  if (!id) throw new Error('ID episode wajib diisi');
  return id;
}

main().catch((e: unknown) => {
  const pesan = commandErrorMessage(e instanceof Error ? e.message : String(e), cmd);
  console.error(`❌ ${pesan}`);
  const butuhId = ['write', 'tulis', 'memorization', 'hafalan', 'direct', 'sutradara', 'revise-video', 'revisi-video', 'render', 'upload'].includes(cmd ?? '');
  if (butuhId && arg1) {
    try {
      setStatus(arg1, 'error', cmd!, pesan);
    } catch {
      /* episode mungkin tidak ada */
    }
  }
  // a journey post stuck mid-step would look busy forever on the dashboard: show it failed, with the reason
  // (a failed upload is noted by publishJourney: the approved video stays ready, so it can be uploaded again)
  if (cmd?.startsWith('journey-') && cmd !== 'journey-upload' && arg1 && getJourneyPost(arg1)) setJourneyStatus(arg1, 'failed', cmd, pesan.slice(0, 300));
  process.exit(1);
});
