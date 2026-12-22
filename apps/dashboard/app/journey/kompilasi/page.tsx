import Link from 'next/link';
import { COMPILATION_MAX_PARTS, COMPILATION_MIN_PARTS, JOURNEY_STATUS_LABEL, compilationReadiness, listJourneyPosts } from '@kantor/shared';
import { SubmitButton } from '@/components/SubmitButton';
import { postLabel } from '@/lib/journeyView';
import { compilationChoices, defaultCompilationTitle } from '@/lib/compilationView';
import { createJourneyCompilationAction } from '../actions';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : undefined);

export default async function JourneyCompilationPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const galat = one(params.galat);
  const posts = listJourneyPosts();
  const { reels, surahs, surah } = compilationChoices(posts, (post) => compilationReadiness(post).length === 0, one(params.surat));
  const pickAll = Boolean(surah) && reels.length <= COMPILATION_MAX_PARTS;
  return (
    <div className="stack">
      <div>
        <h1>🎞️ Kompilasi reel → video YouTube</h1>
        <div className="muted">
          Gabungkan {COMPILATION_MIN_PARTS}–{COMPILATION_MAX_PARTS} reel yang sudah jadi menjadi satu video 16:9. Suara dan gambar doodle-nya diambil persis
          dari reel aslinya (tanpa rekam suara baru); hanya tampilannya yang dirender ulang ke format video panjang, dengan bab per reel di deskripsi YouTube.
        </div>
      </div>
      {galat ? <p className="peringatan kecil" style={{ whiteSpace: 'pre-wrap' }}>⚠️ {galat}</p> : null}

      <div className="panel stack" style={{ gap: 6 }}>
        <b>Pilih per surat</b>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Link className={`badge${surah ? '' : ' aktif'}`} href="/journey/kompilasi">
            Semua reel
          </Link>
          {surahs.map(({ surah: s, count }) => (
            <Link key={s.number} className={`badge${surah?.number === s.number ? ' aktif' : ''}`} href={`/journey/kompilasi?surat=${s.number}`}>
              {s.name} ({count})
            </Link>
          ))}
        </div>
        {surahs.length ? null : <span className="kecil muted">Belum ada surat dengan {COMPILATION_MIN_PARTS} reel jadi atau lebih.</span>}
      </div>

      <form action={createJourneyCompilationAction} className="panel stack">
        <label>
          Judul video
          <input type="text" name="judul" required maxLength={100} defaultValue={defaultCompilationTitle(surah)} placeholder="contoh: 3 pelajaran dari surat Al-'Asr" />
        </label>
        <div className="kecil muted">Centang reel yang mau digabung. Isi kolom urutan kalau mau mengubah urutannya (kosong = ikut urutan daftar).</div>
        {reels.length ? (
          <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0, gap: 6 }}>
            {reels.map((post) => (
              <li key={post.id} className="row" style={{ gap: 8, alignItems: 'center' }}>
                <input type="checkbox" name="reel" value={post.id} id={`reel-${post.id}`} defaultChecked={pickAll} />
                <input type="number" name={`urutan-${post.id}`} min={1} max={COMPILATION_MAX_PARTS} aria-label="Urutan" style={{ width: 64 }} />
                <label htmlFor={`reel-${post.id}`} style={{ flex: 1 }}>
                  {postLabel(post)}
                </label>
                <span className="badge">{JOURNEY_STATUS_LABEL[post.status]}</span>
                <Link className="kecil" href={`/journey/${post.id}`}>
                  lihat
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="kecil muted">Belum ada reel yang siap: reel perlu sudah dirender, bersuara lengkap, dan punya animasi doodle.</p>
        )}
        <SubmitButton>Buat & render kompilasi</SubmitButton>
      </form>
    </div>
  );
}
