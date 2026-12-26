// The new actions one episode asked for and the step each is at, so nothing is missed before the episode is
// rendered: shown per episode on the new-actions page and on the episode's own page.
import Link from 'next/link';
import {
  ACTION_REQUEST_STATUS_LABEL,
  EPISODE_ACTION_STEP_LABEL,
  episodeActionQueueMarker,
  isBusy,
  type EpisodeActionNeed,
  type EpisodeActionStep,
} from '@kantor/shared';
import { applyNewAction, approveAction, buildAction, buildEpisodeActions, rejectAction } from '@/app/actions';
import { SubmitButton } from '@/components/SubmitButton';
import { StayInPlaceForm } from '@/components/StayInPlaceForm';

export { actionStepSummary } from '@/lib/actionNeedsView';

const STEP_BADGE: Record<EpisodeActionStep, string> = { build: 'error', review: 'tunggu', apply: 'tunggu', done: 'selesai' };

/** Whether the builder is on this action now, or it waits its turn in an episode's queue. */
const isWorking = (need: EpisodeActionNeed) => need.request.status === 'building' || isBusy(`aksi-${need.request.name}`);

const NamedForm: React.FC<{ action: (form: FormData) => Promise<void>; name: string; children: React.ReactNode }> = ({ action, name, children }) => (
  <StayInPlaceForm action={action}>
    <input type="hidden" name="nama" value={name} />
    {children}
  </StayInPlaceForm>
);

/** What the owner can do next for one action of the episode. */
function NeedButtons({ need, episodeId, withReview }: { need: EpisodeActionNeed; episodeId: string; withReview: boolean }) {
  const { request } = need;
  if (isWorking(need)) {
    return (
      <span className="row kecil sedang-diperbaiki" role="status" style={{ gap: 6 }}>
        <span className="putar" aria-hidden />
        {request.note ?? ACTION_REQUEST_STATUS_LABEL.building}
      </span>
    );
  }
  if (need.step === 'build') {
    return (
      <NamedForm action={buildAction} name={request.name}>
        <SubmitButton className="sekunder" teksProses="Memulai…">
          🛠️ {request.status === 'failed' ? 'Coba buat lagi' : 'Buat'}
        </SubmitButton>
      </NamedForm>
    );
  }
  if (need.step === 'review') {
    if (!withReview) return <Link href="/action-requests">Tinjau klip contohnya →</Link>;
    return (
      <div className="stack" style={{ gap: 6 }}>
        {request.sample ? <video controls preload="metadata" src={`/api/media/${request.sample}?v=${request.updated}`} style={{ width: '100%', maxWidth: 420, borderRadius: 8 }} /> : null}
        <div className="row" style={{ gap: 8 }}>
          <NamedForm action={approveAction} name={request.name}>
            <SubmitButton teksProses="Menggabungkan…">✅ Setujui &amp; pakai</SubmitButton>
          </NamedForm>
          <NamedForm action={rejectAction} name={request.name}>
            <SubmitButton className="sekunder" teksProses="…">❌ Tolak</SubmitButton>
          </NamedForm>
        </div>
      </div>
    );
  }
  if (need.step === 'apply') {
    return (
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <span className="kecil muted">Dipasang otomatis, tidak perlu diklik. Mau dicoba lagi sekarang:</span>
        {need.unusedScenes.map((scene) => (
          <form key={scene} action={applyNewAction}>
            <input type="hidden" name="nama" value={request.name} />
            <input type="hidden" name="id" value={episodeId} />
            <input type="hidden" name="adegan" value={scene} />
            <SubmitButton className="sekunder" teksProses="Mengirim…">
              🔁 Adegan {scene}
            </SubmitButton>
          </form>
        ))}
      </div>
    );
  }
  return null;
}

/** The list of an episode's new actions with a button to build all the missing ones in turn. */
export function EpisodeActionNeeds({ episodeId, needs, withReview = false }: { episodeId: string; needs: EpisodeActionNeed[]; withReview?: boolean }) {
  const toBuild = needs.filter((need) => need.step === 'build' && !isWorking(need));
  const queueRunning = isBusy(episodeActionQueueMarker(episodeId));
  return (
    <div className="stack" style={{ gap: 10 }}>
      {needs.map((need) => (
        <div key={need.request.name} className="stack" style={{ gap: 4, borderTop: '1px solid var(--garis, #eee)', paddingTop: 8 }}>
          <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
            <span>
              <code>{need.request.name}</code> <span className="kecil muted">· adegan {need.scenes.join(', ')}</span>
            </span>
            <span className={`badge ${STEP_BADGE[need.step]}`}>{EPISODE_ACTION_STEP_LABEL[need.step]}</span>
          </div>
          <span className="kecil muted">{need.request.description}</span>
          {need.request.status === 'failed' && need.request.note ? (
            <span className="kecil peringatan" style={{ whiteSpace: 'pre-wrap' }}>
              {need.request.note.slice(0, 300)}
            </span>
          ) : null}
          <NeedButtons need={need} episodeId={episodeId} withReview={withReview} />
        </div>
      ))}
      {toBuild.length > 1 && !queueRunning ? (
        <StayInPlaceForm action={buildEpisodeActions}>
          <input type="hidden" name="id" value={episodeId} />
          <SubmitButton teksProses="Memulai…">🛠️ Buat semua {toBuild.length} aksi yang belum (satu per satu)</SubmitButton>
        </StayInPlaceForm>
      ) : null}
    </div>
  );
}
