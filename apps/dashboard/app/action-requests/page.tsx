import Link from 'next/link';
import {
  ACTION_REQUEST_GROUP_LABEL,
  ACTION_REQUEST_GROUPS,
  ACTION_REQUEST_STATUS_LABEL,
  STATUS_LABEL,
  hasEpisodeAired,
  pruneActionRequestsOfAiredEpisodes,
  episodeActionNeeds,
  episodesWithActionRequests,
  groupActionRequests,
  getEpisode,
  isBusy,
  listActionRequests,
  speakerNames,
  loadConfig,
  sceneUsesAction,
  type ActionRequest,
  type ActionRequestGroup,
  type ActionRequestStatus,
} from '@kantor/shared';
import { approveAction, buildAction, rejectAction, applyNewAction } from '../actions';
import { AutoRefresh } from '@/components/AutoRefresh';
import { SubmitButton } from '@/components/SubmitButton';
import { StayInPlaceForm } from '@/components/StayInPlaceForm';
import { EpisodeActionNeeds, actionStepSummary } from '@/components/EpisodeActionNeeds';
import { openActionNeeds, orderEpisodeCards } from '@/lib/actionNeedsView';

export const dynamic = 'force-dynamic';

/** Columns folded into a narrow strip unless opened, like the drafts on the work board. */
const FOLDED_GROUPS: readonly ActionRequestGroup[] = ['done'];

const EMPTY_COLUMN_TEXT: Record<ActionRequestGroup, string> = {
  todo: 'Tidak ada permintaan yang perlu dibuat.',
  preview: 'Belum ada aksi yang siap ditinjau.',
  missed: 'Permintaan yang belum dibuat pindah ke sini otomatis saat semua episodenya sudah tayang.',
  done: 'Aksi yang sudah digabung atau ditolak.',
};

const BADGE: Record<ActionRequestStatus, string> = {
  requested: 'tunggu',
  building: 'tunggu',
  ready: 'selesai',
  approved: 'selesai',
  rejected: '',
  failed: 'error',
};

/** The scene (1-based) of an episode, if the episode and scene still exist. */
function sceneOf(id: string, scene: number) {
  try {
    return getEpisode(id).scenes?.[scene - 1];
  } catch {
    return undefined; // the episode was deleted meanwhile
  }
}

/** Whether an episode still waits to air; a deleted one no longer waits for anything. */
function isEpisodeWaiting(id: string): boolean {
  try {
    return !hasEpisodeAired(getEpisode(id), Date.now());
  } catch {
    return false; // the episode was deleted after it asked for the action
  }
}

function episodeTitle(id: string): string {
  try {
    const ep = getEpisode(id);
    return ep.script?.title ?? ep.idea.title;
  } catch {
    // the episode was deleted after it asked for the action
    return id;
  }
}

const NamedForm: React.FC<{ action: (form: FormData) => Promise<void>; name: string; children: React.ReactNode }> = ({ action, name, children }) => (
  <StayInPlaceForm action={action}>
    <input type="hidden" name="nama" value={name} />
    {children}
  </StayInPlaceForm>
);

function RequestActions({ request, busy }: { request: ActionRequest; busy: boolean }) {
  if (busy || request.status === 'building') {
    return (
      <div className="row kecil sedang-diperbaiki" role="status" style={{ gap: 8 }}>
        <span className="putar" aria-hidden />
        <span>{request.note ?? 'Sedang dikerjakan…'}</span>
      </div>
    );
  }
  if (request.status === 'requested' || request.status === 'failed') {
    return (
      <div className="row" style={{ gap: 8 }}>
        <NamedForm action={buildAction} name={request.name}>
          <SubmitButton teksProses="Memulai…">🛠️ {request.status === 'failed' ? 'Coba buat lagi' : 'Buat sekarang'}</SubmitButton>
        </NamedForm>
        <NamedForm action={rejectAction} name={request.name}>
          <SubmitButton className="sekunder" teksProses="…">Tidak perlu</SubmitButton>
        </NamedForm>
      </div>
    );
  }
  if (request.status === 'ready') {
    return (
      <div className="row" style={{ gap: 8 }}>
        <NamedForm action={approveAction} name={request.name}>
          <SubmitButton teksProses="Menggabungkan…">✅ Setujui &amp; pakai</SubmitButton>
        </NamedForm>
        <NamedForm action={rejectAction} name={request.name}>
          <SubmitButton className="sekunder" teksProses="…">❌ Tolak</SubmitButton>
        </NamedForm>
      </div>
    );
  }
  return null;
}

