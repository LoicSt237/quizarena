import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Crown, Home, RotateCcw, Share2, Shield, Trophy } from 'lucide-react';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { useApp } from '../context/AppContext';
import { POPULAR_CLUBS } from '../data/categories';
import { roomApi } from '../services/arenaApi';
import { computeTeamStandings } from '../services/gameEngine';
import { ensureSocketConnected } from '../services/socketClient';
import { LobbyPlayer, MatchResultSummary } from '../types/game';
import { playVictoryFanfare, playWhistleSound } from '../utils/soundEffects';

function playerToFCCard(p: LobbyPlayer, clubName: string) {
  return buildUserFCCard({
    username: p.username,
    avatarId: p.avatarId,
    jerseyNumber: p.jerseyNumber,
    favoriteClub: clubName,
    customPhotoUrl: p.photoUrl,
    level: p.level,
    xp: p.score,
    stats: {
      matchesPlayed: 5,
      wins: p.isHost ? 3 : 2,
      totalAnswered: 10,
      totalCorrect: Math.max(4, p.correctCount),
      bestStreak: Math.max(2, p.streak),
      highestScore: p.score,
      fastAnswers: Math.min(8, p.correctCount),
      categoryCorrect: {},
      categoryPlayed: {},
      categoryBestScore: {},
    },
  });
}

