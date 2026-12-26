// What the writer and the reviewer of an asbabun nuzul episode are told on top of their usual rules.
import { ASBAB_KIND_LABEL, QURAN_SURAHS, isLongJourney, type JourneyPost } from '@kantor/shared';

const KIND_RULE = {
  asbab: 'Ceritakan sebab turunnya ayat HANYA dari hadits di bawah: siapa, apa yang terjadi, lalu ayat apa yang turun. Jangan menambah detail, dialog, atau tokoh yang tidak ada di teksnya.',
  kisah:
    'Surat ini tidak punya riwayat asbabun nuzul shahih untuk ayat ini, jadi ceritakan kisah atau pesan yang ada di ayatnya sendiri. JANGAN menyebutnya asbabun nuzul dan jangan mengatakan "ayat ini turun karena…".',
};

/** The edition's rules with the source texts the script must keep to; empty for any other post. */
export function asbabGuide(post: Pick<JourneyPost, 'asbab' | 'format'>): string {
  const { asbab } = post;
  if (!asbab?.kind) return '';
  const { name } = QURAN_SURAHS[asbab.surah - 1];
  const label = ASBAB_KIND_LABEL[asbab.kind];
  return [
    `EDISI "${label}" surat ${name}, ayat ${asbab.verses}. Aturan edisi ini mengalahkan alur biasa:`,
    `- Kisahnya adalah isi utama, bukan masalah penonton. ${KIND_RULE[asbab.kind]}`,
    `- Alur: \`hook\` (pertanyaan atau kejadian yang bikin penasaran, sebut suratnya) → beberapa \`story\` berurutan → \`verse\` (ayatnya, wajib dari surat ${name}) → satu pelajaran untuk hidup kita hari ini (\`step\`) → \`cta\`. Beat \`feeling\` tidak wajib.`,
    isLongJourney(post)
      ? '- Ini versi LENGKAP: latar waktu dan tempatnya, kejadiannya berurutan, ayatnya dan maknanya, lalu pelajarannya. Kisah dan dalil utamanya sama dengan Reel.'
      : '- Ini versi SINGKAT dari video panjangnya: satu kejadian inti, ayatnya, dan satu pelajaran. Tidak perlu menyebut video panjang; ajakannya ditambahkan otomatis.',
    `- \`shortTitle\` memuat "${label}" dan "${name}", misalnya "${label} Surat ${name}: …".`,
    '- Kalau ada beberapa pendapat ulama tentang sebab turunnya, jangan menyebut yang satu ini sebagai satu-satunya.',
    `Teks sumber (satu-satunya bahan kisah):\n${JSON.stringify(asbab.texts ?? [], null, 1)}`,
  ].join('\n');
}
