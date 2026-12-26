import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Shield, Users } from 'lucide-react';
import { ModeratorQuestionBuilder } from '../components/ui/ModeratorQuestionBuilder';
import { useApp } from '../context/AppContext';
import { customQuestionsApi, roomApi } from '../services/arenaApi';
import { DEFAULT_TEAMS } from '../services/gameEngine';
import { Question } from '../types/game';
import { playWhistleSound } from '../utils/soundEffects';

export const ModeratorStudioPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthReady, preferences } = useApp();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [challengeName, setChallengeName] = useState(`Défi Modérateur · ${user.username}`);
  const [timePerQuestion, setTimePerQuestion] = useState<10 | 15 | 20 | 30>(15);
  const [isTeamMode, setIsTeamMode] = useState(true);
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(2);
  const [spectatorMode, setSpectatorMode] = useState(false);
  const [launching, setLaunching] = useState(false);

  React.useEffect(() => {
    if (!isAuthReady) return;
    customQuestionsApi
      .getAll()
      .then((list) => {
        setQuestions(list);
        setSelectedIds(list.map((q) => q.id));
      })
      .catch(() => {});
  }, [isAuthReady]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleLaunchCustomMatch = async () => {
    const activeCustom = questions.filter((q) => selectedIds.includes(q.id));
    if (activeCustom.length === 0 || launching) return;

    setLaunching(true);
    try {
      const room = await roomApi.createRoom({
        mode: 'multiplayer',
        isTeamMode,
        teamCount: isTeamMode ? teamCount : undefined,
        teams: isTeamMode ? DEFAULT_TEAMS.slice(0, teamCount) : undefined,
        questionSource: 'custom',
        customQuestionIds: activeCustom.map((q) => q.id),
        moderatorSpectator: spectatorMode,
        roomName: challengeName.trim() || 'Défi Modérateur',
        categories: ['clubs', 'joueurs'],
        difficulty: 'mix',
        questionCount: Math.min(20, Math.max(5, activeCustom.length)) as 5 | 10 | 15 | 20,
        timePerQuestion,
        maxPlayers: isTeamMode ? 12 : 10,
      });
      playWhistleSound(preferences.soundEnabled);
      navigate(`/lobby/${room.code}`);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            Espace Modérateur · Quiz sur mesure
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Atelier Questions & Défis
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Créez vos propres questions de football, définissez les bonnes réponses et lancez une arène en solo, en duel ou en équipe.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/create')}
          className="min-h-[44px] rounded-xl border border-sky-300/25 hover:border-emerald-400 text-white hover:text-emerald-300 text-xs sm:text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap shrink-0"
        >
          Configuration avancée →
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
          <ModeratorQuestionBuilder
            questions={questions}
            onChange={setQuestions}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            authorName={user.username}
          />
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span>Lancer un défi modérateur</span>
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5">
              Nom du défi
            </label>
            <input
              type="text"
              maxLength={32}
              value={challengeName}
              onChange={(e) => setChallengeName(e.target.value)}
              className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 px-3.5 py-2.5 text-sm text-white min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-2">
              Format de l’arène
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0d1930] border border-sky-300/15">
              <button
                type="button"
                onClick={() => setIsTeamMode(true)}
                className={`min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isTeamMode ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>En Équipe</span>
              </button>
              <button
                type="button"
                onClick={() => setIsTeamMode(false)}
                className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                  !isTeamMode ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Chacun pour soi
              </button>
            </div>
          </div>

          {isTeamMode && (
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-2">
                Nombre d’équipes
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTeamCount(n)}
                    className={`min-h-[40px] rounded-lg font-mono-nums text-xs font-bold border transition-colors ${
                      teamCount === n
                        ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                        : 'bg-[#0d1930] border-sky-300/15 text-slate-200'
                    }`}
                  >
                    {n} équipes
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-2">
              Chrono par question
            </label>
            <div className="grid grid-cols-4 gap-2">
              {([10, 15, 20, 30] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setTimePerQuestion(sec)}
                  className={`min-h-[40px] rounded-lg font-mono-nums text-xs font-bold border transition-colors ${
                    timePerQuestion === sec
                      ? 'bg-sky-500 border-sky-400 text-slate-950'
                      : 'bg-[#0d1930] border-sky-300/15 text-slate-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#0d1930] border border-sky-300/15 p-3.5">
            <div>
              <p className="text-xs font-semibold text-white">Rôle Arbitre / Modérateur</p>
              <p className="text-[11px] text-slate-300">
                Superviser sans répondre aux questions
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={spectatorMode}
              onClick={() => setSpectatorMode((v) => !v)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors ${
                spectatorMode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#1c3158] text-slate-200'
              }`}
            >
              {spectatorMode ? 'Arbitre' : 'Joueur'}
            </button>
          </div>

          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleLaunchCustomMatch}
            className="w-full min-h-[50px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              Lancer ({selectedIds.length} question{selectedIds.length > 1 ? 's' : ''})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
