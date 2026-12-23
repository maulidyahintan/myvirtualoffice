import Link from 'next/link';
import { JOURNEY_STATUS_LABEL, isLongJourney, journeyGallery, listJourneyPosts, type JourneyPost } from '@kantor/shared';
import { JourneyPlatformIcons } from '@/components/JourneyPlatformIcons';
import { SearchBox } from '@/components/SearchBox';
import { journeyFileUrl, matchesSearch, shortWhen } from '@/lib/journeyView';

export const dynamic = 'force-dynamic';

/** The tile picture: the cover slide, else the reel's first frame. */
function Thumbnail({ post }: { post: JourneyPost }) {
  const cover = post.files?.slides?.[0];
  if (cover) {
    // eslint-disable-next-line @next/next/no-img-element -- local file served by our own route
    return <img src={journeyFileUrl(post, cover)} alt="" loading="lazy" />;
  }
  return <video src={`${journeyFileUrl(post, post.files!.reel!)}#t=1`} preload="metadata" muted playsInline />;
}

function Tile({ post }: { post: JourneyPost }) {
  const files = post.files!;
  // a long YouTube video is one video file, not a reel with a carousel
  const isLong = isLongJourney(post);
  return (
    <div className={isLong ? 'galeri-kotak galeri-panjang' : 'galeri-kotak'}>
      <Link href={`/journey/${post.id}`} className="galeri-sampul" title="Buka detail konten">
        <Thumbnail post={post} />
        {files.reel ? <span className="galeri-tanda">{isLong ? '🎞️ Video panjang' : '▶ Reel'}</span> : null}
      </Link>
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
  const { cari } = await searchParams;
  const query = typeof cari === 'string' ? cari.trim() : '';
  const all = journeyGallery(listJourneyPosts());
  const posts = all.filter((post) => matchesSearch(post, query));
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between', gap: 12, alignItems: 'flex-end' }}>
        <div>
          <h1>🖼️ Galeri</h1>
          <div className="muted">Semua reel, carousel & video panjang yang sudah jadi. Unduh langsung dari kotaknya, atau klik gambarnya untuk membuka detail konten.</div>
        </div>
        <SearchBox action="/journey/galeri" value={query} placeholder="Cari judul atau nama surat…" clearHref="/journey/galeri" />
      </div>
      {query ? (
        <p className="kecil muted" style={{ margin: 0 }}>
          {posts.length} dari {all.length} konten cocok dengan “{query}”
        </p>
      ) : null}
      {posts.length ? (
        <div className="galeri">
          {posts.map((post) => (
            <Tile key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <p className="muted">{query ? 'Tidak ada konten yang cocok. Coba kata lain atau nama surat yang berbeda.' : 'Belum ada konten yang selesai dirender.'}</p>
      )}
    </div>
  );
}
