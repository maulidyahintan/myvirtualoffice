import type { JourneyReelProps } from './JourneyReel';
import type { JourneySlideProps } from './JourneySlide';

const HANDLE = '@tasnie.journey';

/** A sample reel for the studio (the real ones come from the dashboard). */
export const sampleJourneyReel: JourneyReelProps = {
  handle: HANDLE,
  seconds: [3.2, 4, 6, 4.5, 3.5],
  beats: [
    { kind: 'hook', narration: 'Kalau hari ini kamu capek pura-pura kuat, berhenti sebentar di sini.', onScreen: 'Kalau hari ini kamu capek pura-pura kuat…' },
    { kind: 'feeling', narration: 'Menangis bukan berarti imanmu hilang. Kamu manusia, dan Allah tahu batasmu.', onScreen: 'Menangis bukan berarti imanmu hilang' },
    {
      kind: 'verse',
      narration: 'Maryam pun pernah berkata, aduhai, alangkah baiknya aku mati sebelum ini.',
      onScreen: 'Aduhai, alangkah baiknya aku mati sebelum ini',
      arabic: 'يَٰلَيۡتَنِي مِتُّ قَبۡلَ هَٰذَا',
      source: 'QS. Maryam: 23',
    },
    { kind: 'step', narration: 'Lalu Allah menjawabnya, jangan bersedih. Hari ini, cukup satu langkah kecil.', onScreen: 'Cukup satu langkah kecil hari ini' },
    { kind: 'cta', narration: 'Simpan untuk hari-hari beratmu, dan kirim ke sahabat yang sedang diuji.', onScreen: 'Kirim ke sahabat yang sedang diuji' },
  ],
};

export const sampleJourneySlide: JourneySlideProps = {
  handle: HANDLE,
  position: 3,
  total: 6,
  slide: { kind: 'verse', body: 'Aduhai, alangkah baiknya aku mati sebelum ini', arabic: 'يَٰلَيۡتَنِي مِتُّ قَبۡلَ هَٰذَا', source: 'QS. Maryam: 23' },
};
