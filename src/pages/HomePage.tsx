import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Gamepad2,
  Play,
  PlusCircle,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PublicRoomSummary, roomApi } from '../services/arenaApi';
import { calculateLevelFromXp } from '../services/gameEngine';
import { playUiClick, playWhistleSound } from '../utils/soundEffects';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthReady, preferences } = useApp();
  const isOnline = useOnlineStatus();

  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const lvlInfo = calculateLevelFromXp(user.xp);
  const userCard = buildUserFCCard(user);

  useEffect(() => {
    let active = true;
    setRoomsLoading(true);
    roomApi
      .getActivePublicRooms()
      .then((list) => {
        if (active) setPublicRooms(list);
      })
      .catch(() => {
        if (active) setPublicRooms([]);
      })
      .finally(() => {
        if (active) setRoomsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthReady]);

  const handleQuickSolo = async () => {
    if (!isOnline) {
      setActionError('Connexion requise pour démarrer une partie sur le serveur.');
      return;
    }
    if (busyAction) return;
    setActionError('');
    setBusyAction('solo');
    try {
      playWhistleSound(preferences.soundEnabled);
      const room = await roomApi.createRoom({
        mode: 'solo',
        roomName: 'Entraînement Rapide',
        categories: [
          'clubs',
          'joueurs',
          'coupe-du-monde',
          'ligue-des-champions',
          'football-camerounais',
        ],
        difficulty: 'mix',
        questionCount: 10,
        timePerQuestion: 15,
        maxPlayers: 1,
      });
      navigate(`/game/${room.code}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible de créer la partie');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDailyChallenge = async () => {
    if (!isOnline) {
      setActionError('Le mode multijoueur nécessite une connexion Internet.');
      return;
    }
    if (busyAction) return;
    setActionError('');
    setBusyAction('challenge');
    try {
      playWhistleSound(preferences.soundEnabled);
      const room = await roomApi.createRoom({
        mode: 'multiplayer',
        roomName: 'Défi CAN & Légendes',
        categories: [
          'can-selections',
          'football-africain',
          'football-camerounais',
          'coupe-du-monde',
        ],
        difficulty: 'moyen',
        questionCount: 10,
        timePerQuestion: 15,
        maxPlayers: 8,
      });
      navigate(`/lobby/${room.code}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible d’ouvrir le salon');
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinPublicRoom = async (code: string) => {
    if (!isOnline) {
      setActionError('Le multijoueur en ligne est indisponible hors connexion.');
      return;
    }
    if (busyAction) return;
    setActionError('');
    setBusyAction(code);
    try {
      playUiClick(preferences.soundEnabled);
      await roomApi.joinRoom(code);
      navigate(`/lobby/${code}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible de rejoindre ce salon');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-8">
      {actionError && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs sm:text-sm text-rose-200">
          {actionError}
        </div>
      )}

      {/* Bright Stadium Broadcast Hero + FC 26/27 Ultimate Card Showcase */}
      <section className="relative rounded-2xl overflow-hidden border border-sky-300/20 bg-[#152544] shadow-2xl">
        <img
          src="/src/assets/images/stadium_hero_arena_1797576298587.jpg"
          alt="Stade QuizArena Football sous les projecteurs"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d1930]/95 via-[#0d1930]/80 to-[#0d1930]/55" />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-emerald-300">
              Saison QuizArena · Cartes FC & Quiz Football · 2 à 20 joueurs
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white mt-2 [text-wrap:balance]">
              Dominez l’arène du quiz football
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
              Débloquez des cartes de joueurs style FC, affrontez vos amis en salon privé et grimpez jusqu’au statut d’Icône.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busyAction === 'solo'}
                onClick={() => void handleQuickSolo()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 font-bold px-5 py-3 min-h-[48px] text-sm transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-emerald-500/20"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{busyAction === 'solo' ? 'Préparation...' : 'Coup d’envoi Solo'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick(preferences.soundEnabled);
                  navigate('/create');
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-5 py-3 min-h-[48px] text-sm transition-colors whitespace-nowrap shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Créer une partie</span>
              </button>
              <PWAInstallButton />
            </div>
          </div>

          {/* Interactive FC 26/27 Player Card Showcase */}
          <div className="flex flex-col items-center lg:items-end shrink-0">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="group transition-transform hover:-translate-y-1 focus:outline-none"
              title="Voir ou personnaliser ma carte joueur"
            >
              <PlayerCardFC card={userCard} avatarId={user.avatarId} size="lg" />
            </button>
            <p className="mt-2.5 text-xs font-medium text-sky-200">
              Votre carte FC · Niveau {lvlInfo.level} ({user.xp} XP)
            </p>
          </div>
        </div>
      </section>

      {/* Player Status & Mode Quick Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/play')}
          className="text-left rounded-2xl bg-[#152544] border border-sky-300/15 hover:border-emerald-400/60 p-5 transition-colors group min-h-[48px]"
        >
          <div className="flex items-center justify-between">
            <Gamepad2 className="w-6 h-6 text-emerald-400" />
            <span className="text-xs font-medium text-slate-300 group-hover:text-emerald-300">
              Solo & Multi
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-white mt-3">Choisir un mode</h2>
          <p className="text-xs text-slate-300 mt-1">
            Entraînement ciblé, salon privé ou code d’invitation.
          </p>
        </button>

        <button
          type="button"
          disabled={busyAction === 'challenge'}
          onClick={() => void handleDailyChallenge()}
          className="text-left rounded-2xl bg-[#152544] border border-sky-300/15 hover:border-sky-400/60 disabled:opacity-60 p-5 transition-colors group min-h-[48px]"
        >
          <div className="flex items-center justify-between">
            <Flame className="w-6 h-6 text-sky-400" />
            <span className="text-xs font-medium text-slate-300 group-hover:text-sky-300">
              10 questions · 15s
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-white mt-3">Défi CAN & Afrique</h2>
          <p className="text-xs text-slate-300 mt-1">
            Ouvrez un match multijoueur instantané sur le football africain.
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/leaderboard')}
          className="text-left rounded-2xl bg-[#152544] border border-sky-300/15 hover:border-amber-400/60 p-5 transition-colors group min-h-[48px]"
        >
          <div className="flex items-center justify-between">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span className="text-xs font-mono-nums text-slate-300">
              {user.stats.wins} victoire{user.stats.wins > 1 ? 's' : ''}
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-white mt-3">Classement Amis</h2>
          <p className="text-xs text-slate-300 mt-1">
            Comparez vos cartes FC, XP, séries et taux de réussite.
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate(user.isGuest ? '/auth' : '/profile')}
          className="text-left rounded-2xl bg-[#152544] border border-sky-300/15 hover:border-emerald-400/60 p-5 transition-colors group min-h-[48px]"
        >
          <div className="flex items-center justify-between">
            <Zap className="w-6 h-6 text-violet-300" />
            <span className="text-xs font-mono-nums text-emerald-300">
              Niveau {lvlInfo.level}
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-white mt-3 truncate">
            {user.isGuest ? 'Compte & Mode Invité' : user.username}
          </h2>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-700/80 overflow-hidden">
            <div
              className="h-full bg-emerald-400"
              style={{ width: `${lvlInfo.progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-300 mt-1.5 font-mono-nums">
            {user.xp} XP · {user.unlockedBadges.length} badge{user.unlockedBadges.length > 1 ? 's' : ''}
          </p>
        </button>
      </section>

      {/* Active Multiplayer Arenas & Featured Categories */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-[#152544] border border-sky-300/15 p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Salons ouverts à rejoindre</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Parties multijoueurs en direct prêtes pour le coup d’envoi
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/play')}
              className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0"
            >
              Entrer un code →
            </button>
          </div>

          <div className="divide-y divide-sky-300/10">
            {roomsLoading ? (
              <p className="py-6 text-xs text-slate-300">Chargement des salons en direct...</p>
            ) : publicRooms.length === 0 ? (
              <div className="py-6 text-xs sm:text-sm text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>Aucun salon en attente pour le moment. Créez le vôtre !</span>
                <button
                  type="button"
                  onClick={() => navigate('/create?mode=multiplayer')}
                  className="rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-3.5 py-2 text-xs self-start sm:self-auto"
                >
                  Ouvrir un salon
                </button>
              </div>
            ) : (
              publicRooms.map((r) => (
                <div key={r.code} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{r.name}</p>
                    <p className="text-xs text-slate-300 mt-0.5 font-mono-nums">
                      Code {r.code} · {r.playerCount}/{r.maxPlayers} joueurs · {r.questionCount} questions
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyAction === r.code}
                    onClick={() => void handleJoinPublicRoom(r.code)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1c3158] hover:bg-emerald-400 hover:text-slate-950 disabled:opacity-60 text-white text-xs font-semibold px-3.5 py-2 min-h-[40px] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{busyAction === r.code ? 'Connexion...' : 'Rejoindre'}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#152544] border border-sky-300/15 p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">13 Thèmes Football</h2>
            <p className="text-xs text-slate-300 mt-1">
              De la Ligue des champions à la CAN et au football camerounais, affrontez-vous avec les cartes FC des stars.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-100">
              <div className="rounded-lg bg-[#1c3158] px-3 py-2.5">Coupes du monde</div>
              <div className="rounded-lg bg-[#1c3158] px-3 py-2.5">Ligue des champions</div>
              <div className="rounded-lg bg-[#1c3158] px-3 py-2.5">CAN & Sélections</div>
              <div className="rounded-lg bg-[#1c3158] px-3 py-2.5">Football camerounais</div>
              <div className="rounded-lg bg-[#1c3158] px-3 py-2.5">Transferts & Mercato</div>
              <div className="rounded-lg bg-[#1c3158] px-3 py-2.5">Entraîneurs & Tactiques</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="mt-6 w-full min-h-[44px] rounded-xl border border-sky-300/25 hover:border-emerald-400 text-sm font-semibold text-white hover:text-emerald-300 transition-colors"
          >
            Explorer les 13 catégories
          </button>
        </div>
      </section>
    </div>
  );
};
