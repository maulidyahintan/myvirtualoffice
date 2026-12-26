import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  JOURNEY_BUSY_STATUSES,
  JOURNEY_PLATFORMS,
  JOURNEY_CAROUSEL_PLATFORMS,
  JOURNEY_PLATFORM_LABEL,
  JOURNEY_STATUS_LABEL,
  JOURNEY_UPLOAD_URL,
  captionProblems,
  estimatedReelSeconds,
  getJourneyPost,
  isBusy,
  loadConfig,
  isJourneyAutoPlatform,
  JOURNEY_AUTO_PLATFORMS,
  isYoutubeConnected,
  journeyUploadMarker,
  journeyDriveMarker,
  journeyScriptProblems,
  ASBAB_KIND_LABEL,
  QURAN_SURAHS,
  isLongJourney,
  canBecomeLongVideo,
  longVideoOf,
  withFullVideo,
  nextLongVideoSlot,
  scriptFieldName,
  SCRIPT_FIELD_MAX_CHARS,
  lastDriveProblem,
  lastCalendarProblem,
  postCaption,
  JOURNEY_CAROUSEL_LABEL,
  JOURNEY_REEL_PLATFORMS,
  JOURNEY_YOUTUBE_POSTS_URL,
  carouselCaptionProblems,
  plannedPostingTime,
  LONG_SHARE_LABEL,
  LONG_SHARE_TARGETS,
  isLongSharedOn,
  longFacebookCaption,
  longShareTime,
  longStoryLink,
  longStoryText,
  longVideoTitle,
  postCarouselCaption,
  type JourneyCarouselPlatform,
  approvalSlot,
  journeyPostTimes,
  isoToLocal,
  listJourneyPosts,
  canRecordJourney,
  isOwnRecording,
  type JourneyPlatform,
  type JourneyPost,
  type FullVideoLink,
} from '@kantor/shared';
import { AutoRefresh } from '@/components/AutoRefresh';
import { CopyButton } from '@/components/CopyButton';
import { SubmitButton } from '@/components/SubmitButton';
import { JourneyPlatformIcons } from '@/components/JourneyPlatformIcons';
import { InlineEdit } from '@/components/InlineEdit';
import { BEAT_LABEL, journeyFileUrl, shortWhen } from '@/lib/journeyView';
import {
  approveJourneyReel,
  approveJourneyScript,
  deleteJourney,
  isDriveConnected,
  makeLongVideoFromReel,
  reanimateJourney,
  rejectJourney,
  rerenderJourney,
  retryJourney,
  reviseJourneyScript,
  saveJourneyScriptField,
  saveJourneyPosted,
  uploadJourneyDrive,
  syncJourneyCalendarNow,
  writeJourneyIdea,
  uploadJourneyTo,
  rewriteJourneyCaptions,
} from '../actions';

export const dynamic = 'force-dynamic';

const AUTO_REFRESH_SECONDS = 6;
const REEL_PREVIEW_WIDTH_PX = 300;
/** A long video's preview, 16:9. */
const LONG_PREVIEW_WIDTH_PX = 640;
const SLIDE_PREVIEW_WIDTH_PX = 150;

const fileUrl = journeyFileUrl;

const IdField = ({ id }: { id: string }) => <input type="hidden" name="id" value={id} />;

