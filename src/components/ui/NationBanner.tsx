import React, { useState } from 'react';
import { Flag, Globe } from 'lucide-react';
import { CompetitionAsset, NationAsset } from '../../data/nations';

interface NationBannerProps {
  nation: NationAsset;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const NationBanner: React.FC<NationBannerProps> = ({
  nation,
  size = 'md',
  className = '',
}) => {
  const [flagErr, setFlagErr] = useState(false);
  const [crestErr, setCrestErr] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-14 h-11'
      : size === 'lg'
        ? 'w-24 h-20'
        : 'w-[68px] h-[52px]';

  const crestDims =
    size === 'sm'
      ? 'w-6 h-6 -right-1 -bottom-1 p-0.5'
      : size === 'lg'
        ? 'w-11 h-11 -right-1.5 -bottom-1.5 p-1'
        : 'w-8 h-8 -right-1.5 -bottom-1.5 p-0.5';

  return (
    <div
      className={`relative shrink-0 select-none ${dims} ${className}`}
      title={`Sélection nationale : ${nation.name}`}
    >
      {/* Flag Banner Backdrop */}
      <div className="w-full h-full rounded-xl overflow-hidden border border-sky-200/40 shadow-md bg-[#1c3158] flex items-center justify-center">
        {!flagErr ? (
          <img
            src={nation.flagUrl}
            alt={`Bannière ${nation.name}`}
            referrerPolicy="no-referrer"
            onError={() => setFlagErr(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Flag className="w-5 h-5 text-sky-200" />
        )}
      </div>

      {/* Official Federation Crest Badge */}
      {!crestErr && (
        <div
          className={`absolute ${crestDims} rounded-lg bg-white/95 border border-slate-200 shadow-md flex items-center justify-center overflow-hidden`}
        >
          <img
            src={nation.crestUrl}
            alt={`Écusson ${nation.name}`}
            referrerPolicy="no-referrer"
            onError={() => setCrestErr(true)}
            className="w-full h-full object-contain"
          />
        </div>
      )}
    </div>
  );
};

interface CompetitionCrestProps {
  competition: CompetitionAsset;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CompetitionCrest: React.FC<CompetitionCrestProps> = ({
  competition,
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const dims =
    size === 'sm' ? 'w-9 h-9 p-1' : size === 'lg' ? 'w-16 h-16 p-2' : 'w-11 h-11 p-1.5';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-white/95 border border-sky-200/40 shadow-sm shrink-0 overflow-hidden ${dims} ${className}`}
      title={competition.name}
    >
      {!failed ? (
        <img
          src={competition.logoUrl}
          alt={competition.name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      ) : (
        <Globe className="w-3/4 h-3/4 text-slate-800" />
      )}
    </span>
  );
};
