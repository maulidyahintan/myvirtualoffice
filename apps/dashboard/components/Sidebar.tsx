'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { TasnieLogo } from '@/components/TasnieLogo';
import { COLLAPSED_GROUPS_KEY, groupBadgeTotal, parseCollapsedGroups, toggleGroup } from '@/lib/sidebarState';
import { WORKSPACES, workspaceInfo, workspaceOf, type Workspace } from '@/lib/workspace';

export interface MenuItem {
  href: string;
  ikon: string;
  label: string;
  /** angka kecil di kanan (misal pekerjaan yang menunggu) */
  badge?: number;
}

export interface MenuGroup {
  title: string;
  item: MenuItem[];
}

/** One workspace's menu and its "needs you" card. */
export interface WorkspaceMenu {
  grup: MenuGroup[];
  waiting: { count: number; href: string; text: string };
}

/** Remembered folded groups; storage can be unavailable (private mode), then nothing is remembered. */
function useCollapsedGroups(): [string[], (title: string) => void] {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  useEffect(() => {
    try {
      setCollapsed(parseCollapsedGroups(localStorage.getItem(COLLAPSED_GROUPS_KEY)));
    } catch {
      // storage blocked: every group stays open
    }
  }, []);
  const toggle = (title: string) =>
    setCollapsed((current) => {
      const next = toggleGroup(current, title);
      try {
        localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(next));
      } catch {
        // storage blocked: the choice lasts until the page reloads
      }
      return next;
    });
  return [collapsed, toggle];
}

/** One menu group whose items can be folded away with the arrow next to its title. */
function MenuGroupSection({ group, collapsed, onToggle, isActive }: { group: MenuGroup; collapsed: boolean; onToggle: () => void; isActive: (href: string) => boolean }) {
  const listId = `menu-${group.title.toLowerCase().replace(/\W+/g, '-')}`;
  const hiddenBadges = collapsed ? groupBadgeTotal(group.item) : 0;
  return (
    <div className="sidebar-grup">
      <button type="button" className="sidebar-judul" onClick={onToggle} aria-expanded={!collapsed} aria-controls={listId}>
        <span>{group.title}</span>
        {hiddenBadges ? <span className="sidebar-badge kecil">{hiddenBadges}</span> : null}
        <span className="sidebar-panah" aria-hidden>
          {collapsed ? '▾' : '▴'}
        </span>
      </button>
      <div id={listId} className="sidebar-grup-isi" hidden={collapsed}>
        {group.item.map((m) => (
          <Link key={m.href} href={m.href} className={`sidebar-item ${isActive(m.href) ? 'aktif' : ''}`} aria-current={isActive(m.href) ? 'page' : undefined}>
            <span className="sidebar-ikon" aria-hidden>
              {m.ikon}
            </span>
            <span className="sidebar-label">{m.label}</span>
            {m.badge ? <span className="sidebar-badge">{m.badge}</span> : null}
          </Link>
        ))}
      </div>
    </div>
  );
}

/** The logo as a button that opens the list of workspaces (Tasnie Kids, Tasnie Journey). */
function WorkspaceSwitcher({ current, fontJudul }: { current: Workspace; fontJudul: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  return (
    <div className="pilih-ruang" ref={box}>
      <button type="button" className="sidebar-logo" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        <TasnieLogo keterangan={workspaceInfo(current).name} fontJudul={fontJudul} />
        <span className="pilih-ruang-panah" aria-hidden>
          {open ? '▴' : '▾'}
        </span>
      </button>
      {open ? (
        <div className="pilih-ruang-menu" role="menu">
          {WORKSPACES.map((w) => (
            <Link key={w.key} href={w.home} role="menuitem" className={w.key === current ? 'aktif' : ''} onClick={() => setOpen(false)}>
              <b>Tasnie {w.name}</b>
              <span>{w.description}</span>
              {w.key === current ? <i aria-hidden>✓</i> : null}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Navigasi utama: menu dikelompokkan per fungsi, kartu "Butuh kamu" di atas sebagai fungsi paling utama. Logo
 * membuka pilihan ruang kerja (Kids / Journey); menu mengikuti ruang kerja dari alamat halaman. Di layar kecil
 * menjadi laci yang dibuka lewat tombol ☰.
 */
export function Sidebar({ menus, fontJudul }: { menus: Record<Workspace, WorkspaceMenu>; fontJudul: string }) {
  const path = usePathname();
  const [buka, setBuka] = useState(false);
  // tutup laci setiap pindah halaman
  useEffect(() => setBuka(false), [path]);
  const workspace = workspaceOf(path);
  const { grup, waiting } = menus[workspace];
  const home = workspaceInfo(workspace).home;
  const aktif = (href: string) => (href === home ? path === home : path === href || path.startsWith(`${href}/`));
  const [collapsed, toggle] = useCollapsedGroups();

  return (
    <>
      <div className="bilah-hp">
        <Link href={home} className="bilah-hp-logo">
          <TasnieLogo keterangan={workspaceInfo(workspace).name} fontJudul={fontJudul} />
        </Link>
        <button type="button" className="tombol-laci" onClick={() => setBuka((b) => !b)} aria-expanded={buka} aria-label="Buka menu">
          {buka ? '✕' : '☰'}
          {!buka && waiting.count ? <span className="titik-merah" /> : null}
        </button>
      </div>

      <aside className={`sidebar ${buka ? 'buka' : ''}`}>
        {/* logo & "Butuh kamu" stay in place; only the menu below scrolls */}
        <div className="sidebar-atas">
          <WorkspaceSwitcher current={workspace} fontJudul={fontJudul} />

          <Link href={waiting.href} className={`kartu-butuh ${waiting.count ? 'ada' : ''}`}>
            <span className="kartu-butuh-angka">{waiting.count}</span>
            <span>
              <b>{waiting.count ? 'Butuh kamu' : 'Semua beres'}</b>
              <span className="kartu-butuh-ket">{waiting.count ? waiting.text : 'tidak ada yang menunggu'}</span>
            </span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          {grup.map((g) => (
            <MenuGroupSection key={g.title} group={g} collapsed={collapsed.includes(g.title)} onToggle={() => toggle(g.title)} isActive={aktif} />
          ))}
        </nav>
      </aside>
      {buka ? <div className="laci-latar" onClick={() => setBuka(false)} /> : null}
    </>
  );
}
