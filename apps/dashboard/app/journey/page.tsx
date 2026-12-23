import Link from 'next/link';
import {
  DEFAULT_DAILY_JOURNEY,
  JOURNEY_BUSY_STATUSES,
  JOURNEY_HANDLE,
  JOURNEY_SECTIONS,
  JOURNEY_STATUS_LABEL,
  isBusy,
  isLongJourney,
  isoToLocal,
  journeyReport,
  listJourneyPosts,
  loadConfig,
  type JourneyPost,
  type JourneyStatus,
} from '@kantor/shared';
import { AutoRefresh } from '@/components/AutoRefresh';
import { JourneyPlatformIcons } from '@/components/JourneyPlatformIcons';
import { SubmitButton } from '@/components/SubmitButton';
import { FOLDED_JOURNEY_SECTIONS, LONG_VIDEO_MARK, longVideoMark, openSections, shortCount, shortWhen, toggleSectionHref, postLabel } from '@/lib/journeyView';
import { proposeJourneyIdeas } from './actions';

export const dynamic = 'force-dynamic';

const AUTO_REFRESH_SECONDS = 8;
const UPCOMING_POSTS = 4;

/** Badge color by what the status asks of the owner. */
function badgeClass(status: JourneyStatus): string {
  if (status === 'failed') return 'badge error';
  if (JOURNEY_BUSY_STATUSES.includes(status)) return 'badge sibuk';
  if (status === 'posted') return 'badge selesai';
  if (status === 'idea' || status === 'needs_script_approval' || status === 'needs_review' || status === 'ready') return 'badge tunggu';
  return 'badge';
}

/** A post on the board: a reel and a long video look clearly apart; an approved reel shows its long video's mark. */
function PostCard({ post, posts }: { post: JourneyPost; posts: readonly JourneyPost[] }) {
  const showPlatforms = post.status === 'ready' || post.status === 'posted';
  const isLong = isLongJourney(post);
  const mark = longVideoMark(post, posts);
  return (
    <Link href={`/journey/${post.id}`} className={isLong ? 'kartu kartu-panjang' : 'kartu kartu-reel'}>
      <div className="kartu-format">{isLong ? '🎞️ Video panjang · 16:9' : '📱 Reel · 9:16'}</div>
      <div className="judul">{postLabel(post)}</div>
      <div className="kecil muted" style={{ marginBottom: 6 }}>
        {post.idea.theme}
      </div>
      <div className="row" style={{ gap: 6 }}>
        <span className={badgeClass(post.status)}>{JOURNEY_STATUS_LABEL[post.status]}</span>
        {showPlatforms ? <JourneyPlatformIcons post={post} /> : null}
        {mark ? (
          <span className={`tanda-panjang tanda-${mark}`} title={LONG_VIDEO_MARK[mark].title}>
            {LONG_VIDEO_MARK[mark].icon}
          </span>
        ) : null}
        {!isLong && post.youtubeViews ? (
          <span className="kecil muted" title="Tayangan di YouTube">
            👁 {shortCount(post.youtubeViews.count)}
          </span>
        ) : null}
      </div>
      {post.scheduledFor && post.status === 'ready' ? <div className="kecil muted" style={{ marginTop: 6 }}>📅 {shortWhen(post.scheduledFor)}</div> : null}
    </Link>
  );
}

function Stat({ value, label, href }: { value: number; label: string; href?: string }) {
  const body = (
    <>
      <b style={{ fontSize: 28, lineHeight: 1 }}>{value}</b>
      <span className="kecil muted">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className="panel stack" style={{ gap: 4, flex: 1, minWidth: 130, textDecoration: 'none', color: 'inherit' }}>
      {body}
    </Link>
  ) : (
    <div className="panel stack" style={{ gap: 4, flex: 1, minWidth: 130 }}>
      {body}
    </div>
  );
}

