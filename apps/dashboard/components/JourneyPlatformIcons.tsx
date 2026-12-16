import { JOURNEY_PLATFORMS, JOURNEY_PLATFORM_LABEL, postedOn, type JourneyPlatform, type JourneyPost } from '@kantor/shared';
import { FacebookIcon, ICON_SIZE, YouTubeIcon } from '@/components/PlatformIcons';

const InstagramIcon = () => (
  <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" aria-hidden>
    <defs>
      <linearGradient id="ig-warna" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#FEC053" />
        <stop offset="0.5" stopColor="#F2203E" />
        <stop offset="1" stopColor="#5258CF" />
      </linearGradient>
    </defs>
    <rect x={1.5} y={1.5} width={21} height={21} rx={6} fill="url(#ig-warna)" />
    <rect x={6} y={6} width={12} height={12} rx={4} fill="none" stroke="#FFFFFF" strokeWidth={1.8} />
    <circle cx={12} cy={12} r={2.8} fill="none" stroke="#FFFFFF" strokeWidth={1.8} />
    <circle cx={17.2} cy={6.8} r={1.1} fill="#FFFFFF" />
  </svg>
);

const TikTokIcon = () => (
  <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" aria-hidden>
    <rect x={1} y={1} width={22} height={22} rx={6} fill="#111111" />
    <path d="M13.4 5.5h2.3c.2 1.6 1.3 2.8 2.9 3v2.3c-1.1 0-2.1-.3-2.9-.9v4.6a4 4 0 1 1-4-4v2.3a1.7 1.7 0 1 0 1.7 1.7Z" fill="#25F4EE" transform="translate(-0.6 -0.4)" />
    <path d="M13.4 5.5h2.3c.2 1.6 1.3 2.8 2.9 3v2.3c-1.1 0-2.1-.3-2.9-.9v4.6a4 4 0 1 1-4-4v2.3a1.7 1.7 0 1 0 1.7 1.7Z" fill="#FE2C55" transform="translate(0.6 0.4)" />
    <path d="M13.4 5.5h2.3c.2 1.6 1.3 2.8 2.9 3v2.3c-1.1 0-2.1-.3-2.9-.9v4.6a4 4 0 1 1-4-4v2.3a1.7 1.7 0 1 0 1.7 1.7Z" fill="#FFFFFF" />
  </svg>
);

const ICONS: Record<JourneyPlatform, () => React.ReactElement> = {
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
  youtube: YouTubeIcon,
  facebook: () => <FacebookIcon />,
};

/** The four platform icons of a journey post: in colour where it is uploaded, faded where not yet. */
export function JourneyPlatformIcons({ post }: { post: Pick<JourneyPost, 'posted'> }) {
  const on = postedOn(post);
  return (
    <span className="platform-icons">
      {JOURNEY_PLATFORMS.map((platform) => {
        const Icon = ICONS[platform];
        const label = JOURNEY_PLATFORM_LABEL[platform];
        return (
          <span key={platform} className={on[platform] ? '' : 'belum'} title={on[platform] ? `Sudah di ${label}` : `Belum di ${label}`}>
            <Icon />
          </span>
        );
      })}
    </span>
  );
}
