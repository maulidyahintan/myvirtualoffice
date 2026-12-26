import Link from 'next/link';
import {
  JOURNEY_LONG_TIME,
  MAX_JOURNEY_POST_TIMES,
  isLongJourney,
  isoToLocal,
  journeyPostTimes,
  listJourneyPosts,
  loadConfig,
  monthWeeks,
  postsByDate,
  projectedLongSlots,
  projectedSlots,
  scheduledPosts,
  stockLastsUntil,
  shiftMonth,
  airingState,
  type AiringState,
} from '@kantor/shared';
import { JourneyPlatformIcons } from '@/components/JourneyPlatformIcons';
import { SubmitButton } from '@/components/SubmitButton';
import { monthTitle, shortWhen, postLabel } from '@/lib/journeyView';
import { formatDate } from '@/lib/monetizationText';
import { journeySheetInfo, saveJourneyPostTimes, syncJourneySheetNow } from '../actions';

export const dynamic = 'force-dynamic';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_PATTERN = /^\d{4}-\d{2}$/;

/** The posting checklist in Google Sheets: its link, the last problem, and a button to sync now. */
async function SheetPanel() {
  const { url, problem, busy } = await journeySheetInfo();
  return (
    <div className="panel row kecil" style={{ justifyContent: 'space-between', gap: 8 }}>
      <div className="stack" style={{ gap: 4 }}>
        <span>
          📊 <b>Checklist di Google Spreadsheet</b>{' '}
          {url ? (
            <a href={url} target="_blank" rel="noreferrer">
              Buka spreadsheet ↗
            </a>
          ) : (
            'belum dibuat'
          )}
          {busy ? ' · sedang disinkronkan…' : null}
        </span>
        <span className="muted">Centang di spreadsheet dan di dashboard saling mengikuti; spreadsheet dibaca ulang tiap 30 menit atau saat kamu klik tombol ini.</span>
        {problem && !busy ? <span className="peringatan">{problem}</span> : null}
      </div>
      {busy ? null : (
        <form action={syncJourneySheetNow}>
          <SubmitButton className="sekunder">{url ? '🔄 Sinkronkan sekarang' : '📊 Buat spreadsheet'}</SubmitButton>
        </form>
      )}
    </div>
  );
}

/** How a scheduled post looks: green before its YouTube time, after it grey for a reel and yellow for a long video. */
const CHIP_CLASS: Record<AiringState, string> = { scheduled: 'jadwal-chip terjadwal', airedReel: 'jadwal-chip tayang', airedLong: 'jadwal-chip saran' };

/** Why a slot is only an estimate. */
const PROJECTION_NOTE = 'Belum disetujui: slot ini perkiraan kalau disetujui sekarang';

