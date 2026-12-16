import { JOURNEY_THEMES, MANUAL_IDEA_MAX_CHARS } from '@kantor/shared';
import { SubmitButton } from '@/components/SubmitButton';
import { createJourneyIdea } from '../actions';

export const dynamic = 'force-dynamic';

export default async function JourneyManualIdeaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { galat } = await searchParams;
  return (
    <div className="stack">
      <div>
        <h1>💡 Ide renungan dari kamu</h1>
        <div className="muted">Ide masuk ke kolom Ide di dashboard. Penulis & reviewer menulis naskahnya saat kamu memilihnya, atau langsung kalau kamu centang di bawah.</div>
      </div>
      {typeof galat === 'string' ? <p className="peringatan kecil">⚠️ {galat}</p> : null}
      <form action={createJourneyIdea} className="panel form-lebar">
        <label className="penuh">
          Tema
          <input type="text" name="tema" required list="tema-journey" maxLength={MANUAL_IDEA_MAX_CHARS} placeholder="contoh: overthinking & cemas masa depan" />
          <datalist id="tema-journey">
            {JOURNEY_THEMES.map((theme) => (
              <option key={theme} value={theme} />
            ))}
          </datalist>
        </label>
        <label className="penuh">
          Perasaan penonton (dengan kata-kata mereka)
          <textarea name="perasaan" required maxLength={MANUAL_IDEA_MAX_CHARS} placeholder="contoh: tiap malam menghitung tagihan sampai susah tidur" />
        </label>
        <label className="penuh">
          Sudut pandang yang menenangkan (opsional)
          <textarea name="sudut" maxLength={MANUAL_IDEA_MAX_CHARS} placeholder="contoh: tawakal itu melangkah lalu menitipkan hasilnya, bukan berhenti berusaha" />
        </label>
        <label className="penuh">
          Dalil (opsional, dengan sumber)
          <input type="text" name="dalil" maxLength={MANUAL_IDEA_MAX_CHARS} placeholder="contoh: QS. Ath-Thalaq: 3" />
        </label>
        <label className="penuh row" style={{ gap: 6 }}>
          <input type="checkbox" name="tulis" /> Langsung tulis naskahnya
        </label>
        <div className="penuh">
          <SubmitButton type="submit" teksProses="Menyimpan…">
            Simpan ide
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
