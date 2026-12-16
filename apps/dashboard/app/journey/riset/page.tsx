import Link from 'next/link';
import {
  DEFAULT_DAILY_JOURNEY,
  JOURNEY_STATUS_LABEL,
  MAX_JOURNEY_PER_DAY,
  isBusy,
  listJourneyPosts,
  loadConfig,
  type JourneyPost,
} from '@kantor/shared';
import { AutoRefresh } from '@/components/AutoRefresh';
import { SubmitButton } from '@/components/SubmitButton';
import { proposeJourneyIdeas, rejectJourney, saveDailyJourney, writeJourneyIdea } from '../actions';

export const dynamic = 'force-dynamic';

const AUTO_REFRESH_SECONDS = 8;
const HISTORY_DAYS = 14;

function IdeaCard({ post }: { post: JourneyPost }) {
  return (
    <div className="panel stack" style={{ gap: 6 }}>
      <span className="kecil muted">{post.idea.theme}</span>
      <Link href={`/journey/${post.id}`}>
        <b>{post.idea.feeling}</b>
      </Link>
      {post.idea.angle ? <span className="kecil">🧭 {post.idea.angle}</span> : null}
      {post.idea.evidence ? <span className="kecil">📜 {post.idea.evidence}</span> : null}
      <div className="row" style={{ gap: 8 }}>
        <form action={writeJourneyIdea}>
          <input type="hidden" name="id" value={post.id} />
          <SubmitButton teksProses="Memulai…">✍️ Tulis naskah</SubmitButton>
        </form>
        <form action={rejectJourney}>
          <input type="hidden" name="id" value={post.id} />
          <SubmitButton className="sekunder" teksProses="…">
            ❌ Lewati
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}

export default function JourneyResearchPage() {
  const posts = listJourneyPosts();
  const researching = isBusy('journey');
  const daily = loadConfig().dailyJourney ?? DEFAULT_DAILY_JOURNEY;
  const waiting = posts.filter((p) => p.status === 'idea');
  // ideas of the last two weeks by the day they were proposed, with what became of them
  const days = new Map<string, JourneyPost[]>();
  for (const post of posts.filter((p) => p.status !== 'idea')) {
    const day = post.created.slice(0, 10);
    days.set(day, [...(days.get(day) ?? []), post]);
  }
  const history = [...days].slice(0, HISTORY_DAYS);

  return (
    <div className="stack">
      <AutoRefresh aktif={researching} detik={AUTO_REFRESH_SECONDS} />
      <div>
        <h1>🔎 Riset Ide</h1>
        <div className="muted">
          Agen riset mengusulkan ide renungan dari tema yang bergiliran, masing-masing dengan dalil yang berbeda. Pilih yang mau ditulis; sisanya bisa
          dilewati.
        </div>
      </div>

      <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
        <form action={proposeJourneyIdeas} className="panel stack" style={{ gap: 8, flex: 1, minWidth: 240 }}>
          <b>Cari ide sekarang</b>
          <label className="kecil">
            Jumlah ide
            <select name="jumlah" defaultValue={String(daily.perDay)}>
              {Array.from({ length: MAX_JOURNEY_PER_DAY }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <div>
            <SubmitButton type="submit" disabled={researching} teksProses="Memulai…">
              {researching ? 'Sedang mencari…' : '🔎 Cari ide'}
            </SubmitButton>
          </div>
        </form>
        <form action={saveDailyJourney} className="panel stack" style={{ gap: 8, flex: 1, minWidth: 240 }}>
          <b>Ide harian</b>
          <label className="row kecil" style={{ gap: 6 }}>
            <input type="checkbox" name="aktif" defaultChecked={daily.active} /> Usulkan ide otomatis setiap hari
          </label>
          <label className="kecil">
            Mulai jam
            <input type="time" name="jam" defaultValue={daily.time} />
          </label>
          <label className="kecil">
            Ide per hari
            <input type="number" name="jumlah" min={1} max={MAX_JOURNEY_PER_DAY} defaultValue={daily.perDay} />
          </label>
          <div>
            <SubmitButton className="sekunder" type="submit" teksProses="Menyimpan…">
              Simpan
            </SubmitButton>
          </div>
        </form>
      </div>

      <h2 style={{ margin: '8px 0 0' }}>💡 Menunggu dipilih ({waiting.length})</h2>
      {waiting.length ? (
        <div className="grid-rencana">
          {waiting.map((post) => (
            <IdeaCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <p className="muted kecil">Belum ada ide yang menunggu. Klik “Cari ide” atau tunggu ide harian.</p>
      )}

      <h2 style={{ margin: '8px 0 0' }}>🗃️ Riwayat ide</h2>
      {history.length ? (
        history.map(([day, dayPosts]) => (
          <div key={day} className="panel stack" style={{ gap: 6 }}>
            <b className="kecil">{new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</b>
            {dayPosts.map((post) => (
              <Link key={post.id} href={`/journey/${post.id}`} className="row kecil" style={{ gap: 8, textDecoration: 'none', color: 'inherit' }}>
                <span style={{ flex: 1 }}>
                  <b>{post.idea.feeling}</b> <span className="muted">· {post.idea.theme}</span>
                </span>
                <span className="badge">{JOURNEY_STATUS_LABEL[post.status]}</span>
              </Link>
            ))}
          </div>
        ))
      ) : (
        <p className="muted kecil">Belum ada riwayat.</p>
      )}
    </div>
  );
}
