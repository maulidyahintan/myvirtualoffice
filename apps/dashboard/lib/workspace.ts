// The two brands the office runs, each with its own menu: Tasnie Kids (the children's channel) and Tasnie Journey
// (reflections for adults). Which one is open follows the page address. Pure helpers, unit-tested.

export type Workspace = 'kids' | 'journey';

/** Every workspace in switcher order, with its home page and name. */
export const WORKSPACES: readonly { key: Workspace; home: string; name: string; description: string }[] = [
  { key: 'kids', home: '/', name: 'Kids', description: 'Channel cerita islami anak' },
  { key: 'journey', home: '/journey', name: 'Journey', description: 'Renungan dewasa @tasnie.journey' },
];

/** The workspace a page belongs to: everything under /journey is Journey, the rest is Kids. */
export function workspaceOf(pathname: string): Workspace {
  return pathname === '/journey' || pathname.startsWith('/journey/') ? 'journey' : 'kids';
}

/** A workspace's name and home page. */
export function workspaceInfo(key: Workspace) {
  return WORKSPACES.find((w) => w.key === key) ?? WORKSPACES[0];
}
