import Link from 'next/link';
import { AsbabSurahList } from '@/components/AsbabSurahList';
import { AutoRefresh } from '@/components/AutoRefresh';
import { SearchBox } from '@/components/SearchBox';
import { ASBAB_PLAYLIST, ASBAB_SHORTS_PLAYLIST, asbabIndex, loadConfig, JOURNEY_BUSY_STATUSES, JOURNEY_STATUS_LABEL, journeySurahIndex, listJourneyPosts, QURAN_SURAH_COUNT, verseRangeLabel, type JourneyPost, type SurahEpisode, type SurahIndex } from '@kantor/shared';
import { postLabel } from '@/lib/journeyView';
import { filterSurahs, parseSurahEdition, parseSurahFilter, SURAH_EDITION_LABEL, SURAH_EDITIONS, SURAH_FILTER_LABEL, SURAH_FILTERS, type SurahEdition, type SurahFilter } from '@/lib/surahView';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const AUTO_REFRESH_SECONDS = 5;

/** The page address for a view and a filter, keeping the search. */
function filterHref(edition: SurahEdition, filter: SurahFilter, search: string): string {
  const params = new URLSearchParams();
  if (edition === 'asbab') params.set('edisi', edition);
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

/** Which posts draw on each surah, whatever their edition. */
function EvidenceList({ surahs }: { surahs: SurahIndex<JourneyPost>['surahs'] }) {
  return (
    <div className="surat-daftar">
      {surahs.map(({ surah, episodes }) => (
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
  );
}

/** The edition's playlists on YouTube, once made; uploaded episodes go in by themselves. */
function PlaylistLinks() {
  const ids = loadConfig().journeyPlaylists ?? {};
  const made = [ASBAB_PLAYLIST, ASBAB_SHORTS_PLAYLIST].filter((name) => ids[name]);
  if (!made.length) return null;
  return (
    <div className="row kecil" style={{ gap: 12, flexWrap: 'wrap' }}>
      <span className="muted">Playlist YouTube (terisi otomatis setelah upload):</span>
      {made.map((name) => (
        <a key={name} href={`https://www.youtube.com/playlist?list=${ids[name]}`} target="_blank" rel="noreferrer">
          📂 {name} ↗
        </a>
      ))}
    </div>
  );
}

const INTRO: Record<SurahEdition, string> = {
  dalil:
    'Episode yang mengambil dalil dari tiap surat (dibaca dari sumber "QS. …" di naskahnya). Klik surat untuk melihat episodenya, atau lihat surat mana yang belum pernah dibuatkan episode.',
  asbab:
    'Cerita di balik turunnya ayat: satu video YouTube dan Reel versi singkatnya per surat. Riwayatnya dicari dulu dan dicocokkan dengan teks haditsnya. Surat yang tidak punya riwayat shahih dibuatkan "Kisah Surat" dari ayatnya sendiri. Semua naskah menunggu kamu periksa.',
};

export default async function JourneySurahPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filter = parseSurahFilter(params.tampil);
  const search = typeof params.cari === 'string' ? params.cari.trim() : '';
  const edition = parseSurahEdition(params.edisi);
  const posts = listJourneyPosts();
  const index = journeySurahIndex(posts);
  const asbab = asbabIndex(posts);
  const isAsbab = edition === 'asbab';
  const used = (isAsbab ? asbab : index.surahs).filter((s) => s.episodes.length).length;
  const shownAsbab = filterSurahs(asbab, filter, search);
  const shown = filterSurahs(index.surahs, filter, search);
  const isWorking = posts.some((post) => post.asbab && JOURNEY_BUSY_STATUSES.includes(post.status));

  return (
    <div className="stack">
      <div>
        <h1>📖 Surat Al-Qur&apos;an</h1>
        <div className="muted">{INTRO[edition]}</div>
      </div>

      <div className="row" style={{ gap: 12 }}>
        <nav className="pilih-tampilan" aria-label="Jenis episode">
          {SURAH_EDITIONS.map((e) => (
            <Link key={e} href={filterHref(e, filter, search)} className={e === edition ? 'aktif' : ''} aria-current={e === edition ? 'page' : undefined}>
              {SURAH_EDITION_LABEL[e]}
            </Link>
          ))}
        </nav>
        <AutoRefresh aktif={isAsbab && isWorking} detik={AUTO_REFRESH_SECONDS} />
      </div>

      <div className="panel row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span>
          <b>{used}</b> dari {QURAN_SURAH_COUNT} surat sudah punya {isAsbab ? 'asbabun nuzul' : 'episode'} · <b>{QURAN_SURAH_COUNT - used}</b> belum
        </span>
        <SearchBox
          action="/journey/surat"
          value={search}
          placeholder="Cari surat (nama atau nomor)"
          clearHref={filterHref(edition, filter, '')}
          hidden={{ tampil: filter === 'semua' ? undefined : filter, edisi: isAsbab ? edition : undefined }}
        />
      </div>

      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {SURAH_FILTERS.map((f) => (
          <Link key={f} href={filterHref(edition, f, search)} className={`tombol kecil ${f === filter ? '' : 'sekunder'}`} aria-current={f === filter ? 'page' : undefined}>
            {SURAH_FILTER_LABEL[f]}
          </Link>
        ))}
      </div>

      {isAsbab ? <PlaylistLinks /> : null}
      {isAsbab ? <AsbabSurahList surahs={shownAsbab} /> : <EvidenceList surahs={shown} />}
      {(isAsbab ? shownAsbab : shown).length ? null : <p className="muted">Tidak ada surat yang cocok.</p>}

      {!isAsbab && index.unknown.length ? (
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
