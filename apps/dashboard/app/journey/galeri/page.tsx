import Link from 'next/link';
import { JOURNEY_STATUS_LABEL, isLongJourney, journeyGallery, listJourneyPosts, longVersionState, longVideoOf, type JourneyPost, type LongVersionState } from '@kantor/shared';
import { JourneyPlatformIcons } from '@/components/JourneyPlatformIcons';
import { SearchBox } from '@/components/SearchBox';
import { journeyFileUrl, matchesSearch, shortWhen } from '@/lib/journeyView';

export const dynamic = 'force-dynamic';

const GALLERY_PATH = '/journey/galeri';

type GalleryTab = 'reel' | 'panjang';
const TABS: readonly { id: GalleryTab; label: string }[] = [
  { id: 'reel', label: '▶ Reels' },
  { id: 'panjang', label: '🎞️ Video panjang' },
];

/** The address of a tab, keeping the search. */
function tabHref(tab: GalleryTab, query: string): string {
  const params = new URLSearchParams({ tab, ...(query ? { cari: query } : {}) });
  return `${GALLERY_PATH}?${params}`;
}

const LONG_VERSION: Record<LongVersionState, { icon: string; label: string; hint: string }> = {
  done: { icon: '🎞️ ✓', label: 'Sudah ada versi panjang', hint: 'Buka video panjangnya' },
  making: { icon: '🎞️ ⏳', label: 'Versi panjang belum selesai dibuat', hint: 'Buka video panjangnya' },
  none: { icon: '🎞️ –', label: 'Belum ada versi panjang', hint: 'Buka detail reel' },
};

/** The mark on a reel's tile: whether it has a long video, linking to it when there is one. */
function LongVersionMark({ post, allPosts }: { post: JourneyPost; allPosts: readonly JourneyPost[] }) {
  const state = longVersionState(post.id, allPosts);
  const { icon, label, hint } = LONG_VERSION[state];
  return (
    <Link href={`/journey/${longVideoOf(post.id, allPosts)?.id ?? post.id}`} className={`galeri-versi ${state}`} title={`${label}. ${hint}`} aria-label={`${label}. ${hint}`}>
      {icon}
    </Link>
  );
}

/** The tile picture: the cover slide, else the reel's first frame. */
function Thumbnail({ post }: { post: JourneyPost }) {
  const cover = post.files?.slides?.[0];
  if (cover) {
    // eslint-disable-next-line @next/next/no-img-element -- local file served by our own route
    return <img src={journeyFileUrl(post, cover)} alt="" loading="lazy" />;
  }
  return <video src={`${journeyFileUrl(post, post.files!.reel!)}#t=1`} preload="metadata" muted playsInline />;
}

function Tile({ post, allPosts }: { post: JourneyPost; allPosts: readonly JourneyPost[] }) {
  const files = post.files!;
  // a long YouTube video is one video file, not a reel with a carousel
  const isLong = isLongJourney(post);
  return (
    <div className={isLong ? 'galeri-kotak galeri-panjang' : 'galeri-kotak'}>
      <Link href={`/journey/${post.id}`} className="galeri-sampul" title="Buka detail konten">
        <Thumbnail post={post} />
        {files.reel ? <span className="galeri-tanda">{isLong ? '🎞️ Video panjang' : '▶ Reel'}</span> : null}
      </Link>
      {isLong ? null : <LongVersionMark post={post} allPosts={allPosts} />}
      <div className="stack" style={{ gap: 6, padding: '10px 12px 12px' }}>
        <Link href={`/journey/${post.id}`} className="galeri-judul">
          {post.script?.title ?? post.idea.feeling}
        </Link>
        <div className="row kecil" style={{ gap: 6, justifyContent: 'space-between' }}>
          <span className="badge">{JOURNEY_STATUS_LABEL[post.status]}</span>
          <JourneyPlatformIcons post={post} />
        </div>
        {post.scheduledFor ? <span className="kecil muted">📅 {shortWhen(post.scheduledFor)}</span> : null}
        <div className="row" style={{ gap: 6 }}>
          {files.reel ? (
            <a className="tombol sekunder kecil" href={journeyFileUrl(post, files.reel, true)}>
              ⬇️ {isLong ? 'Video' : 'Reel'}
            </a>
          ) : null}
          {files.carouselZip ? (
            <a className="tombol sekunder kecil" href={journeyFileUrl(post, files.carouselZip, true)}>
              ⬇️ Carousel
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default async function JourneyGalleryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { cari, tab } = await searchParams;
  const activeTab: GalleryTab = tab === 'panjang' ? 'panjang' : 'reel';
  const query = typeof cari === 'string' ? cari.trim() : '';
  const allPosts = listJourneyPosts();
  const gallery = journeyGallery(allPosts);
  const byTab: Record<GalleryTab, JourneyPost[]> = { reel: gallery.filter((post) => !isLongJourney(post)), panjang: gallery.filter(isLongJourney) };
  const found: Record<GalleryTab, JourneyPost[]> = {
    reel: byTab.reel.filter((post) => matchesSearch(post, query)),
    panjang: byTab.panjang.filter((post) => matchesSearch(post, query)),
  };
  const posts = found[activeTab];
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between', gap: 12, alignItems: 'flex-end' }}>
        <div>
          <h1>🖼️ Galeri</h1>
          <div className="muted">Semua reel, carousel & video panjang yang sudah jadi. Unduh langsung dari kotaknya, atau klik gambarnya untuk membuka detail konten.</div>
        </div>
        <SearchBox action={GALLERY_PATH} value={query} placeholder="Cari judul atau nama surat…" clearHref={tabHref(activeTab, '')} hidden={{ tab: activeTab }} />
      </div>
      <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
        <nav className="pilih-tampilan" aria-label="Jenis video">
          {TABS.map(({ id, label }) => (
            <Link key={id} href={tabHref(id, query)} className={id === activeTab ? 'aktif' : ''} aria-current={id === activeTab ? 'page' : undefined}>
              {label} <span className="hitung">{found[id].length}</span>
            </Link>
          ))}
        </nav>
        {activeTab === 'reel' ? (
          <span className="kecil muted">
            {Object.values(LONG_VERSION)
              .map(({ icon, label }) => `${icon} ${label}`)
              .join(' · ')}
          </span>
        ) : null}
      </div>
      {query ? (
        <p className="kecil muted" style={{ margin: 0 }}>
          {posts.length} dari {byTab[activeTab].length} konten cocok dengan “{query}”
        </p>
      ) : null}
      {posts.length ? (
        <div className={activeTab === 'panjang' ? 'galeri galeri-lebar' : 'galeri'}>
          {posts.map((post) => (
            <Tile key={post.id} post={post} allPosts={allPosts} />
          ))}
        </div>
      ) : (
        <p className="muted">{query ? 'Tidak ada konten yang cocok. Coba kata lain atau nama surat yang berbeda.' : 'Belum ada konten yang selesai dirender.'}</p>
      )}
    </div>
  );
}
