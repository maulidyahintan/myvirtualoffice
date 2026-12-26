import Link from 'next/link';
import { ASBAB_KIND_LABEL, JOURNEY_STATUS_LABEL, type AsbabEpisode, type AsbabState, type AsbabSurah, type JourneyPost } from '@kantor/shared';
import { createAsbabEpisode } from '@/app/journey/actions';
import { SubmitButton } from '@/components/SubmitButton';

const STATE_LABEL: Record<AsbabState, string> = { none: 'Belum ada', making: 'Sedang dibuat', done: 'Sudah ada' };
const STATE_BADGE: Record<AsbabState, string> = { none: 'badge', making: 'badge proses', done: 'badge selesai' };

function PartLink({ icon, label, post }: { icon: string; label: string; post?: JourneyPost }) {
  if (!post) return <span className="muted">{`${icon} ${label}: menyusul setelah naskah reel`}</span>;
  return (
    <Link href={`/journey/${post.id}`}>
      {icon} {label}: {JOURNEY_STATUS_LABEL[post.status]}
    </Link>
  );
}

function Episode({ episode: { reel, video } }: { episode: AsbabEpisode<JourneyPost> }) {
  const { kind, verses } = reel.asbab!;
  return (
    <li className="surat-episode">
      <b>{reel.script?.title ?? reel.idea.feeling}</b>
      <span className="muted kecil">{kind ? `${ASBAB_KIND_LABEL[kind]} · ayat ${verses}` : 'Riwayatnya sedang dicari'}</span>
      <span className="stack kecil" style={{ gap: 2 }}>
        <PartLink icon="🎞️" label="Video" post={video} />
        <PartLink icon="▶️" label="Reel" post={reel} />
      </span>
    </li>
  );
}

/** Every surah with its asbabun nuzul episodes (a long video and its short reel) and a button to make one. */
export function AsbabSurahList({ surahs }: { surahs: readonly AsbabSurah<JourneyPost>[] }) {
  return (
    <div className="surat-daftar">
      {surahs.map(({ surah, episodes, state }) => (
        <div key={surah.number} className={`surat-kotak ${episodes.length ? 'ada' : ''}`}>
          <div className="surat-baris">
            <span className="surat-nomor">{surah.number}</span>
            <span className="surat-nama">{surah.name}</span>
            <span className={STATE_BADGE[state]}>{STATE_LABEL[state]}</span>
          </div>
          {episodes.length ? (
            <ul className="surat-episodes">
              {episodes.map((episode) => (
                <Episode key={episode.reel.id} episode={episode} />
              ))}
            </ul>
          ) : null}
          {state === 'making' ? null : (
            <form action={createAsbabEpisode} style={{ marginTop: 10 }}>
              <input type="hidden" name="surat" value={surah.number} />
              <SubmitButton className="sekunder kecil" teksProses="Memulai…" teksSelesai="✓ Dimulai" aria-label={`Buat asbabun nuzul surat ${surah.name}`}>
                {episodes.length ? '➕ Buat kisah lain' : '📜 Buat asbabun nuzul'}
              </SubmitButton>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
