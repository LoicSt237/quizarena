import React from 'react';
import { Crown, Smartphone } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { AvatarStyleId } from '../../types/game';

export interface RankedStandingItem {
  id: string;
  username: string;
  avatarId: AvatarStyleId;
  photoUrl?: string;
  jerseyNumber: number;
  score: number;
  subtitle: string;
  deltaLabel?: string;
  isCurrentUser?: boolean;
}

interface TopFiveStandingsProps {
  items: RankedStandingItem[];
  currentUserId: string;
  unitLabel?: string;
  phoneAlertsEnabled?: boolean;
  title?: string;
  subtitle?: string;
}

export const TopFiveStandings: React.FC<TopFiveStandingsProps> = ({
  items,
  currentUserId,
  unitLabel = 'pts',
  phoneAlertsEnabled = true,
  title = 'Top 5 du classement',
  subtitle,
}) => {
  const topFive = items.slice(0, 5);
  const myIndex = items.findIndex((item) => item.id === currentUserId || item.isCurrentUser);
  const myRank = myIndex >= 0 ? myIndex + 1 : 0;
  const me = myIndex >= 0 ? items[myIndex] : null;
  const isOutsideTop5 = myRank > 5 && me !== null;

  const fifthScore = topFive[4]?.score ?? 0;
  const gapToTop5 = me ? Math.max(0, fifthScore - me.score) : 0;

  // Adjacent positions around the player when outside Top 5
  const nearbyIndices = isOutsideTop5
    ? [myIndex - 1, myIndex, myIndex + 1].filter((i) => i >= 5 && i < items.length)
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs sm:text-sm font-display font-bold text-white">{title}</p>
        {subtitle && <span className="text-[11px] text-sky-200">{subtitle}</span>}
      </div>

      {/* Top 5 Players */}
      <div className="divide-y divide-sky-300/10 rounded-xl bg-[#0d1930] border border-sky-300/15 px-3.5">
        {topFive.map((item, idx) => {
          const isMe = item.id === currentUserId || item.isCurrentUser;
          return (
            <div
              key={item.id}
              className={`py-2.5 flex items-center justify-between gap-3 ${
                isMe ? 'text-emerald-300' : 'text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono-nums text-xs font-bold text-amber-300 w-6 shrink-0 flex items-center justify-center">
                  {idx === 0 ? <Crown className="w-4 h-4 text-amber-300" /> : `${idx + 1}.`}
                </span>
                <PlayerAvatar
                  avatarId={item.avatarId}
                  jerseyNumber={item.jerseyNumber}
                  photoUrl={item.photoUrl}
                  size="sm"
                  className="w-8 h-8 text-[10px]"
                />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold truncate">
                    {item.username} {isMe ? '(Vous)' : ''}
                  </p>
                  <p className="text-[11px] text-slate-300 font-mono-nums truncate">
                    {item.subtitle}
                    {item.deltaLabel ? ` · ${item.deltaLabel}` : ''}
                  </p>
                </div>
              </div>

              <span className="font-mono-nums text-xs sm:text-sm font-bold text-white shrink-0">
                {item.score} {unitLabel}
              </span>
            </div>
          );
        })}
      </div>

      {/* Personal Rank & Adjacent Positions Sent Directly for Players Outside Top 5 */}
      {isOutsideTop5 && me && (
        <div className="rounded-xl bg-sky-500/15 border border-sky-400/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-200">
              <Smartphone className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="text-xs font-bold text-white">
                {phoneAlertsEnabled
                  ? 'Votre position reçue sur votre téléphone'
                  : 'Votre position hors Top 5'}
              </span>
            </div>
            <span className="font-mono-nums text-xs font-bold text-emerald-300">
              Rang #{myRank} / {items.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
            <span>
              Score : <strong className="font-mono-nums text-white">{me.score} {unitLabel}</strong>
              {me.deltaLabel ? ` (${me.deltaLabel})` : ''}
            </span>
            <span className="font-mono-nums text-amber-300">
              À {gapToTop5} {unitLabel} du Top 5
            </span>
          </div>

          {/* Nearby Positions */}
          <div className="divide-y divide-sky-300/15 rounded-lg bg-[#0d1930]/90 border border-sky-300/20 px-3">
            {nearbyIndices.map((idx) => {
              const row = items[idx];
              const isMe = row.id === currentUserId || row.isCurrentUser;
              return (
                <div
                  key={row.id}
                  className={`py-2 flex items-center justify-between gap-2.5 ${
                    isMe ? 'text-emerald-300 font-semibold' : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-nums text-xs font-bold w-6 shrink-0">
                      #{idx + 1}
                    </span>
                    <PlayerAvatar
                      avatarId={row.avatarId}
                      jerseyNumber={row.jerseyNumber}
                      photoUrl={row.photoUrl}
                      size="sm"
                      className="w-6 h-6 text-[10px]"
                    />
                    <span className="text-xs truncate">
                      {row.username} {isMe ? '(Vous)' : ''}
                    </span>
                  </div>
                  <span className="font-mono-nums text-xs font-bold shrink-0">
                    {row.score} {unitLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
