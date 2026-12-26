import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Home,
  RotateCcw,
  Shield,
  Trophy,
  XCircle,
} from 'lucide-react';
import { ClubCrest } from '../components/ui/ClubCrest';
import { CompetitionCrest, NationBanner } from '../components/ui/NationBanner';
import { PlayerCardFC } from '../components/ui/PlayerCardFC';
import { TopFiveStandings } from '../components/ui/TopFiveStandings';
import { useApp } from '../context/AppContext';
import { findClubAsset } from '../data/clubs';
import { findCompetitionAsset, findNationAsset } from '../data/nations';
import { findPlayerCardForText } from '../data/playerCards';
import { roomApi } from '../services/arenaApi';
import { calculateLevelFromXp, computeTeamStandings } from '../services/gameEngine';
import { ensureSocketConnected } from '../services/socketClient';
import { MatchResultSummary } from '../types/game';
import { playWhistleSound } from '../utils/soundEffects';

export const ResultsPage: React.FC = () => {
  const { code = '' } = useParams();
  const upperCode = code.trim().toUpperCase();
  const navigate = useNavigate();
  const { user, isAuthReady, preferences } = useApp();

  const [summary, setSummary] = useState<MatchResultSummary | null>(() =>
    roomApi.getCachedResult(upperCode),
  );
  const [loading, setLoading] = useState(!summary);
  const [rematching, setRematching] = useState(false);

  useEffect(() => {
    if (!isAuthReady || !upperCode) return;
    let active = true;
    const cached = roomApi.getCachedResult(upperCode);
    if (cached) {
      setSummary(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    roomApi
      .fetchMatchResult(upperCode)
      .then((fetched) => {
        if (active) setSummary(fetched);
      })
      .catch(() => {
        if (active) setSummary(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [upperCode, isAuthReady]);

  if (loading && !summary) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-white">
        Chargement des résultats officiels...
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Aucun résultat disponible</h1>
        <button
          type="button"
          onClick={() => navigate('/play')}
          className="mt-6 rounded-xl bg-emerald-400 text-slate-950 font-bold px-6 py-3 min-h-[46px]"
        >
          Lancer une nouvelle partie
        </button>
      </div>
    );
  }

  const isSpectator = Boolean(
    summary.config.moderatorSpectator &&
      !summary.standings.some((p) => p.id === summary.localPlayerId),
  );
  const localStanding =
    summary.standings.find((p) => p.id === summary.localPlayerId) || summary.standings[0];
  const rank = summary.standings.findIndex((p) => p.id === summary.localPlayerId) + 1 || 1;
  const correctCount = summary.reviews.filter((r) => r.isCorrect).length;
  const accuracy = Math.round((correctCount / Math.max(1, summary.reviews.length)) * 100);
  const avgSec = (
    summary.reviews.reduce((acc, r) => acc + r.timeTakenMs, 0) /
    Math.max(1, summary.reviews.length) /
    1000
  ).toFixed(1);
  const lvlInfo = calculateLevelFromXp(user.xp);

  const activeTeams =
    summary.config.isTeamMode && summary.config.teams?.length ? summary.config.teams : null;
  const teamStandings = activeTeams ? computeTeamStandings(summary.standings, activeTeams) : [];
  const winningTeam = teamStandings[0] ?? null;
  const getTeamById = (teamId?: string) => activeTeams?.find((t) => t.id === teamId);

  const handleRematch = async () => {
    if (rematching) return;
    setRematching(true);
    playWhistleSound(preferences.soundEnabled);
    try {
      const socket = await ensureSocketConnected();
      await new Promise<void>((resolve, reject) => {
        socket.emit('room:rematch', { code: summary.roomCode }, (ack?: { ok: boolean; error?: string }) => {
          if (ack && !ack.ok) reject(new Error(ack.error || 'Revanche impossible'));
          else resolve();
        });
      });
      if (summary.mode === 'solo') navigate(`/game/${summary.roomCode}`);
      else navigate(`/lobby/${summary.roomCode}`);
    } catch {
      try {
        const reset = await roomApi.resetRoomForRematch(summary.roomCode);
        navigate(reset.config.mode === 'solo' ? `/game/${reset.code}` : `/lobby/${reset.code}`);
      } catch {
        navigate('/create');
      }
    } finally {
      setRematching(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            Coup de sifflet final · {summary.config.roomName}
            {activeTeams ? ` · Mode ${activeTeams.length} équipes` : ''}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            {winningTeam
              ? `Victoire de l’équipe ${winningTeam.team.name} !`
              : isSpectator
                ? 'Session Arbitre Modérateur terminée !'
                : summary.mode === 'multiplayer'
                  ? rank === 1
                    ? 'Victoire dans l’Arène !'
                    : `Vous terminez ${rank}e sur ${summary.standings.length}`
                  : `${correctCount} / ${summary.reviews.length} bonnes réponses`}
          </h1>
          <p className="text-sm text-slate-300 mt-1 font-mono-nums">
            +{summary.xpEarned} XP gagnés · Niveau {lvlInfo.level} ({lvlInfo.progressPercent}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/victory/${summary.roomCode}`)}
            className="min-h-[48px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm px-5 py-3 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Trophy className="w-4 h-4" />
            <span>Podium & Cartes FC</span>
          </button>

          <button
            type="button"
            disabled={rematching}
            onClick={() => void handleRematch()}
            className="min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 font-bold text-sm px-5 py-3 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{rematching ? 'Relance...' : 'Rejouer'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/home')}
            className="min-h-[48px] rounded-xl border border-sky-300/25 hover:border-white text-white font-semibold text-sm px-4 py-3 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="w-4 h-4" />
            <span>Accueil</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">
            {isSpectator ? 'Questions animées' : 'Score total'}
          </p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-emerald-300 mt-1">
            {isSpectator ? summary.reviews.length : localStanding?.score ?? 0}
          </p>
        </div>
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">
            {isSpectator ? 'Joueurs actifs' : 'Précision'}
          </p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-white mt-1">
            {isSpectator ? summary.standings.length : `${accuracy}%`}
          </p>
        </div>
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">
            {isSpectator ? 'Meilleur score' : 'Temps moyen'}
          </p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-sky-300 mt-1">
            {isSpectator ? `${summary.standings[0]?.score ?? 0} pts` : `${avgSec}s`}
          </p>
        </div>
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">XP gagnés</p>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-violet-300 mt-1">
            +{summary.xpEarned}
          </p>
        </div>
      </div>

      {/* Team Standings Card */}
      {teamStandings.length > 0 && (
        <div className="rounded-2xl bg-[#152544] border border-emerald-400/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <span>Classement final des équipes</span>
            </h2>
            <span className="text-xs text-slate-300 font-mono-nums">
              {teamStandings.length} équipes engagées
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {teamStandings.map((ts, tIdx) => {
              const isUserTeam = !isSpectator && localStanding?.teamId === ts.team.id;
              return (
                <div
                  key={ts.team.id}
                  className={`rounded-xl border p-4 flex items-center justify-between gap-4 ${
                    tIdx === 0
                      ? 'bg-amber-400/10 border-amber-300/50'
                      : isUserTeam
                        ? 'bg-emerald-500/10 border-emerald-400/50'
                        : 'bg-[#0d1930] border-sky-300/15'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl font-display font-bold text-sm text-slate-950 flex items-center justify-center shrink-0"
                      style={{ backgroundColor: ts.team.colorHex }}
                    >
                      {tIdx + 1}e
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-white truncate">
                        {ts.team.name}
                        {isUserTeam ? ' (Votre équipe)' : ''}
                      </p>
                      <p className="text-xs text-slate-300 font-mono-nums truncate">
                        {ts.memberCount} joueur{ts.memberCount > 1 ? 's' : ''} · {ts.correctCount} exacte
                        {ts.correctCount > 1 ? 's' : ''}
                        {ts.mvp ? ` · MVP : ${ts.mvp.username}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-nums text-lg font-bold text-emerald-300">
                      {ts.totalScore} pts
                    </p>
                    {tIdx === 0 && (
                      <p className="text-[11px] font-semibold text-amber-300">Équipe championne</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {summary.newlyUnlockedBadges.length > 0 && (
        <div className="rounded-2xl bg-amber-400/15 border border-amber-300/50 p-5">
          <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
            <Award className="w-5 h-5" />
            <span>Nouveau(x) badge(s) débloqué(s) !</span>
          </div>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {summary.newlyUnlockedBadges.map((b) => (
              <div key={b.id} className="rounded-xl bg-[#0d1930] border border-amber-300/30 p-3.5">
                <p className="font-semibold text-white text-sm">{b.name}</p>
                <p className="text-xs text-slate-300 mt-1">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
          <TopFiveStandings
            items={summary.standings.map((p) => {
              const pTeam = getTeamById(p.teamId);
              return {
                id: p.id,
                username: p.username,
                avatarId: p.avatarId,
                photoUrl: p.photoUrl,
                jerseyNumber: p.jerseyNumber,
                score: p.score,
                subtitle: `${pTeam ? `${pTeam.name} · ` : ''}${p.correctCount}/${summary.reviews.length} exactes`,
                isCurrentUser: p.id === summary.localPlayerId,
              };
            })}
            currentUserId={summary.localPlayerId}
            phoneAlertsEnabled={preferences.phoneRankAlerts}
            title="Classement individuel · Top 5"
            subtitle={`${summary.standings.length} participant${summary.standings.length > 1 ? 's' : ''}`}
          />
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">
            Débriefing des questions
          </h2>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {summary.reviews.map((rev, i) => {
              const correctText = rev.question.options[rev.question.correctIndex];
              const playerCard = findPlayerCardForText(correctText);
              const clubAsset = !playerCard ? findClubAsset(correctText) : null;
              const nationAsset =
                !playerCard && !clubAsset ? findNationAsset(correctText) : null;
              const compAsset =
                !playerCard && !clubAsset && !nationAsset
                  ? findCompetitionAsset(correctText)
                  : null;
              return (
                <div
                  key={rev.question.id + i}
                  className="rounded-xl bg-[#0d1930] border border-sky-300/15 p-4 flex items-start gap-3.5"
                >
                  {playerCard && <PlayerCardFC card={playerCard} size="sm" />}
                  {!playerCard && clubAsset && <ClubCrest clubName={clubAsset.name} size="md" />}
                  {!playerCard && !clubAsset && nationAsset && (
                    <NationBanner nation={nationAsset} size="sm" />
                  )}
                  {!playerCard && !clubAsset && !nationAsset && compAsset && (
                    <CompetitionCrest competition={compAsset} size="md" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-white">
                        {i + 1}. {rev.question.prompt}
                      </p>
                      {!isSpectator &&
                        (rev.isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        ))}
                    </div>
                    <p className="text-xs text-emerald-300 mt-2">
                      Bonne réponse : {rev.question.options[rev.question.correctIndex]}
                    </p>
                    {!isSpectator && !rev.isCorrect && rev.selectedIndex !== null && (
                      <p className="text-xs text-rose-300 mt-0.5">
                        Votre choix : {rev.question.options[rev.selectedIndex]}
                      </p>
                    )}
                    <p className="text-xs text-slate-300 mt-1.5">{rev.question.explanation}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
