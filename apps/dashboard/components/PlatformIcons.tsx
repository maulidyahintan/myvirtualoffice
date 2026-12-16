import { facebookState, publishedPlatforms, type Episode } from '@kantor/shared';

export const ICON_SIZE = 16;

export const YouTubeIcon = () => (
  <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" aria-hidden>
    <rect x={1} y={4} width={22} height={16} rx={5} fill="#FF0000" />
    <path d="M10 8.5 L16 12 L10 15.5 Z" fill="#FFFFFF" />
  </svg>
);

/** Facebook blue; purple once the owner posted the episode again. */
const FACEBOOK_BLUE = '#1877F2';
const REPOSTED_PURPLE = '#8B3FD9';

export const FacebookIcon = ({ color = FACEBOOK_BLUE }: { color?: string }) => (
  <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" aria-hidden>
    <circle cx={12} cy={12} r={11} fill={color} />
    <path d="M13.2 19v-6h2l.3-2.4h-2.3V9.2c0-.7.2-1.2 1.2-1.2h1.2V5.9c-.2 0-.9-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.7h-2V13h2v6Z" fill="#FFFFFF" />
  </svg>
);

/**
 * Small YouTube and Facebook icons for an episode: in colour where it is uploaded (Facebook purple once posted
 * again), faded where it is not yet,
 * with a tooltip saying which.
 */
export function PlatformIcons({ ep }: { ep: Pick<Episode, 'youtube' | 'facebook' | 'facebookReposts'> }) {
  const on = publishedPlatforms(ep);
  const reposted = facebookState(ep) === 'reposted';
  const facebookTitle = reposted ? `Sudah diunggah ulang di Facebook (${ep.facebookReposts?.length}×)` : 'Sudah di Facebook';
  return (
    <span className="platform-icons">
      <span className={on.youtube ? '' : 'belum'} title={on.youtube ? 'Sudah di YouTube' : 'Belum di YouTube'}>
        <YouTubeIcon />
      </span>
      <span className={on.facebook ? '' : 'belum'} title={on.facebook ? facebookTitle : 'Belum di Facebook'}>
        <FacebookIcon color={reposted ? REPOSTED_PURPLE : FACEBOOK_BLUE} />
      </span>
    </span>
  );
}
