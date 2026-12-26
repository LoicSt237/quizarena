import React, { useState } from 'react';
import { AVATAR_OPTIONS } from '../../data/categories';
import { getClubLogoUrl } from '../../data/clubs';
import {
  CardRarity,
  FootballPlayerCardData,
  PlayerPosition,
  RENDERZ_BACKGROUNDS,
} from '../../data/playerCards';
import { AvatarStyleId, UserProfile } from '../../types/game';

interface PlayerCardFCProps {
  card: FootballPlayerCardData;
  size?: 'sm' | 'md' | 'lg';
  avatarId?: AvatarStyleId;
  className?: string;
}

export function buildUserFCCard(
  params: Pick<
    UserProfile,
    'username' | 'avatarId' | 'jerseyNumber' | 'favoriteClub' | 'level' | 'xp' | 'stats' | 'customPhotoUrl'
  >,
): FootballPlayerCardData {
  const acc =
    params.stats.totalAnswered > 0
      ? Math.round((params.stats.totalCorrect / params.stats.totalAnswered) * 100)
      : 78;
  const ovr = Math.min(99, 78 + params.level + Math.floor(params.stats.wins * 0.6));
  const rarity: CardRarity =
    ovr >= 94 ? 'icon' : ovr >= 89 ? 'toty' : ovr >= 84 ? 'hero' : 'gold';

  const avatarMeta = AVATAR_OPTIONS.find((a) => a.id === params.avatarId) || AVATAR_OPTIONS[0];
  const posMap: Record<AvatarStyleId, PlayerPosition> = {
    'striker-emerald': 'BU',
    'playmaker-blue': 'MOC',
    'keeper-violet': 'G',
    'captain-gold': 'MC',
    'lion-crimson': 'AD',
    'maestro-cyan': 'MDC',
  };

  const clubName = params.favoriteClub || 'Real Madrid';

  return {
    name: params.username,
    shortName: params.username.toUpperCase().slice(0, 12),
    ovr,
    position: posMap[params.avatarId] || 'BU',
    nationFlag: '⚽',
    nationCode: avatarMeta.role.slice(0, 3).toUpperCase(),
    club: clubName,
    clubLogoUrl: getClubLogoUrl(clubName),
    photoUrl: params.customPhotoUrl,
    jerseyNumber: params.jerseyNumber || 10,
    rarity,
    stats: {
      vit: Math.min(99, 76 + params.stats.fastAnswers * 2 + params.level),
      tir: Math.min(99, Math.max(75, acc)),
      pas: Math.min(99, 74 + Math.min(20, params.stats.totalCorrect)),
      dri: Math.min(99, 75 + params.stats.bestStreak * 3),
      def: Math.min(99, 70 + params.stats.matchesPlayed * 2),
      phy: Math.min(99, 74 + Math.floor(params.xp / 250)),
    },
  };
}

