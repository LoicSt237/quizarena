import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { findClubAsset } from '../../data/clubs';

interface ClubCrestProps {
  clubName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ClubCrestProps['size']>, string> = {
  xs: 'w-5 h-5 p-0.5',
  sm: 'w-8 h-8 p-1',
  md: 'w-10 h-10 p-1',
  lg: 'w-14 h-14 p-1.5',
};

export const ClubCrest: React.FC<ClubCrestProps> = ({
  clubName,
  size = 'sm',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const club = findClubAsset(clubName);

  if (!club || failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-[#1c3158] border border-sky-300/25 text-sky-200 shrink-0 ${SIZE_CLASSES[size]} ${className}`}
        title={clubName}
      >
        <Shield className="w-3/4 h-3/4" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white/95 border border-sky-200/40 shadow-sm shrink-0 overflow-hidden ${SIZE_CLASSES[size]} ${className}`}
      title={club.name}
    >
      <img
        src={club.logoUrl}
        alt={`Logo ${club.name}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </span>
  );
};
