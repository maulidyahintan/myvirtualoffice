import Link from 'next/link';
import { JOURNEY_STATUS_LABEL, journeySurahIndex, listJourneyPosts, QURAN_SURAH_COUNT, verseRangeLabel, type JourneyPost, type SurahEpisode } from '@kantor/shared';
import { postLabel } from '@/lib/journeyView';
import { filterSurahs, parseSurahFilter, SURAH_FILTER_LABEL, SURAH_FILTERS, type SurahFilter } from '@/lib/surahView';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The page address for a filter, keeping the search. */
function filterHref(filter: SurahFilter, search: string): string {
  const params = new URLSearchParams();
  if (filter !== 'semua') params.set('tampil', filter);
  if (search) params.set('cari', search);
  const query = params.toString();
  return query ? `/journey/surat?${query}` : '/journey/surat';
}

function Episode({ episode }: { episode: SurahEpisode<JourneyPost> }) {
  const { post, verses } = episode;
  return (
    <li className="surat-episode">
      <Link href={`/journey/${post.id}`}>{postLabel(post)}</Link>
      <span className="row kecil" style={{ gap: 6 }}>
        {verses.length ? <span className="muted">ayat {verseRangeLabel(verses)}</span> : null}
        <span className="badge">{JOURNEY_STATUS_LABEL[post.status]}</span>
      </span>
    </li>
  );
}

export default async function JourneySurahPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filter = parseSurahFilter(params.tampil);
  const search = typeof params.cari === 'string' ? params.cari.trim() : '';
  const index = journeySurahIndex(listJourneyPosts());
  const used = index.surahs.filter((s) => s.episodes.length).length;
  const shown = filterSurahs(index.surahs, filter, search);

  return (
    <div className="stack">
      <div>
        <h1>📖 Surat Al-Qur&apos;an</h1>
        <div className="muted">
          Episode yang mengambil dalil dari tiap surat (dibaca dari sumber &quot;QS. …&quot; di naskahnya). Klik surat untuk melihat episodenya, atau
          lihat surat mana yang belum pernah dibuatkan episode.
        </div>
      </div>

      <div className="panel row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span>
          <b>{used}</b> dari {QURAN_SURAH_COUNT} surat sudah punya episode · <b>{QURAN_SURAH_COUNT - used}</b> belum
        </span>
        <form className="row" style={{ gap: 8 }} action="/journey/surat">
          {filter === 'semua' ? null : <input type="hidden" name="tampil" value={filter} />}
          <input type="search" name="cari" defaultValue={search} placeholder="Cari surat (nama atau nomor)" aria-label="Cari surat" />
          <button type="submit" className="sekunder">
            Cari
          </button>
        </form>
      </div>

      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {SURAH_FILTERS.map((f) => (
          <Link key={f} href={filterHref(f, search)} className={`tombol kecil ${f === filter ? '' : 'sekunder'}`} aria-current={f === filter ? 'page' : undefined}>
            {SURAH_FILTER_LABEL[f]}
          </Link>
        ))}
      </div>

      {shown.length ? (
        <div className="surat-daftar">
          {shown.map(({ surah, episodes }) => (
            <details key={surah.number} className={`surat-kotak ${episodes.length ? 'ada' : ''}`}>
              <summary>
                <span className="surat-nomor">{surah.number}</span>
                <span className="surat-nama">{surah.name}</span>
                <span className={`badge ${episodes.length ? 'selesai' : ''}`}>{episodes.length ? `${episodes.length} episode` : 'Belum ada'}</span>
              </summary>
              {episodes.length ? (
                <ul className="surat-episodes">
                  {episodes.map((episode) => (
                    <Episode key={episode.post.id} episode={episode} />
                  ))}
                </ul>
              ) : (
                <p className="muted kecil">Belum ada episode dari surat ini.</p>
              )}
            </details>
          ))}
        </div>
      ) : (
        <p className="muted">Tidak ada surat yang cocok.</p>
      )}

      {index.unknown.length ? (
        <div className="panel stack kecil" style={{ gap: 6 }}>
          <b>Sumber yang nama suratnya tidak dikenali (belum dihitung)</b>
          {index.unknown.map(({ post, written }) => (
            <span key={`${post.id}-${written}`}>
              &quot;QS. {written}&quot; di <Link href={`/journey/${post.id}`}>{postLabel(post)}</Link>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
