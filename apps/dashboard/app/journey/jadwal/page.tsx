import Link from 'next/link';
import {
  JOURNEY_PLATFORMS,
  JOURNEY_PLATFORM_LABEL,
  JOURNEY_PLATFORM_TIME_REASON,
  MAX_JOURNEY_POST_TIMES,
  journeyPlatformTimes,
  isoToLocal,
  journeyPostTimes,
  listJourneyPosts,
  loadConfig,
  monthWeeks,
  postsByDate,
  shiftMonth,
  type JourneyPost,
} from '@kantor/shared';
import { JourneyPlatformIcons } from '@/components/JourneyPlatformIcons';
import { SubmitButton } from '@/components/SubmitButton';
import { monthTitle, shortWhen } from '@/lib/journeyView';
import { saveJourneyPlatformTimes, saveJourneyPostTimes } from '../actions';

export const dynamic = 'force-dynamic';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_PATTERN = /^\d{4}-\d{2}$/;

/** How a scheduled post looks: posted everywhere, waiting for its time, or its time has passed without all uploads. */
function chipClass(post: JourneyPost, now: string): string {
  if (post.status === 'posted') return 'jadwal-chip tayang';
  return post.scheduledFor! < now ? 'jadwal-chip saran' : 'jadwal-chip terjadwal';
}

export default async function JourneySchedulePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const cfg = loadConfig();
  const now = isoToLocal(new Date().toISOString(), cfg.timeZone).slice(0, 16);
  const today = now.slice(0, 10);
  const month = typeof sp.bulan === 'string' && MONTH_PATTERN.test(sp.bulan) ? sp.bulan : today.slice(0, 7);
  const posts = listJourneyPosts().filter((p) => p.status !== 'rejected');
  const byDate = postsByDate(posts);
  const unscheduled = posts.filter((p) => p.status === 'ready' && !p.scheduledFor);
  const late = posts.filter((p) => p.status === 'ready' && p.scheduledFor && p.scheduledFor < now);
  const times = journeyPostTimes(cfg.journeySchedule?.times);
  const platformTimes = journeyPlatformTimes(cfg.journeySchedule?.platformTimes);

  return (
    <div className="stack">
      <div>
        <h1 style={{ margin: 0 }}>📅 Jadwal Tayang Journey</h1>
        <div className="muted kecil">
          Reel yang kamu setujui otomatis mendapat slot kosong terdekat. Ikon platform menyala setelah kamu mencentang “sudah diupload” di halaman kontennya.
        </div>
      </div>

      {late.length ? (
        <p className="peringatan kecil" style={{ margin: 0 }}>
          {late.length} postingan sudah lewat jadwalnya tapi belum diupload di semua platform:{' '}
          {late.map((p, i) => (
            <span key={p.id}>
              {i ? ', ' : ''}
              <Link href={`/journey/${p.id}`}>{p.script?.title ?? p.idea.feeling}</Link>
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
              <i className="terjadwal" /> Terjadwal
            </span>
            <span>
              <i className="tayang" /> Sudah di semua platform
            </span>
            <span>
              <i className="saran" /> Lewat jadwal, belum lengkap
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
                    <Link key={post.id} href={`/journey/${post.id}`} className={chipClass(post, now)}>
                      <span className="jadwal-jam">
                        {post.scheduledFor!.slice(11, 16)} <JourneyPlatformIcons post={post} />
                      </span>
                      <span className="jadwal-judul">{post.script?.title ?? post.idea.feeling}</span>
                    </Link>
                  ))}
                </div>
              );
            })}
        </div>
      </div>

      <form action={saveJourneyPlatformTimes} className="panel stack" style={{ gap: 8 }}>
        <b>🕒 Jam posting per platform (WIB)</b>
        <span className="kecil muted">
          Satu reel tidak diposting ke semua platform sekaligus: tiap platform di jam ramainya sendiri, pada hari jadwal reel itu. YouTube tayang
          otomatis di jamnya; yang lain kamu posting manual di jam ini lalu centang. Kolom kedua dipakai kalau sehari ada dua reel.
        </span>
        <table className="kecil">
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Platform</th>
              <th>Reel ke-1</th>
              <th>Reel ke-2</th>
              <th style={{ textAlign: 'left' }}>Kenapa jam ini</th>
            </tr>
          </thead>
          <tbody>
            {JOURNEY_PLATFORMS.map((platform) => (
              <tr key={platform}>
                <td>
                  <b>{JOURNEY_PLATFORM_LABEL[platform]}</b>
                </td>
                {[0, 1].map((slot) => (
                  <td key={slot}>
                    <input type="time" name={`jam-${platform}`} defaultValue={platformTimes[platform][slot] ?? ''} aria-label={`${JOURNEY_PLATFORM_LABEL[platform]} reel ke-${slot + 1}`} />
                  </td>
                ))}
                <td className="muted">{JOURNEY_PLATFORM_TIME_REASON[platform]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <span className="kecil muted">
          Tips: hari Jumat (sejak Kamis malam) biasanya paling ramai untuk konten islami; utamakan reel terbaikmu di hari itu.
        </span>
        <div>
          <SubmitButton className="sekunder" teksProses="Menyimpan…">
            Simpan jam per platform
          </SubmitButton>
        </div>
      </form>

      <div className="grid-rencana">
        <form action={saveJourneyPostTimes} className="panel stack" style={{ gap: 8 }}>
          <b>⏰ Slot reel harian</b>
          <span className="kecil muted">Reel yang disetujui mengisi slot ini, satu reel per slot, mulai hari ini. Jam posting tiap platform diatur di atas.</span>
          {Array.from({ length: MAX_JOURNEY_POST_TIMES }, (_, i) => (
            <input key={i} type="time" name="jam" defaultValue={times[i] ?? ''} aria-label={`Jam tayang ${i + 1}`} />
          ))}
          <div>
            <SubmitButton className="sekunder" teksProses="Menyimpan…">
              Simpan jam tayang
            </SubmitButton>
          </div>
        </form>
        <div className="panel stack" style={{ gap: 8 }}>
          <b>📤 Siap diposting tanpa jadwal</b>
          {unscheduled.length ? (
            unscheduled.map((post) => (
              <Link key={post.id} href={`/journey/${post.id}`} className="row kecil" style={{ gap: 8 }}>
                <span style={{ flex: 1 }}>{post.script?.title ?? post.idea.feeling}</span>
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