export default async function JourneySchedulePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const cfg = loadConfig();
  const now = isoToLocal(new Date().toISOString(), cfg.timeZone).slice(0, 16);
  const today = now.slice(0, 10);
  const month = typeof sp.bulan === 'string' && MONTH_PATTERN.test(sp.bulan) ? sp.bulan : today.slice(0, 7);
  const posts = listJourneyPosts().filter((p) => p.status !== 'rejected');
  const byDate = postsByDate(scheduledPosts(posts));
  const unscheduled = posts.filter((p) => p.status === 'ready' && !p.scheduledFor);
  const late = posts.filter((p) => p.status === 'ready' && p.scheduledFor && p.scheduledFor < now);
  const times = journeyPostTimes(cfg.journeySchedule?.times);
  // only what waits in "Tonton & setujui" is projected, placed where they would go if approved now: shows how far the stock reaches
  const projected = projectedSlots(posts, times, now);
  // the stock counts reels only; the long videos have their own daily slot
  const projectedLong = projectedLongSlots(posts, now);
  const projectedByDate = postsByDate([...projected, ...projectedLong].map(({ post, slot }) => ({ post, scheduledFor: slot })));
  const scheduledSlots = posts.filter((p) => p.status === 'ready').map((p) => p.scheduledFor);
  const scheduledUntil = stockLastsUntil(scheduledSlots, now);
  const stockUntil = stockLastsUntil([...scheduledSlots, ...projected.map((p) => p.slot)], now);

  return (
    <div className="stack">
      <div>
        <h1 style={{ margin: 0 }}>📅 Jadwal Tayang Journey</h1>
        <div className="muted kecil">
          Reel yang kamu setujui otomatis mendapat slot YouTube kosong terdekat dan tayang di YouTube pada jam itu. Ikon platform lain menyala setelah kamu mencentang “sudah diupload” di halaman kontennya.
        </div>
      </div>
      <SheetPanel />

      <div className="panel kecil" style={{ display: 'grid', gap: 4 }}>
        <b>📦 Stok konten</b>
        <span>
          Terjadwal sampai: <b>{scheduledUntil ? formatDate(scheduledUntil) : 'belum ada jadwal ke depan'}</b>
        </span>
        <span>
          Termasuk {projected.length} reel di <Link href="/journey">Tonton &amp; setujui</Link> (kotak bergaris di kalender):{' '}
          <b>{stockUntil ? `cukup sampai ${formatDate(stockUntil)}` : '—'}</b>
        </span>
      </div>

      {late.length ? (
        <p className="peringatan kecil" style={{ margin: 0 }}>
          {late.length} postingan sudah lewat jadwalnya tapi belum diupload di semua platform:{' '}
          {late.map((p, i) => (
            <span key={p.id}>
              {i ? ', ' : ''}
              <Link href={`/journey/${p.id}`}>{postLabel(p)}</Link>
            </span>
          ))}
        </p>
      ) : null}

      <div className="panel stack kalender-panel">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row" style={{ gap: 8 }}>
            <Link href={`/journey/jadwal?bulan=${shiftMonth(month, -1)}`} className="tombol-kecil" aria-label="Bulan sebelumnya">
              ‹
            </Link>
            <b>{monthTitle(month)}</b>
            <Link href={`/journey/jadwal?bulan=${shiftMonth(month, 1)}`} className="tombol-kecil" aria-label="Bulan berikutnya">
              ›
            </Link>
            {month !== today.slice(0, 7) ? (
              <Link href="/journey/jadwal" className="kecil">
                Bulan ini
              </Link>
            ) : null}
          </div>
          <div className="legenda kecil">
            <span>
              <i className="terjadwal" /> Belum tayang di YouTube
            </span>
            <span>
              <i className="tayang" /> Reel, sudah lewat jam tayang YouTube
            </span>
            <span>
              <i className="saran" /> Video panjang, sudah lewat jam tayang YouTube
            </span>
            <span>
              <i className="perkiraan" /> Menunggu ditonton &amp; disetujui (perkiraan slot; video panjang pukul {JOURNEY_LONG_TIME.replace(':', '.')})
            </span>
          </div>
        </div>
        <div className="kalender">
          {WEEKDAYS.map((day) => (
            <div key={day} className="kalender-hari">
              {day}
            </div>
          ))}
          {monthWeeks(month)
            .flat()
            .map((date) => {
              const outside = date.slice(0, 7) !== month;
              return (
                <div key={date} className={`kalender-sel ${outside ? 'luar' : ''} ${date === today ? 'hari-ini' : ''} ${date < today ? 'lewat' : ''}`}>
                  <div className="kalender-tgl">
                    <b>{Number(date.slice(8))}</b>
                  </div>
                  {(byDate.get(date) ?? []).map((post) => (
                    <Link key={post.id} href={`/journey/${post.id}`} className={CHIP_CLASS[airingState(post, now)]}>
                      <span className="jadwal-jam">
                        {post.scheduledFor!.slice(11, 16)} <JourneyPlatformIcons post={post} />
                      </span>
                      <span className="jadwal-judul">{postLabel(post)}</span>
                    </Link>
                  ))}
                  {(projectedByDate.get(date) ?? []).map(({ post, scheduledFor }) => (
                    <Link key={post.id} href={`/journey/${post.id}`} className="jadwal-chip perkiraan" title={PROJECTION_NOTE}>
                      <span className="jadwal-jam">{scheduledFor.slice(11, 16)} · perkiraan{isLongJourney(post) ? ' · 🎬 panjang' : ''}</span>
                      <span className="jadwal-judul">{postLabel(post)}</span>
                    </Link>
                  ))}
                </div>
              );
            })}
        </div>
      </div>

      <div className="grid-rencana">
        <form action={saveJourneyPostTimes} className="panel stack" style={{ gap: 8 }}>
          <b>⏰ Jam tayang YouTube harian</b>
          <span className="kecil muted">
            Reel yang disetujui otomatis mengisi slot kosong terdekat dan tayang di YouTube pada jam itu. Sosmed lain
            diposting manual sesuai Google Kalender, masing-masing antre 2 sehari di jam ramainya: reels pagi → FB 05.30,
            IG 06.30, TikTok 07.00; reels malam → IG &amp; FB 19.30, TikTok 20.30; carousel 12.00 dan 21.30.
          </span>
          {Array.from({ length: MAX_JOURNEY_POST_TIMES }, (_, i) => (
            <input key={i} type="time" name="jam" defaultValue={times[i] ?? ''} aria-label={`Jam tayang ${i + 1}`} />
          ))}
          <div>
            <SubmitButton className="sekunder" teksProses="Menyimpan…">
              Simpan jam tayang YouTube
            </SubmitButton>
          </div>
        </form>
        <div className="panel stack" style={{ gap: 8 }}>
          <b>📤 Siap diposting tanpa jadwal</b>
          {unscheduled.length ? (
            unscheduled.map((post) => (
              <Link key={post.id} href={`/journey/${post.id}`} className="row kecil" style={{ gap: 8 }}>
                <span style={{ flex: 1 }}>{postLabel(post)}</span>
                <JourneyPlatformIcons post={post} />
              </Link>
            ))
          ) : (
            <span className="kecil muted">Semua yang siap sudah punya jadwal.</span>
          )}
          {posts.some((p) => p.scheduledFor && p.scheduledFor >= now && p.status === 'ready') ? (
            <span className="kecil muted">
              Berikutnya:{' '}
              {shortWhen(
                posts
                  .filter((p) => p.scheduledFor && p.scheduledFor >= now && p.status === 'ready')
                  .map((p) => p.scheduledFor!)
                  .sort((a, b) => a.localeCompare(b))[0],
              )}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
