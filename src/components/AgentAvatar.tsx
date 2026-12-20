import type { Agent, AvatarShape, AvatarStyle } from '../types';

export const AVATAR_STYLES: { key: AvatarStyle; label: string; bg: string; shade: string; eye: string }[] = [
  { key: 'berry', label: 'Berry', bg: '#C63D5B', shade: '#9E2B46', eye: '#FFF5F7' },
  { key: 'cobalt', label: 'Biru', bg: '#2B8AE8', shade: '#1D68B8', eye: '#F0F7FF' },
  { key: 'sage', label: 'Sage', bg: '#2E9B78', shade: '#1F7358', eye: '#F0FDF9' },
  { key: 'amber', label: 'Kuning', bg: '#D98A2B', shade: '#A86618', eye: '#FFFBEB' },
  { key: 'plum', label: 'Ungu', bg: '#7A56C2', shade: '#5A3A96', eye: '#F5F3FF' },
  { key: 'slate', label: 'Abu', bg: '#5B6472', shade: '#3F4652', eye: '#F8FAFC' },
];

export const AVATAR_SHAPES: { key: AvatarShape; label: string }[] = [
  { key: 'circle', label: 'Bulat' },
  { key: 'diamond', label: 'Ketupat' },
  { key: 'rounded', label: 'Kotak' },
];

interface AgentAvatarProps {
  agent?: Pick<Agent, 'name' | 'avatarUrl' | 'avatarStyle' | 'avatarShape'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AgentAvatarProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

export function getStyleMeta(style?: AvatarStyle) {
  return AVATAR_STYLES.find((s) => s.key === style) ?? AVATAR_STYLES[1];
}

export function AgentAvatar({ agent, size = 'md', className = '' }: AgentAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];
  const label = agent?.name ?? 'agent';

  if (agent?.avatarUrl) {
    return (
      <img
        src={agent.avatarUrl}
        alt={`Foto profil ${label}`}
        referrerPolicy="no-referrer"
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/10 ${className}`}
      />
    );
  }

  const palette = getStyleMeta(agent?.avatarStyle);
  const shape: AvatarShape = agent?.avatarShape ?? 'circle';
  const gradId = `av-${palette.key}-${shape}`;

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center ${className}`}
      aria-label={`Avatar ${label}`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={palette.bg} />
            <stop offset="100%" stopColor={palette.shade} />
          </radialGradient>
        </defs>

        {shape === 'circle' && (
          <>
            <circle cx="32" cy="32" r="27" fill={`url(#${gradId})`} />
            <circle cx="24" cy="31" r="3.4" fill={palette.eye} />
            <circle cx="40" cy="31" r="3.4" fill={palette.eye} />
          </>
        )}

        {shape === 'diamond' && (
          <>
            <rect
              x="14"
              y="14"
              width="36"
              height="36"
              rx="10"
              transform="rotate(45 32 32)"
              fill={`url(#${gradId})`}
            />
            <ellipse cx="26" cy="27" rx="2.9" ry="4" fill={palette.eye} />
            <ellipse cx="38" cy="27" rx="2.9" ry="4" fill={palette.eye} />
          </>
        )}

        {shape === 'rounded' && (
          <>
            <rect x="7" y="7" width="50" height="50" rx="18" fill={`url(#${gradId})`} />
            <circle cx="24" cy="30" r="3.4" fill={palette.eye} />
            <circle cx="40" cy="30" r="3.4" fill={palette.eye} />
          </>
        )}
      </svg>
    </span>
  );
}