export const PlayerCardFC: React.FC<PlayerCardFCProps> = ({
  card,
  size = 'md',
  avatarId = 'playmaker-blue',
  className = '',
}) => {
  const [cutoutErr, setCutoutErr] = useState(false);
  const [photoErr, setPhotoErr] = useState(false);
  const [flagErr, setFlagErr] = useState(false);
  const [clubErr, setClubErr] = useState(false);
  const [leagueErr, setLeagueErr] = useState(false);

  const rz = card.renderz;
  const fallbackStyle = RENDERZ_BACKGROUNDS[card.rarity] || RENDERZ_BACKGROUNDS.gold;
  const avatarTheme = AVATAR_OPTIONS.find((a) => a.id === avatarId);

  const bgUrl = rz?.bgUrl || fallbackStyle.bgUrl;
  const textColor = rz?.textColor || fallbackStyle.textColor;
  const nameColor = rz?.nameColor || fallbackStyle.nameColor;
  const displayOvr = rz?.renderzOvr ?? card.ovr;
  const displayPos = rz?.renderzPos ?? card.position;
  const displayName = (rz?.renderzName || card.shortName).toUpperCase();

  const clubLogo = rz?.clubUrl || card.clubLogoUrl || getClubLogoUrl(card.club);
  const flagLogo = rz?.flagUrl;
  const leagueLogo = rz?.leagueUrl;

  const hasRenderzCutout = Boolean(rz?.cutoutUrl) && !cutoutErr;
  const hasWikiPhoto = !hasRenderzCutout && Boolean(card.photoUrl) && !photoErr;

  // Dimensions match RenderZ's native 256x256 square shield proportions
  const sizeClass =
    size === 'sm'
      ? 'w-[84px] h-[84px]'
      : size === 'lg'
        ? 'w-[236px] h-[236px]'
        : 'w-[184px] h-[184px]';

  const ovrTextClass =
    size === 'sm' ? 'text-[12px]' : size === 'lg' ? 'text-[30px]' : 'text-[24px]';
  const posTextClass =
    size === 'sm' ? 'text-[7px]' : size === 'lg' ? 'text-[14px]' : 'text-[11px]';
  const nameTextClass =
    size === 'sm' ? 'text-[7.5px]' : size === 'lg' ? 'text-[16px]' : 'text-[13px]';
  const badgeSizeClass =
    size === 'sm' ? 'w-2.5 h-2.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <div
      className={`relative aspect-square select-none shrink-0 drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] ${sizeClass} ${className}`}
      title={`${card.name} · ${displayOvr} ${displayPos}`}
    >
      {/* Layer 1: Authentic RenderZ Card Frame Background */}
      <img
        src={bgUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
      />

      {/* Layer 2: Transparent RenderZ Player Cutout OR Wikipedia Studio Portrait OR Custom Jersey */}
      {hasRenderzCutout ? (
        <img
          src={rz!.cutoutUrl}
          alt={card.name}
          referrerPolicy="no-referrer"
          onError={() => setCutoutErr(true)}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      ) : hasWikiPhoto ? (
        <div
          className="absolute left-[31%] top-[14%] w-[46%] h-[49%] rounded-full overflow-hidden border-2 border-white/80 shadow-md bg-slate-900/30 pointer-events-none"
        >
          <img
            src={card.photoUrl}
            alt={card.name}
            referrerPolicy="no-referrer"
            onError={() => setPhotoErr(true)}
            className="w-full h-full object-cover object-top"
          />
        </div>
      ) : (
        <div className="absolute left-[34%] top-[18%] w-[40%] h-[42%] flex items-center justify-center pointer-events-none">
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-md" aria-hidden="true">
            <path
              d="M16 14 L24 10 C27 14 37 14 40 10 L48 14 L56 26 L48 32 L44 26 V54 H20 V26 L16 32 L8 26 Z"
              fill={avatarTheme ? avatarTheme.primary : '#10B981'}
              stroke="#ffffff"
              strokeWidth="2.5"
            />
          </svg>
          <span
            className={`absolute font-display font-bold text-white drop-shadow tabular-nums ${
              size === 'sm' ? 'text-[9px]' : size === 'lg' ? 'text-xl' : 'text-base'
            }`}
          >
            {card.jerseyNumber}
          </span>
        </div>
      )}

      {/* Layer 3: RenderZ OVR + Position (Top-Left Shield Column) */}
      <div
        className="absolute left-[14%] top-[9%] w-[26%] flex flex-col items-center leading-none pointer-events-none"
        style={{ color: textColor }}
      >
        <span className={`font-display font-extrabold tracking-tight tabular-nums ${ovrTextClass}`}>
          {displayOvr}
        </span>
        <span className={`font-display font-bold uppercase tracking-tight mt-0.5 ${posTextClass}`}>
          {displayPos}
        </span>
      </div>

      {/* Layer 4: RenderZ Card Nameplate */}
      <div
        className="absolute left-[16%] right-[16%] top-[66%] text-center leading-none pointer-events-none"
        style={{ color: nameColor }}
      >
        <p className={`font-display font-extrabold tracking-wide truncate ${nameTextClass}`}>
          {displayName}
        </p>
      </div>

      {/* Layer 5: RenderZ Bottom Crest Trio (Nation Flag + League + Club Crest) */}
      <div className="absolute left-[22%] right-[22%] top-[74.5%] flex items-center justify-center gap-1.5 sm:gap-2 pointer-events-none">
        {flagLogo && !flagErr ? (
          <img
            src={flagLogo}
            alt={card.nationCode}
            referrerPolicy="no-referrer"
            onError={() => setFlagErr(true)}
            className={`${badgeSizeClass} object-contain rounded-[2px]`}
          />
        ) : (
          <span className={size === 'sm' ? 'text-[8px] leading-none' : 'text-xs leading-none'}>
            {card.nationFlag}
          </span>
        )}

        {leagueLogo && !leagueErr && (
          <img
            src={leagueLogo}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setLeagueErr(true)}
            className={`${badgeSizeClass} object-contain`}
          />
        )}

        {clubLogo && !clubErr && (
          <img
            src={clubLogo}
            alt={card.club}
            referrerPolicy="no-referrer"
            onError={() => setClubErr(true)}
            className={`${badgeSizeClass} object-contain`}
          />
        )}
      </div>
    </div>
  );
};