export const VictoryPage: React.FC = () => {
  const { code = '' } = useParams();
  const upperCode = code.trim().toUpperCase();
  const navigate = useNavigate();
  const { user, isAuthReady, preferences } = useApp();

  const [summary, setSummary] = useState<MatchResultSummary | null>(() =>
    roomApi.getCachedResult(upperCode),
  );
  const [rematching, setRematching] = useState(false);

  useEffect(() => {
    if (!isAuthReady || !upperCode) return;
    const cached = roomApi.getCachedResult(upperCode);
    if (cached) {
      setSummary(cached);
      return;
    }
    let active = true;
    roomApi
      .fetchMatchResult(upperCode)
      .then((fetched) => {
        if (active) setSummary(fetched);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [upperCode, isAuthReady]);

  useEffect(() => {
    playVictoryFanfare(preferences.soundEnabled);
    if (!preferences.reducedMotion) {
      confetti({
        particleCount: 95,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#FBBF24', '#10B981', '#38BDF8', '#A78BFA'],
      });
    }
  }, [preferences.soundEnabled, preferences.reducedMotion]);

  const top3 = summary?.standings.slice(0, 3) ?? [];
  const winner = top3[0];
  const second = top3[1];
  const third = top3[2];

  const activeTeams =
    summary?.config.isTeamMode && summary.config.teams?.length ? summary.config.teams : null;
  const teamStandings =
    summary && activeTeams ? computeTeamStandings(summary.standings, activeTeams) : [];
  const winningTeam = teamStandings[0] ?? null;

  const handleRematch = async () => {
    if (rematching) return;
    setRematching(true);
    playWhistleSound(preferences.soundEnabled);
    if (summary) {
      try {
        const socket = await ensureSocketConnected();
        await new Promise<void>((resolve, reject) => {
          socket.emit('room:rematch', { code: summary.roomCode }, (ack?: { ok: boolean; error?: string }) => {
            if (ack && !ack.ok) reject(new Error(ack.error || 'Revanche impossible'));
            else resolve();
          });
        });
        navigate(summary.mode === 'solo' ? `/game/${summary.roomCode}` : `/lobby/${summary.roomCode}`);
        return;
      } catch {
        try {
          const reset = await roomApi.resetRoomForRematch(summary.roomCode);
          navigate(reset.config.mode === 'solo' ? `/game/${reset.code}` : `/lobby/${reset.code}`);
          return;
        } catch {
          // fallback to create
        }
      } finally {
        setRematching(false);
      }
    }
    setRematching(false);
    navigate('/create');
  };

  const handleShare = async () => {
    const text = winningTeam
      ? `L’équipe ${winningTeam.team.name} a remporté l’arène QuizArena Football avec ${winningTeam.totalScore} points !`
      : winner
        ? `${winner.username} a remporté le match QuizArena Football avec ${winner.score} points !`
        : 'Je viens de soulever le trophée sur QuizArena Football !';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'QuizArena Football', text, url: window.location.origin });
      } catch {
        // ignore
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Luminous Champions Podium Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-300/35 bg-[#152544] shadow-2xl">
        <img
          src="/src/assets/images/stadium_hero_arena_1797576298587.jpg"
          alt="Cérémonie de victoire au stade"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d1930]/75 via-[#152544]/75 to-[#0d1930]/95" />

        <div className="relative z-10 p-6 sm:p-10 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-300">
            <Crown className="w-4 h-4" />
            <span>
              {winningTeam
                ? 'Cérémonie des Champions · Coupe par Équipes'
                : 'Cérémonie des Champions · Podium FC'}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-2">
            {winningTeam
              ? `L’équipe ${winningTeam.team.name} soulève la coupe !`
              : winner
                ? `${winner.username} soulève la coupe !`
                : 'Champion de l’Arène !'}
          </h1>
          {winningTeam ? (
            <p className="text-sm sm:text-base text-sky-100 mt-1.5 font-mono-nums">
              {winningTeam.totalScore} points cumulés · {winningTeam.correctCount} bonnes réponses
              {winningTeam.mvp ? ` · MVP : ${winningTeam.mvp.username}` : ''}
            </p>
          ) : (
            winner && (
              <p className="text-sm sm:text-base text-sky-100 mt-1.5 font-mono-nums">
                {winner.score} points · {winner.correctCount} bonnes réponses
              </p>
            )
          )}

          {/* Team Podium Strip */}
          {teamStandings.length > 0 && (
            <div className="mt-6 w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left">
              {teamStandings.map((ts, tIdx) => (
                <div
                  key={ts.team.id}
                  className={`rounded-xl border p-3.5 bg-[#0d1930]/85 ${
                    tIdx === 0 ? 'border-amber-300/70' : 'border-sky-300/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: ts.team.colorHex }}
                      />
                      <span className="text-xs font-bold text-white truncate">
                        {tIdx + 1}e · {ts.team.name}
                      </span>
                    </div>
                    <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  </div>
                  <p className="font-mono-nums text-lg font-bold text-emerald-300 mt-1">
                    {ts.totalScore} pts
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {ts.memberCount} joueurs · MVP {ts.mvp?.username ?? '-'}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Visual 3-Step Podium with FC 26/27 Player Cards */}
          <div className="mt-8 w-full max-w-3xl grid grid-cols-1 sm:grid-cols-3 items-end gap-5">
            {/* 2nd Place */}
            <div className="order-2 sm:order-1 flex flex-col items-center">
              {second && (
                <>
                  <PlayerCardFC
                    card={playerToFCCard(
                      second,
                      second.id === user.id ? user.favoriteClub : POPULAR_CLUBS[1],
                    )}
                    avatarId={second.avatarId}
                    size="md"
                  />
                  <div className="mt-3 w-full rounded-t-xl bg-gradient-to-b from-slate-300/30 to-[#1c3158] border border-slate-300/40 py-3 px-4">
                    <p className="font-display text-sm font-bold text-slate-200">2e · Argent</p>
                    <p className="font-mono-nums text-xs text-slate-300">{second.score} pts</p>
                  </div>
                </>
              )}
            </div>

            {/* 1st Place Center */}
            <div className="order-1 sm:order-2 flex flex-col items-center">
              <div className="mb-3 inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-300/60 text-amber-300 shadow-lg shadow-amber-400/20">
                <Trophy className="w-8 h-8" />
              </div>
              {winner && (
                <>
                  <PlayerCardFC
                    card={playerToFCCard(
                      winner,
                      winner.id === user.id ? user.favoriteClub : POPULAR_CLUBS[0],
                    )}
                    avatarId={winner.avatarId}
                    size="lg"
                  />
                  <div className="mt-3 w-full rounded-t-xl bg-gradient-to-b from-amber-400/35 to-[#1c3158] border border-amber-300/60 py-4 px-4">
                    <p className="font-display text-base font-bold text-amber-300">1er · MVP Arène</p>
                    <p className="font-mono-nums text-sm font-bold text-white">{winner.score} pts</p>
                  </div>
                </>
              )}
            </div>

            {/* 3rd Place */}
            <div className="order-3 flex flex-col items-center">
              {third && (
                <>
                  <PlayerCardFC
                    card={playerToFCCard(
                      third,
                      third.id === user.id ? user.favoriteClub : POPULAR_CLUBS[2],
                    )}
                    avatarId={third.avatarId}
                    size="md"
                  />
                  <div className="mt-3 w-full rounded-t-xl bg-gradient-to-b from-amber-700/35 to-[#1c3158] border border-amber-600/45 py-2.5 px-4">
                    <p className="font-display text-sm font-bold text-amber-200">3e · Bronze</p>
                    <p className="font-mono-nums text-xs text-slate-300">{third.score} pts</p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="min-h-[46px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-5 py-2.5 flex items-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Partager</span>
            </button>
            <button
              type="button"
              disabled={rematching}
              onClick={() => void handleRematch()}
              className="min-h-[46px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 font-bold text-sm px-5 py-2.5 flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{rematching ? 'Relance...' : 'Rejouer'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="min-h-[46px] rounded-xl border border-sky-300/30 hover:border-white text-white font-semibold text-sm px-5 py-2.5 flex items-center gap-2 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Accueil</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