function RequestCard({ request }: { request: ActionRequest }) {
  const names = speakerNames(loadConfig());
  const busy = isBusy(`aksi-${request.name}`);
  return (
    <article className="kartu stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <div className="judul" style={{ margin: 0 }}>
          <code>{request.name}</code>
        </div>
        <span className={`badge ${BADGE[request.status]}`}>{ACTION_REQUEST_STATUS_LABEL[request.status]}</span>
      </div>
      <p style={{ margin: 0 }}>{request.description}</p>
      <div className="kecil muted">Tokoh: {request.characters.map((c) => names[c as keyof typeof names] ?? c).join(', ')}</div>
      {request.note && request.status !== 'building' && !busy ? (
        <p className={`kecil ${request.status === 'failed' || request.problem ? 'peringatan' : 'muted'}`} style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
          {request.problem ? '⚠️ ' : ''}
          {request.note}
        </p>
      ) : null}
      {request.sample && request.status === 'ready' ? (
        <video controls preload="metadata" src={`/api/media/${request.sample}?v=${request.updated}`} style={{ width: '100%', maxWidth: 520, borderRadius: 8 }} />
      ) : null}
      <RequestActions request={request} busy={busy} />
      <div className="kecil stack" style={{ gap: 4 }}>
        {request.scenes.map((ref) => (
          <div key={`${ref.episodeId}-${ref.scene}`} className="row" style={{ gap: 8 }}>
            <span>
              Dibutuhkan di <Link href={`/episode/${ref.episodeId}`}>{episodeTitle(ref.episodeId)}</Link> · adegan {ref.scene}
            </span>
            {request.status === 'approved' && sceneUsesAction(sceneOf(ref.episodeId, ref.scene), request.name) ? (
              <span className="badge sibuk">✓ sudah dipakai</span>
            ) : null}
            {request.status === 'approved' && isEpisodeWaiting(ref.episodeId) && !sceneUsesAction(sceneOf(ref.episodeId, ref.scene), request.name) ? (
              <form action={applyNewAction}>
                <input type="hidden" name="nama" value={request.name} />
                <input type="hidden" name="id" value={ref.episodeId} />
                <input type="hidden" name="adegan" value={ref.scene} />
                <SubmitButton className="sekunder" teksProses="Mengirim…">
                  🎬 Pakai di adegan {ref.scene}
                </SubmitButton>
              </form>
            ) : null}
          </div>
        ))}
      </div>
    </article>
  );
}

/** One board column; a folded one is a narrow strip that opens it. */
function BoardColumn({ group, requests, isFolded, toggleHref }: { group: ActionRequestGroup; requests: ActionRequest[]; isFolded: boolean; toggleHref?: string }) {
  const title = ACTION_REQUEST_GROUP_LABEL[group];
  if (isFolded && toggleHref) {
    return (
      <Link href={toggleHref} scroll={false} className="kolom-lipat kolom-draft" title={`Tampilkan ${title}`}>
        <span className="kolom-lipat-jumlah">{requests.length}</span>
        <span className="kolom-lipat-judul">{title}</span>
      </Link>
    );
  }
  return (
    <section className={`kolom ${FOLDED_GROUPS.includes(group) ? 'kolom-draft' : ''}`} aria-label={title}>
      <h3>
        {title} <span>{requests.length}</span>
        {toggleHref ? (
          <Link href={toggleHref} scroll={false} className="kolom-tutup" title={`Sembunyikan ${title}`}>
            ✕
          </Link>
        ) : null}
      </h3>
      {/* each column scrolls on its own, the board stays as tall as the screen */}
      <div className="kolom-isi">
        {requests.length === 0 ? <div className="kecil muted">{EMPTY_COLUMN_TEXT[group]}</div> : null}
        {requests.map((request) => (
          <RequestCard key={request.name} request={request} />
        ))}
      </div>
    </section>
  );
}

/** An episode that still waits to air, or undefined when it aired or was deleted. */
function waitingEpisode(id: string) {
  try {
    const ep = getEpisode(id);
    return hasEpisodeAired(ep, Date.now()) ? undefined : ep;
  } catch {
    return undefined; // the episode was deleted after it asked for its actions
  }
}

