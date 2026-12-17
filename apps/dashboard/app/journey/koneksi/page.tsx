import { facebookConnection, isYoutubeConnected } from '@kantor/shared';
import { SubmitButton } from '@/components/SubmitButton';
import { connectJourneyFacebook, disconnectJourneyFacebook } from '../actions';

export const dynamic = 'force-dynamic';

/** The tasnie.journey YouTube channel and Facebook Page, connected apart from the children's channel. */
export default async function JourneyConnectionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { facebook } = await searchParams;
  const [kind, ...rest] = (typeof facebook === 'string' ? facebook : '').split(':');
  const conn = facebookConnection('journey');
  const youtube = isYoutubeConnected('journey');
  return (
    <div className="stack">
      <div>
        <h1>🔗 Koneksi Akun Journey</h1>
        <div className="muted">
          Reel yang sudah disetujui bisa diupload otomatis ke YouTube dan Facebook tasnie.journey lewat tombol di halaman postingannya. Akun ini terpisah
          dari channel anak. Instagram dan TikTok tetap diposting manual.
        </div>
      </div>

      <div className="panel stack" style={{ gap: 8 }}>
        <b>▶️ YouTube {youtube ? <span className="badge selesai">terhubung</span> : <span className="badge">belum terhubung</span>}</b>
        <ol className="kecil" style={{ margin: 0, paddingLeft: 20 }}>
          <li>
            Di terminal proyek jalankan <code>npm run auth:youtube-journey</code>, lalu buka link yang muncul.
          </li>
          <li>
            Login dengan akun Google yang sama, lalu saat ditanya pilih channel <b>Tasnie Journey</b> (bukan channel anak).
          </li>
          <li>Terminal menampilkan nama channel yang terhubung. Kalau salah, ulangi dan pilih channel yang benar.</li>
        </ol>
      </div>

      <div className="panel stack" style={{ gap: 8 }}>
        <b>📘 Facebook {conn ? <span className="badge selesai">terhubung</span> : <span className="badge">belum terhubung</span>}</b>
        {kind ? <p className={kind === 'ok' ? 'kecil' : 'peringatan kecil'}>{kind === 'ok' ? '✅ ' : '⚠️ '}{rest.join(':')}</p> : null}
        {conn ? (
          <div className="row kecil" style={{ gap: 8 }}>
            <span>
              Page:{' '}
              <a href={`https://www.facebook.com/${conn.pageId}`} target="_blank" rel="noreferrer">
                {conn.pageName} ↗
              </a>
            </span>
            <form action={disconnectJourneyFacebook}>
              <SubmitButton className="sekunder kecil" teksProses="Memutus…">Putuskan Page</SubmitButton>
            </form>
          </div>
        ) : null}
        <details open={!conn}>
          <summary className="kecil">{conn ? 'Hubungkan ulang / ganti Page' : 'Cara menghubungkan Page Tasnie Journey'}</summary>
          <ol className="kecil" style={{ paddingLeft: 20 }}>
            <li>Pakai aplikasi Meta yang sama dengan channel anak (ID Aplikasi & Kunci Rahasia yang sama).</li>
            <li>
              Di <a href="https://developers.facebook.com/tools/explorer" target="_blank" rel="noreferrer">Graph API Explorer</a> buat token pengguna baru
              dengan izin <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_manage_posts</code>, lalu centang Page{' '}
              <b>Tasnie Journey</b>.
            </li>
            <li>Tempel di bawah, dengan ID atau link Page Tasnie Journey supaya tidak tertukar dengan Page anak.</li>
          </ol>
          <form action={connectJourneyFacebook} className="stack" style={{ gap: 8 }}>
            <label className="kecil">
              ID Aplikasi
              <input type="text" name="appId" required inputMode="numeric" autoComplete="off" />
            </label>
            <label className="kecil">
              Kunci Rahasia Aplikasi
              <input type="password" name="appSecret" required autoComplete="off" />
            </label>
            <label className="kecil">
              Token pengguna (dari Graph API Explorer)
              <input type="password" name="token" required autoComplete="off" />
            </label>
            <label className="kecil">
              ID atau link Page Tasnie Journey
              <input type="text" name="page" required defaultValue={conn?.pageId ?? ''} placeholder="https://www.facebook.com/profile.php?id=…" />
            </label>
            <SubmitButton teksProses="Menghubungkan…">📘 Hubungkan Page</SubmitButton>
          </form>
        </details>
      </div>
    </div>
  );
}