function ScriptView({ post, canEdit }: { post: JourneyPost; canEdit: boolean }) {
  const script = post.script;
  if (!script) return <p className="muted">Naskah sedang ditulis…</p>;
  const problems = journeyScriptProblems(script, post.format);
  // while the owner checks the script, its words can be typed in place (the Arabic stays as quoted)
  const save = canEdit ? saveJourneyScriptField : undefined;
  const max = SCRIPT_FIELD_MAX_CHARS;
  return (
    <div className="panel stack" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b>{isLongJourney(post) ? 'Naskah video YouTube panjang' : 'Naskah Reel'}</b>
        <span className="kecil muted">±{estimatedReelSeconds(script.beats)} detik</span>
      </div>
      {problems.length ? <p className="kecil peringatan" style={{ margin: 0 }}>⚠️ {problems.join('; ')}</p> : null}
      {script.beats.map((beat, i) => (
        <div key={i} className="stack" style={{ gap: 4, borderLeft: '3px solid var(--line)', paddingLeft: 12 }}>
          <span className="kecil muted">
            {i + 1}. {BEAT_LABEL[beat.kind]}
          </span>
          <b>
            <InlineEdit id={post.id} field={scriptFieldName.beat(i, 'onScreen')} value={beat.onScreen} save={save} multiline maxLength={max.onScreen} />
          </b>
          {beat.arabic ? (
            <div dir="rtl" style={{ fontSize: 22 }}>
              {beat.arabic}
            </div>
          ) : null}
          {beat.arabic && (beat.translation || save) ? (
            <span className="kecil">
              Arti: <i><InlineEdit id={post.id} field={scriptFieldName.beat(i, 'translation')} value={beat.translation ?? ''} save={save} multiline maxLength={max.translation} /></i>
            </span>
          ) : null}
          <span className="kecil">
            🎙️ <InlineEdit id={post.id} field={scriptFieldName.beat(i, 'narration')} value={beat.narration} save={save} multiline maxLength={max.narration} />
          </span>
          {beat.source || save ? (
            <span className="kecil muted">
              Sumber: <InlineEdit id={post.id} field={scriptFieldName.beat(i, 'source')} value={beat.source ?? ''} save={save} maxLength={max.source} />
            </span>
          ) : null}
          {post.audio?.[i] ? (
            <span className="row kecil" style={{ gap: 8 }}>
              <audio controls preload="none" src={fileUrl(post, post.audio[i]!)} style={{ maxWidth: 360 }} />
              {isOwnRecording(post.audio[i]) ? '🎙️ suaramu' : '🤖 suara AI'}
            </span>
          ) : null}
        </div>
      ))}
      <div className="stack" style={{ gap: 4 }}>
        <b className="kecil">Dalil</b>
        {script.evidences.map((evidence, i) => (
          <span key={i} className="kecil">
            • {evidence.text} — <i>{evidence.source}</i>
          </span>
        ))}
      </div>
      {script.slides.length ? (
      <details className="kecil">
        <summary>Carousel ({script.slides.length} slide)</summary>
        <ol>
          {script.slides.map((slide, i) => (
            <li key={i} style={{ whiteSpace: 'pre-line' }}>
              {slide.title ? <b>{slide.title}: </b> : null}
              {slide.body}
              {slide.source ? <i> ({slide.source})</i> : null}
            </li>
          ))}
        </ol>
      </details>
      ) : null}
    </div>
  );
}

