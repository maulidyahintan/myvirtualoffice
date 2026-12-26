// Small display helpers of the tasnie.journey pages. Pure, unit-tested.
import { isLongJourney, isLongSharedOn, JOURNEY_PLATFORM_LABEL, JOURNEY_PLATFORMS, LONG_SHARE_LABEL, postedOn, type JourneyBeatKind, type JourneyPlatform, type JourneyPost, type LongShareTarget } from '@kantor/shared';

/** What each kind of beat is called on the pages. */
export const BEAT_LABEL: Record<JourneyBeatKind, string> = {
  hook: '🎣 Hook',
  feeling: '💭 Validasi',
  story: '📖 Kisah',
  verse: '📜 Ayat / hadits',
  step: '👣 Langkah kecil',
  cta: '📤 Ajakan',
};

/** One platform icon of a post: lit when all that belongs on that platform is uploaded, and what its tooltip says. */
export interface PlatformMark {
  platform: JourneyPlatform;
  isOn: boolean;
  title: string;
}

/** What a long video has on each platform it is shared on by hand; Threads gets nothing of it. */
const LONG_ICON_TARGETS: readonly { platform: JourneyPlatform; targets: readonly LongShareTarget[] }[] = [
  { platform: 'instagram', targets: ['instagram'] },
  { platform: 'facebook', targets: ['facebook', 'facebookStory'] },
  { platform: 'tiktok', targets: ['tiktok'] },
];

type UploadedPost = Pick<JourneyPost, 'posted' | 'carouselPosted' | 'format' | 'facebookStory'>;

/** The platform icons of a post, in the order they are shown. */
export function platformMarks(post: UploadedPost): PlatformMark[] {
  const says = (isOn: boolean, label: string) => `${isOn ? 'Sudah' : 'Belum'} di ${label}`;
  if (!isLongJourney(post)) {
    const on = postedOn(post);
    return JOURNEY_PLATFORMS.map((platform) => ({ platform, isOn: on[platform], title: says(on[platform], JOURNEY_PLATFORM_LABEL[platform]) }));
  }
  const shared = LONG_ICON_TARGETS.map(({ platform, targets }) => ({
    platform,
    isOn: targets.every((target) => isLongSharedOn(post, target)),
    title: targets.map((target) => says(isLongSharedOn(post, target), LONG_SHARE_LABEL[target])).join(' · '),
  }));
  const isOnYoutube = Boolean(post.posted?.youtube);
  return [...shared, { platform: 'youtube', isOn: isOnYoutube, title: says(isOnYoutube, 'YouTube (upload otomatis)') }];
}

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

/** Address of the board with one folded column opened or folded again, keeping the search typed. */
export function toggleSectionHref(open: ReadonlySet<string>, key: string, query = ''): string {
  const next = new Set(open);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return boardHref(next, query);
}

/** Address of the board with these folded columns open and this search. */
export function boardHref(open: ReadonlySet<string>, query = ''): string {
  const params = new URLSearchParams();
  if (open.size) params.set('buka', [...open].join(','));
  if (query.trim()) params.set('cari', query.trim());
  const search = params.toString();
  return search ? `/journey?${search}` : '/journey';
}

/** Text folded for searching: lower case, no accents, letters and digits only, so "Al-Qashash" finds "al qashash". */
function searchable(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

type SearchedPost = {
  idea: { theme: string; feeling: string };
  script?: { title: string; shortTitle?: string; beats: readonly { source?: string }[]; evidences: readonly { source: string }[] };
};

/**
 * Whether a post matches what was typed in the board's search: every word is found in its title, theme, feeling or
 * the sources of its verses (so a surah's name finds the posts quoting it), with or without spaces and dashes.
 */
export function matchesSearch(post: SearchedPost, query: string): boolean {
  const words = searchable(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const script = post.script;
  const text = searchable(
    [post.idea.theme, post.idea.feeling, script?.title, script?.shortTitle, ...(script?.beats.map((b) => b.source) ?? []), ...(script?.evidences.map((e) => e.source) ?? [])]
      .filter(Boolean)
      .join(' '),
  );
  const joined = text.replace(/ /g, '');
  return words.every((word) => text.includes(word) || joined.includes(word));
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

/** Where an approved reel stands with its long YouTube video. */
export type LongVideoMark = 'posted' | 'making' | 'rejected' | 'none';

/** The chip of each long-video mark on a reel's card (icon and one word), and what it says on hover. */
export const LONG_VIDEO_MARK: Record<LongVideoMark, { icon: string; title: string }> = {
  posted: { icon: '✅ Panjang', title: 'Video panjangnya sudah tayang' },
  making: { icon: '⏳ Panjang', title: 'Video panjangnya sedang dibuat' },
  rejected: { icon: '🚫 Panjang', title: 'Video panjangnya ditolak' },
  none: { icon: '○ Panjang', title: 'Belum ada video panjang; buka reelnya untuk membuatnya' },
};

type MarkedPost = { id: string; status: string; format?: string; sourceId?: string };
/** A reel with several long videos shows the furthest one. */
const MARK_ORDER: readonly LongVideoMark[] = ['posted', 'making', 'rejected'];

/**
 * The long-video mark of a reel: posted, in the making (a failed one too: it is tried again), rejected, or none;
 * undefined for a long video or a reel not approved yet, which no long video is made from.
 */
export function longVideoMark(reel: MarkedPost, posts: readonly MarkedPost[]): LongVideoMark | undefined {
  if (reel.format === 'long' || (reel.status !== 'ready' && reel.status !== 'posted')) return undefined;
  const marks = new Set<LongVideoMark>(
    posts.filter((p) => p.format === 'long' && p.sourceId === reel.id).map((p) => (p.status === 'posted' || p.status === 'rejected' ? p.status : 'making')),
  );
  return MARK_ORDER.find((mark) => marks.has(mark)) ?? 'none';
}

/** "1,2 rb" views, short as Indonesian apps write them. */
export function shortCount(count: number): string {
  return new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(count);
}
