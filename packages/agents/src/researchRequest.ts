// How the owner's request typed on the work board reaches the researcher. It used to be passed as a
// "directive", so a topic such as "why we may not draw living beings" was read as a drawing rule for every
// idea instead of a subject to research. Pure, unit-tested.

/** The prompt lines for the owner's request (none without one). */
export function ownerRequestLines(request?: string): string[] {
  const topic = request?.trim();
  if (!topic) return [];
  return [
    `Permintaan pemilik channel untuk riset ini: "${topic}"`,
    [
      'Perlakukan permintaan ini sebagai TOPIK atau tema yang harus diriset dan dijadikan ide episode,',
      'bukan sebagai aturan gambar atau batasan untuk semua ide.',
      'Minimal satu ide WAJIB membahas topik ini secara langsung (judul dan inti ceritanya tentang topik itu),',
      'dengan dalil yang shahih dan penjelasan yang lembut untuk anak.',
      'Ide lain boleh tetap dari temuan riset biasa.',
      'Hanya kalau permintaannya jelas berupa aturan untuk semua ide (misalnya "semua ide tentang hewan"), ikuti sebagai aturan.',
    ].join(' '),
  ];
}
