import Link from 'next/link';
import {
  DEFAULT_DAILY_JOURNEY,
  JOURNEY_BUSY_STATUSES,
  JOURNEY_HANDLE,
  JOURNEY_PLATFORMS,
  JOURNEY_SECTIONS,
  JOURNEY_STATUS_LABEL,
  MAX_JOURNEY_PER_DAY,
  isBusy,
  listJourneyPosts,
  loadConfig,
  type JourneyPost,
  type JourneyStatus,
} from '@kantor/shared';
import { AutoRefresh } from '@/components/AutoRefresh';
import { SubmitButton } from '@/components/SubmitButton';
import { makeJourneyNow, saveDailyJourney } from './actions';

export const dynamic = 'force-dynamic';

const AUTO_REFRESH_SECONDS = 8;

/** Badge color by what the status asks of the owner. */
function badgeClass(status: JourneyStatus): string {
  if (status === 'failed') return 'badge error';
  if (JOURNEY_BUSY_STATUSES.includes(status)) return 'badge sibuk';
  if (status === 'posted') return 'badge selesai';
  if (status === 'needs_script_approval' || status === 'needs_review' || status === 'ready') return 'badge tunggu';
  return 'badge';
}

function PostCard({ post }: { post: JourneyPost }) {
  const postedOn = JOURNEY_PLATFORMS.filter((p) => post.posted?.[p]).length;
  return (
    <Link href={`/journey/${post.id}`} className="kartu">
      <div className="judul">{post.script?.title ?? post.idea.feeling}</div>
      <div className="kecil muted" style={{ marginBottom: 6 }}>
        {post.idea.theme}
      </div>
      <div className="row" style={{ gap: 6 }}>
        <span className={badgeClass(post.status)}>{JOURNEY_STATUS_LABEL[post.status]}</span>
        {post.status === 'ready' && postedOn ? <span className="kecil muted">{postedOn}/{JOURNEY_PLATFORMS.length} platform</span> : null}
      </div>
    </Link>
  );
}

export default function JourneyBoardPage() {
  const posts = listJourneyPosts();
  const making = isBusy('journey');
  const working = making || posts.some((p) => JOURNEY_BUSY_STATUSES.includes(p.status));
  const daily = loadConfig().dailyJourney ?? DEFAULT_DAILY_JOURNEY;
  return (
    <div className="stack">
      <AutoRefresh aktif={working} detik={AUTO_REFRESH_SECONDS} />
      <h1 style={{ margin: 0 }}>🌙 {JOURNEY_HANDLE}</h1>
      <p className="muted" style={{ margin: 0 }}>
        Renungan pendek untuk orang dewasa: setiap naskah dijadikan Reel 9:16 bersuara AI dan carousel 4:5. Periksa naskah & dalilnya, tonton hasilnya, lalu
        posting manual ke Instagram, TikTok, YouTube Shorts, dan Facebook dengan caption yang sudah disiapkan.
      </p>

      <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
        <form action={makeJourneyNow} className="panel stack" style={{ gap: 8, flex: 2, minWidth: 260 }}>
          <b>Buat naskah sekarang</b>
          <span className="kecil muted">Agen riset memilih tema berikutnya secara bergiliran, lalu penulis dan reviewer menyusun naskahnya.</span>
          <label className="kecil">
            Jumlah naskah
            <select name="jumlah" defaultValue="1">
              {Array.from({ length: MAX_JOURNEY_PER_DAY }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <div>
            <SubmitButton type="submit" disabled={making} teksProses="Memulai…">
              {making ? 'Sedang meriset & menulis…' : '✍️ Buat naskah'}
            </SubmitButton>
          </div>
        </form>
        <form action={saveDailyJourney} className="panel stack" style={{ gap: 8, flex: 1, minWidth: 220 }}>
          <b>Naskah harian</b>
          <label className="row kecil" style={{ gap: 6 }}>
            <input type="checkbox" name="aktif" defaultChecked={daily.active} /> Tulis otomatis setiap hari
          </label>
          <label className="kecil">
            Mulai jam
            <input type="time" name="jam" defaultValue={daily.time} />
          </label>
          <label className="kecil">
            Naskah per hari
            <input type="number" name="jumlah" min={1} max={MAX_JOURNEY_PER_DAY} defaultValue={daily.perDay} />
          </label>
          <div>
            <SubmitButton className="sekunder" type="submit" teksProses="Menyimpan…">
              Simpan
            </SubmitButton>
          </div>
        </form>
      </div>

      <div className="board" style={{ gridTemplateColumns: `repeat(${JOURNEY_SECTIONS.length}, minmax(170px, 1fr))` }}>
        {JOURNEY_SECTIONS.map((section) => {
          const shown = posts.filter((p) => section.statuses.includes(p.status));
          return (
            <section key={section.key} className="kolom">
              <h3>
                {section.title} <span>{shown.length}</span>
              </h3>
              <div className="kolom-isi">
                {shown.map((post) => (
                  <PostCard key={post.id} post={post} />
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
