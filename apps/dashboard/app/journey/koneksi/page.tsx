import { isYoutubeConnected } from '@kantor/shared';

export const dynamic = 'force-dynamic';

/** The tasnie.journey YouTube channel, connected apart from the children's channel. */
export default async function JourneyConnectionsPage() {
  const youtube = isYoutubeConnected('journey');
  return (
    <div className="stack">
      <div>
        <h1>🔗 Koneksi Akun Journey</h1>
        <div className="muted">
          Begitu reel disetujui, Short-nya otomatis diupload ke channel YouTube tasnie.journey dan tayang di jam YouTube pada hari jadwalnya. Channel
          ini terpisah dari channel anak. Reel di Facebook, Instagram, dan TikTok serta carousel di kelima platform (termasuk Threads) diposting manual lalu dicentang.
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

    </div>
  );
}
