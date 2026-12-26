import React, { useState } from 'react';
import { AVATAR_OPTIONS } from '../../data/categories';
import { AvatarStyleId } from '../../types/game';

interface PlayerAvatarProps {
  avatarId: AvatarStyleId;
  jerseyNumber?: number;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZES = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarId,
  jerseyNumber = 10,
  photoUrl,
  size = 'md',
  className = '',
}) => {
  const [imgErr, setImgErr] = useState(false);
  const theme = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];

  if (photoUrl && !imgErr) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-xl shrink-0 select-none overflow-hidden border border-white/25 bg-[#152544] ${SIZES[size]} ${className}`}
        aria-label={`Photo de profil numéro ${jerseyNumber}`}
      >
        <img
          src={photoUrl}
          alt="Avatar joueur"
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl shrink-0 select-none overflow-hidden border border-white/15 ${SIZES[size]} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${theme.primary}, ${theme.secondary})`,
      }}
      aria-label={`Maillot ${theme.label} numéro ${jerseyNumber}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 w-full h-full opacity-25"
        aria-hidden="true"
      >
        <path
          d="M16 14 L24 10 C27 14 37 14 40 10 L48 14 L56 26 L48 32 L44 26 V54 H20 V26 L16 32 L8 26 Z"
          fill="#ffffff"
        />
      </svg>
      <span className="relative z-10 font-display font-bold text-white drop-shadow tabular-nums">
        {jerseyNumber}
      </span>
    </div>
  );
};
