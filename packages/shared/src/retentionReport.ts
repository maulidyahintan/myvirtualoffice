// Scene retention of aired episodes, summed up for the Researcher: which kinds of video keep children watching
// and which scenes lose them. Pure, unit-tested.
import { weakestScenes } from './sceneRetention.ts';
import type { Episode } from './types.ts';

/** Weakest scenes listed per episode. */
const WEAK_SCENES_PER_EPISODE = 2;
const NARRATION_EXCERPT_CHARS = 120;
/** Only the best and the worst kept episodes are listed, to keep the report short for the agent. */
const EPISODES_EACH_END = 10;

/** The first and last `count` items, without listing any twice. */
function bothEnds<T>(items: T[], count: number): T[] {
  return items.length <= count * 2 ? items : [...items.slice(0, count), ...items.slice(-count)];
}

type Measured = Episode & { retention: NonNullable<Episode['retention']> };

const percent = (share: number) => Math.round(share * 100);
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

/** The kind of video for comparing like with like: format plus story, memorization or compilation. */
export function videoKind(ep: Pick<Episode, 'idea' | 'memorization' | 'compilation'>): string {
  let content = 'cerita';
  if (ep.memorization || ep.idea.type === 'memorization') content = 'hafalan';
  else if (ep.compilation) content = 'kompilasi';
  return `${ep.idea.format ?? 'standard'}/${content}`;
}

/** What a measured scene is: its narration, verse or compilation chapter. */
export function retentionSceneText(ep: Pick<Episode, 'scenes' | 'script' | 'memorization' | 'compilation'>, index: number): string {
  const verse = ep.memorization?.verses[index];
  if (verse) return verse.number === 0 ? 'Basmalah' : `Ayat ${verse.number}`;
  const chapter = ep.compilation?.items[index];
  if (chapter) return chapter.title;
  return (ep.scenes ?? ep.script?.scenes)?.[index]?.narration ?? '';
}

/** Per kind of video: how many leave in the first scene and how many are left at the end, plus each episode's weakest scenes. */
export function retentionReport(episodes: Episode[]) {
  const measured = episodes.filter((e): e is Measured => Boolean(e.retention?.scenes.length));
  const kinds = new Map<string, Measured[]>();
  for (const ep of measured) kinds.set(videoKind(ep), [...(kinds.get(videoKind(ep)) ?? []), ep]);
  return {
    catatan:
      'Persen = penonton yang masih menonton dibanding semua view (di atas 100% = bagian itu ditonton ulang). Shorts kehilangan banyak penonton di adegan 1 karena penonton menggeser feed; bandingkan sesama jenis video.',
    perJenis: [...kinds].map(([jenis, list]) => ({
      jenis,
      jumlahVideo: list.length,
      rataPergiDiAdegan1Persen: percent(average(list.map((e) => e.retention.scenes[0].leftShare))),
      rataTersisaDiAkhirPersen: percent(average(list.map((e) => e.retention.scenes[e.retention.scenes.length - 1].audienceEnd))),
    })),
    perEpisode: bothEnds(
      measured
        .map((ep) => ({
          judul: ep.script?.title ?? ep.idea.title,
          jenis: videoKind(ep),
          tersisaDiAkhirPersen: percent(ep.retention.scenes[ep.retention.scenes.length - 1].audienceEnd),
          adeganPalingDitinggalkan: weakestScenes(ep.retention.scenes, WEAK_SCENES_PER_EPISODE).map((s) => ({
            adegan: s.scene,
            pergiPersen: percent(s.leftShare),
            isi: retentionSceneText(ep, s.scene - 1).slice(0, NARRATION_EXCERPT_CHARS),
          })),
        }))
        .sort((a, b) => b.tersisaDiAkhirPersen - a.tersisaDiAkhirPersen),
      EPISODES_EACH_END,
    ),
  };
}
