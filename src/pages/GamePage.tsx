import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Lock,
  LogOut,
  PhoneCall,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { AnimatedFCCardReveal } from '../components/ui/AnimatedFCCardReveal';
import { ClubCrest } from '../components/ui/ClubCrest';
import { CompetitionCrest, NationBanner } from '../components/ui/NationBanner';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { PlayerCardFC } from '../components/ui/PlayerCardFC';
import { RankedStandingItem, TopFiveStandings } from '../components/ui/TopFiveStandings';
import { useApp } from '../context/AppContext';
import { FOOTBALL_CATEGORIES } from '../data/categories';
import { findClubAsset } from '../data/clubs';
import {
  COMPETITION_ASSETS,
  NATION_ASSETS,
  findCompetitionAsset,
  findNationAsset,
} from '../data/nations';
import { findPlayerCardForText } from '../data/playerCards';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { roomApi } from '../services/arenaApi';
import { computeTeamStandings } from '../services/gameEngine';
import { ensureSocketConnected, getSocket } from '../services/socketClient';
import { RoomState, SocketGameStatePayload } from '../types/game';
import {
  playGoalSound,
  playTickSound,
  playUiClick,
  playWhistleSound,
  playWrongSound,
} from '../utils/soundEffects';
import { normalizeWhatsAppUrl } from '../utils/whatsapp';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const GamePage: React.FC = () => {
  const { code = '' } = useParams();
  const upperCode = code.trim().toUpperCase();
  const navigate = useNavigate();
  const { user, isAuthReady, preferences, refreshUserProfile } = useApp();
  const isOnline = useOnlineStatus();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [gameState, setGameState] = useState<SocketGameStatePayload | null>(null);
  const [localSelectedIdx, setLocalSelectedIdx] = useState<number | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(15000);
  const [revealSecondsLeft, setRevealSecondsLeft] = useState<number | null>(null);
  const [connectionError, setConnectionError] = useState<string>('');

  const clockOffsetRef = useRef<number>(0);
  const soloStartedRef = useRef<boolean>(false);
  const lastCountdownSoundRef = useRef<number | null>(null);
  const lastRevealedIdxRef = useRef<number | null>(null);
  const lastQuestionIdxRef = useRef<number | null>(null);
  const finishedHandledRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isAuthReady || !upperCode) return;
    if (!isOnline) {
      setConnectionError('Connexion Internet requise pour jouer en temps réel.');
      return;
    }

    let cancelled = false;
    setConnectionError('');
    soloStartedRef.current = false;
    finishedHandledRef.current = false;
    lastCountdownSoundRef.current = null;
    lastRevealedIdxRef.current = null;
    lastQuestionIdxRef.current = null;

    const socket = getSocket();

    const onRoomState = (nextRoom: RoomState) => {
      if (cancelled || nextRoom.code !== upperCode) return;
      setRoom(nextRoom);
      if (
        nextRoom.config.mode === 'solo' &&
        nextRoom.status === 'lobby' &&
        !soloStartedRef.current
      ) {
        soloStartedRef.current = true;
        socket.emit('room:start', { code: upperCode }, (ack?: { ok: boolean; error?: string }) => {
          if (!cancelled && ack && !ack.ok) {
            setConnectionError(ack.error || 'Impossible de démarrer le mode Solo');
          }
        });
      }
    };

    const onGameState = (payload: SocketGameStatePayload) => {
      if (cancelled || payload.roomCode !== upperCode) return;
      clockOffsetRef.current = payload.serverNow - Date.now();
      setGameState(payload);

      if (payload.phase === 'question') {
        if (lastQuestionIdxRef.current !== payload.questionIndex) {
          lastQuestionIdxRef.current = payload.questionIndex;
          setLocalSelectedIdx(payload.mySelectedIndex);
        } else if (payload.mySelectedIndex !== null) {
          setLocalSelectedIdx(payload.mySelectedIndex);
        }
      }

      if (payload.phase === 'countdown') {
        if (lastCountdownSoundRef.current !== payload.countdownValue) {
          lastCountdownSoundRef.current = payload.countdownValue;
          if (payload.countdownValue > 0) {
            playTickSound(preferences.soundEnabled, payload.countdownValue === 1);
          } else {
            playWhistleSound(preferences.soundEnabled);
          }
        }
      }

      if (payload.phase === 'finished' && !finishedHandledRef.current) {
        finishedHandledRef.current = true;
        const finishMatch = async () => {
          if (payload.summary) {
            roomApi.saveLastResult(payload.summary);
          } else {
            try {
              await roomApi.fetchMatchResult(upperCode);
            } catch {
              // ignore
            }
          }
          await refreshUserProfile();
          if (!cancelled) {
            navigate(`/results/${upperCode}`, { replace: true });
          }
        };
        void finishMatch();
      }
    };

    socket.on('room:state', onRoomState);
    socket.on('game:state', onGameState);

    ensureSocketConnected()
      .then((connectedSocket) => {
        if (cancelled) return;
        connectedSocket.emit(
          'room:sync',
          { code: upperCode },
          async (ack?: { ok: boolean; error?: string }) => {
            if (cancelled) return;
            if (ack && !ack.ok) {
              setConnectionError(ack.error || 'Erreur de synchronisation avec le salon');
              return;
            }
            try {
              const fetchedRoom = await roomApi.getRoom(upperCode);
              if (cancelled) return;
              setRoom(fetchedRoom);
              if (
                fetchedRoom.config.mode === 'solo' &&
                fetchedRoom.status === 'lobby' &&
                !soloStartedRef.current
              ) {
                soloStartedRef.current = true;
                connectedSocket.emit('room:start', { code: upperCode });
              }
            } catch (err) {
              if (!cancelled) {
                setConnectionError(err instanceof Error ? err.message : 'Salon introuvable');
              }
            }
          },
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setConnectionError(err instanceof Error ? err.message : 'Connexion Socket.IO impossible');
        }
      });

    return () => {
      cancelled = true;
      socket.off('room:state', onRoomState);
      socket.off('game:state', onGameState);
    };
  }, [upperCode, isAuthReady, isOnline, navigate, preferences.soundEnabled, refreshUserProfile]);

  // Synchronized Question Timer
  useEffect(() => {
    if (!gameState || gameState.phase !== 'question') return;
    const updateTimer = () => {
      const approxServerNow = Date.now() + clockOffsetRef.current;
      const elapsed = approxServerNow - gameState.questionStartedAt;
      const remaining = Math.max(0, gameState.questionDurationMs - elapsed);
      setTimeLeftMs(remaining);
    };
    updateTimer();
    const interval = window.setInterval(updateTimer, 60);
    return () => window.clearInterval(interval);
  }, [gameState]);

  // Synchronized Reveal Auto-Advance Timer (Multiplayer)
  useEffect(() => {
    const nextAdvanceAt = gameState?.reveal?.nextAdvanceAt;
    if (!gameState || gameState.phase !== 'reveal' || !nextAdvanceAt) {
      setRevealSecondsLeft(null);
      return;
    }
    const updateReveal = () => {
      const approxServerNow = Date.now() + clockOffsetRef.current;
      const left = Math.max(0, Math.ceil((nextAdvanceAt - approxServerNow) / 1000));
      setRevealSecondsLeft(left);
    };
    updateReveal();
    const interval = window.setInterval(updateReveal, 200);
    return () => window.clearInterval(interval);
  }, [gameState]);

  const isModeratorSpectator = Boolean(
    room?.config.moderatorSpectator && room.hostId === user.id,
  );
  const isHost = room?.hostId === user.id;

  // Reveal Sound, Confetti & Mobile Outside-Top-5 Alert (once per questionIndex)
  useEffect(() => {
    if (!gameState || !room || gameState.phase !== 'reveal' || !gameState.reveal) return;
    if (lastRevealedIdxRef.current === gameState.questionIndex) return;
    lastRevealedIdxRef.current = gameState.questionIndex;

    const spectatorHostId = room.config.moderatorSpectator ? room.hostId : null;
    const activeUpdated = gameState.standings.filter((p) => p.id !== spectatorHostId);
    const localPlayer = activeUpdated.find((p) => p.id === user.id);

    if (isModeratorSpectator) {
      playTickSound(preferences.soundEnabled, true);
    } else if (localPlayer?.lastAnswerCorrect) {
      playGoalSound(preferences.soundEnabled);
      if (!preferences.reducedMotion) {
        confetti({
          particleCount: 55,
          spread: 75,
          origin: { y: 0.72 },
          colors: ['#10B981', '#38BDF8', '#FBBF24'],
        });
      }
    } else {
      playWrongSound(preferences.soundEnabled);
    }

    if (
      !isModeratorSpectator &&
      room.config.mode === 'multiplayer' &&
      preferences.phoneRankAlerts
    ) {
      const rankPos = activeUpdated.findIndex((p) => p.id === user.id) + 1;
      if (rankPos > 5 && localPlayer) {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([70, 40, 70]);
          } catch {
            // ignore
          }
        }
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification('QuizArena Football · Votre classement', {
              body: `Vous êtes ${rankPos}e sur ${activeUpdated.length} avec ${localPlayer.score} pts`,
              icon: '/icons/icon-192.png',
            });
          } catch {
            // ignore
          }
        }
      }
    }
  }, [gameState, room, user.id, isModeratorSpectator, preferences.soundEnabled, preferences.reducedMotion, preferences.phoneRankAlerts]);

  const handleAnswerSubmit = (optionIdx: number) => {
    if (
      isModeratorSpectator ||
      !gameState ||
      gameState.phase !== 'question' ||
      localSelectedIdx !== null
    ) {
      return;
    }

    setLocalSelectedIdx(optionIdx);
    playUiClick(preferences.soundEnabled);

    const socket = getSocket();
    socket.emit(
      'game:submit_answer',
      {
        code: upperCode,
        questionIndex: gameState.questionIndex,
        selectedIndex: optionIdx,
      },
      (ack?: { ok: boolean; error?: string }) => {
        if (ack && !ack.ok && ack.error) {
          setConnectionError(ack.error);
        }
      },
    );
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        isModeratorSpectator ||
        !gameState ||
        gameState.phase !== 'question' ||
        localSelectedIdx !== null
      ) {
        return;
      }
      const key = e.key.toUpperCase();
      if (key === '1' || key === 'A') handleAnswerSubmit(0);
      else if (key === '2' || key === 'B') handleAnswerSubmit(1);
      else if (key === '3' || key === 'C') handleAnswerSubmit(2);
      else if (key === '4' || key === 'D') handleAnswerSubmit(3);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.phase, gameState?.questionIndex, localSelectedIdx, isModeratorSpectator]);

  const handleNextQuestion = () => {
    if (!room || !gameState) return;
    if (room.config.mode !== 'solo' && !isHost) return;
    const socket = getSocket();
    socket.emit(
      'game:next_question',
      { code: upperCode },
      (ack?: { ok: boolean; error?: string }) => {
        if (ack && !ack.ok && ack.error) {
          setConnectionError(ack.error);
        }
      },
    );
  };

  const handleQuitMatch = () => {
    const socket = getSocket();
    if (socket.connected) {
      socket.emit('room:leave', { code: upperCode });
    }
    navigate('/play');
  };

  if (connectionError && !gameState) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0d1930] px-4 text-center">
        <div className="max-w-md rounded-2xl bg-[#152544] border border-rose-400/40 p-6 space-y-4">
          <h1 className="font-display text-xl font-bold text-white">Connexion interrompue</h1>
          <p className="text-sm text-rose-200">{connectionError}</p>
          <button
            type="button"
            onClick={() => navigate('/play')}
            className="min-h-[46px] rounded-xl bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 text-sm"
          >
            Retour aux modes de jeu
          </button>
        </div>
      </div>
    );
  }

  if (!room || !gameState || gameState.phase === 'lobby' || gameState.phase === 'finished') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d1930] text-white">
        Synchronisation de la rencontre en cours...
      </div>
    );
  }

  if (gameState.phase === 'countdown') {
    const label = gameState.countdownValue > 0 ? String(gameState.countdownValue) : 'COUP D’ENVOI !';
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#0d1930] px-4 overflow-hidden">
        <img
          src="/src/assets/images/stadium_hero_arena_1797576298587.jpg"
          alt="Stade illuminé"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-[#0d1930]/70" />

        <div className="relative z-10 flex flex-col items-center text-center">
          <p className="text-xs sm:text-sm font-semibold text-emerald-300 tracking-wide mb-6">
            {room.config.roomName} · {gameState.totalQuestions} questions
            {room.config.isTeamMode && room.config.teams
              ? ` · ${room.config.teams.length} équipes`
              : ''}
          </p>

          <motion.div
            key={label}
            initial={preferences.reducedMotion ? { opacity: 1 } : { scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.28 }}
            className="w-48 h-48 sm:w-56 sm:h-56 rounded-full border-4 border-emerald-400/70 bg-[#152544]/95 shadow-[0_0_60px_rgba(16,185,129,0.35)] flex items-center justify-center"
          >
            <span
              className={`font-display font-bold tracking-tight ${
                gameState.countdownValue > 0
                  ? 'text-7xl sm:text-8xl text-white'
                  : 'text-2xl sm:text-3xl text-emerald-300 px-4'
              }`}
            >
              {label}
            </span>
          </motion.div>

          <p className="text-sm text-slate-200 mt-6">
            {isModeratorSpectator
              ? 'Vous supervisez cette rencontre en mode Arbitre Modérateur.'
              : 'Répondez vite pour décrocher le bonus de vitesse !'}
          </p>
        </div>
      </div>
    );
  }

  const currentQuestion = gameState.question;
  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d1930] text-white">
        Chargement de la question...
      </div>
    );
  }

  const players = gameState.standings;
  const competitivePlayers = players.filter(
    (p) => !(room.config.moderatorSpectator && p.id === room.hostId),
  );
  const sortedStandings = [...competitivePlayers].sort((a, b) => b.score - a.score);
  const localPlayer = players.find((p) => p.id === user.id) || players[0];
  const localRank = sortedStandings.findIndex((p) => p.id === user.id) + 1;
  const totalMs = gameState.questionDurationMs || room.config.timePerQuestion * 1000;
  const progressRatio = Math.max(0, Math.min(1, timeLeftMs / totalMs));
  const secondsDisplay = Math.ceil(timeLeftMs / 1000);
  const answeredCount = competitivePlayers.filter((p) => p.hasAnsweredCurrent).length;
  const catInfo = FOOTBALL_CATEGORIES.find((c) => c.id === currentQuestion.category);
  const selectedIdx = gameState.mySelectedIndex ?? localSelectedIdx;
  const reveal = gameState.reveal;
  const phase = gameState.phase;
  const lastPointsEarned = localPlayer?.lastQuestionPoints ?? 0;

  const activeTeams = room.config.isTeamMode && room.config.teams ? room.config.teams : null;
  const teamStandings = activeTeams ? computeTeamStandings(competitivePlayers, activeTeams) : [];
  const getTeamById = (teamId?: string) => activeTeams?.find((t) => t.id === teamId);

  // Detect Player Card, Club Crest, National Selection Banner or Competition Crest ONLY when revealed
  const correctOptionText =
    phase === 'reveal' && reveal ? currentQuestion.options[reveal.correctIndex] : '';
  const revealPlayerCard =
    phase === 'reveal' && reveal
      ? findPlayerCardForText(correctOptionText) || findPlayerCardForText(reveal.explanation)
      : null;
  const revealClubAsset =
    phase === 'reveal' && !revealPlayerCard ? findClubAsset(correctOptionText) : null;
  const revealNationAsset =
    phase === 'reveal' && !revealPlayerCard && !revealClubAsset
      ? findNationAsset(correctOptionText) || findNationAsset(currentQuestion.prompt)
      : null;
  const revealCompAsset =
    phase === 'reveal' && !revealPlayerCard && !revealClubAsset && !revealNationAsset
      ? findCompetitionAsset(correctOptionText) || findCompetitionAsset(currentQuestion.prompt)
      : null;

  // Question category / context banner or competition emblem
  const contextNation =
    currentQuestion.category === 'football-camerounais'
      ? NATION_ASSETS.find((n) => n.id === 'cameroun') ?? null
      : findNationAsset(currentQuestion.prompt);
  const contextCompetition =
    currentQuestion.category === 'coupe-du-monde'
      ? COMPETITION_ASSETS.find((c) => c.id === 'coupe-du-monde') ?? null
      : currentQuestion.category === 'ligue-des-champions'
        ? COMPETITION_ASSETS.find((c) => c.id === 'uefa-ucl') ?? null
        : currentQuestion.category === 'can-selections' ||
            currentQuestion.category === 'football-africain'
          ? COMPETITION_ASSETS.find((c) => c.id === 'caf-can') ?? null
          : findCompetitionAsset(currentQuestion.prompt);

  const winnersOnQuestion = competitivePlayers
    .filter((p) => p.lastAnswerCorrect === true)
    .sort((a, b) => (a.lastAnswerTimeMs ?? 99999) - (b.lastAnswerTimeMs ?? 99999));
  const missedOnQuestion = competitivePlayers.filter((p) => p.lastAnswerCorrect !== true);

  return (
    <div className="min-h-screen bg-[#0d1930] stadium-glow flex flex-col">
      {/* Top Match HUD */}
      <header className="border-b border-sky-300/15 bg-[#0f1e3a]/95 px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleQuitMatch}
              className="min-h-[40px] min-w-[40px] rounded-lg bg-[#152544] border border-sky-300/20 hover:border-rose-400/60 flex items-center justify-center text-slate-300 hover:text-rose-300 transition-colors shrink-0"
              aria-label="Quitter la partie"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="font-mono-nums text-xs font-bold text-emerald-300">
                Question {gameState.questionIndex + 1} / {gameState.totalQuestions}
                {currentQuestion.isCustom ? ' · Modérateur' : ''}
              </p>
              <p className="text-xs text-slate-300 truncate">
                {catInfo?.name ?? 'Football'} · Difficulté {currentQuestion.difficulty}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {room.whatsappLink && normalizeWhatsAppUrl(room.whatsappLink) && (
              <a
                href={normalizeWhatsAppUrl(room.whatsappLink)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] hover:bg-[#1fb858] text-slate-950 font-bold text-xs px-2.5 sm:px-3 py-2 min-h-[38px] transition-colors whitespace-nowrap shrink-0"
                title="Rejoindre l’appel WhatsApp"
              >
                <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Appel WhatsApp</span>
              </a>
            )}

            {!isModeratorSpectator && localPlayer && localPlayer.streak >= 2 && (
              <div className="hidden sm:flex items-center gap-1 text-xs font-bold text-amber-300">
                <Flame className="w-4 h-4" />
                <span className="font-mono-nums">Série x{localPlayer.streak}</span>
              </div>
            )}

            {isModeratorSpectator ? (
              <div className="text-right">
                <p className="text-xs font-bold text-amber-300 inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  Arbitre en direct
                </p>
                <p className="text-[11px] text-slate-300 font-mono-nums">
                  {competitivePlayers.length} joueurs actifs
                </p>
              </div>
            ) : (
              <div className="text-right">
                <p className="font-mono-nums text-sm sm:text-base font-bold text-white">
                  {localPlayer?.score ?? 0} pts
                </p>
                {room.config.mode === 'multiplayer' && localRank > 0 && (
                  <p className="text-[11px] text-slate-300 font-mono-nums">
                    Rang {localRank}/{competitivePlayers.length}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Arena Body */}
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col justify-between gap-5">
        {connectionError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-2.5 text-xs text-rose-200">
            {connectionError}
          </div>
        )}

        {/* Live Team Scoreboard Strip (when Team Mode is active) */}
        {teamStandings.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {teamStandings.map((ts, tIdx) => {
              const isMyTeam = !isModeratorSpectator && localPlayer?.teamId === ts.team.id;
              return (
                <div
                  key={ts.team.id}
                  className={`rounded-xl px-3.5 py-2.5 border transition-colors ${
                    isMyTeam
                      ? 'bg-[#1a2f57] border-emerald-400/60'
                      : 'bg-[#152544] border-sky-300/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: ts.team.colorHex }}
                      />
                      <span className="text-xs font-semibold text-white truncate">
                        {tIdx + 1}. {ts.team.name}
                      </span>
                    </div>
                    <span className="font-mono-nums text-xs font-bold text-emerald-300 shrink-0">
                      {ts.totalScore} pts
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-mono-nums mt-0.5">
                    {ts.memberCount} joueur{ts.memberCount > 1 ? 's' : ''}
                    {isMyTeam ? ' · Votre équipe' : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Timer Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono-nums font-bold text-slate-100">
              <Clock
                className={`w-4 h-4 ${
                  secondsDisplay <= 4 && phase === 'question' ? 'text-rose-400' : 'text-emerald-400'
                }`}
              />
              <span className={secondsDisplay <= 4 && phase === 'question' ? 'text-rose-400' : 'text-white'}>
                {phase === 'reveal' ? 'Question terminée' : `${secondsDisplay}s`}
              </span>
            </span>

            {room.config.mode === 'multiplayer' && (
              <span className="inline-flex items-center gap-1.5 text-sky-200 font-mono-nums">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                {answeredCount}/{competitivePlayers.length} ont répondu
              </span>
            )}
          </div>

          <div className="h-2.5 w-full rounded-full bg-[#152544] overflow-hidden border border-sky-300/15">
            <div
              className={`h-full transition-all duration-75 ${
                secondsDisplay <= 4
                  ? 'bg-rose-500'
                  : 'bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400'
              }`}
              style={{ width: `${phase === 'reveal' ? 0 : progressRatio * 100}%` }}
            />
          </div>
        </div>

        {/* Question Card with Selection Banner / Competition Logo */}
        <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 sm:p-8 shadow-lg">
          {currentQuestion.isCustom && (
            <p className="text-center text-xs font-semibold text-amber-300 mb-3">
              Question du Modérateur
              {currentQuestion.authorName ? ` · Par ${currentQuestion.authorName}` : ''}
            </p>
          )}
          {(contextNation || contextCompetition) && (
            <div className="flex items-center justify-center gap-3 mb-4">
              {contextNation && <NationBanner nation={contextNation} size="sm" />}
              {contextCompetition && <CompetitionCrest competition={contextCompetition} size="sm" />}
              <span className="text-xs font-semibold text-sky-200">
                {contextNation
                  ? `Sélection · ${contextNation.name}`
                  : contextCompetition?.name}
              </span>
            </div>
          )}
          <h1 className="font-display text-xl sm:text-3xl font-bold text-white leading-snug text-center [text-wrap:balance]">
            {currentQuestion.prompt}
          </h1>
        </div>

        {/* 4 Answer Choices (with real FC Player Cards OR real Club Crests; neutral lock on selection until reveal) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = !isModeratorSpectator && selectedIdx === idx;
            const isCorrectOpt = Boolean(phase === 'reveal' && reveal && idx === reveal.correctIndex);
            const optionCard = findPlayerCardForText(opt);
            const optionClub = !optionCard ? findClubAsset(opt) : null;
            const optionNation = !optionCard && !optionClub ? findNationAsset(opt) : null;
            const optionComp =
              !optionCard && !optionClub && !optionNation ? findCompetitionAsset(opt) : null;

            let cardClasses =
              'bg-[#152544] border-sky-300/20 hover:border-sky-400 hover:bg-[#1c3158] text-white';

            if (isModeratorSpectator && phase === 'question') {
              cardClasses = 'bg-[#152544] border-sky-300/20 text-white cursor-default';
            } else if (phase === 'question' && selectedIdx !== null) {
              // Neutral locked state — NO green or red revealed before the question finishes!
              if (isSelected) {
                cardClasses =
                  'bg-sky-500/25 border-sky-400 text-white shadow-[0_0_24px_rgba(56,189,248,0.22)]';
              } else {
                cardClasses = 'bg-[#101d38] border-slate-700/60 text-slate-400';
              }
            } else if (phase === 'reveal') {
              if (isCorrectOpt) {
                cardClasses = 'bg-emerald-500/25 border-emerald-400 text-white';
              } else if (isSelected && !isCorrectOpt) {
                cardClasses = 'bg-rose-500/25 border-rose-400 text-rose-100';
              } else {
                cardClasses = 'bg-[#101d38] border-slate-700/60 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isModeratorSpectator || phase !== 'question' || selectedIdx !== null}
                onClick={() => handleAnswerSubmit(idx)}
                className={`w-full min-h-[82px] rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] ${cardClasses}`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {optionCard ? (
                    <PlayerCardFC card={optionCard} size="sm" />
                  ) : optionClub ? (
                    <ClubCrest clubName={optionClub.name} size="lg" />
                  ) : optionNation ? (
                    <NationBanner nation={optionNation} size="sm" />
                  ) : optionComp ? (
                    <CompetitionCrest competition={optionComp} size="md" />
                  ) : (
                    <span
                      className={`w-10 h-10 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 ${
                        phase === 'reveal' && isCorrectOpt
                          ? 'bg-emerald-400 text-slate-950'
                          : phase === 'reveal' && isSelected && !isCorrectOpt
                            ? 'bg-rose-500 text-white'
                            : phase === 'question' && isSelected
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-[#1c3158] text-sky-100 border border-sky-300/20'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                  )}

                  <div className="min-w-0">
                    <span className="block text-[11px] font-mono-nums text-sky-300/90">
                      Choix {OPTION_LETTERS[idx]}
                      {optionCard
                        ? ` · ${optionCard.club}`
                        : optionClub
                          ? ' · Club officiel'
                          : optionNation
                            ? ' · Sélection nationale'
                            : optionComp
                              ? ' · Compétition officielle'
                              : ''}
                    </span>
                    <span className="text-sm sm:text-base font-semibold leading-snug block">
                      {opt}
                    </span>
                  </div>
                </div>

                {phase === 'question' && isSelected && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-200 shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Verrouillé</span>
                  </span>
                )}
                {phase === 'reveal' && isCorrectOpt && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                {phase === 'reveal' && isSelected && !isCorrectOpt && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Moderator Live Referee Strip */}
        {phase === 'question' && isModeratorSpectator && (
          <div className="rounded-2xl bg-[#152544] border border-amber-300/35 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-amber-100">
              <Eye className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                Vue Arbitre Modérateur · {answeredCount}/{competitivePlayers.length} joueurs ont
                verrouillé leur réponse ({secondsDisplay}s restantes).
              </span>
            </div>
            <span className="font-mono-nums text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">
              Révélation synchro dans {secondsDisplay}s
            </span>
          </div>
        )}

        {/* Neutral Waiting Strip after player locks in choice */}
        {phase === 'question' && !isModeratorSpectator && selectedIdx !== null && (
          <div className="rounded-2xl bg-[#152544] border border-sky-400/35 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-sky-100">
              <Lock className="w-4 h-4 text-sky-300 shrink-0" />
              <span>
                {room.config.mode === 'solo'
                  ? 'Réponse enregistrée ! Révélation du résultat dans un instant...'
                  : `Choix verrouillé (${answeredCount}/${competitivePlayers.length} joueurs ont répondu). Révélation du bon résultat à la fin du chrono (${secondsDisplay}s)...`}
              </span>
            </div>
            {room.config.mode === 'multiplayer' && (
              <span className="font-mono-nums text-xs font-bold text-emerald-300 whitespace-nowrap shrink-0">
                Fin dans {secondsDisplay}s
              </span>
            )}
          </div>
        )}

        {/* Reveal Banner + Animated 3D FIFA Card + Who Got It Right + Team Standings + Top 5 */}
        {phase === 'reveal' && reveal && (
          <div className="rounded-2xl bg-[#152544] border border-sky-300/25 p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                {!revealPlayerCard && revealClubAsset && (
                  <motion.div
                    initial={preferences.reducedMotion ? { opacity: 1 } : { scale: 0.6, rotateY: -180, opacity: 0 }}
                    animate={{ scale: 1, rotateY: 0, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col items-center gap-1.5 shrink-0"
                  >
                    <ClubCrest clubName={revealClubAsset.name} size="lg" className="w-20 h-20 p-2.5" />
                    <span className="text-[11px] font-semibold text-sky-200">
                      {revealClubAsset.name}
                    </span>
                  </motion.div>
                )}
                {!revealPlayerCard && !revealClubAsset && revealNationAsset && (
                  <motion.div
                    initial={preferences.reducedMotion ? { opacity: 1 } : { scale: 0.6, rotateY: -180, opacity: 0 }}
                    animate={{ scale: 1, rotateY: 0, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col items-center gap-1.5 shrink-0"
                  >
                    <NationBanner nation={revealNationAsset} size="lg" />
                    <span className="text-[11px] font-semibold text-sky-200">
                      Sélection · {revealNationAsset.name}
                    </span>
                  </motion.div>
                )}
                {!revealPlayerCard && !revealClubAsset && !revealNationAsset && revealCompAsset && (
                  <motion.div
                    initial={preferences.reducedMotion ? { opacity: 1 } : { scale: 0.6, rotateY: -180, opacity: 0 }}
                    animate={{ scale: 1, rotateY: 0, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col items-center gap-1.5 shrink-0"
                  >
                    <CompetitionCrest competition={revealCompAsset} size="lg" />
                    <span className="text-[11px] font-semibold text-sky-200">
                      {revealCompAsset.name}
                    </span>
                  </motion.div>
                )}

                <div>
                  <p
                    className={`font-display text-xl sm:text-2xl font-bold ${
                      isModeratorSpectator
                        ? 'text-amber-300'
                        : lastPointsEarned > 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {isModeratorSpectator
                      ? `Révélation · ${winnersOnQuestion.length}/${competitivePlayers.length} bonnes réponses`
                      : lastPointsEarned > 0
                        ? `BUT ! +${lastPointsEarned} points`
                        : selectedIdx === null
                          ? 'Temps écoulé — 0 point'
                          : 'Manqué — 0 point'}
                  </p>
                  <p className="text-xs sm:text-sm text-emerald-300 font-semibold mt-1">
                    Bonne réponse : {correctOptionText}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-200 mt-1.5 leading-relaxed">
                    {reveal.explanation}
                  </p>
                </div>
              </div>

              {(room.config.mode === 'solo' || isHost) ? (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm px-5 py-3 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-stretch md:self-center"
                >
                  <span>
                    {gameState.questionIndex + 1 < gameState.totalQuestions
                      ? 'Question suivante'
                      : 'Voir les résultats'}
                    {revealSecondsLeft !== null ? ` (${revealSecondsLeft}s)` : ''}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="rounded-xl bg-[#0d1930] border border-sky-300/20 px-4 py-3 text-xs text-sky-200 font-mono-nums whitespace-nowrap shrink-0">
                  {revealSecondsLeft !== null
                    ? gameState.questionIndex + 1 < gameState.totalQuestions
                      ? `Suite dans ${revealSecondsLeft}s`
                      : `Résultats dans ${revealSecondsLeft}s`
                    : 'Synchronisation...'}
                </div>
              )}
            </div>

            {/* 3D Spinning FIFA / RenderZ Card Spotlight with Complete Stats */}
            {revealPlayerCard && (
              <AnimatedFCCardReveal
                card={revealPlayerCard}
                reducedMotion={preferences.reducedMotion}
              />
            )}

            {/* Who found the correct answer */}
            <div className="border-t border-sky-300/15 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-display font-bold text-white">
                  Qui a trouvé la bonne réponse ?
                </p>
                <span className="text-xs font-mono-nums font-semibold text-emerald-300">
                  {winnersOnQuestion.length}/{competitivePlayers.length} joueur
                  {competitivePlayers.length > 1 ? 's' : ''} exact{winnersOnQuestion.length > 1 ? 's' : ''}
                </span>
              </div>

              {winnersOnQuestion.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {winnersOnQuestion.map((p) => {
                    const pTeam = getTeamById(p.teamId);
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 border ${
                          p.id === user.id
                            ? 'bg-emerald-400/20 border-emerald-400/70'
                            : 'bg-emerald-500/10 border-emerald-400/30'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <PlayerAvatar
                            avatarId={p.avatarId}
                            jerseyNumber={p.jerseyNumber}
                            photoUrl={p.photoUrl}
                            size="sm"
                            className="w-7 h-7 text-[10px]"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {p.username} {p.id === user.id ? '(Vous)' : ''}
                            </p>
                            <p className="text-[10px] font-mono-nums text-slate-300 truncate">
                              {((p.lastAnswerTimeMs ?? 0) / 1000).toFixed(1)}s
                              {pTeam ? ` · ${pTeam.name}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-nums text-xs font-bold text-emerald-300 shrink-0">
                          +{p.lastQuestionPoints ?? 0}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-300">
                  Aucun joueur n’a trouvé la bonne réponse sur cette question.
                </p>
              )}

              {missedOnQuestion.length > 0 && (
                <p className="text-xs text-slate-300">
                  <span className="text-rose-300 font-semibold">Ont manqué : </span>
                  {missedOnQuestion
                    .map((p) => (p.id === user.id ? `${p.username} (Vous)` : p.username))
                    .join(', ')}
                </p>
              )}
            </div>

            {/* Team Standings Breakdown (when Team Mode is active) */}
            {teamStandings.length > 0 && (
              <div className="border-t border-sky-300/15 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-display font-bold text-white flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span>Classement des équipes</span>
                  </p>
                  <span className="text-xs text-slate-300 font-mono-nums">
                    Cumul des points d’équipe
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {teamStandings.map((ts, tIdx) => {
                    const isMyTeam = !isModeratorSpectator && localPlayer?.teamId === ts.team.id;
                    return (
                      <div
                        key={ts.team.id}
                        className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                          isMyTeam
                            ? 'bg-emerald-500/15 border-emerald-400/60'
                            : 'bg-[#0d1930] border-sky-300/15'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg font-display font-bold text-xs text-slate-950 flex items-center justify-center shrink-0"
                            style={{ backgroundColor: ts.team.colorHex }}
                          >
                            {tIdx + 1}e
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {ts.team.name}
                              {isMyTeam ? ' (Votre équipe)' : ''}
                            </p>
                            <p className="text-[11px] text-slate-300 truncate font-mono-nums">
                              {ts.memberCount} joueur{ts.memberCount > 1 ? 's' : ''} · {ts.correctCount} exacte
                              {ts.correctCount > 1 ? 's' : ''}
                              {ts.mvp ? ` · MVP : ${ts.mvp.username}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-nums text-base font-bold text-emerald-300 shrink-0">
                          {ts.totalScore} pts
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top 5 Standings + Personal Mobile Rank Outside Top 5 */}
            <div className="border-t border-sky-300/15 pt-4">
              <TopFiveStandings
                items={sortedStandings.map((p): RankedStandingItem => {
                  const pTeam = getTeamById(p.teamId);
                  return {
                    id: p.id,
                    username: p.username,
                    avatarId: p.avatarId,
                    photoUrl: p.photoUrl,
                    jerseyNumber: p.jerseyNumber,
                    score: p.score,
                    subtitle: `${pTeam ? `${pTeam.name} · ` : ''}${p.correctCount} exacte${p.correctCount > 1 ? 's' : ''}`,
                    deltaLabel: p.lastAnswerCorrect
                      ? `+${p.lastQuestionPoints ?? 0} pts`
                      : '+0 pt',
                    isCurrentUser: p.id === user.id,
                  };
                })}
                currentUserId={user.id}
                phoneAlertsEnabled={preferences.phoneRankAlerts}
                title="Top 5 individuel en direct"
                subtitle={`Mis à jour après la question ${gameState.questionIndex + 1}`}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
