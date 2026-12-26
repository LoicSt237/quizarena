import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Play,
  Send,
  Share2,
  Shield,
  Shuffle,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { WhatsAppCallPanel } from '../components/ui/WhatsAppCallPanel';
import { useApp } from '../context/AppContext';
import { FOOTBALL_CATEGORIES, POPULAR_CLUBS } from '../data/categories';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { roomApi } from '../services/arenaApi';
import { ensureSocketConnected, getSocket } from '../services/socketClient';
import { RoomState, SocketGameStatePayload, TeamId } from '../types/game';
import { playUiClick, playWhistleSound } from '../utils/soundEffects';

export const LobbyPage: React.FC = () => {
  const { code = '' } = useParams();
  const upperCode = code.trim().toUpperCase();
  const navigate = useNavigate();
  const { user, isAuthReady, preferences } = useApp();
  const isOnline = useOnlineStatus();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatText, setChatText] = useState('');
  const [starting, setStarting] = useState(false);

  const movingToGameRef = useRef(false);

  useEffect(() => {
    if (!isAuthReady || !upperCode) return;
    if (!isOnline) {
      setLoading(false);
      setErrorMsg('Le vestiaire multijoueur en ligne nécessite une connexion Internet.');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg('');

    const socket = getSocket();

    const handleRoomState = (nextRoom: RoomState) => {
      if (cancelled || nextRoom.code !== upperCode) return;
      setRoom(nextRoom);
      setLoading(false);
      if (nextRoom.status === 'countdown' || nextRoom.status === 'playing') {
        movingToGameRef.current = true;
        navigate(`/game/${nextRoom.code}`, { replace: true });
      }
    };

    const handleGameState = (payload: SocketGameStatePayload) => {
      if (cancelled || payload.roomCode !== upperCode) return;
      if (payload.phase === 'countdown' || payload.phase === 'question' || payload.phase === 'reveal') {
        movingToGameRef.current = true;
        navigate(`/game/${payload.roomCode}`, { replace: true });
      }
    };

    socket.on('room:state', handleRoomState);
    socket.on('game:state', handleGameState);

    ensureSocketConnected()
      .then((connectedSocket) => {
        if (cancelled) return;
        connectedSocket.emit(
          'room:join',
          { code: upperCode },
          async (ack?: { ok: boolean; error?: string }) => {
            if (cancelled) return;
            if (ack && !ack.ok) {
              setErrorMsg(ack.error || 'Impossible de rejoindre ce salon');
              try {
                const fetched = await roomApi.getRoom(upperCode);
                if (!cancelled) setRoom(fetched);
              } catch {
                // ignore
              }
            }
            setLoading(false);
          },
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMsg(err instanceof Error ? err.message : 'Erreur de connexion temps réel');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      socket.off('room:state', handleRoomState);
      socket.off('game:state', handleGameState);
      if (!movingToGameRef.current && socket.connected) {
        socket.emit('room:leave', { code: upperCode });
      }
    };
  }, [upperCode, isAuthReady, isOnline, navigate]);

  if (loading && !room) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-8">
          <h1 className="font-display text-2xl font-bold text-white">Connexion au vestiaire...</h1>
          <p className="text-sm text-slate-300 mt-2">
            Synchronisation en direct avec le salon {upperCode}.
          </p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Salon introuvable</h1>
        <p className="text-sm text-slate-300 mt-2">
          {errorMsg || 'Ce code de partie est invalide ou a expiré.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/play')}
          className="mt-6 rounded-xl bg-emerald-400 text-slate-950 font-bold px-6 py-3 min-h-[46px]"
        >
          Retour aux modes de jeu
        </button>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/?join=${room.code}`;
  const isHost = room.hostId === user.id;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Rejoins mon quiz QuizArena Football !',
          text: `Entre dans le salon ${room.code} sur QuizArena Football`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const sendChatMessage = (text: string) => {
    if (!text.trim()) return;
    const socket = getSocket();
    socket.emit('room:chat', { code: room.code, text }, (ack?: { ok: boolean; error?: string }) => {
      if (ack && !ack.ok && ack.error) setErrorMsg(ack.error);
    });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendChatMessage(chatText);
    setChatText('');
  };

  const handleJoinTeam = (teamId: TeamId) => {
    playUiClick(preferences.soundEnabled);
    const socket = getSocket();
    socket.emit(
      'room:select_team',
      { code: room.code, teamId },
      (ack?: { ok: boolean; error?: string }) => {
        if (ack && !ack.ok && ack.error) setErrorMsg(ack.error);
      },
    );
  };

  const handleRebalanceTeams = () => {
    if (!isHost) return;
    playUiClick(preferences.soundEnabled);
    const socket = getSocket();
    socket.emit('room:rebalance_teams', { code: room.code }, (ack?: { ok: boolean; error?: string }) => {
      if (ack && !ack.ok && ack.error) setErrorMsg(ack.error);
    });
  };

  const handleStartMatch = () => {
    if (!isHost || starting) return;
    setErrorMsg('');
    setStarting(true);
    playWhistleSound(preferences.soundEnabled);
    const socket = getSocket();
    socket.emit('room:start', { code: room.code }, (ack?: { ok: boolean; error?: string }) => {
      setStarting(false);
      if (ack && !ack.ok) {
        setErrorMsg(ack.error || 'Impossible de lancer le match');
      }
    });
  };

  const handleSaveWhatsAppLink = async (link: string | null) => {
    const socket = getSocket();
    if (socket.connected) {
      await new Promise<void>((resolve, reject) => {
        socket.emit(
          'room:update_whatsapp',
          { code: room.code, whatsappLink: link },
          (ack?: { ok: boolean; error?: string }) => {
            if (ack && !ack.ok) reject(new Error(ack.error || 'Erreur lors de la sauvegarde'));
            else resolve();
          },
        );
      });
      return;
    }
    const updated = await roomApi.updateWhatsAppLink(room.code, link);
    setRoom(updated);
  };

  const categoryLabels =
    room.config.questionSource === 'custom'
      ? 'Questions du Modérateur'
      : room.config.categories
          .map((id) => FOOTBALL_CATEGORIES.find((c) => c.id === id)?.shortName || id)
          .slice(0, 4)
          .join(' · ');

  const isTeamMode = Boolean(room.config.isTeamMode && room.config.teams?.length);
  const teams = room.config.teams ?? [];
  const canStart = room.config.mode === 'solo' || room.players.length >= 2;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs sm:text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Lobby Header & Invite Code */}
      <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            Vestiaire en ligne · {room.players.length}/{room.config.maxPlayers} joueurs
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            {room.config.roomName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {room.config.questionCount} questions · {room.config.timePerQuestion}s par question · {categoryLabels}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-3 rounded-xl bg-[#0d1930] border border-sky-300/25 px-4 py-2.5">
            <div>
              <span className="block text-[10px] text-slate-300">Code d’invitation</span>
              <span className="font-mono-nums text-lg font-bold tracking-widest text-emerald-300">
                {room.code}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="min-h-[40px] min-w-[40px] rounded-lg bg-[#1c3158] hover:bg-emerald-400 hover:text-slate-950 flex items-center justify-center text-white transition-colors"
              aria-label="Copier le code"
            >
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleShareLink()}
            className="min-h-[48px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedLink ? 'Lien copié' : 'Partager le lien'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Squad Grid with FC 26/27 Mini Cards */}
        <div className="lg:col-span-8 rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" />
                <span>
                  {isTeamMode
                    ? `Escouades & Équipes (${room.players.length}/${room.config.maxPlayers})`
                    : `Feuille de match (${room.players.length}/${room.config.maxPlayers})`}
                </span>
              </h2>
              {(room.config.questionSource === 'custom' ||
                room.config.questionSource === 'mixed' ||
                room.config.moderatorSpectator) && (
                <p className="text-xs text-amber-300 mt-1 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {room.config.questionSource === 'custom'
                      ? `Défi 100% Modérateur (${room.questionIds.length} questions)`
                      : room.config.questionSource === 'mixed'
                        ? `Mix Questions Modérateur + Officiel`
                        : 'Mode Arbitre actif'}
                  </span>
                </p>
              )}
            </div>

            {isTeamMode && isHost && (
              <button
                type="button"
                onClick={handleRebalanceTeams}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1c3158] hover:bg-amber-400 hover:text-slate-950 text-amber-200 text-xs font-semibold px-3 py-2 min-h-[40px] transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Équilibrer</span>
              </button>
            )}
          </div>

          {isTeamMode ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((team) => {
                const members = room.players.filter((p) => p.teamId === team.id);
                const myTeam = room.players.find((p) => p.id === user.id)?.teamId;
                const amInTeam = myTeam === team.id;

                return (
                  <div
                    key={team.id}
                    className="rounded-xl bg-[#0d1930] border border-sky-300/20 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-sky-300/15">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: team.colorHex }}
                        />
                        <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                          {team.name}
                        </h3>
                        <span className="font-mono-nums text-xs text-slate-300">
                          ({members.length})
                        </span>
                      </div>
                      {!amInTeam ? (
                        <button
                          type="button"
                          onClick={() => handleJoinTeam(team.id)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#1c3158] hover:bg-emerald-400 hover:text-slate-950 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                        >
                          Rejoindre
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-300">
                          Votre équipe
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {members.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">
                          Aucun joueur dans cette équipe pour l’instant.
                        </p>
                      ) : (
                        members.map((p, idx) => {
                          const clubName =
                            p.id === user.id
                              ? user.favoriteClub
                              : POPULAR_CLUBS[idx % POPULAR_CLUBS.length];
                          const card = buildUserFCCard({
                            username: p.username,
                            avatarId: p.avatarId,
                            jerseyNumber: p.jerseyNumber,
                            favoriteClub: clubName,
                            customPhotoUrl:
                              p.photoUrl ?? (p.id === user.id ? user.customPhotoUrl : undefined),
                            level: p.level,
                            xp: p.level * 400,
                            stats: user.stats,
                          });
                          const connected = p.isConnected !== false;
                          return (
                            <div
                              key={p.id}
                              className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 border ${
                                p.id === user.id
                                  ? 'bg-emerald-400/15 border-emerald-400/50'
                                  : 'bg-[#152544] border-sky-300/15'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <PlayerCardFC card={card} avatarId={p.avatarId} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-semibold text-white truncate">
                                    {p.username} {p.id === user.id ? '(Vous)' : ''}
                                  </p>
                                  <p className="text-[11px] text-slate-300 font-mono-nums">
                                    Niv. {p.level} ·{' '}
                                    {p.isHost && room.config.moderatorSpectator
                                      ? 'Arbitre'
                                      : p.isHost
                                        ? 'Capitaine'
                                        : 'Prêt'}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                                  connected ? 'text-emerald-300' : 'text-amber-300'
                                }`}
                              >
                                {connected ? (
                                  <Wifi className="w-3.5 h-3.5" />
                                ) : (
                                  <WifiOff className="w-3.5 h-3.5" />
                                )}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {room.players.map((p, idx) => {
                const clubName =
                  p.id === user.id ? user.favoriteClub : POPULAR_CLUBS[idx % POPULAR_CLUBS.length];
                const card = buildUserFCCard({
                  username: p.username,
                  avatarId: p.avatarId,
                  jerseyNumber: p.jerseyNumber,
                  favoriteClub: clubName,
                  customPhotoUrl: p.photoUrl ?? (p.id === user.id ? user.customPhotoUrl : undefined),
                  level: p.level,
                  xp: p.level * 400,
                  stats: user.stats,
                });
                const connected = p.isConnected !== false;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 border ${
                      p.id === user.id
                        ? 'bg-emerald-400/15 border-emerald-400/60'
                        : 'bg-[#0d1930] border-sky-300/15'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerCardFC card={card} avatarId={p.avatarId} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {p.username} {p.id === user.id ? '(Vous)' : ''}
                        </p>
                        <p className="text-xs text-slate-300 font-mono-nums">
                          Niv. {p.level} ·{' '}
                          {p.isHost && room.config.moderatorSpectator
                            ? 'Arbitre'
                            : p.isHost
                              ? 'Capitaine'
                              : 'Prêt'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                        connected ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                      <span>{connected ? 'Prêt' : 'Hors ligne'}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {room.config.mode === 'multiplayer' && room.players.length < 2 && (
            <div className="rounded-xl bg-[#0d1930] border border-sky-400/30 px-4 py-3 text-xs text-sky-200">
              Partagez le code <span className="font-mono-nums font-bold text-emerald-300">{room.code}</span> ou le lien d’invitation avec vos amis : au moins 2 joueurs doivent rejoindre le vestiaire pour démarrer le match en temps réel.
            </div>
          )}
        </div>

        {/* WhatsApp Group Call, Locker Room Chat & Start Match */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <WhatsAppCallPanel
            roomCode={room.code}
            roomName={room.config.roomName}
            inviteUrl={shareUrl}
            whatsappLink={room.whatsappLink}
            isHost={isHost}
            onSaveLink={handleSaveWhatsAppLink}
          />

          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 flex-1 flex flex-col">
            <h2 className="font-display text-base font-bold text-white mb-3">
              Vestiaire en direct
            </h2>

            <div className="flex-1 min-h-[180px] max-h-[260px] overflow-y-auto space-y-2.5 pr-1">
              {room.messages.map((m) => (
                <div key={m.id} className="rounded-lg bg-[#0d1930] px-3 py-2 text-xs">
                  <span className="font-semibold text-emerald-300">{m.senderName} : </span>
                  <span className="text-slate-200">{m.text}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {['Prêt pour le coup d’envoi !', 'Bonne chance !', 'Objectif victoire'].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => sendChatMessage(quick)}
                  className="text-[11px] rounded-lg bg-[#1c3158] hover:bg-sky-500 hover:text-slate-950 text-slate-100 px-2.5 py-1.5 transition-colors"
                >
                  {quick}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Envoyer un message..."
                className="flex-1 rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3 py-2 text-xs text-white min-h-[42px]"
              />
              <button
                type="submit"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-[#1c3158] hover:bg-emerald-400 hover:text-slate-950 text-white flex items-center justify-center transition-colors"
                aria-label="Envoyer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {isHost ? (
            <button
              type="button"
              disabled={!canStart || starting}
              onClick={handleStartMatch}
              className="w-full min-h-[54px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {starting
                  ? 'Coup d’envoi...'
                  : `Lancer le match (${room.players.length} joueur${room.players.length > 1 ? 's' : ''})`}
              </span>
            </button>
          ) : (
            <div className="rounded-xl bg-[#152544] border border-sky-300/25 px-4 py-4 text-center text-xs sm:text-sm text-sky-200 font-semibold">
              En attente du coup d’envoi par l’hôte...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