export default async function JourneyDashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { buka } = await searchParams;
  const open = openSections(buka);
  const folded = (key: string) => FOLDED_JOURNEY_SECTIONS.includes(key) && !open.has(key);
  const posts = listJourneyPosts();
  const cfg = loadConfig();
  const researching = isBusy('journey');
  const working = researching || posts.some((p) => JOURNEY_BUSY_STATUSES.includes(p.status));
  const daily = cfg.dailyJourney ?? DEFAULT_DAILY_JOURNEY;
  const report = journeyReport(posts, new Date().toISOString());
  const count = (status: JourneyStatus) => posts.filter((p) => p.status === status).length;
  const now = isoToLocal(new Date().toISOString(), cfg.timeZone).slice(0, 16);
  const upcoming = posts
    .filter((p) => p.status === 'ready' && p.scheduledFor && p.scheduledFor >= now.slice(0, 10))
    .sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))
    .slice(0, UPCOMING_POSTS);

  return (
    <div className="stack">
      <AutoRefresh aktif={working} detik={AUTO_REFRESH_SECONDS} />
      <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>🌙 Dashboard {JOURNEY_HANDLE}</h1>
          <p className="muted kecil" style={{ margin: 0 }}>
            Renungan pendek untuk orang dewasa: pilih ide, periksa naskah & dalil, tonton reel doodle-nya, lalu posting manual ke Instagram, TikTok, YouTube
            Shorts, dan Facebook.
          </p>
        </div>
        <form action={proposeJourneyIdeas} className="row" style={{ gap: 6 }}>
          <input type="hidden" name="jumlah" value={daily.perDay} />
          <SubmitButton type="submit" disabled={researching} teksProses="Memulai…">
            {researching ? '🔎 Sedang mencari ide…' : `🔎 Cari ${daily.perDay} ide sekarang`}
          </SubmitButton>
        </form>
      </div>

      <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
        <Stat value={count('idea')} label="ide menunggu dipilih" href="/journey/riset" />
        <Stat value={count('needs_script_approval')} label="naskah perlu dicek" />
        <Stat value={count('needs_review')} label="reel perlu ditonton" />
        <Stat value={report.readyToPost} label="siap diposting" href="/journey/jadwal" />
        <Stat value={report.postedLast7Days} label="diposting 7 hari terakhir" href="/journey/laporan" />
      </div>

      <div className="panel stack" style={{ gap: 8 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>📅 Jadwal tayang terdekat</b>
          <Link href="/journey/jadwal" className="kecil">
            Kalender →
          </Link>
        </div>
        {upcoming.length ? (
          upcoming.map((post) => (
            <Link key={post.id} href={`/journey/${post.id}`} className="row kecil" style={{ gap: 10, textDecoration: 'none', color: 'inherit' }}>
              <b style={{ minWidth: 130 }}>{shortWhen(post.scheduledFor!)}</b>
              <span style={{ flex: 1 }}>{postLabel(post)}</span>
              <JourneyPlatformIcons post={post} />
            </Link>
          ))
        ) : (
          <span className="kecil muted">Belum ada postingan terjadwal. Reel yang kamu setujui otomatis mendapat slot jadwal.</span>
        )}
        <span className="kecil muted">
          Ide harian: {daily.active ? `aktif, ${daily.perDay} ide setiap hari mulai ${daily.time}` : 'nonaktif'} ·{' '}
          <Link href="/journey/riset">atur di Riset Ide</Link>
        </span>
      </div>

      <h2 style={{ margin: '8px 0 0' }}>🗂️ Papan Kerja</h2>
      {/* finished and rejected posts fold into thin strips so the work columns get the room, like Kids' Draft */}
      <div className="board papan-penuh" style={{ gridTemplateColumns: JOURNEY_SECTIONS.map((s) => (folded(s.key) ? '46px' : 'minmax(170px, 1fr)')).join(' ') }}>
        {JOURNEY_SECTIONS.map((section) => {
          const shown = posts.filter((p) => section.statuses.includes(p.status));
          if (folded(section.key)) {
            return (
              <Link key={section.key} href={toggleSectionHref(open, section.key)} className="kolom-lipat" title={`Tampilkan ${section.title}`}>
                <span className="kolom-lipat-jumlah">{shown.length}</span>
                <span className="kolom-lipat-judul">{section.title}</span>
              </Link>
            );
          }
          return (
            <section key={section.key} className="kolom">
              <h3>
                {section.title} <span>{shown.length}</span>
                {FOLDED_JOURNEY_SECTIONS.includes(section.key) ? (
                  <Link href={toggleSectionHref(open, section.key)} className="kolom-tutup" title={`Sembunyikan ${section.title}`}>
                    ✕
                  </Link>
                ) : null}
              </h3>
              <div className="kolom-isi">
                {shown.map((post) => (
                  <PostCard key={post.id} post={post} posts={posts} />
                ))}
                {shown.length === 0 ? <div className="kecil muted">—</div> : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
