import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Play, Shield, Sliders, Users } from 'lucide-react';
import { ModeratorQuestionBuilder } from '../components/ui/ModeratorQuestionBuilder';
import { useApp } from '../context/AppContext';
import { FOOTBALL_CATEGORIES } from '../data/categories';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { customQuestionsApi, roomApi } from '../services/arenaApi';
import { DEFAULT_TEAMS } from '../services/gameEngine';
import {
  CategoryId,
  Difficulty,
  Question,
  QuestionSource,
  TeamDefinition,
} from '../types/game';
import { playUiClick, playWhistleSound } from '../utils/soundEffects';

export const CreateMatchPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthReady, preferences } = useApp();
  const isOnline = useOnlineStatus();

  const paramMode = searchParams.get('mode');
  const initialCat = searchParams.get('cat') as CategoryId | null;

  const [arenaType, setArenaType] = useState<'multiplayer' | 'team' | 'solo'>(
    paramMode === 'solo' ? 'solo' : paramMode === 'team' ? 'team' : 'multiplayer',
  );
  const [roomName, setRoomName] = useState(
    paramMode === 'solo'
      ? 'Session Entraînement'
      : paramMode === 'team'
        ? `Tournoi Équipes · ${user.username}`
        : `Arène de ${user.username}`,
  );
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>(
    initialCat
      ? [initialCat]
      : ['clubs', 'joueurs', 'coupe-du-monde', 'ligue-des-champions', 'can-selections'],
  );
  const [difficulty, setDifficulty] = useState<Difficulty | 'mix'>('mix');
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15 | 20>(10);
  const [timePerQuestion, setTimePerQuestion] = useState<10 | 15 | 20 | 30>(15);
  const [maxPlayers, setMaxPlayers] = useState<number>(8);

  // Team Arena state
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(2);
  const [teams, setTeams] = useState<TeamDefinition[]>(DEFAULT_TEAMS);

  // Moderator Custom Questions state
  const [questionSource, setQuestionSource] = useState<QuestionSource>('official');
  const [customQuestions, setCustomQuestions] = useState<Question[]>([]);
  const [selectedCustomIds, setSelectedCustomIds] = useState<string[]>([]);
  const [moderatorSpectator, setModeratorSpectator] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [launchError, setLaunchError] = useState('');

  useEffect(() => {
    if (!isAuthReady) return;
    let active = true;
    customQuestionsApi
      .getAll()
      .then((list) => {
        if (!active) return;
        setCustomQuestions(list);
        setSelectedCustomIds(list.map((q) => q.id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthReady]);

  const toggleCategory = (id: CategoryId) => {
    playUiClick(preferences.soundEnabled);
    setSelectedCategories((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== id);
      }
      return [...prev, id];
    });
  };

  const selectAllCategories = () => {
    playUiClick(preferences.soundEnabled);
    setSelectedCategories(FOOTBALL_CATEGORIES.map((c) => c.id));
  };

  const toggleCustomSelect = (id: string) => {
    setSelectedCustomIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const updateTeamName = (idx: number, name: string) => {
    setTeams((prev) => prev.map((t, i) => (i === idx ? { ...t, name } : t)));
  };

  const activeCustomPool = customQuestions.filter((q) => selectedCustomIds.includes(q.id));
  const isCustomMissing = questionSource === 'custom' && activeCustomPool.length === 0;

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCustomMissing || launching) return;

    if (!isOnline) {
      setLaunchError('Connexion Internet requise pour créer une partie sur le serveur.');
      return;
    }

    setLaunchError('');
    setLaunching(true);
    try {
      const isTeamMode = arenaType === 'team';
      const isSolo = arenaType === 'solo';
      const activeTeams = isTeamMode
        ? teams.slice(0, teamCount).map((t, i) => ({
            ...t,
            name: t.name.trim() || DEFAULT_TEAMS[i].name,
          }))
        : undefined;

      const effectiveQuestionCount =
        questionSource === 'custom'
          ? (Math.min(20, Math.max(1, activeCustomPool.length)) as 5 | 10 | 15 | 20)
          : questionCount;

      const room = await roomApi.createRoom({
        mode: isSolo ? 'solo' : 'multiplayer',
        isTeamMode,
        teamCount: isTeamMode ? teamCount : undefined,
        teams: activeTeams,
        questionSource,
        customQuestionIds: activeCustomPool.map((q) => q.id),
        moderatorSpectator: !isSolo && moderatorSpectator,
        roomName: roomName.trim() || 'Match QuizArena',
        categories: selectedCategories,
        difficulty,
        questionCount: effectiveQuestionCount,
        timePerQuestion,
        maxPlayers: isSolo ? 1 : maxPlayers,
      });

      playWhistleSound(preferences.soundEnabled);
      if (isSolo) {
        navigate(`/game/${room.code}`);
      } else {
        navigate(`/lobby/${room.code}`);
      }
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : 'Erreur lors de la création du salon');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-300">Configuration de la rencontre</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Créer une partie ou un défi
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/atelier')}
          className="min-h-[42px] rounded-xl bg-amber-400/15 border border-amber-300/40 hover:bg-amber-400 hover:text-slate-950 text-amber-200 text-xs font-bold px-4 py-2 flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <Shield className="w-4 h-4" />
          <span>Ouvrir l’Atelier Modérateur</span>
        </button>
      </div>

      <form onSubmit={(e) => void handleLaunch(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Question Source + Categories / Moderator Builder */}
        <div className="lg:col-span-7 space-y-6">
          {/* Question Source Selector */}
          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-300" />
                <span>Source des questions</span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Utilisez les questions officielles ou créez vos propres questions & réponses en tant que modérateur.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-xl bg-[#0d1930] border border-sky-300/15">
              {(
                [
                  { id: 'official', label: 'Banque Officielle' },
                  { id: 'custom', label: `Modérateur (${customQuestions.length})` },
                  { id: 'mixed', label: 'Mix Perso + Officiel' },
                ] as const
              ).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => {
                    playUiClick(preferences.soundEnabled);
                    setQuestionSource(src.id);
                  }}
                  className={`min-h-[42px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                    questionSource === src.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>

            {(questionSource === 'custom' || questionSource === 'mixed') && (
              <ModeratorQuestionBuilder
                questions={customQuestions}
                onChange={setCustomQuestions}
                selectedIds={selectedCustomIds}
                onToggleSelect={toggleCustomSelect}
                authorName={user.username}
                compact
              />
            )}
          </div>

          {/* Football Categories (active when official or mixed) */}
          {questionSource !== 'custom' && (
            <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Catégories ({selectedCategories.length}/13)
                  </h2>
                  <p className="text-xs text-slate-300">
                    Sélectionnez un ou plusieurs thèmes football
                  </p>
                </div>
                <button
                  type="button"
                  onClick={selectAllCategories}
                  className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 px-3 py-1.5 rounded-lg bg-emerald-400/15 whitespace-nowrap shrink-0"
                >
                  Tout sélectionner
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FOOTBALL_CATEGORIES.map((cat) => {
                  const selected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left border transition-colors min-h-[48px] ${
                        selected
                          ? 'bg-emerald-400/18 border-emerald-400/70 text-white'
                          : 'bg-[#0d1930] border-sky-300/15 text-slate-200 hover:border-sky-300/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{cat.name}</p>
                        <p className="text-[11px] text-slate-300 truncate">{cat.featuredStat}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                          selected ? 'bg-emerald-400 text-slate-950' : 'border border-slate-500'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Rules, Team Config & Launch */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-400" />
              <h2 className="font-display text-lg font-bold text-white">Règles du match</h2>
            </div>

            {/* 3 Modes: Multijoueur, En Équipe, Solo */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0d1930] border border-sky-300/15">
              <button
                type="button"
                onClick={() => setArenaType('multiplayer')}
                className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors ${
                  arenaType === 'multiplayer'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Multijoueur
              </button>
              <button
                type="button"
                onClick={() => setArenaType('team')}
                className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors ${
                  arenaType === 'team'
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                En Équipe
              </button>
              <button
                type="button"
                onClick={() => setArenaType('solo')}
                className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors ${
                  arenaType === 'solo'
                    ? 'bg-violet-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Solo
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Nom de la rencontre
              </label>
              <input
                type="text"
                maxLength={32}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-2.5 text-sm text-white min-h-[44px]"
              />
            </div>

            {/* Team Arena Configuration */}
            {arenaType === 'team' && (
              <div className="rounded-xl bg-[#0d1930] border border-emerald-400/35 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Configuration des équipes
                  </span>
                  <div className="flex gap-1.5">
                    {([2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setTeamCount(cnt)}
                        className={`px-2.5 py-1 rounded-lg font-mono-nums text-xs font-bold transition-colors ${
                          teamCount === cnt
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-[#152544] text-slate-300'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {teams.slice(0, teamCount).map((team, idx) => (
                    <div key={team.id} className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: team.colorHex }}
                      />
                      <input
                        type="text"
                        maxLength={20}
                        value={team.name}
                        onChange={(e) => updateTeamName(idx, e.target.value)}
                        placeholder={DEFAULT_TEAMS[idx].name}
                        className="flex-1 rounded-lg bg-[#152544] border border-sky-300/20 px-3 py-2 text-xs text-white min-h-[38px]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {questionSource !== 'custom' && (
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">Difficulté</label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'mix', label: 'Mix' },
                      { id: 'facile', label: 'Facile' },
                      { id: 'moyen', label: 'Moyen' },
                      { id: 'difficile', label: 'Difficile' },
                      { id: 'expert', label: 'Expert' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        difficulty === d.id
                          ? 'bg-violet-500 border-violet-400 text-white'
                          : 'bg-[#0d1930] border-sky-300/15 text-slate-200 hover:border-sky-300/40'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {questionSource !== 'custom' && (
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Nombre de questions
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {([5, 10, 15, 20] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`min-h-[42px] rounded-lg font-mono-nums text-sm font-bold border transition-colors ${
                        questionCount === cnt
                          ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                          : 'bg-[#0d1930] border-sky-300/15 text-slate-200'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-2">
                Chronomètre par question
              </label>
              <div className="grid grid-cols-4 gap-2">
                {([10, 15, 20, 30] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setTimePerQuestion(sec)}
                    className={`min-h-[42px] rounded-lg font-mono-nums text-sm font-bold border transition-colors ${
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

            {arenaType !== 'solo' && (
              <>
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-200 mb-2">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      Capacité du salon
                    </span>
                    <span className="font-mono-nums text-emerald-300">{maxPlayers} joueurs</span>
                  </div>
                  <input
                    type="range"
                    min={arenaType === 'team' ? Math.max(4, teamCount * 2) : 2}
                    max={20}
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 font-mono-nums mt-1">
                    <span>{arenaType === 'team' ? teamCount * 2 : 2} min</span>
                    <span>10</span>
                    <span>20 max</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#0d1930] border border-sky-300/15 p-3.5">
                  <div>
                    <p className="text-xs font-semibold text-white">Rôle du modérateur</p>
                    <p className="text-[11px] text-slate-300">
                      Arbitre = anime sans répondre ; Joueur = participe au score
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModeratorSpectator((v) => !v)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                      moderatorSpectator
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#1c3158] text-slate-200'
                    }`}
                  >
                    {moderatorSpectator ? 'Arbitre' : 'Joueur'}
                  </button>
                </div>
              </>
            )}
          </div>

          {isCustomMissing && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs text-rose-200">
              Ajoutez et cochez au moins 1 question personnalisée du modérateur pour lancer cette partie.
            </div>
          )}

          {launchError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs text-rose-200">
              {launchError}
            </div>
          )}

          <button
            type="submit"
            disabled={isCustomMissing || launching}
            className="w-full min-h-[52px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              {launching
                ? 'Création en cours...'
                : arenaType === 'solo'
                  ? 'Lancer la partie Solo'
                  : arenaType === 'team'
                    ? `Ouvrir l’Arène (${teamCount} équipes)`
                    : 'Ouvrir le Lobby'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
