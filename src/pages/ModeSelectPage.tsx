import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, PlusCircle, Shield, Target, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PublicRoomSummary, roomApi } from '../services/arenaApi';
import { playUiClick, playWhistleSound } from '../utils/soundEffects';

export const ModeSelectPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthReady, preferences } = useApp();
  const isOnline = useOnlineStatus();

  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);

  useEffect(() => {
    let active = true;
    roomApi
      .getActivePublicRooms()
      .then((list) => {
        if (active) setPublicRooms(list);
      })
      .catch(() => {
        if (active) setPublicRooms([]);
      });
    return () => {
      active = false;
    };
  }, [isAuthReady]);

  const joinRoomAndNavigate = async (code: string) => {
    if (!isOnline) {
      setJoinError('Le multijoueur en ligne nécessite une connexion Internet.');
      return;
    }
    if (joining) return;
    setJoining(true);
    setJoinError('');
    try {
      playWhistleSound(preferences.soundEnabled);
      const room = await roomApi.joinRoom(code);
      navigate(`/lobby/${room.code}`);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Salon introuvable ou complet');
    } finally {
      setJoining(false);
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setJoinError('Entrez un code de salon valide (4 à 8 caractères).');
      return;
    }
    void joinRoomAndNavigate(cleaned);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <div>
        <p className="text-xs font-semibold text-emerald-300">Sélection du terrain</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          Choisissez votre mode de jeu
        </h1>
        <p className="text-sm text-slate-300 mt-1.5">
          Entraînez-vous en solo, ouvrez un salon privé jusqu’à 20 joueurs ou rejoignez vos amis par code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
              <Target className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-4">Mode Solo</h2>
            <p className="text-sm text-slate-300 mt-2">
              Perfectionnez votre culture foot à votre rythme, testez les niveaux Difficile et Expert et gagnez de l’XP.
            </p>
            <p className="text-xs text-slate-400 mt-3">
              5 à 20 questions · 10s à 30s par question
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiClick(preferences.soundEnabled);
              navigate('/create?mode=solo');
            }}
            className="mt-6 w-full min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Configurer un Solo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-sky-400/15 border border-sky-400/40 flex items-center justify-center text-sky-300">
              <PlusCircle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-4">Créer une partie</h2>
            <p className="text-sm text-slate-300 mt-2">
              Ouvrez un salon privé de 2 à 20 joueurs. Partagez votre code ou lien d’invitation et affrontez-vous simultanément.
            </p>
            <p className="text-xs text-slate-400 mt-3">
              2 à 20 joueurs · Classement en direct
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiClick(preferences.soundEnabled);
              navigate('/create?mode=multiplayer');
            }}
            className="mt-6 w-full min-h-[48px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Créer un salon privé</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-violet-400/15 border border-violet-400/40 flex items-center justify-center text-violet-300">
              <KeyRound className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-4">Rejoindre une partie</h2>
            <p className="text-sm text-slate-300 mt-2">
              Saisissez le code partagé par l’hôte pour entrer immédiatement dans son vestiaire.
            </p>

            <form onSubmit={handleJoinByCode} className="mt-4 space-y-3">
              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => {
                  setJoinError('');
                  setJoinCode(e.target.value.toUpperCase());
                }}
                placeholder="EX: LIONS1"
                className="w-full rounded-xl bg-[#0d1930] border border-sky-300/25 focus:border-violet-400 focus:outline-none px-4 py-3 text-center font-mono-nums text-base font-bold tracking-widest text-white uppercase min-h-[48px]"
              />
              {joinError && <p className="text-xs text-rose-300">{joinError}</p>}
              <button
                type="submit"
                disabled={joining}
                className="w-full min-h-[48px] rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{joining ? 'Connexion au salon...' : 'Entrer dans le salon'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Team Arena & Moderator Studio Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#152544] border border-emerald-400/35 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Arène en Équipe (2 à 4 équipes)</h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Affrontez-vous en escouades, cumulez les points collectifs et sacrez l’équipe championne.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playUiClick(preferences.soundEnabled);
              navigate('/create?mode=team');
            }}
            className="min-h-[46px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Lancer en équipe</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#152544] border border-amber-300/35 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Atelier Modérateur</h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Créez vos propres questions, définissez vos réponses et animez des défis personnalisés.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playUiClick(preferences.soundEnabled);
              navigate('/atelier');
            }}
            className="min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Créer mes questions</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6">
        <h2 className="font-display text-lg font-bold text-white">Salons actifs en ce moment</h2>
        {publicRooms.length === 0 ? (
          <p className="mt-3 text-xs sm:text-sm text-slate-300">
            Aucun salon ouvert actuellement. Créez une partie privée et partagez votre code à vos amis !
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicRooms.map((r) => (
              <button
                key={r.code}
                type="button"
                disabled={joining}
                onClick={() => void joinRoomAndNavigate(r.code)}
                className="text-left rounded-xl bg-[#0d1930] border border-sky-300/20 hover:border-emerald-400/70 disabled:opacity-60 p-4 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-nums text-xs font-bold text-emerald-300">{r.code}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-300 font-mono-nums">
                    <Users className="w-3.5 h-3.5" />
                    {r.playerCount}/{r.maxPlayers}
                  </span>
                </div>
                <p className="font-semibold text-white text-sm mt-2 truncate">{r.name}</p>
                <p className="text-xs text-slate-300 mt-1">{r.questionCount} questions</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