/** One card per episode still waiting to air, newest on top: only the new actions it still needs worked on. */
function EpisodeView({ requests }: { requests: ActionRequest[] }) {
  const cards = episodesWithActionRequests(requests).flatMap((id) => {
    const ep = waitingEpisode(id);
    if (!ep) return [];
    const needs = openActionNeeds(episodeActionNeeds(requests, id, (scene, action) => sceneUsesAction(ep.scenes?.[scene - 1], action)));
    if (!needs.length) return [];
    return [{ id, ep, needs, created: ep.created, airTime: ep.youtube?.publishTime ?? ep.selectedSchedule }];
  });
  if (!cards.length) return <p className="muted">Semua aksi baru untuk episode yang belum tayang sudah dipakai.</p>;
  return (
    <div className="stack">
      {orderEpisodeCards(cards).map(({ id, ep, needs, airTime }) => (
        <details key={id} className="panel" open>
          <summary className="row" style={{ justifyContent: 'space-between', gap: 8, cursor: 'pointer' }}>
            <span>
              <b>{ep.script?.title ?? ep.idea.title}</b>{' '}
              <span className="kecil muted">
                · {STATUS_LABEL[ep.status]}
                {airTime ? ` · tayang ${new Date(airTime).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
              </span>
            </span>
            <span className="badge tunggu">{actionStepSummary(needs)}</span>
          </summary>
          <div className="stack" style={{ gap: 8, marginTop: 8 }}>
            <Link href={`/episode/${id}`} className="kecil">
              Buka episode →
            </Link>
            <EpisodeActionNeeds episodeId={id} needs={needs} withReview />
          </div>
        </details>
      ))}
    </div>
  );
}

export default async function NewActionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const opened = new Set(String(sp.open ?? '').split(',').filter(Boolean));
  // unbuilt requests of episodes that aired (or were deleted) can no longer help: drop them so they don't confuse
  pruneActionRequestsOfAiredEpisodes(isEpisodeWaiting);
  const requests = listActionRequests();
  const running = requests.some((r) => r.status === 'building' || isBusy(`aksi-${r.name}`));
  const isBoard = sp.tampil === 'papan';
  const groups = groupActionRequests(requests, isEpisodeWaiting);
  const isFolded = (group: ActionRequestGroup) => FOLDED_GROUPS.includes(group) && !opened.has(group);
  const toggleHref = (group: ActionRequestGroup) => {
    if (!FOLDED_GROUPS.includes(group)) return undefined;
    const next = new Set(opened);
    if (next.has(group)) next.delete(group);
    else next.add(group);
    return next.size ? `/action-requests?tampil=papan&open=${[...next].join(',')}` : '/action-requests?tampil=papan';
  };
  return (
    <div className={`stack ${isBoard ? 'halaman-papan' : ''}`}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1>🧩 Aksi Baru</h1>
          <div className="muted">
            Gerakan yang dibutuhkan cerita tapi belum ada, diminta oleh Sutradara. Pembuat Aksi menulisnya di salinan proyek terpisah, lalu
            typecheck dan test harus lolos dan klip contoh dirender. Setelah kamu setujui, aksinya langsung dipasang sendiri di adegan yang membutuhkan, dan di episode lain yang cocok.
          </div>
        </div>
        <AutoRefresh aktif={running} detik={8} />
      </div>
      <div className="row" style={{ gap: 6 }}>
        <Link href="/action-requests" className={`badge${isBoard ? '' : ' aktif'}`}>
          🎬 Per episode
        </Link>
        <Link href="/action-requests?tampil=papan" className={`badge${isBoard ? ' aktif' : ''}`}>
          🧩 Papan semua aksi
        </Link>
      </div>
      {isBoard ? null : (
        <p className="kecil muted" style={{ margin: 0 }}>
          Sebelum merender episode, buat aksi yang belum ada dan tinjau klip contohnya. Yang sudah disetujui dipasang sendiri; video yang sudah jadi dirender ulang otomatis.
        </p>
      )}
      {isBoard ? (
        <div className="board" style={{ gridTemplateColumns: ACTION_REQUEST_GROUPS.map((group) => (isFolded(group) ? '46px' : 'minmax(260px, 1fr)')).join(' ') }}>
          {ACTION_REQUEST_GROUPS.map((group) => (
            <BoardColumn key={group} group={group} requests={groups[group]} isFolded={isFolded(group)} toggleHref={toggleHref(group)} />
          ))}
        </div>
      ) : (
        <EpisodeView requests={requests} />
      )}
    </div>
  );
}
