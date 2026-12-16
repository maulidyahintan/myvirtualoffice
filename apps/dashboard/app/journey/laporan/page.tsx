import { JOURNEY_PLATFORMS, JOURNEY_PLATFORM_LABEL, journeyReport, listJourneyPosts } from '@kantor/shared';

export const dynamic = 'force-dynamic';

const PERCENT = 100;

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="stack" style={{ gap: 3 }}>
      <div className="row kecil" style={{ justifyContent: 'space-between' }}>
        <span>{label}</span>
        <b>{value}</b>
      </div>
      <div style={{ height: 8, borderRadius: 99, background: '#f0e8d8', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${max ? (value / max) * PERCENT : 0}%`, background: 'var(--hijau)', borderRadius: 99 }} />
      </div>
    </div>
  );
}

export default function JourneyReportPage() {
  const report = journeyReport(listJourneyPosts(), new Date().toISOString());
  const platformMax = Math.max(1, ...Object.values(report.postedPerPlatform));
  const themeMax = Math.max(1, ...report.themes.map((t) => t.count));
  return (
    <div className="stack">
      <div>
        <h1>📊 Laporan Journey</h1>
        <div className="muted">
          Ringkasan produksi & posting @tasnie.journey. Angka tayangan per platform belum tersedia karena posting dilakukan manual; tambahkan tautan postingan saat
          mencentang upload agar mudah dicek.
        </div>
      </div>
      <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
        {[
          [report.total, 'konten (semua status)'],
          [report.readyToPost, 'siap diposting'],
          [report.postedEverywhere, 'sudah di 4 platform'],
          [report.postedLast7Days, 'mulai diposting 7 hari terakhir'],
          [`${Math.round(report.ideaToReel * PERCENT)}%`, 'ide yang jadi reel disetujui'],
        ].map(([value, label]) => (
          <div key={label} className="panel stack" style={{ gap: 4, flex: 1, minWidth: 140 }}>
            <b style={{ fontSize: 28, lineHeight: 1 }}>{value}</b>
            <span className="kecil muted">{label}</span>
          </div>
        ))}
      </div>
      <div className="grid-rencana">
        <div className="panel stack" style={{ gap: 10 }}>
          <b>Sudah diupload per platform</b>
          {JOURNEY_PLATFORMS.map((platform) => (
            <Bar key={platform} label={JOURNEY_PLATFORM_LABEL[platform]} value={report.postedPerPlatform[platform]} max={platformMax} />
          ))}
        </div>
        <div className="panel stack" style={{ gap: 10 }}>
          <b>Status konten</b>
          {report.byStatus.length ? report.byStatus.map((s) => <Bar key={s.status} label={s.label} value={s.count} max={report.total} />) : <span className="kecil muted">Belum ada.</span>}
        </div>
        <div className="panel stack" style={{ gap: 10 }}>
          <b>Tema yang sudah dibahas</b>
          {report.themes.length ? report.themes.map((t) => <Bar key={t.theme} label={t.theme} value={t.count} max={themeMax} />) : <span className="kecil muted">Belum ada.</span>}
        </div>
      </div>
    </div>
  );
}
