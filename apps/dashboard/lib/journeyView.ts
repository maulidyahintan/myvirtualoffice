// Small display helpers of the tasnie.journey pages. Pure, unit-tested.
import type { JourneyBeatKind } from '@kantor/shared';

/** What each kind of beat is called on the pages. */
export const BEAT_LABEL: Record<JourneyBeatKind, string> = {
  hook: '🎣 Hook',
  feeling: '💭 Validasi',
  story: '📖 Kisah',
  verse: '📜 Ayat / hadits',
  step: '👣 Langkah kecil',
  cta: '📤 Ajakan',
};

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

/** Board columns folded into a thin strip unless opened: finished and rejected posts. */
export const FOLDED_JOURNEY_SECTIONS: readonly string[] = ['tayang', 'tolak'];

/** The open folded columns from the page address (`?buka=tayang,tolak`). */
export function openSections(value: string | string[] | undefined): Set<string> {
  return new Set(String(value ?? '').split(',').filter((key) => FOLDED_JOURNEY_SECTIONS.includes(key)));
}

/** Address of the board with one folded column opened or folded again. */
export function toggleSectionHref(open: ReadonlySet<string>, key: string): string {
  const next = new Set(open);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next.size ? `/journey?buka=${[...next].join(',')}` : '/journey';
}

/** A post's name on the board and the schedule: its title (else the feeling), marked 🎞️ for a long YouTube video. */
export function postLabel(post: { format?: string; script?: { title: string }; idea: { feeling: string } }): string {
  const title = post.script?.title ?? post.idea.feeling;
  return post.format === 'long' ? `🎞️ ${title}` : title;
}

/** How a post's beats are voiced: by the owner, by the AI, or not yet; mixed = both kinds in one reel. */
export function voiceSummary(beats: readonly { voiceUrl?: string; isOwn: boolean }[]): { own: number; ai: number; missing: number; isMixed: boolean } {
  const own = beats.filter((beat) => beat.voiceUrl && beat.isOwn).length;
  const ai = beats.filter((beat) => beat.voiceUrl && !beat.isOwn).length;
  return { own, ai, missing: beats.length - own - ai, isMixed: own > 0 && ai > 0 };
}
