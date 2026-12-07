import { useState } from 'react';
import { getUserInitials } from '../utils/formatters';

interface AvatarProps {
  name: string;
  photoURL?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'emerald' | 'sky';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
};

const TONE_CLASSES: Record<NonNullable<AvatarProps['tone']>, string> = {
  emerald:
    'bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500/25 dark:bg-emerald-900/60 dark:text-emerald-200 dark:ring-emerald-400/30',
  sky: 'bg-sky-100 text-sky-800 ring-2 ring-sky-500/25 dark:bg-sky-900/60 dark:text-sky-200 dark:ring-sky-400/30',
};

export function Avatar({
  name,
  photoURL,
  size = 'sm',
  tone = 'emerald',
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  if (photoURL && !imgError) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight`}
    >
      {getUserInitials(name)}
    </div>
  );
}
