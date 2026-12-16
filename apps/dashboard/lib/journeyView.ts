// Small display helpers of the tasnie.journey pages. Pure, unit-tested.

/** "Rab, 16 Des 19.30" from a local "YYYY-MM-DDTHH:MM". */
export function shortWhen(local: string): string {
  const date = new Date(`${local.slice(0, 10)}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${date} ${local.slice(11, 16).replace(':', '.')}`;
}

/** "Desember 2026" from "YYYY-MM". */
export function monthTitle(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Address of a post's file, fresh after every change; `download` asks the browser to save it. */
export function journeyFileUrl(post: { id: string; updated: string }, file: string, download = false): string {
  return `/api/journey/${post.id}/${file}?v=${encodeURIComponent(post.updated)}${download ? '&unduh' : ''}`;
}
