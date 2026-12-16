import type { Metadata } from 'next';
import { Fredoka, Plus_Jakarta_Sans } from 'next/font/google';
import { listEpisodes, loadConfig, WAITING_STATUSES, listActionRequests, groupActionRequests,
  listProducts,
  productsWaitingForOwner, listNotifications, listJourneyPosts, journeyWaitingForOwner } from '@kantor/shared';
import { NotificationBell } from '@/components/NotificationBell';
import { FloatingChat } from '@/components/FloatingChat';
import { TasnieLogo } from '@/components/TasnieLogo';
import { Sidebar, type MenuGroup } from '@/components/Sidebar';
import './globals.css';

// font tulisan logo (sama seperti di video)
const fredoka = Fredoka({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-judul' });

// font profesional untuk UI (dibuat di Indonesia, sangat mudah dibaca)
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '600', '700', '800'], variable: '--font-ui' });

export const metadata: Metadata = {
  title: 'Kantor AI · Tasnie',
  description: 'Kantor AI untuk channel YouTube cerita islami anak',
};

export const dynamic = 'force-dynamic';

/** Status yang menunggu tindakan pemilik channel. */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cfg = loadConfig();
  const episodes = listEpisodes();
  const butuhKamu = episodes.filter((e) => WAITING_STATUSES.includes(e.status) && !e.draftedAt).length;
  const siapTayang = episodes.filter((e) => e.status === 'needs_video_approval' && !e.draftedAt).length;
  // actions the Director asked for, waiting for the owner to have them built or approved
  // (TODO and PREVIEW only: a request whose episodes all aired was missed and no longer waits)
  const waitingEpisodeIds = new Set(episodes.filter((e) => e.status !== 'published').map((e) => e.id));
  const actionGroups = groupActionRequests(listActionRequests(), (id) => waitingEpisodeIds.has(id));
  const aksiMenunggu = actionGroups.todo.filter((r) => r.status === 'requested').length + actionGroups.preview.length;
  // digital products to review, or ready to upload by hand
  const produkMenunggu = productsWaitingForOwner(listProducts());
  // tasnie.journey posts waiting for a script check, a reel to watch, or a post by hand
  const journeyMenunggu = journeyWaitingForOwner(listJourneyPosts());

  const grup: MenuGroup[] = [
    { title: 'Beranda', item: [{ href: '/', ikon: '🏢', label: 'Kantor' }] },
    {
      title: 'Produksi',
      item: [
        { href: '/board', ikon: '🗂️', label: 'Papan Kerja', badge: butuhKamu },
        { href: '/ideas/new', ikon: '💡', label: 'Ide Manual' },
        { href: '/memorization/new', ikon: '📖', label: 'Hafalan Baru' },
        { href: '/compilation/new', ikon: '🎞️', label: 'Kompilasi Baru' },
        { href: '/action-requests', ikon: '🧩', label: 'Aksi Baru', badge: aksiMenunggu },
      ],
    },
    {
      title: 'Publikasi',
      item: [
        { href: '/schedule', ikon: '📅', label: 'Jadwal Tayang', badge: siapTayang },
        { href: '/published', ikon: '🎬', label: 'Video Tayang' },
        { href: '/products', ikon: '🛍️', label: 'Produk', badge: produkMenunggu },
      ],
    },
    {
      title: 'tasnie.journey',
      item: [{ href: '/journey', ikon: '🌙', label: 'Renungan Dewasa', badge: journeyMenunggu }],
    },
    {
      title: 'Analisis',
      item: [
        { href: '/reports', ikon: '📊', label: 'Riset & Laporan' },
        { href: '/monetization', ikon: '💰', label: 'Monetisasi' },
      ],
    },
    { title: 'Sistem', item: [{ href: '/settings', ikon: '⚙️', label: 'Pengaturan' }] },
  ];

  return (
    <html lang="id" className={`${fredoka.variable} ${plusJakartaSans.variable}`}>
      <body>
        <div className="aplikasi">
          <Sidebar
            logo={<TasnieLogo keterangan={cfg.channelName.replace(/^Tasnie\s*/i, '')} fontJudul={fredoka.style.fontFamily} />}
            grup={grup}
            butuhKamu={butuhKamu}
          />
          <main>
            <NotificationBell notifications={listNotifications()} />
            {children}
          </main>
        </div>
        <FloatingChat />
      </body>
    </html>
  );
}
