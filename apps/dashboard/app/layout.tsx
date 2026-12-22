import type { Metadata } from 'next';
import { Fredoka, Plus_Jakarta_Sans } from 'next/font/google';
import {
  WAITING_STATUSES,
  groupActionRequests,
  hasEpisodeAired,
  journeyWaitingForOwner,
  listActionRequests,
  listEpisodes,
  listJourneyPosts,
  listNotifications,
  listProducts,
  productsWaitingForOwner,
} from '@kantor/shared';
import { NotificationBell } from '@/components/NotificationBell';
import { FloatingChat } from '@/components/FloatingChat';
import { Sidebar, type MenuGroup, type WorkspaceMenu } from '@/components/Sidebar';
import type { Workspace } from '@/lib/workspace';
import './globals.css';

// font tulisan logo (sama seperti di video)
const fredoka = Fredoka({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-judul' });

// font profesional untuk UI (dibuat di Indonesia, sangat mudah dibaca)
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '600', '700', '800'], variable: '--font-ui' });

export const metadata: Metadata = {
  title: 'Kantor AI · Tasnie',
  description: 'Kantor AI untuk Tasnie Kids (cerita islami anak) dan Tasnie Journey (renungan dewasa)',
};

export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const episodes = listEpisodes();
  const butuhKamu = episodes.filter((e) => WAITING_STATUSES.includes(e.status) && !e.draftedAt).length;
  const siapTayang = episodes.filter((e) => e.status === 'needs_video_approval' && !e.draftedAt).length;
  // actions the Director asked for, waiting for the owner to have them built or approved
  // (TODO and PREVIEW only: a request whose episodes all aired was missed and no longer waits)
  const now = Date.now();
  const waitingEpisodeIds = new Set(episodes.filter((e) => !hasEpisodeAired(e, now)).map((e) => e.id));
  const actionGroups = groupActionRequests(listActionRequests(), (id) => waitingEpisodeIds.has(id));
  const aksiMenunggu = actionGroups.todo.filter((r) => r.status === 'requested').length + actionGroups.preview.length;
  // digital products to review, or ready to upload by hand
  const produkMenunggu = productsWaitingForOwner(listProducts());
  const journeyPosts = listJourneyPosts();
  // tasnie.journey posts waiting for an idea pick, a script check, a reel to watch, or a post by hand
  const journeyMenunggu = journeyWaitingForOwner(journeyPosts);
  const journeyTerjadwal = journeyPosts.filter((p) => p.status === 'ready').length;

  const kids: MenuGroup[] = [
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
      title: 'Analisis',
      item: [
        { href: '/reports', ikon: '📊', label: 'Riset & Laporan' },
        { href: '/monetization', ikon: '💰', label: 'Monetisasi' },
      ],
    },
    { title: 'Sistem', item: [{ href: '/settings', ikon: '⚙️', label: 'Pengaturan' }] },
  ];

  const journey: MenuGroup[] = [
    { title: 'Beranda', item: [{ href: '/journey', ikon: '🌙', label: 'Dashboard', badge: journeyMenunggu }] },
    {
      title: 'Produksi',
      item: [
        { href: '/journey/ide', ikon: '💡', label: 'Ide Manual' },
        { href: '/journey/riset', ikon: '🔎', label: 'Riset Ide' },
        { href: '/journey/surat', ikon: '📖', label: "Surat Al-Qur'an" },
        { href: '/journey/kompilasi', ikon: '🎞️', label: 'Kompilasi reel' },
      ],
    },
    {
      title: 'Publikasi',
      item: [
        { href: '/journey/jadwal', ikon: '📅', label: 'Jadwal Tayang', badge: journeyTerjadwal },
        { href: '/journey/galeri', ikon: '🖼️', label: 'Galeri' },
        { href: '/journey/koneksi', ikon: '🔗', label: 'Koneksi Akun' },
      ],
    },
    {
      title: 'Analisis',
      item: [
        { href: '/journey/laporan', ikon: '📊', label: 'Laporan' },
        { href: '/journey/monetisasi', ikon: '💰', label: 'Monetisasi' },
      ],
    },
  ];

  const menus: Record<Workspace, WorkspaceMenu> = {
    kids: { grup: kids, waiting: { count: butuhKamu, href: '/board', text: 'naskah, rekaman & video menunggu' } },
    journey: { grup: journey, waiting: { count: journeyMenunggu, href: '/journey', text: 'ide, naskah, reel & posting menunggu' } },
  };

  return (
    <html lang="id" className={`${fredoka.variable} ${plusJakartaSans.variable}`}>
      <body>
        <div className="aplikasi">
          <Sidebar menus={menus} fontJudul={fredoka.style.fontFamily} />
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