function ReviewView({ post }: { post: JourneyPost }) {
  if (!post.review) return null;
  const { decision, shariaScore, shareScore, notes } = post.review;
  return (
    <div className="panel stack" style={{ gap: 6 }}>
      <b>Reviewer: {decision === 'approved' ? '✅ disetujui' : '✏️ perlu revisi'}</b>
      <span className="kecil">
        Syariat {shariaScore}/10 · Daya sebar {shareScore}/10
      </span>
      {notes.length ? (
        <ul className="kecil" style={{ margin: 0 }}>
          {notes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ReviseForm({ post }: { post: JourneyPost }) {
  return (
    <form action={reviseJourneyScript} className="panel stack" style={{ gap: 8 }}>
      <IdField id={post.id} />
      <b>Minta tulis ulang</b>
      <textarea name="catatan" rows={3} required placeholder="contoh: hook-nya lebih personal, pakai kisah Nabi Yunus, langkah kecilnya doa pendek" />
      <div>
        <SubmitButton className="sekunder" teksProses="Memulai…">
          ✍️ Tulis ulang dengan catatan ini
        </SubmitButton>
      </div>
    </form>
  );
}

function MediaView({ post }: { post: JourneyPost }) {
  const files = post.files;
  if (!files?.reel) return null;
  return (
    <div className="panel stack" style={{ gap: 10 }}>
      <b>Hasil</b>
      <div className="row" style={{ gap: 16, alignItems: 'flex-start' }}>
        <video
          controls
          preload="metadata"
          src={fileUrl(post, files.reel)}
          style={{ width: isLongJourney(post) ? LONG_PREVIEW_WIDTH_PX : REEL_PREVIEW_WIDTH_PX, maxWidth: '100%', borderRadius: 12, background: '#000' }}
        />
        <div className="row" style={{ gap: 8, flex: 1 }}>
          {files.slides?.map((slide) => (
            // eslint-disable-next-line @next/next/no-img-element -- local file served by our own route
            <img key={slide} src={fileUrl(post, slide)} alt="Slide carousel" style={{ width: SLIDE_PREVIEW_WIDTH_PX, borderRadius: 8 }} />
          ))}
        </div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <a className="tombol sekunder kecil" href={fileUrl(post, files.reel, true)}>
          ⬇️ {isLongJourney(post) ? 'Unduh video (MP4)' : 'Unduh Reel (MP4)'}
        </a>
        {files.carouselZip ? (
          <a className="tombol sekunder kecil" href={fileUrl(post, files.carouselZip, true)}>
            ⬇️ Unduh carousel (ZIP)
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** Where the owner posts a carousel by hand: YouTube's is a post on the channel's own page. */
const carouselUploadUrl = (platform: JourneyCarouselPlatform) => (platform === 'youtube' ? JOURNEY_YOUTUBE_POSTS_URL : JOURNEY_UPLOAD_URL[platform]);

/** One platform's ready-to-paste reel or carousel caption, with its planned time, copy buttons, the upload link and the "posted" mark. */
function PlatformPanel({ post, platform, kind, times }: { post: JourneyPost & FullVideoLink; platform: JourneyPlatform; kind: 'reel' | 'carousel'; times?: string[] }) {
  const isReel = kind === 'reel';
  const carouselPlatform = platform as JourneyCarouselPlatform;
  const caption = isReel ? postCaption(post, platform) : postCarouselCaption(post, carouselPlatform);
  if (!caption) return null;
  const problems = isReel ? captionProblems(platform, caption) : carouselCaptionProblems(carouselPlatform, caption);
  const posted = isReel ? post.posted?.[platform] : post.carouselPosted?.[carouselPlatform];
  const auto = isReel && isJourneyAutoPlatform(platform);
  const label = isReel ? JOURNEY_PLATFORM_LABEL[platform] : JOURNEY_CAROUSEL_LABEL[carouselPlatform];
  const isWritten = Boolean(isReel ? post.captions?.[platform] : (post.carouselCaptions?.[carouselPlatform] ?? (platform === 'threads' ? post.captions?.threads : undefined)));
  const when = plannedPostingTime(post, times, kind, platform);
  return (
    <div className="panel stack" style={{ gap: 6 }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <b>
          {isReel ? '🎬' : '🖼️'} {label} <span className="kecil muted">{auto ? '· otomatis' : '· manual'}</span>
        </b>
        {posted ? (
          <span className="badge selesai">✓ sudah diposting</span>
        ) : (
          <a className="tombol sekunder kecil" href={isReel ? JOURNEY_UPLOAD_URL[platform] : carouselUploadUrl(carouselPlatform)} target="_blank" rel="noreferrer">
            Buka {label} ↗
          </a>
        )}
      </div>
      {!posted && when ? (
        <span className="kecil">
          🕒 {auto ? 'Tayang otomatis' : 'Posting'}: <b>{shortWhen(when)}</b>
        </span>
      ) : null}
      {isWritten ? null : <span className="kecil muted">Caption umum (belum ditulis khusus untuk {label}).</span>}
      {problems.length ? <p className="kecil peringatan" style={{ margin: 0 }}>⚠️ {problems.join('; ')}</p> : null}
      {caption.title ? (
        <div className="row kecil" style={{ gap: 8, alignItems: 'baseline' }}>
          <span style={{ flex: 1 }}>
            <b>Judul:</b> {caption.title}
          </span>
          <CopyButton text={caption.title} />
        </div>
      ) : null}
      <details className="kecil">
        <summary>Caption + hashtag</summary>
        <p style={{ whiteSpace: 'pre-wrap' }}>{caption.text}</p>
      </details>
      <div>
        <CopyButton text={caption.text} label="Salin caption" />
      </div>
      {auto && !posted ? <YoutubeUpload post={post} /> : null}
      {posted?.url ? (
        <a className="kecil" href={posted.url} target="_blank" rel="noreferrer">
          Lihat postingannya ↗
        </a>
      ) : null}
    </div>
  );
}

/** The Short's automatic upload: running, how to connect the channel, or a button to try (again). */
function YoutubeUpload({ post }: { post: JourneyPost }) {
  if (!isYoutubeConnected('journey')) {
    return (
      <p className="kecil muted" style={{ margin: 0 }}>
        Upload otomatis: hubungkan dulu channel YouTube tasnie.journey di <Link href="/journey/koneksi">Koneksi Akun</Link>.
      </p>
    );
  }
  if (isBusy(journeyUploadMarker(post.id, 'youtube'))) return <p className="kecil" style={{ margin: 0 }}>⏳ Mengupload ke YouTube…</p>;
  return (
    <form action={uploadJourneyTo} className="row" style={{ gap: 8 }}>
      <input type="hidden" name="id" value={post.id} />
      <input type="hidden" name="platform" value="youtube" />
      <SubmitButton teksProses="Memulai upload…">🚀 Upload ke YouTube sekarang</SubmitButton>
      <span className="kecil muted">Biasanya otomatis saat reel disetujui; pakai ini kalau tadi gagal.</span>
    </form>
  );
}

/** Ask the caption specialist to write every platform's caption again. */
function CaptionRewrite({ post, busy }: { post: JourneyPost; busy: boolean }) {
  return (
    <form action={rewriteJourneyCaptions} className="row" style={{ gap: 8 }}>
      <input type="hidden" name="id" value={post.id} />
      <SubmitButton className="sekunder kecil" teksProses="Menulis…" disabled={busy}>
        ✍️ {post.captions ? 'Tulis ulang caption per platform' : 'Tulis caption khusus per platform'}
      </SubmitButton>
      <span className="kecil muted">Pembuka, kata kunci pencarian, dan hashtag disesuaikan dengan tiap platform.</span>
    </form>
  );
}

/** Sharing a long video by hand: the Facebook caption, and the text and YouTube link of the clip for the stories. */
function LongSharePanels({ post }: { post: JourneyPost }) {
  const at = longShareTime(post);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <b>📣 Bagikan video panjang{at ? ` · ${shortWhen(at)}` : ''}</b>
      {LONG_SHARE_TARGETS.map((platform) => {
        const text = platform === 'facebook' ? longFacebookCaption(post)?.text : longStoryText(post, platform);
        const title = platform === 'facebook' ? longVideoTitle(post) : undefined;
        const url = platform === 'facebook' ? undefined : post.posted?.youtube?.url;
        return (
          <div key={platform} className="panel stack kecil" style={{ gap: 6 }}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
              <b>{LONG_SHARE_LABEL[platform]}</b>
              {isLongSharedOn(post, platform) ? <span className="badge selesai">✓ sudah diposting</span> : null}
            </div>
            {title ? (
              <div className="row" style={{ gap: 8 }}>
                <span style={{ flex: 1 }}>
                  <b>Judul:</b> {title}
                </span>
                <CopyButton text={title} />
              </div>
            ) : null}
            <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{text}</p>
            {platform === 'facebook' ? null : <span className="muted">{longStoryLink(post, platform)}</span>}
            <div className="row" style={{ gap: 8 }}>
              <CopyButton text={text ?? ''} label="Salin teks" />
              {url ? <CopyButton text={url} label="Salin link YouTube" /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Tick boxes for the platforms the post is uploaded on, with an optional link to each post. */
function UploadChecklist({ post }: { post: JourneyPost }) {
  const isLong = isLongJourney(post);
  const reelBoxes = JOURNEY_REEL_PLATFORMS.map((platform) => ({ key: platform, label: JOURNEY_PLATFORM_LABEL[platform], upload: post.posted?.[platform] }));
  const longBoxes = [
    { key: 'youtube', label: 'YouTube (otomatis)', upload: post.posted?.youtube },
    ...LONG_SHARE_TARGETS.map((target) => ({ key: target, label: LONG_SHARE_LABEL[target], upload: target === 'facebookStory' ? post.facebookStory : post.posted?.[target] })),
  ];
  return (
    <form action={saveJourneyPosted} className="panel stack" style={{ gap: 8 }}>
      <IdField id={post.id} />
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <b>{isLong ? 'Video panjang' : 'Reel'} sudah diupload di</b>
        <JourneyPlatformIcons post={post} />
      </div>
      {(isLong ? longBoxes : reelBoxes).map(({ key, label, upload }) => (
        <div key={key} className="row" style={{ gap: 8 }}>
          <label className="row" style={{ gap: 6, minWidth: 170 }}>
            <input type="checkbox" name="platform" value={key} defaultChecked={Boolean(upload)} /> {label}
          </label>
          <input type="url" name={`url-${key}`} defaultValue={upload?.url ?? ''} placeholder="Tautan postingan (opsional)" style={{ flex: 1, minWidth: 180 }} />
        </div>
      ))}
      {isLong ? null : <b style={{ marginTop: 6 }}>Carousel sudah diupload di</b>}
      {(isLong ? [] : JOURNEY_CAROUSEL_PLATFORMS).map((platform) => (
        <div key={platform} className="row" style={{ gap: 8 }}>
          <label className="row" style={{ gap: 6, minWidth: 170 }}>
            <input type="checkbox" name="carousel" value={platform} defaultChecked={Boolean(post.carouselPosted?.[platform])} /> 🖼️{' '}
            {JOURNEY_CAROUSEL_LABEL[platform]}
          </label>
          <input
            type="url"
            name={`carousel-url-${platform}`}
            defaultValue={post.carouselPosted?.[platform]?.url ?? ''}
            placeholder="Tautan carousel (opsional)"
            style={{ flex: 1, minWidth: 180 }}
          />
        </div>
      ))}
      <div>
        <SubmitButton teksProses="Menyimpan…">💾 Simpan centang upload</SubmitButton>
      </div>
    </form>
  );
}

/** When the owner plans to post it (filled with the next free slot on approval), changeable. */
/** Where the approved files are in Google Drive, or how to connect it. */
function DrivePanel({ post, connected, uploading }: { post: JourneyPost; connected: boolean; uploading: boolean }) {
  if (!connected) {
    return (
      <div className="panel kecil">
        ☁️ <b>Google Drive belum terhubung.</b> Jalankan sekali <code>npm run auth:drive</code> di terminal proyek, lalu login dengan akun Google
        tempat file mau disimpan. Setelah itu reel yang kamu setujui otomatis diunggah ke folder <b>Tasnie Journey</b>.
      </div>
    );
  }
  const problem = lastDriveProblem(post);
  return (
    <div className="panel row kecil" style={{ justifyContent: 'space-between', gap: 8 }}>
      <div className="stack" style={{ gap: 4 }}>
        <span>
          ☁️ <b>Google Drive</b>{' '}
          {uploading ? 'sedang mengunggah…' : null}
          {!uploading && post.drive ? (
            <>
              · diunggah {new Date(post.drive.uploadedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })} ·{' '}
              <a href={post.drive.url} target="_blank" rel="noreferrer">
                Buka folder →
              </a>
            </>
          ) : null}
          {!uploading && !post.drive && !problem ? 'belum diunggah' : null}
        </span>
        {problem && !uploading ? <span className="peringatan">{problem}</span> : null}
      </div>
      {uploading ? null : (
        <form action={uploadJourneyDrive}>
          <input type="hidden" name="id" value={post.id} />
          <SubmitButton type="submit" className="sekunder">
            {post.drive ? '☁️ Unggah ulang' : '☁️ Unggah ke Drive'}
          </SubmitButton>
        </form>
      )}
    </div>
  );
}

/** The post's posting events in Google Calendar, and a button to (re)make them. */
function CalendarPanel({ post, connected, busy }: { post: JourneyPost; connected: boolean; busy: boolean }) {
  if (!connected) return null;
  const problem = lastCalendarProblem(post);
  const count = Object.keys(post.calendar?.events ?? {}).length;
  return (
    <div className="panel row kecil" style={{ justifyContent: 'space-between', gap: 8 }}>
      <div className="stack" style={{ gap: 4 }}>
        <span>
          📅 <b>Google Kalender</b> {busy ? 'sedang diperbarui…' : null}
          {!busy && post.calendar ? `· ${count} jadwal posting (jam, caption & link Drive) sudah ada di kalendermu` : null}
          {!busy && !post.calendar && !problem ? 'belum dijadwalkan' : null}
        </span>
        {problem && !busy ? <span className="peringatan">{problem}</span> : null}
      </div>
      {busy ? null : (
        <form action={syncJourneyCalendarNow}>
          <input type="hidden" name="id" value={post.id} />
          <SubmitButton type="submit" className="sekunder">
            {post.calendar ? '📅 Perbarui di Kalender' : '📅 Kirim ke Google Kalender'}
          </SubmitButton>
        </form>
      )}
    </div>
  );
}

/** The YouTube slot the reel goes live at: held once approved, else the nearest free one it would get now. */
function YoutubeSlot({ post, slot }: { post: JourneyPost; slot?: string }) {
  if (!slot) return null;
  const held = post.status === 'ready' || post.status === 'posted';
  return (
    <div className="panel row kecil" style={{ gap: 8, alignItems: 'center' }}>
      <span>
        📅 {held ? 'Tayang di YouTube' : 'Kalau disetujui sekarang, tayang di YouTube'}: <b>{shortWhen(slot)}</b>
        {held ? null : <span className="muted"> (slot kosong terdekat)</span>}
      </span>
      <Link href="/journey/jadwal">Lihat kalender →</Link>
    </div>
  );
}

/** The way into the recording studio, for days the AI voice quota has run out. */
function RecordLink({ post }: { post: JourneyPost }) {
  if (!canRecordJourney(post)) return null;
  const hasOwnVoice = post.audio?.some(isOwnRecording);
  return (
    <Link className="tombol sekunder" href={`/journey/${post.id}/rekam`}>
      🎙️ {hasOwnVoice ? 'Lanjut rekam suara sendiri' : 'Rekam suara sendiri'}
    </Link>
  );
}

/** From an approved reel: make its long YouTube video, or open the one it already has. */
function LongVideoPanel({ reel }: { reel: JourneyPost }) {
  if (!canBecomeLongVideo(reel)) return null;
  const video = longVideoOf(reel.id, listJourneyPosts());
  return (
    <div className="panel row kecil" style={{ justifyContent: 'space-between', gap: 8 }}>
      <div className="stack" style={{ gap: 4 }}>
        <b>🎞️ Video panjang YouTube (16:9, 3–5 menit)</b>
        <span className="muted">
          {video
            ? `Sudah ada dari reel ini: ${JOURNEY_STATUS_LABEL[video.status]}`
            : 'Tema reel ini diceritakan lebih lengkap. Naskahnya ditulis dulu, lalu menunggu kamu periksa sebelum dibuat suara & videonya.'}
        </span>
      </div>
      {video ? (
        <Link className="tombol sekunder" href={`/journey/${video.id}`}>
          🎞️ Buka video panjangnya
        </Link>
      ) : (
        <form action={makeLongVideoFromReel}>
          <IdField id={reel.id} />
          <SubmitButton teksProses="Memulai…">🎞️ Buat video panjang dari reel ini</SubmitButton>
        </form>
      )}
    </div>
  );
}

function OwnerActions({ post, busy }: { post: JourneyPost; busy: boolean }) {
  if (busy) return <p className="muted">⏳ {JOURNEY_STATUS_LABEL[post.status]} Halaman ini menyegarkan sendiri.</p>;
  const reject = (
    <form action={rejectJourney}>
      <IdField id={post.id} />
      <SubmitButton className="sekunder" teksProses="…">
        ❌ Tolak
      </SubmitButton>
    </form>
  );
  switch (post.status) {
    case 'idea':
      return (
        <div className="row" style={{ gap: 8 }}>
          <form action={writeJourneyIdea}>
            <IdField id={post.id} />
            <SubmitButton teksProses="Memulai…">✍️ Tulis naskah dari ide ini</SubmitButton>
          </form>
          {reject}
        </div>
      );
    case 'needs_script_approval':
      return (
        <div className="row" style={{ gap: 8 }}>
          <form action={approveJourneyScript}>
            <IdField id={post.id} />
            <SubmitButton teksProses="Memulai…">✅ Dalil sudah saya cek, buat suara & video</SubmitButton>
          </form>
          <RecordLink post={post} />
          {reject}
        </div>
      );
    case 'needs_review':
      return (
        <div className="row" style={{ gap: 8 }}>
          <form action={approveJourneyReel}>
            <IdField id={post.id} />
            <SubmitButton teksProses="Menyimpan…">✅ Sudah ditonton, siap diposting</SubmitButton>
          </form>
          <form action={rerenderJourney}>
            <IdField id={post.id} />
            <SubmitButton className="sekunder" teksProses="Memulai…">
              🎬 Render ulang
            </SubmitButton>
          </form>
          <form action={reanimateJourney}>
            <IdField id={post.id} />
            <SubmitButton className="sekunder" teksProses="Memulai…">
              ✏️ Buat ulang animasi
            </SubmitButton>
          </form>
          <RecordLink post={post} />
          {reject}
        </div>
      );
    case 'failed':
      return (
        <div className="row" style={{ gap: 8 }}>
          <form action={retryJourney}>
            <IdField id={post.id} />
            <SubmitButton teksProses="Memulai…">🔁 Lanjutkan dari langkah terakhir</SubmitButton>
          </form>
          <RecordLink post={post} />
          {reject}
        </div>
      );
    case 'rejected':
      return (
        <form action={deleteJourney} className="row" style={{ gap: 8 }}>
          <IdField id={post.id} />
          <label className="row kecil" style={{ gap: 6 }}>
            <input type="checkbox" name="yakin" required /> Hapus permanen beserta file-nya
          </label>
          <SubmitButton className="sekunder" teksProses="Menghapus…">
            🗑️ Hapus
          </SubmitButton>
        </form>
      );
    default:
      return null;
  }
}

/** The post's YouTube slot: the one it holds once approved, else the one approving it now would give. */
function youtubeSlot(post: JourneyPost): string | undefined {
  if (post.status === 'ready' || post.status === 'posted') return post.scheduledFor;
  const cfg = loadConfig();
  const now = isoToLocal(new Date().toISOString(), cfg.timeZone).slice(0, 16);
  if (isLongJourney(post)) return nextLongVideoSlot(listJourneyPosts(), now, post.id);
  return approvalSlot(post, listJourneyPosts(), journeyPostTimes(cfg.journeySchedule?.times), now);
}

export default async function JourneyPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = getJourneyPost(id);
  if (!post) notFound();
  const uploading = isBusy(journeyDriveMarker(post.id));
  const publishing = JOURNEY_AUTO_PLATFORMS.some((platform) => isBusy(journeyUploadMarker(post.id, platform)));
  const busy = JOURNEY_BUSY_STATUSES.includes(post.status) || isBusy(`journey-${post.id}`);
  const driveConnected = await isDriveConnected();
  const canRevise = !busy && ['needs_script_approval', 'needs_review', 'failed'].includes(post.status);
  const showPlatforms = post.status === 'ready' || post.status === 'posted';
  // a long video goes to YouTube by itself; by hand it is shared on Facebook and in stories, without a carousel
  const isLong = isLongJourney(post);
  const showManualPosting = showPlatforms && !isLong;
  const source = post.sourceId ? getJourneyPost(post.sourceId) : undefined;
  const showSchedule = showPlatforms || post.status === 'needs_review';
  const slot = youtubeSlot(post);
  const cfg = loadConfig();
  const postTimes = cfg.journeySchedule?.times;
  // the captions invite to the full version once its long video is live
  const captionedPost = withFullVideo(post, listJourneyPosts(), isoToLocal(new Date().toISOString(), cfg.timeZone));
  return (
    <div className="stack">
      <AutoRefresh aktif={busy || uploading || publishing} detik={AUTO_REFRESH_SECONDS} />
      <Link href="/journey" className="kecil">
        ← Dashboard journey
      </Link>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <h1 style={{ margin: 0 }}>{post.script?.title ?? post.idea.feeling}</h1>
        <span className="badge">{JOURNEY_STATUS_LABEL[post.status]}</span>
      </div>
      {post.asbab ? (
        <div className="kecil">
          📜 <b>Edisi {ASBAB_KIND_LABEL[post.asbab.kind ?? 'asbab']}</b> surat {QURAN_SURAHS[post.asbab.surah - 1].name}
          {post.asbab.verses ? `, ayat ${post.asbab.verses}` : ''}
          {post.asbab.hadith ? ` · ${post.asbab.hadith}` : ''} · <Link href="/journey/surat?edisi=asbab">Lihat daftar surat</Link>
        </div>
      ) : null}
      {isLong ? (
        <div className="kecil">
          🎞️ <b>{post.compilation?.length ? `Kompilasi ${post.compilation.length} reel (16:9, suara & animasi dari reel aslinya)` : 'Video YouTube panjang (16:9, 3–5 menit)'}</b>
          {post.compilation?.length ? (
            <ol className="kecil" style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              {post.compilation.map((part) => (
                <li key={part.id}>
                  <Link href={`/journey/${part.id}`}>{part.title}</Link>
                </li>
              ))}
            </ol>
          ) : null}
          {source ? (
            <>
              {' '}
              dari reel <Link href={`/journey/${source.id}`}>{source.script?.title ?? source.id}</Link>
            </>
          ) : null}
        </div>
      ) : null}
      <div className="kecil muted">
        Tema: {post.idea.theme}
        {post.idea.ownerNotes ? null : ` · Perasaan: ${post.idea.feeling}`}
      </div>
      {post.note ? <p className={`kecil ${post.status === 'failed' ? 'peringatan' : 'muted'}`}>{post.note}</p> : null}
      {post.idea.angle || post.idea.evidence || post.idea.ownerNotes ? (
        <div className="panel kecil stack" style={{ gap: 4 }}>
          {post.idea.ownerNotes ? <span style={{ whiteSpace: 'pre-wrap' }}>📝 Isi dari kamu: {post.idea.ownerNotes}</span> : null}
          {post.idea.angle ? <span>🧭 Sudut pandang: {post.idea.angle}</span> : null}
          {post.idea.evidence ? <span>📜 Dalil: {post.idea.evidence}</span> : null}
        </div>
      ) : null}
      <OwnerActions post={post} busy={busy} />
      <LongVideoPanel reel={post} />
      {showSchedule ? <YoutubeSlot post={post} slot={slot} /> : null}
      {showPlatforms ? <DrivePanel post={post} connected={driveConnected} uploading={uploading} /> : null}
      {showPlatforms ? <CalendarPanel post={post} connected={driveConnected} busy={uploading} /> : null}
      <MediaView post={post} />
      {showPlatforms ? <UploadChecklist post={post} /> : null}
      {showPlatforms && isLong ? <LongSharePanels post={post} /> : null}
      {showPlatforms && isLong ? <PlatformPanel post={post} platform="youtube" kind="reel" times={postTimes} /> : null}
      {showManualPosting ? (
        <div className="stack" style={{ gap: 8 }}>
          <CaptionRewrite post={post} busy={busy} />
          <b>🎬 Reel (video)</b>
          {JOURNEY_REEL_PLATFORMS.map((platform) => (
            <PlatformPanel key={`reel-${platform}`} post={captionedPost} platform={platform} kind="reel" times={postTimes} />
          ))}
          <b>🖼️ Carousel (slide)</b>
          {JOURNEY_CAROUSEL_PLATFORMS.map((platform) => (
            <PlatformPanel key={`carousel-${platform}`} post={captionedPost} platform={platform} kind="carousel" times={postTimes} />
          ))}
        </div>
      ) : null}
      <ReviewView post={post} />
      <ScriptView post={post} canEdit={!busy && post.status === 'needs_script_approval'} />
      {canRevise ? <ReviseForm post={post} /> : null}
      <details className="kecil">
        <summary>Riwayat ({post.log.length})</summary>
        <ul>
          {post.log.map((entry, i) => (
            <li key={i}>
              {new Date(entry.time).toLocaleString('id-ID')} · {entry.by}: {entry.message}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
